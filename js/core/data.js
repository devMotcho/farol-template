import { config } from '../config.js';
import { isPoint, readTopology, toRing } from './geo.js';
import { createGeocoder } from './geocode.js';
import { addressOf, request } from './reviews-remote.js';
export const data = { listings: [], taxonomy: { categories: [], specialties: [], districts: [] }, faq: [], partners: [], reviews: {} };
let pending;
async function json(name) {
  const res = await fetch(`data/${name}.json`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
}
const text = (v) => (['string', 'number'].includes(typeof v) ? String(v).trim() : '');
const texts = (v) => (Array.isArray(v) ? v.map(text).filter(Boolean) : []);
/** Imagens de um prestador: { src, alt, caption?, group?, width?, height?, small? }, ou só o endereço. Sem src, saem. */
const pictures = (v) => (Array.isArray(v) ? v : []).map((x) => (typeof x === 'string' ? { src: x } : x ?? {})).filter((x) => text(x.src)).map((x) => ({
  src: text(x.src), small: text(x.small), alt: text(x.alt), caption: text(x.caption), group: text(x.group), width: number(x.width) ?? 0, height: number(x.height) ?? 0,
}));
const number = (v) => (text(v) !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
/** Completa o que falta e retira o que não se pode mostrar. As páginas recebem sempre o mesmo formato. */
export function normalizeData(raw) {
  let skipped = 0;
  const list = (items, required, fix) => (Array.isArray(items) ? items : []).flatMap((x) => {
    if (required.every((k) => text(x?.[k]))) return [fix({ ...x, ...Object.fromEntries(required.map((k) => [k, text(x[k])])) })];
    skipped++;
    return [];
  });
  const named = ['id', 'name'];
  const categories = list(raw.taxonomy?.categories, named, (c) => ({ ...c, icon: text(c.icon), text: text(c.text), keywords: texts(c.keywords), related: texts(c.related) }));
  const specialties = list(raw.taxonomy?.specialties, named, (s) => ({ ...s, category: text(s.category), keywords: texts(s.keywords) }));
  const districts = list(raw.taxonomy?.districts, named, (d) => ({ ...d, alias: texts(d.alias), towns: list(d.towns, named, (t) => ({ ...t, alias: texts(t.alias) })) }));
  const listings = list(raw.listings, named, (l) => {
    const home = districts.find((d) => d.towns.some((t) => t.id === text(l.town)));
    const own = districts.find((d) => d.id === text(l.district)) ?? home;
    const price = number(l.priceFrom), at = { lat: number(l.lat), lng: number(l.lng) }, exact = l.exact === true && isPoint(at);
    // Só fica exato quem o pediu. O resto passa a cerca de 1 km, para não mostrar onde alguém mora.
    const near = (n) => (!isPoint(at) ? null : exact ? n : Math.round(n * 100) / 100);
    return {
      ...l,
      category: categories.some((c) => c.id === text(l.category)) ? text(l.category) : '',
      specialty: specialties.some((s) => s.id === text(l.specialty)) ? text(l.specialty) : '',
      district: own?.id ?? '', town: home && home === own ? text(l.town) : '',
      summary: text(l.summary), does: texts(l.does), modes: texts(l.modes), keywords: texts(l.keywords),
      priceFrom: price !== null && price >= 0 ? price : null,
      images: pictures(l.images),
      phone: text(l.phone), email: text(l.email), address: l.exact === true ? text(l.address) : '', // Só de quem quis mostrá-la.
      lat: near(at.lat), lng: near(at.lng), exact,
    };
  });
  const faq = list(raw.faq, ['q', 'a'], (x) => x);
  const partners = list(raw.partners, ['name'], (p) => ({ ...p, area: text(p.area), logo: text(p.logo), href: text(p.href), kind: text(p.kind) }));
  if (skipped) console.warn(`Dados: ${skipped} ${skipped === 1 ? 'registo ignorado' : 'registos ignorados'} por falta de campos obrigatórios.`);
  return { listings, taxonomy: { categories, specialties, districts }, faq, partners };
}
/** Avaliações: opcionais. Se falharem ou demorarem, o site abre na mesma, sem elas. Com servidor, vem só quantas há de 1 a 5. */
const reviews = () => {
  const { endpoint } = config.reviews;
  return (endpoint ? request(addressOf(endpoint, '', { summary: 1 }), { limit: 3000 }) : json('reviews')).then((r) => r ?? {}).catch((e) => { console.warn('Avaliações:', e.message); return {}; });
};
/** Único ponto de acesso aos dados. Para usar uma API, altere só este ficheiro. */
export function loadData() {
  pending ??= Promise.all([...['listings', 'taxonomy', 'faq', 'partners'].map(json), reviews()])
    .then(([listings, taxonomy, faq, partners, opinions]) => Object.assign(data, normalizeData({ listings, taxonomy, faq, partners }), { reviews: opinions }))
    .catch((e) => { pending = null; throw e; });
  return pending;
}
let map, names;
/** Formas, terra vizinha e nomes do mapa: { arcs, shapes, borders, land, wide, places }. São grandes: só se pedem quando há um mapa à vista. */
export function loadMap() {
  map ??= Promise.all([json('mapa/concelhos'), json('mapa/vizinhos'), loadPlaces()])
    .then(([shapes, around, { places }]) => ({ ...readTopology(shapes), land: around.terra.map(toRing), wide: around.nomes, places }))
    .catch((e) => { map = null; throw e; });
  return map;
}
/** Nomes de concelhos e freguesias: { places, geocoder }. */
export function loadPlaces() {
  names ??= json('mapa/localidades').then((places) => ({ places, geocoder: createGeocoder(places) })).catch((e) => { names = null; throw e; });
  return names;
}
export const category = (id) => data.taxonomy.categories.find((c) => c.id === id);
export const district = (id) => data.taxonomy.districts.find((d) => d.id === id);
export const town = (id) => data.taxonomy.districts.flatMap((d) => d.towns).find((t) => t.id === id);

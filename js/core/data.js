import { config } from '../config.js';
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
  const districts = list(raw.taxonomy?.districts, named, (d) => ({ ...d, towns: list(d.towns, named, (t) => ({ ...t, alias: texts(t.alias) })) }));
  const listings = list(raw.listings, named, (l) => {
    const home = districts.find((d) => d.towns.some((t) => t.id === text(l.town)));
    const own = districts.find((d) => d.id === text(l.district)) ?? home;
    const price = number(l.priceFrom);
    return {
      ...l,
      category: categories.some((c) => c.id === text(l.category)) ? text(l.category) : '',
      specialty: specialties.some((s) => s.id === text(l.specialty)) ? text(l.specialty) : '',
      district: own?.id ?? '', town: home && home === own ? text(l.town) : '',
      summary: text(l.summary), does: texts(l.does), modes: texts(l.modes), keywords: texts(l.keywords),
      priceFrom: price !== null && price >= 0 ? price : null,
      phone: text(l.phone), email: text(l.email), address: text(l.address),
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
export const category = (id) => data.taxonomy.categories.find((c) => c.id === id);
export const district = (id) => data.taxonomy.districts.find((d) => d.id === id);
export const town = (id) => data.taxonomy.districts.flatMap((d) => d.towns).find((t) => t.id === id);

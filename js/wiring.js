// Junta os componentes aos dados, aos textos, aos endereços e ao que fica guardado.
// Os componentes não conhecem este ficheiro: noutro projeto, é este que se reescreve.
import { config } from './config.js';
import { category, data, district, loadData, loadMap, loadPlaces, town } from './core/data.js';
import { euros } from './core/dom.js';
import { openStatus } from './core/hours.js';
import { icon } from './core/icons.js';
import { normalize, pointOf, toQuery } from './core/search.js';
import { chat, chatOptions } from './core/chat-session.js';
import { ratingOf } from './core/reviews.js';
import { store } from './core/store.js';
import { THEMES } from './core/theme.js';
import { MENU, NAMES, to } from './routes.js';
import { categoryGrid } from '../components/category-card/category-card.js';
import { coverOf } from '../components/gallery/gallery.js';
import { sceneSet } from '../components/illustration/illustration.js';
import * as card from '../components/listing-card/listing-card.js';
import { mapCard } from '../components/map/map-card.js';

const { words, support, contact } = config;
export const setTitle = (text) => { document.title = `${text} · ${config.brand.name}`; };
/** As formas de contacto que existem. Sem telefone ou WhatsApp em config.support, não aparecem. */
export const supportMenu = () => ({
  id: NAMES.support, label: 'Apoio', title: 'Como prefere falar connosco?', hours: support.hours,
  status: () => { const { open, text } = openStatus({ hours: support.week }); return { open, text: text && `Equipa: ${text.toLowerCase()}` }; },
  options: [
    { icon: 'assistente', label: 'Perguntar ao assistente', note: 'Resposta automática, a qualquer hora', open: 'assistente' },
    support.phone && { icon: 'telefone', label: support.phone, note: 'Ligar à equipa', href: `tel:${support.phone.replace(/\s/g, '')}` },
    support.whatsapp && { icon: 'apoio', label: 'WhatsApp', note: 'Enviar mensagem', href: `https://wa.me/${support.whatsapp.replace(/\D/g, '')}` },
    { icon: 'correio', label: 'Escrever à equipa', note: 'Pedidos e perguntas frequentes', href: to.support() },
  ].filter(Boolean),
});
export const supportLink = () => ({ label: support.action, href: to.support() });

// Prestadores
export const placeOf = (l) => [...new Set([town(l.town)?.name, district(l.district)?.name].filter(Boolean))].join(', ');
const priceOf = (l) => (l.priceFrom === null || !Number.isFinite(Number(l.priceFrom ?? NaN)) ? null : { before: 'desde', value: euros(Number(l.priceFrom)) });
/** “desde 35 €”, ou nada se o preço não for um número. */
export const priceTag = (l) => card.priceTag(priceOf(l));
/**
 * As ilustrações de um prestador, para a galeria. A primeira é a capa e roda entre os da mesma especialidade, pela ordem dos dados:
 * cada um mantém a sua, e juntar outro no fim não muda as anteriores.
 */
export function scenesOf(l) {
  const { listings, taxonomy } = data, place = listings.filter((x) => x.specialty === l.specialty).findIndex((x) => x.id === l.id);
  return sceneSet(l.specialty, l.category, taxonomy.specialties.find((s) => s.id === l.specialty)?.name, Math.max(place, 0));
}
/** A imagem que representa um prestador em cartões, pedido e comparação: a primeira da galeria. */
export const pictureOf = (l) => { const [scene] = scenesOf(l); return coverOf(l.images?.[0] ?? scene, scene?.html); };
const modeName = (m) => config.modes[m]?.name ?? m;
/** Formas de atendimento em texto corrido: “Ao domicílio, online”. */
const modeText = (l) => [l.modes ?? []].flat().map((m, i) => (i ? modeName(m).toLowerCase() : modeName(m))).join(', ');
const contactAction = (l) => ({ label: contact.action, href: to.contact(l.id), hint: contact.title(l.name) });
const saveOf = (l) => ({ id: l.id, name: l.name, active: store.saved().includes(l.id), toggle: () => store.toggleSaved(l.id), link: { label: 'Ver guardados e comparar', href: to.saved() } });
/** Um registo de data/listings.json, pronto para <listing-card>. */
export function cardOf(l) {
  const place = [placeOf(l), Number.isFinite(l.distance) && (l.from ? `a ${Math.max(1, Math.round(l.distance))} km ${l.from}` : `cerca de ${Math.round(l.distance)} km`)].filter(Boolean).join(' · ');
  return {
    id: l.id, name: l.name, summary: l.summary, href: to.listing(l.id),
    image: pictureOf(l) || icon(category(l.category)?.icon),
    detail: { icon: place ? 'local' : 'casa', text: [place, modeText(l)].filter(Boolean).join(' · ') },
    status: openStatus(l), reviews: ratingOf(l.id), price: priceOf(l), action: contactAction(l), save: saveOf(l),
  };
}
export const renderListings = (container, listings) => card.renderCards(container, listings.map(cardOf));
/** Liga um botão de guardar a um prestador. */
export const bindSave = (button, l) => card.bindSave(button, saveOf(l));

// Mapa
export const APPROXIMATE = 'Zona aproximada';
/** Um prestador como ponto do mapa, ou null se não se souber onde fica. */
export function mapPointOf(l) {
  const at = pointOf(l, data.taxonomy), price = priceOf(l);
  return at && { id: l.id, lat: at.lat, lng: at.lng, label: price?.value ?? 'Ver', name: `${l.name}, ${price ? `${price.before} ${price.value}` : 'preço a combinar'}` };
}
const mapCardOf = (l) => mapCard({ ...cardOf(l), detail: { text: [placeOf(l), !pointOf(l, data.taxonomy)?.exact && APPROXIMATE].filter(Boolean).join(' · ') } });
/** Prepara um <area-map>. Os limites só se carregam aqui, quando há mesmo um mapa. */
export async function startMap(el, options = {}) {
  const map = await loadMap();
  el.options = { map, home: config.map.home, credit: config.map.credit, texts: { label: 'Mapa dos resultados' }, card: (id) => mapCardOf(data.listings.find((l) => l.id === id)), ...options };
}

/** Mapa pequeno de um prestador, parado até ser pedido. Mostra o sítio certo só se o prestador o tornou público. */
export function startPlaceMap(el, l) {
  const at = pointOf(l, data.taxonomy), zone = town(l.town), south = Math.max(at.radius, 700) / 111320 * 2.4, west = south / Math.cos(at.lat * Math.PI / 180) * 1.6;
  const seen = new IntersectionObserver(async (list) => {
    if (!list.at(-1).isIntersecting) return;
    seen.disconnect();
    try {
      await startMap(el, { home: { south: at.lat - south, north: at.lat + south, west: at.lng - west, east: at.lng + west }, card: undefined, texts: { label: `Mapa: ${placeOf(l)}` } });
      el.area = zone?.code ? [zone.code] : [];
      if (at.exact) el.points = [{ id: l.id, lat: at.lat, lng: at.lng, name: l.name }]; else el.circles = [at];
    } catch (e) { console.warn('Mapa:', e.message); el.hidden = true; }
  }, { rootMargin: '300px' });
  seen.observe(el);
}

// Categorias
export const categoryLinks = (categories, countOf) => categoryGrid(categories.map((c) => {
  const n = countOf?.(c.id);
  return { id: c.id, name: c.name, icon: c.icon, href: to.search({ cat: c.id }), total: n === undefined ? '' : `${n} ${words.item[n === 1 ? 0 : 1]}` };
}));

// Formulários
const choices = () => ({ categories: data.taxonomy.categories, districts: data.taxonomy.districts });
/** Filtros de sim ou não, ligados a uma só tecla: [nome, texto]. */
export const FLAGS = [['aberto', 'Aberto agora'], ['perto', 'Perto de mim']];
/** Sítios que começam pelo que se escreveu: distritos, concelhos e, quando faltam, freguesias. Devolve [{ label, exact, value: { distrito, concelho } }]. */
export async function suggestPlaces(text, max = 8) {
  const w = normalize(text), { districts } = data.taxonomy;
  if (w.length < 2) return [];
  const item = (name, label, distrito, concelho = '') => ({ label, exact: [name, label].some((x) => normalize(x) === w), value: { distrito, concelho } });
  const fits = (name) => normalize(name).startsWith(w);
  const found = [
    ...districts.map((d) => item(d.name, d.name, d.id)),
    ...districts.flatMap((d) => d.towns.map((t) => item(t.name, t.name === d.name ? `${t.name} (concelho)` : `${t.name}, ${d.name}`, d.id, t.id))),
  ].filter((p) => fits(p.label));
  if (found.length < max) {
    const homes = new Map(districts.flatMap((d) => d.towns.map((t) => [t.code, [d.id, t.id]]))), { geocoder } = await loadPlaces();
    // “Izeda” chega para “Izeda, Calvelhe e Paradinha Nova”, se não houver outra.
    const only = geocoder.exact(text), one = only.length === 1 ? only[0].label : '';
    found.push(...geocoder.search(text, { max: 40 }).filter((p) => p.kind === 'freguesia' && homes.has(p.town)).map((p) => ({ label: p.label, exact: p.label === one || normalize(p.label) === w, value: item('', '', ...homes.get(p.town)).value })));
  }
  return [...new Map(found.map((p) => [p.label, p])).values()].slice(0, max);
}
export function startSearchBox(box) {
  box.options = { categories: data.taxonomy.categories, suggest: suggestPlaces, flags: FLAGS, labels: { category: words.category[0], ...config.search } };
  // Um sítio que não se reconhece segue no texto: a página de resultados explica-o.
  box.addEventListener('procurar', ({ detail: { onde, ...f } }) => { location.hash = to.search(toQuery(onde ? { ...f, q: `${f.q} em ${onde}`.trim() } : f)); });
}
export function startFilterForm(form, value = {}) {
  form.options = { ...choices(), modes: Object.entries(config.modes).map(([id, { name }]) => ({ id, name })), labels: { category: words.category[0] } };
  form.value = value;
}
// O que se escreveu e ainda não se enviou, por prestador. Só em memória: desaparece ao fechar a página, porque tem contactos.
const drafts = new Map();
/** Sem prestador, é um pedido à equipa de apoio. */
export function startSupportForm(form, l) {
  const trade = data.taxonomy.specialties.find((s) => s.id === l?.specialty)?.name ?? '';
  form.options = {
    endpoint: support.endpoint,
    draft: drafts.get(l?.id), keep: (values) => (values ? drafts.set(l?.id, values) : drafts.delete(l?.id)),
    record: ({ subject, service, sent }) => store.addRequest({ subject, service: service?.name ?? '', date: new Date().toISOString(), sent }),
    ...(l ? { service: { id: l.id, name: l.name }, subject: contact.subject, message: contact.message(l.name, trade), action: contact.action } : { subjects: support.subjects, example: support.example }),
  };
}

// O que rodeia as páginas: cabeçalho, barra, rodapé, sidebar e aparência. Cada um é opcional na página.
export function startShell() {
  const { brand } = config, assistant = 'Assistente', theme = 'Aparência';
  const menu = {
    brand, home: to.home(), links: MENU, sidebar: 'Abrir menu', assistant, theme, support: { ...supportLink(), menu: supportMenu() },
    footer: { title: support.title, hours: support.hours, phone: support.phone, email: support.email, legal: config.legal },
  };
  const bars = [...document.querySelectorAll('app-header, app-tabbar, app-footer')];
  bars.forEach((el) => { el.menu = menu; });
  const count = (ids) => bars.forEach((el) => { el.count = ids.length; });
  store.on('saved', (ids) => { count(ids); card.markSaved(ids); });
  count(store.saved());

  const side = document.querySelector('side-nav');
  if (side) side.menu = {
    title: brand.name, links: MENU,
    actions: [{ open: 'assistente', label: assistant, icon: 'assistente' }, { open: 'tema', label: theme, icon: 'tema' }],
    // Sem dados, o menu abre na mesma, só com as páginas.
    more: async () => {
      await loadData().catch(() => {});
      return { title: words.category[1], links: data.taxonomy.categories.map((c) => ({ label: c.name, icon: c.icon, href: to.search({ cat: c.id }) })) };
    },
  };
  const talk = document.querySelector('assistant-panel');
  if (talk) talk.setup = { title: config.assistant.name, session: chat, options: chatOptions(), page: to.assistant() };
  const panel = document.querySelector('theme-panel');
  if (panel) panel.options = { themes: THEMES, prefs: store.prefs, change: (patch) => store.setPrefs(patch), reset: () => store.resetPrefs() };
}

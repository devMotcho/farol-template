// Junta os componentes aos dados, aos textos, aos endereços e ao que fica guardado.
// Os componentes não conhecem este ficheiro: noutro projeto, é este que se reescreve.
import { config } from './config.js';
import { category, data, district, loadData, town } from './core/data.js';
import { euros } from './core/dom.js';
import { openStatus } from './core/hours.js';
import { icon } from './core/icons.js';
import { toQuery } from './core/search.js';
import { chat, chatOptions } from './core/chat-session.js';
import { ratingOf } from './core/reviews.js';
import { store } from './core/store.js';
import { THEMES } from './core/theme.js';
import { MENU, NAMES, to } from './routes.js';
import { categoryGrid } from '../components/category-card/category-card.js';
import { specialtyScene } from '../components/illustration/illustration.js';
import * as card from '../components/listing-card/listing-card.js';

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
const modeName = (m) => config.modes[m]?.name ?? m;
/** Formas de atendimento em texto corrido: “Ao domicílio, online”. */
const modeText = (l) => [l.modes ?? []].flat().map((m, i) => (i ? modeName(m).toLowerCase() : modeName(m))).join(', ');
const contactAction = (l) => ({ label: contact.action, href: to.contact(l.id), hint: contact.title(l.name) });
const saveOf = (l) => ({ id: l.id, name: l.name, active: store.saved().includes(l.id), toggle: () => store.toggleSaved(l.id), link: { label: 'Ver guardados e comparar', href: to.saved() } });
/** Um registo de data/listings.json, pronto para <listing-card>. */
export function cardOf(l) {
  const place = [placeOf(l), Number.isFinite(l.distance) && `cerca de ${Math.round(l.distance)} km`].filter(Boolean).join(' · ');
  return {
    id: l.id, name: l.name, summary: l.summary, href: to.listing(l.id),
    image: specialtyScene(l.specialty, l.category) || icon(category(l.category)?.icon),
    detail: { icon: place ? 'local' : 'casa', text: [place, modeText(l)].filter(Boolean).join(' · ') },
    status: openStatus(l), reviews: ratingOf(l.id), price: priceOf(l), action: contactAction(l), save: saveOf(l),
  };
}
export const renderListings = (container, listings) => card.renderCards(container, listings.map(cardOf));
/** Liga um botão de guardar a um prestador. */
export const bindSave = (button, l) => card.bindSave(button, saveOf(l));

// Categorias
export const categoryLinks = (categories, countOf) => categoryGrid(categories.map((c) => {
  const n = countOf?.(c.id);
  return { id: c.id, name: c.name, icon: c.icon, href: to.search({ cat: c.id }), total: n === undefined ? '' : `${n} ${words.item[n === 1 ? 0 : 1]}` };
}));

// Formulários
const choices = () => ({ categories: data.taxonomy.categories, districts: data.taxonomy.districts });
/** Filtros de sim ou não, ligados a uma só tecla: [nome, texto]. */
export const FLAGS = [['aberto', 'Aberto agora'], ['perto', 'Perto de mim']];
export function startSearchBox(box) {
  box.options = { ...choices(), flags: FLAGS, labels: { category: words.category[0], ...config.search } };
  box.addEventListener('procurar', (e) => { location.hash = to.search(toQuery(e.detail)); });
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

// Funções puras: sem DOM, para poderem ser testadas e reutilizadas numa app.
import { config } from '../config.js';
import { isOpen, nextOpening } from './hours.js';
export { isOpen, openStatus } from './hours.js';
export const normalize = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const FILTERS = ['q', 'cat', 'distrito', 'concelho', 'modo', 'aberto', 'perto', 'ordem'];
/** Ordens possíveis da lista. Sem ordem, vem primeiro o que melhor corresponde ou o mais perto. */
export const ORDERS = { preco: 'Preço mais baixo', abre: 'Abre primeiro', avaliacao: 'Melhor avaliados', nome: 'Nome' };
/** Formas de atendimento, com o nome que se mostra. */
export const MODES = Object.fromEntries(Object.entries(config.modes).map(([id, m]) => [id, m.name]));
// Palavras de atendimento, tal como se escrevem numa frase.
const MODE_WORDS = Object.fromEntries(Object.entries(config.modes).flatMap(([id, m]) => m.words.map((w) => [normalize(w), id])));
/** Como se escreve um atendimento numa pesquisa: o nome, se for reconhecido, ou a primeira palavra. */
const modeQuery = (id) => (tokens(MODES[id]).some((w) => Object.hasOwn(MODE_WORDS, w)) ? MODES[id] : config.modes[id].words[0]);
const SMALL = new Set('a o as os um uma uns umas de do da dos das em no na nos nas num numa para por pelo pela com sem e ou ao aos que me mim meu minha meus minhas preciso procuro quero queria gostava gostaria necessito busco encontrar alguem perto ola servico servicos prestador prestadores quem qual quais quando onde como quero ha existe existem tem teem ter pode podem posso poderia sabe sabem saber conhece conhecem recomenda recomendam indica indicam sugere sugerem ajudar ajude ajudem faz fazem fazer da dao de deem bom boa bons boas melhor melhores algum alguma alguns algumas isto isso este esta eu voce voces se sao ser favor obrigado obrigada'.split(' '));

export function fromQuery(query = '') {
  const params = new URLSearchParams(query);
  return Object.fromEntries(FILTERS.map((k) => [k, params.get(k) ?? '']));
}
export function toQuery(filters) {
  const params = new URLSearchParams();
  for (const k of FILTERS) if (filters[k]) params.set(k, filters[k]);
  return params.toString();
}
/** Retira do endereço os valores que não existem. Devolve { filters, invalid: [nomes] }. */
export function checkFilters(filters, taxonomy) {
  const districts = taxonomy.districts, home = districts.find((d) => d.towns.some((t) => t.id === filters.concelho));
  const known = {
    cat: (v) => taxonomy.categories.some((c) => c.id === v),
    distrito: (v) => districts.some((d) => d.id === v),
    concelho: () => home && (!known.distrito(filters.distrito) || filters.distrito === home.id),
    modo: (v) => Object.hasOwn(MODES, v),
    aberto: (v) => v === '1', perto: (v) => v === '1', ordem: (v) => Object.hasOwn(ORDERS, v),
  };
  const invalid = Object.keys(known).filter((k) => filters[k] && !known[k](filters[k]));
  const result = { ...filters, ...Object.fromEntries(invalid.map((k) => [k, ''])) };
  if (result.concelho) result.distrito = home.id;
  return { filters: result, invalid };
}

const split = (text) => String(text ?? '').normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const tokens = (text) => split(text).map(normalize);
/** Reduz plurais e variantes à mesma forma: cães → cao, professoras → professor. Basta que as formas coincidam. */
function stem(w) {
  if (w.length < 4) return w;
  if (/(ao|aos|aes|oes)$/.test(w)) return w.replace(/(ao|aos|aes|oes)$/, 'ao');
  if (/...es(es|as?)$/.test(w)) return stem(w.replace(/(es|as?)$/, '')); // ingleses, inglesa → inglês
  if (/.[aeou]is$/.test(w) && w.length > 4) return w.replace(/is$/, 'l'); // animais → animal
  if (/ns$/.test(w)) return w.replace(/ns$/, 'm');
  return w.replace(/s$/, '').replace(/(..)e$/, '$1').replace(/(or|eir|ari|graf|ic)[ao]$/, '$1');
}
const hasRun = (list, run) => list.some((_, i) => run.every((w, n) => list[i + n] === w));

/** Separa um pedido em palavras a procurar, zonas e atendimento: "canalizador em Lisboa". */
export function parseQuery(text, taxonomy) {
  const raw = split(text), norm = raw.map(normalize), words = [], places = [];
  let modo = '';
  // Os distritos vêm primeiro: "Lisboa" é o distrito todo, não só o concelho.
  const zones = [
    ...taxonomy.districts.map((d) => ({ distrito: d.id, concelho: '', name: d.name, prep: d.prep, labels: [d.name] })),
    ...taxonomy.districts.flatMap((d) => d.towns.map((t) => ({ distrito: d.id, concelho: t.id, name: t.name, prep: t.prep, labels: [t.name, ...(t.alias ?? [])] }))),
  ].flatMap(({ labels, ...z }) => labels.map((l) => ({ ...z, label: tokens(l) }))).filter((z) => z.label.length).sort((a, b) => b.label.length - a.label.length);
  for (let i = 0; i < raw.length; i++) {
    const zone = zones.find((z) => z.label.every((w, n) => norm[i + n] === w));
    if (zone) { places.push(zone); i += zone.label.length - 1; }
    else if (Object.hasOwn(MODE_WORDS, norm[i])) modo = MODE_WORDS[norm[i]];
    else if (!SMALL.has(norm[i])) words.push(raw[i]);
  }
  // "Sintra, Lisboa" é Sintra: o distrito só explica onde fica.
  return { words, modo, places: places.filter((p) => p.concelho || !places.some((o) => o.concelho && o.distrito === p.distrito)) };
}

/** Textos de um prestador, do mais para o menos importante. */
const fieldsOf = (l, cat, town, district, trade) => [l.name, [l.keywords, trade?.name, trade?.keywords].flat().join(' '), [l.summary, ...(Array.isArray(l.does) ? l.does : [])].join(' '), [cat?.name, ...(cat?.keywords ?? [])].join(' '), [town?.name, district?.name].join(' ')].map(tokens);
const WEIGHTS = [4, 3, 2, 2, 1]; // Pela ordem de fieldsOf(): resumo e categoria valem o mesmo.
/** 10 ou mais: palavra certa. Menos de 10: só o início. 0: não aparece. */
function score(word, fields) {
  const w = normalize(word), root = stem(w);
  const exact = fields.findIndex((f) => f.some((t) => t === w || stem(t) === root));
  if (exact >= 0) return 10 + WEIGHTS[exact];
  const start = fields.findIndex((f) => f.some((t) => t.startsWith(w)));
  return start < 0 ? 0 : WEIGHTS[start];
}
/** Categoria que trata deste assunto, mesmo que ninguém o ofereça. Serve para sugerir, não para dar resultados. */
export const relatedCategory = (words, taxonomy) => taxonomy.categories.find((c) => {
  const known = [c.name, ...(c.keywords ?? []), ...(c.related ?? []), ...(taxonomy.specialties ?? []).filter((s) => s.category === c.id).flatMap((s) => [s.name, ...(s.keywords ?? [])])].flatMap(tokens).map(stem);
  return words.some((w) => known.includes(stem(normalize(w))));
});
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export function searchListings(listings, filters, taxonomy, { now = new Date(), origin = null, scoreOf = () => 0 } = {}) {
  const { words, places, modo } = parseQuery(filters.q, taxonomy);
  const towns = new Map(taxonomy.districts.flatMap((d) => d.towns.map((t) => [t.id, t])));
  const districts = new Map(taxonomy.districts.map((d) => [d.id, d]));
  const cats = new Map(taxonomy.categories.map((c) => [c.id, c]));
  const trades = new Map((taxonomy.specialties ?? []).map((s) => [s.id, s]));
  const typed = tokens(filters.q);
  const items = listings.map((l) => {
    const fields = fieldsOf(l, cats.get(l.category), towns.get(l.town), districts.get(l.district), trades.get(l.specialty));
    // "Padaria Lisboa" é um nome, mesmo que a padaria fique no Porto.
    const named = words.length + places.length > 0 && hasRun(fields[0], typed);
    return { l, named, scores: words.map((w) => score(w, fields)) };
  });
  // O início de uma palavra só conta enquanto não houver a palavra certa: "casa" não é "casamento".
  const least = words.map((_, i) => (items.some((x) => x.scores[i] >= 10) ? 10 : 1));
  const matches = ({ l, named, scores }) => named || (scores.every((s, i) => s >= least[i]) &&
    (!places.length || places.some((p) => p.distrito === l.district && (!p.concelho || p.concelho === l.town))) &&
    (!modo || l.modes?.includes(modo)));
  const found = items.filter((x) => matches(x) &&
    (!filters.cat || x.l.category === filters.cat) &&
    (!filters.distrito || x.l.district === filters.distrito) &&
    (!filters.concelho || x.l.town === filters.concelho) &&
    (!filters.modo || x.l.modes?.includes(filters.modo)) &&
    (!filters.aberto || isOpen(x.l, now)));
  const rank = (x) => (x.named ? 1000 : 0) + x.scores.reduce((a, b) => a + b, 0);
  const result = found.sort((a, b) => rank(b) - rank(a)).map((x) => x.l);
  // Sem preço ou sem localização, fica no fim.
  const last = (v) => (Number.isFinite(v) ? v : Number.MAX_VALUE);
  const near = filters.perto && origin;
  const placed = !near ? result : result.map((l) => {
    const km = distanceKm(origin, towns.get(l.town) ?? {});
    return Number.isFinite(km) ? { ...l, distance: km } : l;
  });
  if (filters.ordem === 'preco') return placed.sort((a, b) => last(a.priceFrom ?? NaN) - last(b.priceFrom ?? NaN));
  // scoreOf(): ver trustScore(), em reviews-session.js. Sem avaliações vale 0 e fica no fim.
  if (filters.ordem === 'avaliacao') return placed.map((l) => [scoreOf(l), l]).sort((a, b) => b[0] - a[0]).map(([, l]) => l);
  if (filters.ordem === 'abre') return placed.map((l) => [nextOpening(l, now), l]).sort((a, b) => last(a[0]) - last(b[0])).map(([, l]) => l);
  if (filters.ordem === 'nome') return placed.sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  return near ? placed.sort((a, b) => last(a.distance) - last(b.distance)) : placed;
}

/** "no Porto", "em Lisboa". Serve para distritos e concelhos. */
export const inZone = (zone) => `${zone.prep || 'em'} ${zone.name}`;
/** Filtros ligados, com o nome que se mostra. O texto escrito e a ordem não contam. Função pura. */
export function activeFilters(filters, taxonomy) {
  const home = taxonomy.districts.find((d) => d.id === filters.distrito);
  const name = {
    cat: (v) => taxonomy.categories.find((c) => c.id === v)?.name,
    // O concelho já diz onde é: mostrar também o distrito repetia a informação.
    distrito: () => !filters.concelho && home?.name,
    concelho: (v) => home?.towns.find((t) => t.id === v)?.name,
    modo: (v) => MODES[v], aberto: () => 'Aberto agora', perto: () => 'Perto de mim',
  };
  return Object.keys(name).map((key) => ({ key, label: filters[key] && name[key](filters[key]) })).filter((x) => x.label);
}
/** Retira um filtro sem mudar o original. Sem distrito, também não há concelho. */
export const dropFilter = (filters, key) => ({ ...filters, [key]: '', ...(key === 'distrito' && { concelho: '' }) });

const MOST_WORDS = 4; // Mais do que isto, ficam só as que melhor correspondem, para a procura ser imediata.
const quoted = (words) => new Intl.ListFormat('pt', { type: 'conjunction' }).format(words.map((w) => `“${w}”`));
/**
 * Sem resultados certos, procura os mais próximos: retira o mínimo do pedido, começando pelo que menos importa.
 * Devolve null se houver resultados certos; senão { items, filters, ignored: [{ kind, text, where? }] }.
 * filters abre exatamente estes resultados. kind: palavras, assunto, aberto, concelho, zona, modo ou cat.
 */
export function nearest(listings, filters, taxonomy, options = {}) {
  const run = (f) => searchListings(listings, f, taxonomy, options);
  if (run(filters).length) return null;
  const asked = parseQuery(filters.q, taxonomy), none = { items: [], filters, ignored: [] };
  const cats = new Map(taxonomy.categories.map((c) => [c.id, c])), trades = new Map((taxonomy.specialties ?? []).map((s) => [s.id, s]));
  const districts = new Map(taxonomy.districts.map((d) => [d.id, d])), townOf = (id) => taxonomy.districts.flatMap((d) => d.towns).find((t) => t.id === id);
  const fields = listings.map((l) => fieldsOf(l, cats.get(l.category), townOf(l.town), districts.get(l.district), trades.get(l.specialty)));
  const strength = (w) => Math.max(0, ...fields.map((f) => score(w, f)));
  const words = asked.words.map((text, i) => ({ text, i, strength: strength(text) }));
  let known = words.filter((w) => w.strength).sort((a, b) => b.strength - a.strength || a.i - b.i).slice(0, MOST_WORDS);
  let cat = filters.cat;
  const subject = words.length > 0 && !known.length;
  if (subject) {
    cat = relatedCategory(asked.words, taxonomy)?.id;
    if (!cat) return none; // Ninguém oferece isto nem nada parecido: não se inventa.
  }
  const weakest = Math.min(...known.map((w) => w.strength));
  // Quanto mais certa é a palavra, mais custa ignorá-la. Fica sempre pelo menos uma.
  const wordCost = (w) => 4 + (w.strength - weakest) * 2.5 - w.i / 1000;
  const wordSets = Array.from({ length: 2 ** known.length }, (_, mask) => known.filter((_, i) => mask & (1 << i))).filter((dropped) => !known.length || dropped.length < known.length);
  const town = filters.concelho || asked.places.some((p) => p.concelho), zone = filters.distrito || town || asked.places.length;
  const ways = [];
  for (const dropped of wordSets) for (const open of filters.aberto ? [0, 1] : [0]) for (const area of [0, ...(town ? [2] : []), ...(zone ? [4.5] : [])]) for (const mode of filters.modo || asked.modo ? [0, 3] : [0]) for (const service of filters.cat && !subject ? [0, 6] : [0]) {
    ways.push({ dropped, open, area, mode, service, cost: open + area + mode + service + dropped.reduce((n, w) => n + wordCost(w), 0) });
  }
  for (const { dropped, open, area, mode, service } of ways.sort((a, b) => a.cost - b.cost)) {
    const kept = known.filter((w) => !dropped.includes(w)).sort((a, b) => a.i - b.i).map((w) => w.text);
    const places = area === 4.5 ? [] : asked.places.map((p) => (area ? districts.get(p.distrito) : p).name);
    const q = [...kept, ...places, ...(asked.modo && !mode ? [modeQuery(asked.modo)] : [])].join(' ');
    const f = { ...filters, q, cat: service ? '' : cat, ...(area && { concelho: '' }), ...(area === 4.5 && { distrito: '' }), ...(mode && { modo: '' }), ...(open && { aberto: '', ordem: 'abre' }) };
    const items = run(f);
    if (!items.length) continue;
    const lost = words.filter((w) => !kept.includes(w.text)).map((w) => w.text);
    const zones = [townOf(filters.concelho) ?? districts.get(filters.distrito), ...asked.places].filter(Boolean).map(inZone);
    const ignored = [
      lost.length && { kind: subject ? 'assunto' : 'palavras', text: quoted(lost) },
      open && { kind: 'aberto', text: '“Aberto agora”' },
      area && { kind: area === 2 ? 'concelho' : 'zona', text: 'a zona', where: [...new Set(zones)].join(' e ') },
      mode && { kind: 'modo', text: `“${MODES[filters.modo || asked.modo]}”` },
      service && { kind: 'cat', text: `“${cats.get(filters.cat)?.name}”` },
    ].filter(Boolean);
    return { items, filters: f, ignored };
  }
  return none;
}
/** Outros prestadores da mesma categoria: primeiro a mesma especialidade, depois a mesma zona. Função pura. */
export function similarTo(listing, listings, max = 3) {
  const near = (l) => (l.specialty === listing.specialty ? 4 : 0) + (l.district === listing.district ? 2 : 0) + (l.modes?.some((m) => listing.modes?.includes(m)) ? 1 : 0);
  return !listing.category ? [] : listings.filter((l) => l.id !== listing.id && l.category === listing.category).sort((a, b) => near(b) - near(a)).slice(0, max);
}

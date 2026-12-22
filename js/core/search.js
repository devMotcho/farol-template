// Funções puras: sem DOM, para poderem ser testadas e reutilizadas numa app.
import { config } from '../config.js';
import { boundsFromText, centreOf, distanceKm, inBounds, isPoint } from './geo.js';
import { isOpen, nextOpening } from './hours.js';
export { isOpen, openStatus } from './hours.js';
export { distanceKm };
export const normalize = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const FILTERS = ['q', 'cat', 'distrito', 'concelho', 'modo', 'aberto', 'perto', 'ordem', 'zona', 'mapa'];
/** Ordens possíveis da lista. Sem ordem, vem primeiro o que melhor corresponde ou o mais perto. */
export const ORDERS = { preco: 'Preço mais baixo', abre: 'Abre primeiro', avaliacao: 'Melhor avaliados', nome: 'Nome' };
/** Formas de atendimento, com o nome que se mostra. */
export const MODES = Object.fromEntries(Object.entries(config.modes).map(([id, m]) => [id, m.name]));
// Palavras de atendimento, tal como se escrevem numa frase.
const MODE_WORDS = Object.fromEntries(Object.entries(config.modes).flatMap(([id, m]) => m.words.map((w) => [normalize(w), id])));
/** Como se escreve um atendimento numa pesquisa: o nome, se for reconhecido, ou a primeira palavra. */
const modeQuery = (id) => (tokens(MODES[id]).some((w) => Object.hasOwn(MODE_WORDS, w)) ? MODES[id] : config.modes[id].words[0]);
const SMALL = new Set('a o as os um uma uns umas de do da dos das em no na nos nas num numa para por pelo pela com sem e ou ao aos que me mim meu minha meus minhas preciso procuro quero queria gostava gostaria necessito busco encontrar alguem perto ola servico servicos prestador prestadores quem qual quais quando onde como quero ha existe existem tem teem ter pode podem posso poderia sabe sabem saber conhece conhecem recomenda recomendam indica indicam sugere sugerem ajudar ajude ajudem faz fazem fazer da dao de deem bom boa bons boas melhor melhores algum alguma alguns algumas isto isso este esta eu voce voces se sao ser favor obrigado obrigada nao tenho'.split(' '));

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
    // zona: limites escolhidos no mapa. mapa: está à vista.
    zona: (v) => !!boundsFromText(v), mapa: (v) => v === '1',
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
  return w.replace(/s$/, '').replace(/(..)e$/, '$1').replace(/(or|eir|ari|graf|ic|...ad|...id)[ao]$/, '$1'); // avariada → avariad, como avariado
}
const hasRun = (list, run) => list.some((_, i) => run.every((w, n) => list[i + n] === w));

const zoneCache = new WeakMap();
/** Todas as zonas que se podem escrever, das mais compridas para as mais curtas. Calcula-se uma vez. */
function zonesOf(taxonomy) {
  if (zoneCache.has(taxonomy)) return zoneCache.get(taxonomy);
  // Os distritos vêm primeiro: "Lisboa" é o distrito todo, não só o concelho.
  const zones = [
    ...taxonomy.districts.map((d) => ({ distrito: d.id, concelho: '', name: d.name, prep: d.prep, common: d.common, labels: [d.name, ...(d.alias ?? [])] })),
    ...taxonomy.districts.flatMap((d) => d.towns.map((t) => ({ distrito: d.id, concelho: t.id, name: t.name, prep: t.prep, common: t.common, labels: [t.name, ...(t.alias ?? [])] }))),
  ].flatMap(({ labels, ...z }) => labels.map((l) => ({ ...z, label: tokens(l) }))).filter((z) => z.label.length).sort((a, b) => b.label.length - a.label.length);
  const topics = new Set([...taxonomy.categories, ...(taxonomy.specialties ?? [])].flatMap((c) => c.keywords ?? []).flatMap(tokens).map(stem));
  const result = { zones, topics };
  zoneCache.set(taxonomy, result);
  return result;
}
const LINKS = new Set('em no na nos nas de do da e perto'.split(' ')); // O que liga uma zona ao resto da frase.
/** Separa um pedido em palavras a procurar, zonas e atendimento: "canalizador em Lisboa". rest: o texto sem as zonas. */
export function parseQuery(text, taxonomy) {
  const raw = split(text), norm = raw.map(normalize), words = [], places = [], { zones, topics } = zonesOf(taxonomy), rest = [];
  let modo = '';
  /** "Chaves" também é uma palavra comum: só é zona com a preposição dela, ou escrita como nome e sem ser assunto de ninguém. */
  const sure = (z, i) => !z.common || z.label.length > 1 || (i > 0 && norm[i - 1] === (z.prep || 'em'))
    || (raw[i] !== raw[i].toLowerCase() && (i > 0 || raw.length === 1) && !topics.has(stem(norm[i])));
  for (let i = 0; i < raw.length; i++) {
    const zone = zones.find((z) => z.label.every((w, n) => norm[i + n] === w) && sure(z, i));
    if (zone) {
      // Dois concelhos podem ter o mesmo nome: contam os dois, até se dizer o distrito.
      places.push(...(zone.concelho ? zones.filter((z) => z.concelho && z.label.join(' ') === zone.label.join(' ')) : [zone]));
      i += zone.label.length - 1;
      while (LINKS.has(normalize(rest.at(-1)))) rest.pop();
      continue;
    }
    rest.push(raw[i]);
    if (Object.hasOwn(MODE_WORDS, norm[i])) modo = MODE_WORDS[norm[i]];
    else if (!SMALL.has(norm[i])) words.push(raw[i]);
  }
  // "Sintra, Lisboa" é Sintra: o distrito só explica onde fica. "Lagoa, Faro" escolhe entre as duas Lagoas.
  const named = places.filter((p) => !p.concelho), twin = (p) => p.concelho && places.some((o) => o !== p && o.concelho && o.concelho !== p.concelho && o.name === p.name);
  const chosen = places.filter((p) => !twin(p) || !named.some((d) => places.some((o) => o.name === p.name && o.distrito === d.distrito)) || named.some((d) => d.distrito === p.distrito));
  return { words, modo, rest: rest.join(' '), places: chosen.filter((p) => p.concelho || !chosen.some((o) => o.concelho && o.distrito === p.distrito)) };
}
/** O mesmo pedido, sem as zonas: "canalizador em Mirandela" → "canalizador". */
export const withoutPlaces = (text, taxonomy) => { const { places, rest } = parseQuery(text, taxonomy); return places.length ? rest : String(text ?? ''); };
const TOWN_RADIUS = 4000, OWN_RADIUS = 1000; // Metros à volta do ponto, quando não é exato.
/** Onde se mostra um prestador: { lat, lng, exact, radius }. Sem coordenadas suas, é a sede do concelho. null se não se souber. */
export function pointOf(l, taxonomy) {
  if (isPoint(l)) return { lat: l.lat, lng: l.lng, exact: l.exact === true, radius: l.exact === true ? 0 : OWN_RADIUS };
  const t = l.town && taxonomy.districts.flatMap((d) => d.towns).find((x) => x.id === l.town);
  return t && isPoint(t) ? { lat: t.lat, lng: t.lng, exact: false, radius: TOWN_RADIUS } : null;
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
export function searchListings(listings, filters, taxonomy, { now = new Date(), origin = null, scoreOf = () => 0 } = {}) {
  const { words, places, modo } = parseQuery(filters.q, taxonomy);
  const towns = new Map(taxonomy.districts.flatMap((d) => d.towns.map((t) => [t.id, t])));
  const districts = new Map(taxonomy.districts.map((d) => [d.id, d]));
  const cats = new Map(taxonomy.categories.map((c) => [c.id, c]));
  const trades = new Map((taxonomy.specialties ?? []).map((s) => [s.id, s]));
  // Palavra → especialidades de que é assunto.
  const jobs = new Map();
  for (const s of trades.values()) for (const k of s.keywords ?? []) { const t = tokens(k); if (t.length === 1) jobs.set(t[0], (jobs.get(t[0]) ?? new Set()).add(s.id)); }
  const typed = tokens(filters.q), area = boundsFromText(filters.zona);
  const inArea = (l) => { const p = pointOf(l, taxonomy); return !!p && inBounds(p, area); };
  const items = listings.map((l) => {
    const fields = fieldsOf(l, cats.get(l.category), towns.get(l.town), districts.get(l.district), trades.get(l.specialty));
    // "Padaria Lisboa" é um nome, mesmo que a padaria fique no Porto.
    // Mas uma só palavra que é o ofício de outros ("luz") não é um nome.
    const named = words.length + places.length > 0 && hasRun(fields[0], typed) && !(typed.length === 1 && jobs.has(typed[0]) && !jobs.get(typed[0]).has(l.specialty));
    // "sem luz" é um problema de eletricidade, e não alguém que se chama Luz.
    const problem = (trades.get(l.specialty)?.keywords ?? []).map(tokens).some((k) => k.length && hasRun(typed, k));
    return { l, named, problem, scores: words.map((w) => score(w, fields)) };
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
    (!area || inArea(x.l)) &&
    (!filters.aberto || isOpen(x.l, now)));
  const rank = (x) => (x.named ? 1000 : 0) + (x.problem ? 5 : 0) + x.scores.reduce((a, b) => a + b, 0);
  const result = found.sort((a, b) => rank(b) - rank(a)).map((x) => x.l);
  // Sem preço ou sem localização, fica no fim.
  const last = (v) => (Number.isFinite(v) ? v : Number.MAX_VALUE);
  const near = filters.perto && origin;
  const placed = !near ? result : result.map((l) => {
    const p = pointOf(l, taxonomy);
    return p ? { ...l, distance: distanceKm(origin, p) } : l;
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
/** "do Porto", "de Lisboa". */
export const ofZone = (zone) => `${zone.prep ? zone.prep.replace(/^n/, 'd') : 'de'} ${zone.name}`;
/** Filtros ligados, com o nome que se mostra. O texto escrito e a ordem não contam. Função pura. */
export function activeFilters(filters, taxonomy) {
  const home = taxonomy.districts.find((d) => d.id === filters.distrito);
  const name = {
    cat: (v) => taxonomy.categories.find((c) => c.id === v)?.name,
    // O concelho já diz onde é: mostrar também o distrito repetia a informação.
    distrito: () => !filters.concelho && home?.name,
    concelho: (v) => home?.towns.find((t) => t.id === v)?.name,
    modo: (v) => MODES[v], aberto: () => 'Aberto agora', perto: () => 'Perto de mim', zona: () => 'Zona do mapa',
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
 * filters abre exatamente estes resultados. kind: palavras, assunto, aberto, mapa, concelho, zona, modo ou cat.
 * Fora da zona do mapa, vêm primeiro os mais próximos dela. Fora do concelho ou distrito pedido também, e cada um traz { distance, from }: “a 45 km de Mirandela”.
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
  /** O ponto de um concelho, ou o da sede de um distrito. */
  const middleOf = (z) => {
    const d = districts.get(z.distrito ?? z.id), own = z.concelho ? townOf(z.concelho) : d ? d.towns.find((t) => t.name === d.name) ?? d.towns[0] : z;
    return own && isPoint(own) ? own : null;
  };
  const beside = (found, middle, name, sort) => {
    const list = found.map((l) => { const p = pointOf(l, taxonomy); return p ? { ...l, distance: distanceKm(middle, p), from: name } : l; });
    return sort ? list.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity)) : list;
  };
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
  const map = boundsFromText(filters.zona), ways = [];
  for (const dropped of wordSets) for (const open of filters.aberto ? [0, 1] : [0]) for (const area of [0, ...(town ? [2] : []), ...(zone ? [4.5] : [])]) for (const mode of filters.modo || asked.modo ? [0, 3] : [0]) for (const service of filters.cat && !subject ? [0, 6] : [0]) for (const wide of map ? [0, 1.5] : [0]) {
    ways.push({ dropped, open, area, mode, service, wide, cost: open + area + mode + service + wide + dropped.reduce((n, w) => n + wordCost(w), 0) });
  }
  for (const { dropped, open, area, mode, service, wide } of ways.sort((a, b) => a.cost - b.cost)) {
    const kept = known.filter((w) => !dropped.includes(w)).sort((a, b) => a.i - b.i).map((w) => w.text);
    const places = area === 4.5 ? [] : asked.places.map((p) => (area ? districts.get(p.distrito) : p)).map((p) => (p.common ? inZone(p) : p.name)); // Só com “em” é que Paredes continua a ser um sítio.
    const q = [...kept, ...places, ...(asked.modo && !mode ? [modeQuery(asked.modo)] : [])].join(' ');
    const f = { ...filters, q, cat: service ? '' : cat, ...(area && { concelho: '' }), ...(area === 4.5 && { distrito: '' }), ...(mode && { modo: '' }), ...(open && { aberto: '', ordem: 'abre' }), ...(wide && { zona: '' }) };
    const found = run(f);
    if (!found.length) continue;
    const from = wide && !filters.ordem && !open && centreOf(map), away = (l) => { const p = pointOf(l, taxonomy); return p ? distanceKm(from, p) : Infinity; };
    const target = townOf(filters.concelho) ?? districts.get(filters.distrito) ?? (asked.places.length === 1 ? asked.places[0] : null), middle = area && target && !(filters.perto && options.origin) && middleOf(target);
    const items = from ? found.map((l) => [away(l), l]).sort((a, b) => a[0] - b[0]).map(([, l]) => l) : middle ? beside(found, middle, ofZone(target), !filters.ordem && !open) : found;
    const lost = words.filter((w) => !kept.includes(w.text)).map((w) => w.text);
    const zones = [townOf(filters.concelho) ?? districts.get(filters.distrito), ...asked.places].filter(Boolean).map(inZone);
    const ignored = [
      lost.length && { kind: subject ? 'assunto' : 'palavras', text: quoted(lost) },
      open && { kind: 'aberto', text: '“Aberto agora”' },
      wide && { kind: 'mapa', text: 'a zona do mapa' },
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

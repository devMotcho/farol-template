import { config } from '../config.js';
import { exampleAnswer, exampleResponse } from './chat-example.js';
import { readReply } from './chat-stream.js';
import { data, loadData } from './data.js';
import { to } from '../routes.js';
import { normalize, parseQuery, relatedCategory, searchListings, toQuery } from './search.js';
// Palavras que pedem ajuda sobre o site. Só contam como pesquisa quando não há mais nada no pedido.
const HELP = {
  apoio: /^(apoio|ajuda|humano|reclama.*)$/,
  tema: /^(tema|temas|cor|cores|escuro|aparencia)$/,
  guardados: /^(guardad.*|favorit.*)$/,
  preco: /^(preco.*|cust.*|valor.*|quanto)$/,
};
const helpOf = (word) => Object.keys(HELP).find((k) => HELP[k].test(normalize(word)));
const quote = (words) => `“${words.join(' ')}”`;
/** Motor local, com a mesma procura da página Pesquisar. Devolve sempre { text, actions: [{ label, href }] }. */
export function localReply(message, taxonomy, listings = data.listings) {
  const support = { label: 'Falar com o apoio', href: to.support() };
  const team = { text: 'A equipa de apoio pode ajudar. Descreva a situação no formulário.', actions: [support] };
  if (/\b(humano|reclama\w*|apoio ao cliente|equipa de apoio|falar com (uma pessoa|alguem|o apoio))\b/.test(normalize(message))) return team;

  const { words: all, places, modo } = parseQuery(message, taxonomy);
  const search = (words, { zones = places, mode = modo, cat = '' } = {}) => {
    // Com várias zonas não há um filtro único: os nomes seguem no texto da pesquisa.
    const [zone] = zones.length === 1 ? zones : [];
    const f = { q: [...words, ...(zone ? [] : zones.map((z) => z.name))].join(' '), cat, distrito: zone?.distrito, concelho: zone?.concelho, modo: mode };
    return { count: searchListings(listings, f, taxonomy).length, href: to.search(toQuery(f)) };
  };
  const known = (w) => search([w], { zones: [], mode: '' }).count > 0 || relatedCategory([w], taxonomy);
  // "apoio escolar" fica inteiro se der resultados; em "quanto custa um pintor" só interessa o pintor.
  const words = search(all).count ? all : all.filter((w) => !helpOf(w));
  const asked = words.filter(known);
  const help = all.map(helpOf).find(Boolean);
  const topic = all.every((w) => helpOf(w) || !known(w)) && help;
  if (topic === 'apoio') return team;
  if (topic === 'tema') return { text: 'Pode mudar as cores, o modo claro ou escuro e o tamanho do texto no botão de aparência, no topo da página.', actions: [] };
  if (topic === 'guardados') return { text: 'Os serviços que guardou estão todos na mesma lista, neste dispositivo.', actions: [{ label: 'Ver guardados', href: to.saved() }] };
  if (topic === 'preco') return { text: 'Cada serviço mostra um preço “desde”. O valor final é confirmado pelo prestador.', actions: [] };
  if (!asked.length && !places.length && !modo) return { text: 'Não percebi o que procura. Diga-me um serviço e uma zona, por exemplo “canalizador em Lisboa”.', actions: [support] };

  const where = places.length ? ` ${places.map((p) => `${p.prep || 'em'} ${p.name}`).join(' e ')}` : '';
  const how = { online: ', online', domicilio: ', ao domicílio', presencial: ', nas instalações' }[modo] ?? '';
  const people = (n) => `${n} ${n === 1 ? 'prestador' : 'prestadores'}`;
  const about = (list) => `${list.length ? ` para ${quote(list)}` : ''}${where}${how}`;
  const exact = search(words);
  if (exact.count) return { text: `Encontrei ${people(exact.count)}${about(words)}.`, actions: [{ label: 'Ver resultados', href: exact.href }] };
  const unknown = words.filter((w) => !known(w)), rest = search(asked);
  if (asked.length && unknown.length && rest.count) return { text: `Não encontrei ${quote(unknown)}. Sem isso, há ${people(rest.count)}${about(asked)}.`, actions: [{ label: 'Ver resultados', href: rest.href }] };

  // Nada corresponde: diz isso primeiro e só depois propõe alternativas, com o nome do que abrem.
  const cat = relatedCategory(asked, taxonomy);
  const options = [
    asked.length && where && [`Ver ${quote(asked)} em todas as zonas`, search(asked, { zones: [] })],
    asked.length && how && [`Ver ${quote(asked)} com qualquer atendimento`, search(asked, { mode: '' })],
    ...(asked.length > 1 ? asked.map((w) => [`Ver só ${quote([w])}`, search([w])]) : []),
    cat && [`Ver ${cat.name}${where}`, search([], { cat: cat.id })],
    !asked.length && where && [`Ver todos os serviços${where}`, search([])],
  ].filter((o) => o && o[1].count).slice(0, 3).map(([label, { href }]) => ({ label, href }));
  return { text: `Não encontrei ${words.length ? quote(words) : 'prestadores'}${where}${how}.${options.length ? ' Pode ver outras opções.' : ''}`, actions: options.length ? options : [support] };
}
const post = (endpoint, body, signal) => fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
/** Resposta da conversa, aos poucos. Sem servidor, um exemplo feito no dispositivo segue exatamente o mesmo caminho. */
export function streamReply(message, { history = [], attempt = 0, signal } = {}) {
  const { endpoint } = config.assistant;
  return readReply(async (stop) => {
    if (endpoint) return post(endpoint, { message, history }, stop);
    await loadData();
    return exampleResponse(exampleAnswer(message, localReply(message, data.taxonomy), { ...data, attempt }), { signal: stop });
  }, { signal });
}

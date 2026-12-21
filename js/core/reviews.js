// As avaliações e as perguntas deste site: junta os dados, o que se escreveu no dispositivo e, se houver, o servidor.
import { config } from '../config.js';
import { data } from './data.js';
import { createRemote } from './reviews-remote.js';
import { createThread, normalizeEntries, summarize, summaryOf, trustScore } from './reviews-session.js';
import { store } from './store.js';
const key = (kind, id) => `${id}:${kind}`;
const itemsOf = (kind, id) => { const list = config.reviews.endpoint ? [] : data.reviews[id]?.[kind]; return Array.isArray(list) ? list : []; };
const savedFor = (name) => ({
  read: () => store.thread(name), write: (v) => store.saveThread(name, v), watch: (fn) => store.on('threads', fn),
  draft: (k) => store.threadDraft(`${name}:${k}`), saveDraft: (k, v) => store.saveThreadDraft(`${name}:${k}`, v),
});
/** kind: reviews (com nota, uma por pessoa) ou questions. */
export function threadOf(kind, id) {
  const { endpoint } = config.reviews, rated = kind === 'reviews';
  const thread = createThread({ items: itemsOf(kind, id), saved: savedFor(key(kind, id)), remote: endpoint ? createRemote({ endpoint, service: id, kind }) : null, rated });
  if (endpoint) thread.load();
  return thread;
}
/** Há conteúdo de exemplo nesta ficha: é preciso dizê-lo. */
export const hasExamples = (id) => ['reviews', 'questions'].some((kind) => itemsOf(kind, id).length > 0);
/** { count, average, levels } de um prestador, para cartões e comparação. */
export function ratingOf(id) {
  if (config.reviews.endpoint) {
    const levels = data.reviews[id];
    return summaryOf(Array.isArray(levels) && levels.length === 5 && levels.every((n) => Number.isInteger(n) && n >= 0) ? levels : [0, 0, 0, 0, 0]);
  }
  const { own } = store.thread(key('reviews', id));
  return summarize(normalizeEntries([...itemsOf('reviews', id), ...(Array.isArray(own) ? own : [])], { rated: true }));
}
/** Devolve a função que dá a pontuação de cada prestador, para “Melhor avaliados”. */
export function rankings() {
  const all = new Map(data.listings.map((l) => [l.id, ratingOf(l.id).levels]));
  const total = summaryOf([0, 1, 2, 3, 4].map((i) => [...all.values()].reduce((sum, levels) => sum + levels[i], 0)));
  return (l) => trustScore(all.get(l.id), total.average ?? 0);
}
/** Nome com que a pessoa assinou da última vez, neste dispositivo. Evita escrevê-lo outra vez. */
export const signedAs = () => Object.values(store.threads()).flatMap((t) => (Array.isArray(t?.own) ? t.own : [])).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]?.name ?? '';

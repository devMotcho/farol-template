// Liga uma lista a um servidor. Os formatos estão em docs/AVALIACOES.md.
import { RemoteError } from './reviews-session.js';
export const LIMIT = 15000; // Sem resposta ao fim deste tempo, conta como falha.
/** Junta um caminho e parâmetros a um endereço, que já pode ter os seus. */
export function addressOf(endpoint, id = '', params = {}) {
  const [path, query = ''] = String(endpoint).split('?'), all = new URLSearchParams(query);
  for (const [k, v] of Object.entries(params)) all.set(k, v);
  const text = all.toString();
  return `${path.replace(/\/$/, '')}${id && `/${encodeURIComponent(id)}`}${text && `?${text}`}`;
}
/** Um pedido JSON com prazo. Lança RemoteError: rede, tempo ou servidor. */
export async function request(url, { method = 'GET', body, limit = LIMIT } = {}) {
  const signal = AbortSignal.timeout(limit);
  try {
    const res = await fetch(url, { method, signal, ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
    if (!res.ok) throw new RemoteError('servidor');
    const answer = await res.text();
    try { return answer ? JSON.parse(answer) : {}; } catch { if (method === 'GET' || method === 'POST') throw new RemoteError('servidor'); return {}; }
  } catch (e) {
    if (e instanceof RemoteError) throw e;
    throw new RemoteError(signal.aborted ? 'tempo' : 'rede');
  }
}
/** kind: reviews ou questions · service: id do prestador. */
export function createRemote({ endpoint, service, kind, limit }) {
  const one = (id) => addressOf(endpoint, id), change = (id, body) => request(one(id), { method: 'PATCH', body, limit });
  return {
    async load() {
      const { items } = await request(addressOf(endpoint, '', { service, kind }), { limit });
      if (!Array.isArray(items)) throw new RemoteError('servidor');
      return items;
    },
    add: ({ rating, parent, ...values }) => request(addressOf(endpoint), { method: 'POST', body: { service, kind, ...values, ...(parent && { parent }), ...(rating && { rating }) }, limit }),
    edit: (id, { rating, ...values }) => change(id, { ...values, ...(rating && { rating }) }),
    remove: (id) => request(one(id), { method: 'DELETE', limit }),
    restore: (id) => change(id, { deleted: false }),
    mark: (id, marked) => change(id, { marked }),
    report: (id) => change(id, { reported: true }),
  };
}

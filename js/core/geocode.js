// Nome de um sítio → coordenadas, e o inverso. Sem DOM. Os nomes vêm de data/mapa/localidades.json, que só se carrega quando é preciso.
import { distanceKm, shapeAt, shapeNear } from './geo.js';
export const plain = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const KINDS = ['concelho', 'distrito', 'freguesia']; // Com o mesmo nome, por esta ordem.
/** Uma letra a mais, a menos, trocada ou fora de ordem. */
function oneSlip(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return a === b;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
/**
 * places: { concelhos: [[id, nome, distrito, lat, lng]], freguesias: [[nome, id do concelho, lat, lng]] }.
 * Um resultado é { kind, name, label, town?, district, lat, lng, approx: true }. label distingue nomes repetidos. town é o id do concelho.
 */
export function createGeocoder({ concelhos = [], freguesias = [] }) {
  const towns = new Map(concelhos.map(([id, name, district, lat, lng]) => [id, { id, name, district, lat, lng }]));
  const all = [];
  for (const t of towns.values()) all.push({ kind: 'concelho', name: t.name, town: t.id, district: t.district, lat: t.lat, lng: t.lng });
  for (const district of new Set(concelhos.map((c) => c[2]))) {
    const own = [...towns.values()].filter((t) => t.district === district), seat = own.find((t) => t.name === district);
    all.push({ kind: 'distrito', name: district, district, lat: seat?.lat ?? own.reduce((n, t) => n + t.lat, 0) / own.length, lng: seat?.lng ?? own.reduce((n, t) => n + t.lng, 0) / own.length });
  }
  for (const [name, town, lat, lng] of freguesias) if (towns.has(town)) all.push({ kind: 'freguesia', name, town, district: towns.get(town).district, lat, lng });
  // “Aveleda e Rio de Onor” também se encontra por cada um dos nomes.
  const index = new Map();
  for (const p of all) {
    const parts = p.kind === 'freguesia' ? p.name.split(/, | e /) : [];
    for (const key of new Set([p.name, ...(parts.length > 1 ? parts : []), ...(p.kind === 'distrito' ? [p.name.replace(/^Ilha (de |da |das |do )?/, '')] : [])].map(plain))) index.has(key) ? index.get(key).push(p) : index.set(key, [p]);
  }
  const where = (p) => (p.kind === 'freguesia' ? towns.get(p.town).name : p.kind === 'concelho' ? p.district : '');
  const present = (list) => {
    const seen = new Set();
    return list.map((p) => {
      const others = list.filter((o) => o.kind === p.kind && plain(o.name) === plain(p.name)), near = where(p);
      // O mesmo nome no mesmo concelho não existe; em concelhos com o mesmo nome, junta-se o distrito.
      const twins = p.kind === 'freguesia' && others.some((o) => o !== p && where(o) === near);
      const label = p.kind === 'distrito' && !p.name.startsWith('Ilha') ? `Distrito de ${p.name}` : [p.name, (p.kind === 'freguesia' || (others.length > 1 && near !== p.name)) && near, twins && p.district].filter(Boolean).join(', ');
      return { ...p, label, approx: true };
    }).filter((p) => !seen.has(p.label) && seen.add(p.label));
  };
  const rank = (a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.name.localeCompare(b.name, 'pt');
  return {
    /** Sítios com este nome, dos mais certos para os menos. “Lagoa, Faro” escolhe entre os que se chamam Lagoa. */
    search(text, { max = 5 } = {}) {
      const [first, ...rest] = String(text ?? '').split(','), name = plain(first), hint = plain(rest.join(' '));
      if (name.length < 2) return [];
      const narrow = (list) => { const some = hint ? list.filter((p) => plain(`${where(p)} ${p.district}`).includes(hint)) : []; return some.length ? some : list; };
      let found = index.get(plain(text)) ?? index.get(name);
      if (!found) found = [...index].filter(([k]) => name.length > 2 && k.startsWith(name)).flatMap(([, v]) => v);
      // Um engano só se corrige quando a palavra é comprida e aponta para um único nome.
      if (!found.length && name.length >= 6) {
        const near = [...index].filter(([k]) => k[0] === name[0] && oneSlip(k, name));
        if (near.length === 1) found = near[0][1];
      }
      return present(narrow([...new Set(found)].sort(rank)).slice(0, max));
    },
    /** Só o nome completo, sem aproximar. */
    exact: (text) => present([...(index.get(plain(text)) ?? [])].sort(rank)),
    /** O concelho de umas coordenadas. Com as formas é certo, ou o mais próximo até 1 km; sem elas, é o da localidade mais próxima, e di-lo. */
    reverse(point, shapes) {
      const shape = shapes && shapeNear(shapes, point);
      if (shapes && !shape) return null;
      const t = shape ? towns.get(shape.id) : [...towns.values()].reduce((best, x) => (!best || distanceKm(point, x) < distanceKm(point, best) ? x : best), null);
      return t && { kind: 'concelho', name: t.name, label: t.name, town: t.id, district: t.district, lat: t.lat, lng: t.lng, approx: !shape || shape !== shapeAt(shapes, point) };
    },
  };
}
/**
 * Morada exata, num servidor seu. Pedido: POST { q }. Resposta: { results: [{ name, lat, lng, exact }] }.
 * Vai no corpo e não no endereço, porque uma morada é um dado pessoal. Sem endpoint, ou se falhar, devolve [].
 */
export async function geocodeAddress(text, { endpoint, limit = 5000, get = fetch } = {}) {
  if (!endpoint || !String(text ?? '').trim()) return [];
  try {
    const res = await get(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: String(text).trim() }), signal: AbortSignal.timeout(limit) });
    const { results } = res.ok ? await res.json() : {};
    return (Array.isArray(results) ? results : []).filter((r) => r?.name && Number.isFinite(r.lat) && Number.isFinite(r.lng)).map((r) => ({ kind: 'morada', name: String(r.name), label: String(r.name), lat: r.lat, lng: r.lng, approx: r.exact !== true }));
  } catch { return []; }
}

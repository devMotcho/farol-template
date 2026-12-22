// O mapa pesa: não vai na instalação de todos, guarda-se na primeira utilização e depois serve sem rede.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const HEAVY = ['concelhos', 'localidades', 'vizinhos'].map((n) => `/app/data/mapa/${n}.json`);
/** Corre sw.js com uma rede e uma cache de imitação. */
function worker(hostname) {
  const on = {}, store = new Map(), net = { off: false, ok: true, calls: [] }, base = `https://${hostname}/app/`, path = (r) => new URL(r.url ?? r, base).pathname;
  const reply = () => ({ ok: net.ok, clone: reply });
  const fetch = async (r) => { net.calls.push(path(r)); if (net.off) throw new Error('sem rede'); return reply(); };
  const cache = { match: async (r) => store.get(path(r)), put: async (r, res) => { store.set(path(r), res); }, addAll: async (l) => { for (const r of l) store.set(path(r), await fetch(r)); } };
  const self = { location: new URL('sw.js', base), addEventListener: (type, f) => { on[type] = f; } };
  vm.runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), { self, location: self.location, URL, Response, fetch, caches: { open: async () => cache }, Request: class { constructor(url) { this.url = new URL(url, base).href; } } });
  const run = (type, e = {}) => { let work; on[type]({ ...e, waitUntil: (p) => { work = p; }, respondWith: (p) => { work = p; } }); return work; };
  return { store, net, install: () => run('install'), get: (p) => run('fetch', { request: { url: `https://${hostname}${p}`, method: 'GET', mode: 'cors' } }) };
}
for (const host of ['exemplo.pt', 'localhost']) test(`${host}: o mapa guarda-se só quando se usa`, async () => {
  const w = worker(host);
  await w.install();
  assert.deepEqual(HEAVY.filter((f) => w.store.has(f)), []);
  assert.ok(w.store.has('/app/data/taxonomy.json') && w.store.has('/app/components/map/map.js'));
  w.net.ok = false;
  await w.get(HEAVY[0]);
  assert.equal(w.store.has(HEAVY[0]), false, 'uma resposta com erro não se guarda');
  w.net.ok = true;
  for (const f of HEAVY) assert.ok((await w.get(f)).ok);
  w.net.off = true;
  for (const f of HEAVY) assert.ok((await w.get(f)).ok, f);
});

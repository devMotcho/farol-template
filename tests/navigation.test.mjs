import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as page from '../components/page-transition/page-transition.js';
import { LOST, ORDER, PAGES, readRoute, to } from '../js/routes.js';
const nav = { ...page, transitionKind: (o) => page.transitionKind({ order: ORDER, ...o }), trackHistory: () => page.trackHistory({ order: ORDER, home: to.home() }) };
const tick = () => new Promise((ok) => setTimeout(ok));

/** Navegador mínimo: histórico, scroll e armazenamento da sessão. */
function browser({ entries = [{ state: null, hash: '#/' }], at = 0, session = {}, broken = false } = {}) {
  const listeners = {};
  const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  const b = { entries, at, session, fire: (type, e = {}) => (listeners[type] ?? []).forEach((f) => f(e)) };
  set('addEventListener', (type, f) => (listeners[type] ??= []).push(f));
  set('document', { visibilityState: 'visible', addEventListener() {} });
  set('location', { get hash() { return b.entries[b.at].hash; } });
  set('scrollY', 0);
  set('history', {
    get state() { return b.entries[b.at].state; },
    replaceState(state, _, url) { b.entries[b.at] = { state: structuredClone(state), hash: url ?? b.entries[b.at].hash }; },
  });
  const refuse = () => { throw new Error('bloqueado'); };
  set('sessionStorage', { getItem: broken ? refuse : (k) => session[k] ?? null, setItem: broken ? refuse : (k, v) => { session[k] = v; } });
  b.push = (hash) => { b.entries.splice(b.at + 1, Infinity, { state: null, hash }); b.at += 1; };
  return b;
}

test('o endereço é lido sem rebentar', () => {
  const read = readRoute;
  assert.deepEqual(read(''), { name: '', id: '', query: '' });
  assert.deepEqual(read('#/pesquisar?q=a?b'), { name: 'pesquisar', id: '', query: 'q=a?b' });
  assert.deepEqual(read('#/servico/caf%C3%A9'), { name: 'servico', id: 'café', query: '' });
  for (const bad of ['#/servico/%', '#/xpto', '#/constructor']) assert.equal(read(bad).name, LOST, bad);
});

test('pedir contacto tem endereço próprio, fica em Pesquisar e o endereço antigo continua a servir', () => {
  for (const hash of ['#/contacto?servico=s01', '#/apoio?servico=s01']) assert.deepEqual(readRoute(hash), { name: 'contacto', id: '', query: 'servico=s01' }, hash);
  assert.equal(readRoute('#/apoio').name, 'apoio');
  assert.equal(PAGES.find((p) => p.name === 'contacto').under, 'pesquisar');
  assert.equal(to.contact('a b'), '#/contacto?servico=a%20b');
});

test('pedir contacto a partir da ficha avança', () => {
  assert.equal(nav.transitionKind({ from: 'servico', to: 'contacto' }), 'entrar');
  assert.equal(nav.transitionKind({ from: 'servico', to: 'pesquisar' }), 'sair');
  assert.equal(nav.transitionKind({ from: 'pesquisar', to: LOST }), 'entrar');
});

test('a sidebar anima mesmo dentro de Pesquisar', () => {
  assert.equal(nav.transitionKind({ from: 'pesquisar', to: 'pesquisar', menu: true }), 'menu');
  assert.equal(nav.transitionKind({ from: 'pesquisar', to: 'pesquisar' }), '');
});

test('voltar é o inverso de como se entrou', () => {
  const back = (entered) => nav.transitionKind({ from: 'apoio', to: '', back: true, entered });
  assert.deepEqual(['direita', 'esquerda', 'entrar', 'sair', 'menu', ''].map(back), ['esquerda', 'direita', 'sair', 'entrar', 'menu-volta', '']);
  const css = readFileSync(new URL('../components/page-transition/page-transition.css', import.meta.url), 'utf8');
  for (const kind of ['direita', 'esquerda', 'entrar', 'sair', 'menu', 'menu-volta']) for (const side of ['old', 'new']) assert.ok(css.includes(`[data-passagem=${kind}]::view-transition-${side}(root)`), `${kind}: ${side}`);
});

test('o histórico guarda o movimento: voltar inverte, avançar repete', () => {
  const b = browser(), track = nav.trackHistory();
  track.drawn();
  b.push('#/pesquisar?cat=casa');
  assert.equal(track.visit({ from: '', to: 'pesquisar', menu: true }).kind, 'menu');
  track.drawn();
  b.push('#/servico/a');
  assert.equal(track.visit({ from: 'pesquisar', to: 'servico' }).kind, 'entrar');
  track.drawn();
  b.push('#/contacto?servico=a');
  assert.equal(track.visit({ from: 'servico', to: 'contacto' }).kind, 'entrar');
  const go = (at, from, to) => { b.at = at; const { kind } = track.visit({ from, to }); track.drawn(); return kind; };
  assert.equal(go(2, 'contacto', 'servico'), 'sair');
  assert.equal(go(1, 'servico', 'pesquisar'), 'sair');
  assert.equal(go(0, 'pesquisar', ''), 'menu-volta');
  assert.equal(go(1, '', 'pesquisar'), 'menu');
});

test('o scroll sobrevive a recarregar', () => {
  const b = browser(), track = nav.trackHistory();
  track.drawn();
  globalThis.scrollY = 700;
  b.push('#/pesquisar');
  assert.equal(track.visit({ from: '', to: 'pesquisar' }).top, 0);
  track.drawn();
  globalThis.scrollY = 300;
  b.fire('pagehide');
  const again = browser(b), after = nav.trackHistory();
  assert.equal(after.start.top, 300);
  after.drawn();
  again.at = 0;
  assert.equal(after.visit({ from: 'pesquisar', to: '' }).top, 700);
});

test('uma página que não chegou a aparecer não recebe o scroll da anterior', () => {
  const b = browser(), track = nav.trackHistory();
  track.drawn();
  globalThis.scrollY = 700;
  b.push('#/pesquisar');
  track.visit({ from: '', to: 'pesquisar' }); // Voltou antes de a página mudar.
  b.at = 0;
  assert.equal(track.visit({ from: 'pesquisar', to: '' }).top, 700);
  track.drawn();
  b.at = 1;
  assert.equal(track.visit({ from: '', to: 'pesquisar' }).top, 0);
});

test('sem armazenamento ou com dados estragados, continua a funcionar', () => {
  browser({ broken: true });
  assert.equal(nav.trackHistory().start.top, 0);
  const b = browser();
  const track = nav.trackHistory();
  track.drawn();
  b.fire('pagehide');
  for (const key of Object.keys(b.session)) for (const bad of ['{', 'null', '{"0":"x"}']) {
    browser({ session: { [key]: bad } });
    assert.equal(nav.trackHistory().start.top, 0);
  }
});

test('remember junta ao estado sem perder a página', () => {
  browser();
  nav.trackHistory();
  nav.remember({ limite: 24, pagina: 99 });
  nav.remember({ outro: 1 });
  const { pagina, limite, outro } = nav.recall();
  assert.deepEqual({ pagina, limite, outro }, { pagina: 0, limite: 24, outro: 1 });
  browser();
  assert.deepEqual(nav.recall(), {});
});

test('só o último pedido desenha', () => {
  const ask = nav.lastWins();
  const first = ask(), second = ask();
  assert.equal(first(), false);
  assert.equal(second(), true);
});

test('uma falha ao desenhar não deixa a passagem presa', async () => {
  const root = { dataset: {}, toggleAttribute() {}, removeAttribute() {} };
  browser();
  globalThis.matchMedia = () => ({ matches: false });
  Object.assign(document, { documentElement: root, querySelector: () => null, startViewTransition(update) {
    const updateCallbackDone = Promise.resolve().then(update);
    return { updateCallbackDone, ready: updateCallbackDone.then(() => {}), finished: updateCallbackDone.then(() => {}), skipTransition() {} };
  } });
  const lost = [];
  const note = (e) => lost.push(e);
  process.on('unhandledRejection', note);
  await assert.rejects(nav.changePage('direita', () => { throw new Error('vista'); }), /vista/);
  await tick();
  await tick();
  process.off('unhandledRejection', note);
  assert.equal(root.dataset.passagem, undefined);
  assert.deepEqual(lost, []);
});

test('só um clique simples conta', () => {
  assert.equal(nav.plainClick({ button: 0 }), true);
  for (const e of [{ button: 1 }, { button: 0, metaKey: true }, { button: 0, ctrlKey: true }, { button: 0, shiftKey: true }, { button: 0, altKey: true }, { button: 0, defaultPrevented: true }]) assert.equal(nav.plainClick(e), false);
});

/** Executa sw.js com uma rede e uma cache de imitação. */
function worker(hostname, network) {
  const on = {}, stores = {}, calls = [];
  const path = (r) => new URL(r.url ?? r, `https://${hostname}/app/`).pathname;
  const open = async (name) => {
    const store = (stores[name] ??= new Map());
    return {
      match: async (r) => store.get(path(r)),
      put: async (r, res) => { store.set(path(r), res); },
      addAll: async (list) => { const all = await Promise.all(list.map(network)); list.forEach((r, i) => store.set(path(r), all[i])); },
    };
  };
  const self = {
    location: new URL(`https://${hostname}/app/sw.js`), clients: { claim: async () => {} }, skipped: 0,
    skipWaiting() { self.skipped += 1; }, addEventListener: (type, f) => { on[type] = f; },
  };
  const caches = { open, keys: async () => Object.keys(stores), delete: async (k) => delete stores[k] };
  vm.runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), {
    self, location: self.location, caches, URL, AbortSignal, Response,
    Request: class { constructor(url) { this.url = new URL(url, self.location).href; } },
    fetch: async (r) => { calls.push(path(r)); return network(r); },
  });
  const run = async (type, e = {}) => { let work; on[type]({ ...e, waitUntil: (p) => { work = p; }, respondWith: (p) => { work = p; } }); return work; };
  const get = (url, mode = 'cors') => run('fetch', { request: { url: `https://${hostname}/app/${url}`, method: 'GET', mode } });
  return { self, run, get, stores, calls };
}
const reply = (text) => ({ ok: true, status: 200, text, clone: () => reply(text) });

test('publicado: os ficheiros vêm logo da versão guardada, mesmo com a rede presa', async () => {
  let stuck = false;
  const w = worker('exemplo.pt', () => stuck ? new Promise(() => {}) : Promise.resolve(reply('v1')));
  await w.run('install');
  stuck = true;
  for (const f of ['', 'index.html', 'js/app.js?v=2', 'data/faq.json']) {
    const res = await Promise.race([w.get(f, f ? 'cors' : 'navigate'), new Promise((ok) => setTimeout(ok, 200, 'preso'))]);
    assert.equal(res.text, 'v1', f);
  }
  assert.deepEqual(w.calls, []);
});

test('uma versão nova espera pelo pedido da pessoa', async () => {
  const w = worker('exemplo.pt', async () => reply('v2'));
  await w.run('install');
  assert.equal(w.self.skipped, 0);
  await w.run('message', { data: 'atualizar' });
  assert.equal(w.self.skipped, 1);
  w.stores['farol-v0'] = new Map();
  await w.run('activate');
  assert.equal(Object.keys(w.stores).length, 1);
});

test('em desenvolvimento local, a rede vem primeiro e a cópia serve sem rede', async () => {
  let text = 'antes', offline = false;
  const w = worker('localhost', async () => { if (offline) throw new Error('sem rede'); return reply(text); });
  await w.run('install');
  text = 'editado';
  assert.equal((await w.get('js/app.js')).text, 'editado');
  offline = true;
  assert.ok((await w.get('js/app.js')).text);
});

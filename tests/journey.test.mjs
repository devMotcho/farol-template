// Percurso: pesquisar, ficha, pedir contacto e comparar. Só lógica, sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { activeFilters, dropFilter, fromQuery, inZone, nearest, searchListings, similarTo } from '../js/core/search.js';
import { nextOpening, weekSummary } from '../js/core/hours.js';
import { later, stepsBack } from '../js/views/journey.js';
globalThis.HTMLElement ??= class {};
globalThis.customElements ??= { define() {} };
const { config } = await import('../js/config.js');
const { checkRequest } = await import('../components/support-form/support-form.js');
const { compare } = await import('../components/compare/compare.js');
const { compareData } = await import('../js/views/saved.js');
/** Dados fixos: a lógica não depende do que o negócio puser em data/. */
const load = (f) => JSON.parse(readFileSync(new URL(`./dados/${f}.json`, import.meta.url)));
const listings = load('listings'), tax = load('taxonomy');
/** Hora de Lisboa. Em dezembro coincide com UTC; 21 de dezembro de 2026 é segunda-feira. */
const at = (day, time) => new Date(`2026-12-${day}T${time}:00Z`);
const near = (query, now = at(21, '10:00')) => nearest(listings, fromQuery(query), tax, { now });
const names = (r) => r.items.map((l) => l.name);
const kinds = (r) => r.ignored.map((x) => x.kind);

test('só há aproximados quando não há resultados certos', () => {
  assert.equal(near('q=canalizador'), null);
  assert.equal(near(''), null);
});
test('aproximados ignoram a palavra que menos conta e dizem qual', () => {
  const r = near('q=festa de anos');
  assert.ok(names(r).includes('Fita e Festa'));
  assert.ok(!names(r).includes('Caderno Azul'));
  assert.deepEqual(r.ignored, [{ kind: 'palavras', text: '“anos”' }]);
  assert.ok(near('q=festa de anos em Braga').items.some((l) => l.name === 'Fita e Festa'));
  assert.deepEqual(near('q=canalizador barato em Lisboa').ignored, [{ kind: 'palavras', text: '“barato”' }]);
});
test('a pesquisa proposta dá exatamente os aproximados mostrados', () => {
  for (const q of ['q=festa de anos', 'q=canalizador em Braga', 'q=guitarra&cat=casa', 'cat=animais&distrito=faro', 'q=canalizador online', 'q=guitarra barata&distrito=lisboa', 'q=veterinário em Lisboa']) {
    const r = near(q);
    assert.ok(r.items.length, q);
    assert.deepEqual(searchListings(listings, r.filters, tax, { now: at(21, '10:00') }).map((l) => l.id).sort(), r.items.map((l) => l.id).sort(), q); // A ordem pode mudar: fora da zona, vêm primeiro os mais próximos.
  }
});
test('a causa de não haver resultados é a que se pode resolver', () => {
  const night = near('q=canalizador&aberto=1', at(21, '23:00'));
  assert.deepEqual(kinds(night), ['aberto']);
  assert.deepEqual(names(night).sort(), ['Cano Direito', 'Cano da Serra', 'Torneira Certa', 'Água Vai']);
  assert.deepEqual(kinds(near('q=canalizador em Braga')), ['zona']);
  assert.deepEqual(kinds(near('cat=animais&distrito=faro')), ['zona']);
  assert.deepEqual(kinds(near('cat=casa&distrito=lisboa&concelho=sintra')), ['concelho']);
  assert.deepEqual(kinds(near('q=canalizador&modo=online')), ['modo']);
  assert.deepEqual(kinds(near('q=guitarra&cat=casa')), ['cat']);
});
test('sem nada parecido, não inventa', () => {
  assert.deepEqual(near('q=xpto').items, []);
  assert.deepEqual(near('q=xpto em Lisboa').items, []);
});
test('um assunto que ninguém oferece leva à categoria e di-lo', () => {
  const r = near('q=veterinário');
  assert.deepEqual(kinds(r), ['assunto']);
  assert.ok(r.items.length && r.items.every((l) => l.category === 'animais'));
});
test('muitas palavras não bloqueiam a página', () => {
  const start = performance.now();
  near('q=canalizador pintor guitarra festa catering bicicleta mudanças tosquia barato rápido urgente&distrito=lisboa&concelho=sintra&modo=online&aberto=1');
  assert.ok(performance.now() - start < 400);
});
test('filtros ativos têm nome e retiram-se um a um', () => {
  const f = fromQuery('q=a&cat=casa&distrito=lisboa&concelho=sintra&modo=presencial&aberto=1&ordem=preco');
  assert.deepEqual(activeFilters(f, tax), [{ key: 'cat', label: 'Casa e reparações' }, { key: 'concelho', label: 'Sintra' }, { key: 'modo', label: 'Nas instalações' }, { key: 'aberto', label: 'Aberto agora' }]);
  assert.deepEqual(activeFilters(dropFilter(f, 'concelho'), tax)[1], { key: 'distrito', label: 'Lisboa' });
  assert.equal(dropFilter(f, 'distrito').concelho, '');
  assert.equal(f.concelho, 'sintra');
});
test('as zonas usam a preposição certa', () => {
  const zone = (id) => tax.districts.find((d) => d.id === id);
  assert.deepEqual(['porto', 'lisboa'].map((id) => inZone(zone(id))), ['no Porto', 'em Lisboa']);
});
test('semelhantes: a mesma especialidade e zona primeiro, nunca o próprio', () => {
  const me = listings.find((l) => l.name === 'Pedal Norte'), list = similarTo(me, listings);
  assert.equal(list.length, 3);
  assert.ok(list.every((l) => l.id !== me.id && l.category === me.category));
  assert.deepEqual(similarTo({ id: 'x', category: '' }, listings), []);
});

test('quem abre a seguir', () => {
  const l = (days, from, to) => ({ hours: { days, from, to } });
  assert.equal(nextOpening(l([1], 9, 18), at(21, '10:00')), 0);
  assert.equal(nextOpening(l([1], 9, 18), at(21, '08:00')), 60);
  assert.equal(nextOpening({}, at(21, '08:00')), Infinity);
  const order = searchListings(listings, fromQuery('cat=casa&ordem=abre'), tax, { now: at(21, '20:30') }).map((x) => nextOpening(x, at(21, '20:30')));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});
test('resumo do horário junta dias iguais', () => {
  assert.deepEqual(weekSummary({ hours: { days: [1, 2, 3, 4, 5, 6], from: 9, to: 20 } }), ['Segunda a sábado: 9h às 20h', 'Domingo: fechado']);
  assert.deepEqual(weekSummary({ hours: [{ days: [1, 3], from: '09:30', to: 13 }, { days: [1, 3], from: 14, to: 18 }] }), ['Segunda: 9h30 às 13h, 14h às 18h', 'Terça: fechado', 'Quarta: 9h30 às 13h, 14h às 18h', 'Quinta a domingo: fechado']);
  assert.deepEqual(weekSummary({ hours: { days: [0, 1, 2, 3, 4, 5, 6], from: 0, to: 24 } }), ['Todos os dias: 24 horas']);
  assert.deepEqual(weekSummary({}), []);
});

test('pedido: nome, mensagem e pelo menos um contacto', () => {
  const ok = { name: 'Ana', email: 'ana@exemplo.pt', phone: '', message: 'Olá' };
  assert.deepEqual(checkRequest(ok), {});
  assert.deepEqual(checkRequest({ ...ok, email: '', phone: '+351 912 345 678' }), {});
  assert.deepEqual(Object.keys(checkRequest({ ...ok, email: '' })), ['email']);
  assert.deepEqual(Object.keys(checkRequest({ ...ok, email: 'ana@' })), ['email']);
  assert.deepEqual(Object.keys(checkRequest({ ...ok, phone: '12' })), ['phone']);
  assert.deepEqual(Object.keys(checkRequest({ name: ' ', email: '', phone: '', message: '' })), ['name', 'email', 'message']);
});
test('a mensagem de partida fala do serviço', () => {
  assert.match(config.contact.message('Torneira Certa', 'Canalização'), /canalização/);
  assert.doesNotMatch(config.contact.message('X', ''), /undefined|  /);
});

test('comparação: tabela com cabeçalhos ligados, sem vencedores nem HTML alheio', () => {
  const html = compare(compareData([listings[0], { id: 'a"b', name: '<img>', modes: [], priceFrom: null }], at(21, '10:00')));
  assert.equal((html.match(/scope="col"/g) ?? []).length, 2);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, list] of html.matchAll(/<td headers="([^"]+)"/g)) for (const id of list.split(' ')) assert.ok(ids.has(id), id);
  assert.ok(html.includes('data-desvanecer="x"') && html.includes('Não indicado'));
  assert.doesNotMatch(html, /<img>|undefined|null|melhor|style=/i);
});

test('escrever não enche o histórico', async () => {
  let n = 0;
  const save = later(() => n++, 20);
  for (let i = 0; i < 50; i++) save();
  assert.equal(n, 0);
  await new Promise((ok) => setTimeout(ok, 40));
  assert.equal(n, 1);
  save(); save.now();
  await new Promise((ok) => setTimeout(ok, 40));
  assert.equal(n, 2);
  save.now();
  assert.equal(n, 2);
});
test('voltar aos resultados recua até à lista, ou nada se não veio de lá', () => {
  assert.equal(stepsBack({ pagina: 3, origem: { pagina: 2 } }), -1);
  assert.equal(stepsBack({ pagina: 5, origem: { pagina: 2 } }), -3);
  for (const s of [{ pagina: 3 }, {}, { pagina: 2, origem: { pagina: 2 } }]) assert.equal(stepsBack(s), 0);
});
test('dois dias seguidos dizem-se com “e”', () => assert.deepEqual(weekSummary({ hours: { days: [1, 2, 3, 4, 5], from: 8, to: 18 } }), ['Segunda a sexta: 8h às 18h', 'Sábado e domingo: fechado']));

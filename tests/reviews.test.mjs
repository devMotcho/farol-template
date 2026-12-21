// Avaliações e comentários: contas, ordem, o que é da própria pessoa, anular e falhas do servidor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { average, createThread, memoryThread, normalizeEntries, RemoteError, summarize, trustScore } from '../js/core/reviews-session.js';
import { exactDate, relativeDate } from '../js/core/dates.js';
import { rating, ratingInput, ratingText, WORDS } from '../components/rating/rating.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const base = [
  { id: 'a', name: 'Ana', text: 'Bom trabalho', rating: 5, at: '2026-10-01', useful: 2 },
  { id: 'b', name: 'Rui', text: 'Chegou tarde', rating: 3, at: '2026-11-01', useful: 7 },
  { id: 'b1', parent: 'b', name: 'Casa', text: 'Lamentamos', at: '2026-11-02', owner: true },
  { id: 'c', name: 'Eva', text: 'Excelente', rating: 5, at: '2026-09-01' },
];
const reviews = (more = {}) => createThread({ items: base, rated: true, ...more });
const ids = (list) => list.map((e) => e.id);
const wait = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));

test('só entra o que tem o formato certo, e as respostas ficam a um nível', () => {
  const list = normalizeEntries([...base,
    { id: 'a', name: 'Repetido', text: 'x', rating: 1 }, { id: 'd', name: 'Sem nota', text: 'x' }, { id: 'e', name: 'Nota má', text: 'x', rating: 9 }, { id: 'f', name: 'Meia', text: 'x', rating: 4.5 },
    { id: 'g', parent: 'nada', name: 'Órfã', text: 'x' }, { id: 'h', parent: 'b1', name: 'Neta', text: 'x' }, { id: 'i', name: 'Vazia', text: ' ' , rating: 4 }, null, { name: 'sem id', text: 'x', rating: 2 }], { rated: true });
  assert.deepEqual(ids(list), ['a', 'b', 'b1', 'c', 'h', 'i']);
  assert.equal(list.find((e) => e.id === 'h').parent, 'b');
  assert.deepEqual(normalizeEntries('nada'), []);
  assert.deepEqual(normalizeEntries([{ id: 'x', name: 'A', text: '' }]), [], 'um comentário precisa de texto');
});
test('a média sai só das avaliações, sem contar respostas', () => {
  const s = summarize(normalizeEntries(base, { rated: true }));
  assert.deepEqual(s, { count: 3, average: 4.3, levels: [0, 0, 1, 0, 2] });
  assert.equal(summarize([]).average, null);
});
test('a média arredondada nunca promete uma nota perfeita que não existe', () => {
  assert.equal(average([0, 0, 0, 1, 40]), 4.9);
  assert.equal(average([40, 1, 0, 0, 0]), 1.1);
  assert.equal(average([0, 0, 0, 0, 3]), 5);
});
test('regra 39: em melhor avaliados, um só 5 não passa à frente de muitos 4,8', () => {
  const one = trustScore([0, 0, 0, 0, 1], 4.2), many = trustScore([0, 0, 0, 4, 16], 4.2);
  assert.ok(many > one);
  assert.equal(trustScore([0, 0, 0, 0, 0], 4.2), 0);
  assert.ok(trustScore([0, 0, 0, 0, 30], 4.2) > trustScore([0, 0, 0, 0, 3], 4.2));
});
test('ordena por data ou por utilidade e filtra', () => {
  const t = reviews();
  assert.deepEqual(ids(t.list()), ['b', 'a', 'c']);
  assert.deepEqual(ids(t.list({ order: 'uteis' })), ['b', 'a', 'c']);
  assert.deepEqual(ids(t.list({ keep: (e) => e.rating === 5 })), ['a', 'c']);
  assert.deepEqual(ids(t.list()[0].replies), ['b1']);
});
test('regra 40: uma avaliação por pessoa; escrever outra vez muda a primeira', async () => {
  const saved = memoryThread(), t = reviews({ saved });
  const first = t.add({ name: ' Zé ', text: 'Razoável', rating: 3 });
  assert.ok((await first.done).ok);
  const second = t.add({ name: 'Zé', text: 'Afinal foi bom', rating: 4 });
  await second.done;
  assert.equal(second.id, first.id);
  assert.equal(t.summary.count, 4);
  assert.deepEqual([t.mine.name, t.mine.text, t.mine.rating, !!t.mine.edited], ['Zé', 'Afinal foi bom', 4, true]);
  assert.equal(reviews({ saved }).mine.text, 'Afinal foi bom', 'continua depois de recarregar');
  assert.equal(t.list()[0].id, first.id, 'a própria vem primeiro');
});
test('nas perguntas pode haver várias da mesma pessoa', async () => {
  const t = createThread({});
  await t.add({ name: 'A', text: 'Um?' }).done;
  await t.add({ name: 'A', text: 'Dois?' }).done;
  assert.equal(t.list().length, 2);
  assert.equal(t.count, 2);
});
test('não se publica vazio, sem nota, sem nome nem acima do limite', async () => {
  const t = reviews({ longest: 10 });
  for (const v of [{ name: 'A', text: 'x' }, { name: '', text: 'x', rating: 4 }, { name: 'A', text: 'x'.repeat(11), rating: 4 }]) assert.equal((await t.add(v).done).ok, false);
  assert.equal(t.summary.count, 3);
  assert.equal((await createThread({}).add({ name: 'A', text: '  ' }).done).ok, false);
});
test('apagar e anular repõem a avaliação, as respostas e a média', async () => {
  const t = reviews(), { id } = t.add({ name: 'A', text: 'x', rating: 1 });
  await t.add({ name: 'A', text: 'mais isto', parent: id }).done;
  const before = structuredClone(t.list()), sum = t.summary;
  await t.remove(id);
  assert.equal(t.summary.count, 3);
  assert.equal(t.mine, undefined);
  await t.restore(id);
  assert.deepEqual(t.list(), before);
  assert.deepEqual(t.summary, sum);
});
test('só se muda e apaga o que é da própria pessoa', async () => {
  const t = reviews();
  assert.equal((await t.edit('a', { text: 'mudado' })).ok, false);
  assert.equal((await t.remove('a')).ok, false);
  assert.equal(t.find('a').text, 'Bom trabalho');
});
test('útil conta uma vez por pessoa e pode retirar-se', async () => {
  const saved = memoryThread(), t = reviews({ saved });
  await t.mark('a');
  assert.deepEqual([t.find('a').useful, t.find('a').marked], [3, true]);
  assert.equal(reviews({ saved }).find('a').useful, 3);
  await t.mark('a');
  assert.deepEqual([t.find('a').useful, t.find('a').marked], [2, false]);
  const { id } = t.add({ name: 'A', text: 'x', rating: 4 });
  await t.mark(id);
  assert.equal(t.find(id).useful, 0, 'a própria não conta');
});
test('uma resposta a uma resposta fica na mesma conversa', async () => {
  const t = reviews(), { id } = t.add({ name: 'A', text: 'Obrigada', parent: 'b1' });
  assert.equal(t.find(id).parent, 'b');
  assert.equal(t.summary.count, 3);
});
test('o que está guardado não pode fingir ser do prestador nem estar confirmado', () => {
  const saved = memoryThread();
  saved.write({ own: [{ id: 'z', name: 'A', text: 'x', rating: 5, owner: true, verified: true }, 7], useful: 'mau' });
  const e = reviews({ saved }).find('z');
  assert.deepEqual([e.owner, e.verified, e.own], [false, false, true]);
});
test('dois separadores: uma mudança não apaga a do outro', async () => {
  const saved = memoryThread(), a = createThread({ saved }), b = createThread({ saved });
  await a.add({ name: 'A', text: 'primeira' }).done;
  await b.add({ name: 'A', text: 'segunda' }).done;
  assert.equal(createThread({ saved }).count, 2);
  let told = 0;
  a.subscribe(() => { told++; });
  await b.add({ name: 'A', text: 'terceira' }).done;
  assert.ok(told);
  assert.equal(a.count, 3);
});
test('sem espaço para guardar, continua até fechar a página', async () => {
  const t = createThread({ saved: { ...memoryThread(), write: () => { throw new Error('cheio'); } } });
  assert.ok((await t.add({ name: 'A', text: 'x' }).done).ok);
  assert.equal(t.count, 1);
  assert.equal(t.persisted, false);
});

/** Servidor a fingir: fail faz falhar o pedido seguinte. */
const fake = (items = base) => {
  const calls = [], f = { calls, fail: false, items };
  const run = (name) => async (...args) => { calls.push([name, ...args]); await wait(2); if (f.fail) throw new RemoteError('servidor'); return name === 'load' ? f.items : name === 'add' ? { id: 'srv1' } : {}; };
  return Object.assign(f, { remote: Object.fromEntries(['load', 'add', 'edit', 'remove', 'restore', 'mark', 'report'].map((n) => [n, run(n)])) });
};
test('com servidor: carrega, diz que falhou e tenta de novo', async () => {
  const f = fake(), t = reviews({ items: [], remote: f.remote });
  assert.equal(t.state, 'a-carregar');
  f.fail = true;
  await t.load();
  assert.equal(t.state, 'falhou');
  assert.ok(t.error);
  f.fail = false;
  await t.load();
  assert.deepEqual([t.state, t.count], ['pronto', 3]);
});
test('com servidor: aparece logo e, se falhar, sai e o texto fica no rascunho', async () => {
  const f = fake(), t = reviews({ items: [], remote: f.remote });
  await t.load();
  t.saveDraft('novo', { texto: 'Um texto', nome: 'A' });
  f.fail = true;
  const { id, done } = t.add({ name: 'A', text: 'Um texto', rating: 2 }, 'novo');
  assert.ok(t.find(id).sending);
  const result = await done;
  assert.equal(result.ok, false);
  assert.ok(result.error);
  assert.equal(t.find(id), undefined);
  assert.equal(t.draft('novo').texto, 'Um texto');
  f.fail = false;
  const again = t.add({ name: 'A', text: 'Um texto', rating: 2 }, 'novo');
  await again.done;
  const [one, two] = f.calls.filter(([n]) => n === 'add');
  assert.equal(one[1].key, two[1].key, 'a mesma chave, para o servidor não publicar duas vezes');
  assert.equal(t.draft('novo'), null);
  await t.edit(again.id, { name: 'A', text: 'Outro', rating: 3 });
  assert.equal(f.calls.at(-1)[1], 'srv1', 'usa o id do servidor');
});
test('com servidor: editar, apagar e útil voltam atrás se falharem', async () => {
  const f = fake([...base, { id: 'm', name: 'Eu', text: 'meu', rating: 2, own: true, at: '2026-12-01' }]), t = reviews({ items: [], remote: f.remote });
  await t.load();
  f.fail = true;
  const before = structuredClone(t.list());
  assert.equal((await t.edit('m', { name: 'Eu', text: 'novo', rating: 5 })).ok, false);
  assert.equal((await t.remove('m')).ok, false);
  assert.equal((await t.mark('a')).ok, false);
  assert.deepEqual(t.list(), before);
});
test('datas: relativas para ler, exatas para confirmar', () => {
  const now = new Date(2026, 11, 21, 12);
  assert.equal(relativeDate('2026-12-21', now), 'hoje');
  assert.equal(relativeDate('2026-12-20', now), 'ontem');
  assert.equal(relativeDate('2026-12-17', now), 'há 4 dias');
  assert.equal(relativeDate('2026-12-01', now), 'há 2 semanas');
  assert.equal(relativeDate('2026-09-10', now), 'há 3 meses');
  assert.equal(relativeDate('2025-12-20', now), 'há 1 ano');
  assert.equal(relativeDate('2027-05-01', now), 'hoje', 'um relógio errado não mostra o futuro');
  assert.equal(relativeDate('disparate', now), '');
  assert.equal(exactDate('2026-09-10'), '10 de setembro de 2026');
});
test('regra 37: a nota lê-se em texto, nunca só pela cor ou pela forma', () => {
  assert.equal(ratingText({ average: 4.6, count: 18 }), '4,6 de 5, 18 avaliações');
  assert.equal(ratingText({ average: 4, count: 1 }), '4,0 de 5, 1 avaliação');
  assert.match(rating({ average: 4.6, count: 18 }), /4,6 de 5, 18 avaliações/);
  assert.equal(rating({ average: null, count: 0 }), '');
  const input = ratingInput({ name: 'nota', label: 'Nota <b>', value: 3 });
  assert.equal(input.match(/type="radio"/g).length, 5);
  for (const w of WORDS) assert.ok(input.includes(w), w);
  assert.ok(!input.includes('<b>'));
});
test('regra 38: os dados de exemplo são válidos, variados e sem confirmações inventadas', () => {
  const all = JSON.parse(read('data/reviews.json')), listings = JSON.parse(read('data/listings.json')), known = listings.map((l) => l.id);
  const entries = Object.values(all).flatMap((x) => x.reviews ?? []), roots = entries.filter((e) => !e.parent);
  assert.ok(Object.keys(all).every((id) => known.includes(id)));
  assert.ok(Object.keys(all).length < known.length, 'algum prestador fica sem avaliações');
  for (const { reviews: r = [], questions: q = [] } of Object.values(all)) {
    assert.equal(normalizeEntries(r, { rated: true }).length, r.length);
    assert.equal(normalizeEntries(q).length, q.length);
  }
  for (const n of [1, 2, 3, 4, 5]) assert.ok(roots.some((e) => e.rating === n), `falta uma nota ${n}`);
  assert.ok(entries.some((e) => e.owner));
  assert.ok(!entries.some((e) => 'verified' in e));
});
test('os componentes novos não põem estilos no HTML', () => {
  for (const n of ['rating', 'comments', 'reviews']) assert.doesNotMatch(read(`components/${n}/${n}.js`), /style="|innerHTML = [^`'(]*\.text/);
});

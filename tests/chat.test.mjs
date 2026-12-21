// Regras de docs/CHAT.md que se conseguem confirmar sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ReplyError, readReply, sseParser } from '../js/core/chat-stream.js';
import { markdownParser, plainText, safeHref } from '../js/core/chat-markdown.js';
import { LAG, createWriter, paceRate } from '../components/chat/writer.js';
import { createSession, memoryStore } from '../js/core/chat-session.js';
import { exampleAnswer, exampleResponse } from '../js/core/chat-example.js';
import { localReply } from '../js/core/assistant-engine.js';
import { normalizeData } from '../js/core/data.js';
import { config } from '../js/config.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const site = normalizeData({ listings: load('listings'), taxonomy: load('taxonomy'), faq: load('faq'), partners: [] });
/** Sorteio repetível, para um erro se poder voltar a ver. */
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
/** Corta em pedaços de tamanho ao acaso. */
const cut = (value, random, max = 9) => { const parts = []; for (let i = 0; i < value.length;) { const n = 1 + Math.floor(random() * max); parts.push(value.slice(i, i + n)); i += n; } return parts; };
const body = (parts) => new ReadableStream({ start(c) { parts.forEach((p) => c.enqueue(p)); c.close(); } });
const stream = (parts, type = 'text/event-stream; charset=utf-8') => new Response(body(parts), { headers: { 'Content-Type': type } });
const silent = () => new Response(new ReadableStream({ start() {} }), { headers: { 'Content-Type': 'text/event-stream' } });
const collect = async (response, options) => { const all = []; for await (const part of readReply(async () => response, options)) all.push(part); return all; };
const tick = () => new Promise((ok) => setTimeout(ok));

/* Ligação */
test('SSE: qualquer corte dá os mesmos eventos', async () => {
  const source = ': olá\r\nevent: texto\r\ndata: {"text":"Ação à 1ª 🏠 "}\r\n\r\nevent: texto\ndata: {"text":\ndata: "duas linhas"}\n\n: vivo\n\nevent: acao\rdata: {"label":"Ver","href":"#/pesquisar"}\r\revent: sugestao\nid: 4\ndata: {"text":"E ao sábado?"}\n\nevent: fim\ndata: {}\n\n';
  const bytes = new TextEncoder().encode(source);
  const expected = [{ text: 'Ação à 1ª 🏠 ' }, { text: 'duas linhas' }, { action: { label: 'Ver', href: '#/pesquisar' } }, { suggestion: 'E ao sábado?' }];
  assert.deepEqual(await collect(stream([bytes])), expected);
  for (let seed = 1; seed <= 200; seed++) assert.deepEqual(await collect(stream(cut(bytes, dice(seed), seed % 2 ? 3 : 40))), expected, `corte ${seed}`);
});
test('SSE: um \\r\\n partido ao meio não cria um evento vazio', () => {
  const seen = [], p = sseParser((e) => seen.push(e));
  ['event: a\r', '\ndata: 1\r', '\n\r', '\n'].forEach((c) => p.push(c));
  assert.deepEqual(seen, [{ event: 'a', data: '1' }]);
});
test('ligação que cai, erro do servidor e dados estragados', async () => {
  const enc = (s) => new TextEncoder().encode(s);
  const kind = async (response, options) => { try { await collect(response, options); return 'fim'; } catch (e) { assert.ok(e instanceof ReplyError, String(e)); return e.kind; } };
  assert.equal(await kind(stream([enc('event: texto\ndata: {"text":"Olá"}\n\n')])), 'ligacao');
  assert.equal(await kind(stream([enc('event: erro\ndata: {"message":"Limite atingido."}\n\n')])), 'servidor');
  assert.equal(await kind(new Response('', { status: 500 })), 'servidor');
  assert.deepEqual(await collect(stream([enc('event: texto\ndata: {mau\n\nevent: texto\ndata: null\n\nevent: novidade\ndata: {}\n\nevent: fim\n\n')])), []);
  assert.equal(await kind(silent(), { idle: 20 }), 'tempo');
});
test('JSON simples continua a servir e só aceita ligações internas', async () => {
  const response = Response.json({ text: 'Encontrei opções.', actions: [{ label: 'Ver', href: '#/pesquisar' }, { label: 'Mau', href: 'javascript:alert(1)' }] });
  assert.deepEqual(await collect(response), [{ text: 'Encontrei opções.' }, { action: { label: 'Ver', href: '#/pesquisar' } }]);
});
test('parar interrompe logo, mesmo sem dados a chegar', async () => {
  const stop = new AbortController(), waiting = collect(silent(), { signal: stop.signal });
  setTimeout(() => stop.abort(), 5);
  await assert.rejects(waiting, { name: 'AbortError' });
});

/* Texto formatado */
const SAMPLE = '## Título **forte**\n\nUm *parágrafo* com `código`, [ligação](#/apoio) e 5 * 3.\nOutra linha\n\n- um\n- **dois**: texto\n  - dentro\n- três\n\n1. primeiro\n2. segundo\n\n> citação\n> continua\n\n| A | B |\n|---|:-:|\n| [x](https://a.pt) | 1 \\| 2 |\n| só |\n\n```js\nconst a = "**";\n```\n\n---\nFim\\* aqui.';
const parse = (parts) => { const p = markdownParser(); return [...parts.flatMap((x) => p.push(x)), ...p.end()]; };
const shape = (ops) => ops.map((o) => (o.open ? `<${o.open}${o.href ? ` ${o.href}` : ''}>` : o.close ? `</${o.close}>` : o.word ?? '')).join('');
test('Markdown: a estrutura sai certa', () => {
  assert.equal(shape(parse([SAMPLE])), '<h4>Título <strong>forte</strong></h4><p>Um <em>parágrafo</em> com <code>código</code>, <a #/apoio>ligação</a> e 5 * 3. <br>Outra linha </p>'
    + '<ul><li>um </li><li><strong>dois</strong>: texto <ul><li>dentro </li></ul></li><li>três </li></ul><ol><li>primeiro </li><li>segundo </li></ol><blockquote>citação <br>continua </blockquote>'
    + '<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td><a https://a.pt>x</a></td><td>1 | 2</td></tr><tr><td>só</td><td></td></tr></tbody></table><pre>const a = "**";\n</pre><hr><p>Fim* aqui.</p>');
});
test('Markdown: o que já saiu nunca muda, seja qual for o corte', () => {
  const whole = JSON.stringify(parse([SAMPLE]));
  for (let seed = 1; seed <= 300; seed++) assert.equal(JSON.stringify(parse(cut(SAMPLE, dice(seed), 1 + (seed % 12)))), whole, `corte ${seed}`);
});
test('Markdown a meio não mostra símbolos soltos', () => {
  for (let n = 1; n <= SAMPLE.length; n++) {
    const text = markdownParser().push(SAMPLE.slice(0, n)).map((o) => o.word ?? '').join('');
    assert.doesNotMatch(text.replace(/5 \*( 3\.)?/, '').replace('"**"', '').replace('1 | 2', '').replace('Fim*', ''), /[*#`|[\]>]|---|\d\. /, JSON.stringify(SAMPLE.slice(0, n)));
  }
  assert.equal(shape(parse(['Ainda **sem fim'])), '<p>Ainda <strong>sem fim</strong></p>');
});
test('ligações perigosas ficam só texto', () => {
  for (const href of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', 'http://a.pt', '//a.pt', '/x', 'https:a', 'https://', 'vbscript:x', '#x', '']) assert.equal(safeHref(href), '', href);
  assert.equal(safeHref('https://a.pt/b?c=1'), 'https://a.pt/b?c=1');
  assert.equal(shape(parse(['[Clique](javascript:alert`1`) ![foto](https://a.pt/x.png) [x] y'])), '<p>Clique foto [x] y</p>');
});
test('copiar dá texto limpo', () => {
  const text = plainText(SAMPLE);
  assert.match(text, /^Título forte\n\nUm parágrafo com código, ligação e 5 \* 3\.\nOutra linha\n\n- um\n- dois: texto\n {2}- dentro\n- três\n\n1\. primeiro\n2\. segundo/);
  assert.match(text, /A\tB\nx\t1 \| 2/);
});

/* Escrita no ecrã, com um documento mínimo */
class Fake {
  constructor(tag) { Object.assign(this, { tag, childNodes: [], dataset: {}, style: { setProperty() {} } }); }
  append(...nodes) { this.childNodes.push(...nodes); }
  get lastChild() { return this.childNodes.at(-1); }
  setAttribute() {}
  addEventListener() {}
  querySelectorAll() { return []; }
  set innerHTML(_) { throw new Error('nada entra como HTML'); }
  get text() { return this.data ?? this.childNodes.map((c) => c.text).join(''); }
}
const doc = { createElement: (t) => new Fake(t), createTextNode: (data) => Object.assign(new Fake('#text'), { nodeType: 3, data, appendData(x) { this.data += x; } }) };
const writer = (options) => { const root = new Fake('div'); return { root, w: createWriter(root, { doc, calm: () => false, ...options }) }; };
test('conteúdo hostil entra como texto', () => {
  const { root, w } = writer();
  w.load('<img src=x onerror=alert(1)> <script>x</script> [a](javascript:x)');
  w.end();
  w.flush();
  assert.equal(root.text, '<img src=x onerror=alert(1)> <script>x</script> a');
  assert.deepEqual(root.childNodes.map((n) => n.tag), ['p']);
});
test('regra 7: nenhuma palavra espera mais de 1 segundo, em qualquer ritmo', () => {
  assert.ok(LAG <= 1000);
  for (let seed = 1; seed <= 40; seed++) {
    const random = dice(seed), { root, w } = writer();
    const words = Array.from({ length: 400 }, (_, i) => `p${i} `), sent = [], shown = [];
    let now = 0, next = 0;
    while (shown.length < words.length && now < 200000) {
      if (sent.length < words.length && now >= next) {
        const n = 1 + Math.floor(random() ** 4 * 160); // Quase sempre pouco; às vezes, muito de uma vez.
        words.slice(sent.length, sent.length + n).forEach((x) => { sent.push(now); w.push(x, now); });
        next = now + random() * 500;
      }
      w.tick(now);
      const seen = root.text.split(' ').length - 1;
      while (shown.length < seen) shown.push(now);
      now += 16 + (random() < 0.05 ? 80 : 0); // Um fotograma, por vezes lento.
    }
    const worst = Math.max(...shown.map((t, i) => t - sent[i]));
    assert.ok(shown.length === words.length && worst <= 1000, `${seed}: ${worst} ms`);
  }
});
test('com muito em espera, acelera', () => {
  assert.ok(paceRate(Array(200).fill(0), 0) > paceRate([0, 0], 0) * 5);
});
test('uma palavra a meio não aparece, mas também não espera para sempre', () => {
  const { root, w } = writer();
  w.push('Olá Lis', 0); w.tick(0); w.tick(400);
  assert.equal(root.text, 'Olá ');
  w.tick(950); w.tick(966);
  assert.equal(root.text, 'Olá Lis');
  w.push('boa. ', 1000); w.tick(1016); w.tick(1100);
  assert.equal(root.text, 'Olá Lisboa. ');
});
test('regra 20: com movimento reduzido, entra uma frase inteira de cada vez', () => {
  const { root, w } = writer({ calm: () => true });
  w.push('Primeira frase completa. E a segunda ainda ', 0); w.tick(0);
  assert.equal(root.text, 'Primeira frase completa. ');
  assert.ok(root.childNodes[0].childNodes.every((n) => n.tag === '#text'));
});

/* Conversa */
/** Servidor de mentira: responde quando o teste manda. */
function fake() {
  const calls = [];
  async function* reply(message, options) {
    const call = { message, ...options, parts: [], wake: () => {} };
    calls.push(call);
    call.send = (part) => { call.parts.push(part); call.wake(); return tick(); };
    options.signal.addEventListener('abort', () => call.wake());
    for (;;) {
      if (options.signal.aborted) throw options.signal.reason;
      if (!call.parts.length) { await new Promise((ok) => { call.wake = ok; }); continue; }
      const part = call.parts.shift();
      if (part === 'fim') return;
      if (part instanceof Error) throw part;
      yield part;
    }
  }
  return { calls, reply };
}
const open = (saved = memoryStore()) => { const server = fake(); return { ...server, saved, chat: createSession({ saved, reply: server.reply }) }; };
const last = (chat) => chat.current.messages.at(-1);
/** Faz uma pergunta e recebe a resposta inteira. */
const talk = async ({ chat, calls }, question, answer) => { chat.send(question); await tick(); await calls.at(-1).send({ text: answer }); await calls.at(-1).send('fim'); };
test('enviar, receber e guardar', async () => {
  const { chat, calls, saved } = open();
  assert.equal(chat.send('   '), false);
  assert.equal(chat.send(' Canalizador '), true);
  assert.ok(chat.busy);
  assert.equal(chat.send('outra'), false, 'espera pela resposta');
  await tick(); await calls[0].send({ text: 'Olá ' }); await calls[0].send({ text: 'mundo.' }); await calls[0].send({ suggestion: 'E mais?' }); await calls[0].send('fim');
  assert.deepEqual([last(chat).text, last(chat).status, last(chat).suggestions], ['Olá mundo.', 'completa', ['E mais?']]);
  assert.equal(saved.conversations()[0].title, 'Canalizador');
  assert.ok(!chat.busy);
});
test('regra 11: parar guarda o que chegou', async () => {
  const { chat, calls } = open();
  chat.send('a'); await tick(); await calls[0].send({ text: 'Metade' });
  chat.stop(); await tick();
  assert.deepEqual([last(chat).text, last(chat).status, chat.busy], ['Metade', 'parada', false]);
  await calls[0].send({ text: ' tarde' });
  assert.equal(last(chat).text, 'Metade');
});
test('gerar de novo e editar substituem só a última troca', async () => {
  const s = open(), { chat, calls } = s;
  await talk(s, 'um', 'A');
  await talk(s, 'dois', 'B');
  assert.deepEqual(calls[1].history, [{ role: 'user', text: 'um' }, { role: 'assistant', text: 'A' }]);
  chat.again(); await tick();
  assert.deepEqual([calls[2].message, calls[2].attempt, calls[2].history.length], ['dois', 1, 2]);
  await calls[2].send({ text: 'C' }); await calls[2].send('fim');
  assert.deepEqual(chat.current.messages.map((m) => m.text), ['um', 'A', 'dois', 'C']);
  chat.editLast('três'); await tick(); await calls[3].send({ text: 'D' }); await calls[3].send('fim');
  assert.deepEqual(chat.current.messages.map((m) => m.text), ['um', 'A', 'três', 'D']);
});
test('regra 16: se a ligação cair, o texto fica e pode tentar-se de novo', async () => {
  const { chat, calls } = open();
  chat.send('a'); await tick(); await calls[0].send({ text: 'Parte' }); await calls[0].send(new ReplyError('ligacao'));
  assert.deepEqual([last(chat).text, last(chat).status], ['Parte', 'falhou']);
  assert.match(last(chat).error, /ligação/);
  chat.again(); await tick(); await calls[1].send({ text: 'Tudo' }); await calls[1].send('fim');
  assert.deepEqual(chat.current.messages.map((m) => m.text), ['a', 'Tudo']);
});
test('ampliar a meio: quem chega depois recebe o que já há e o que falta, sem novo pedido', async () => {
  const { chat, calls } = open();
  const heard = { painel: '', pagina: '' };
  const leave = chat.subscribe((e) => { if (e.type === 'texto') heard.painel += e.text; });
  chat.send('a'); await tick(); await calls[0].send({ text: 'Antes ' });
  heard.pagina = last(chat).text; leave();
  chat.subscribe((e) => { if (e.type === 'texto') heard.pagina += e.text; });
  await calls[0].send({ text: 'depois' }); await calls[0].send('fim');
  assert.deepEqual([heard.painel, heard.pagina, calls.length], ['Antes ', 'Antes depois', 1]);
});
test('mudar de conversa não perde a resposta que está a chegar', async () => {
  const { chat, calls } = open();
  chat.send('longa'); await tick(); const { id } = chat.current;
  chat.fresh();
  assert.ok(!chat.busy); assert.equal(chat.current, null);
  await calls[0].send({ text: 'Cheguei' }); await calls[0].send('fim');
  chat.select(id);
  assert.deepEqual([last(chat).text, last(chat).status], ['Cheguei', 'completa']);
});
test('regra 18: no máximo 20 conversas, que se apagam uma a uma ou todas', async () => {
  const s = open(), { chat, saved } = s;
  for (let i = 0; i < 23; i++) { chat.fresh(); await talk(s, `c${i}`, 'ok'); }
  assert.equal(saved.conversations().length, 20);
  assert.equal(chat.list()[0].title, 'c22');
  chat.remove(chat.list()[3].id);
  assert.equal(chat.list().length, 19);
  chat.send('mais uma'); await tick(); chat.removeAll(); await tick();
  assert.deepEqual([chat.list().length, chat.current], [0, null]);
});
test('sem armazenamento, a conversa funciona e avisa', async () => {
  const no = () => { throw new Error('bloqueado'); };
  const s = open({ conversations: no, saveConversations: no, draft: no, saveDraft: no }), { chat } = s;
  chat.draft = 'x';
  await talk(s, 'a', 'ok');
  assert.deepEqual([last(chat).text, chat.persisted, chat.list().length], ['ok', false, 1]);
});
test('dados guardados estragados ou a meio não impedem de abrir', () => {
  const saved = memoryStore();
  saved.saveConversations([null, 5, { id: 'a' }, { id: 'b', title: 'Boa', at: 1, messages: [{ id: 'q', role: 'user', text: 'x' }, { id: 'r', role: 'assistant', text: 'met', status: 'a-responder' }, null] }]);
  const { chat } = open(saved);
  assert.deepEqual(chat.list().map((c) => c.id), ['b']);
  chat.select('b');
  assert.deepEqual([last(chat).status, last(chat).actions], ['falhou', []]);
});
test('opinião liga e desliga; o rascunho fica', async () => {
  const s = open(), { chat, saved } = s;
  await talk(s, 'a', 'ok');
  chat.rate(last(chat).id, 'util'); assert.equal(saved.conversations()[0].messages[1].rating, 'util');
  chat.rate(last(chat).id, 'util'); assert.equal(last(chat).rating, '');
  chat.draft = 'a meio'; assert.equal(open(saved).chat.draft, 'a meio');
});

/* Resposta de exemplo */
const QUESTIONS = ['Canalizador em Lisboa', 'Explicações online', 'canalizador em Braga', 'cão', 'Casamento', 'veterinário', 'xpto', 'preços', 'mudar a cor', 'Falar com o apoio', 'guardados', 'aulas', 'mudanças', 'computador', ...config.assistant.suggestions.map((s) => s.text)];
const count = (s) => plainText(s).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
test('regra 17: começa pelo resultado verdadeiro e diz que é um exemplo', () => {
  for (const q of QUESTIONS) for (const attempt of [0, 1, 2]) {
    const reply = localReply(q, site.taxonomy, site.listings), { text, suggestions } = exampleAnswer(q, reply, { ...site, attempt });
    assert.ok(plainText(text).startsWith(reply.text), q);
    assert.match(text, /Resposta de exemplo/);
    assert.ok(count(text) >= 240 && count(text) <= 360, `${q} ${attempt}: ${count(text)} palavras`);
    assert.ok(suggestions.length >= 2 && !suggestions.includes(q), q);
    for (const s of suggestions) assert.doesNotMatch(localReply(s, site.taxonomy, site.listings).text, /^Não/, `${q} → ${s}`);
    for (const [, id] of text.matchAll(/#\/servico\/([^)]+)\)/g)) assert.ok(site.listings.some((l) => l.id === decodeURIComponent(id)), id);
    for (const [, name, price] of text.matchAll(/^\| \[([^\]]+)\]\(#\/servico[^|]*\|[^|]*\| (\d+)[^|]*\|$/gm)) assert.equal(Number(price), Math.floor(site.listings.find((l) => l.name === name).priceFrom), name);
  }
});
test('perguntar de novo dá outra resposta', () => {
  const reply = localReply('Canalizador em Lisboa', site.taxonomy, site.listings);
  assert.equal(new Set([0, 1, 2].map((attempt) => exampleAnswer('Canalizador em Lisboa', reply, { ...site, attempt }).text)).size, 3);
});
test('o exemplo passa pelo mesmo caminho que um servidor', async () => {
  const reply = localReply('Canalizador em Lisboa', site.taxonomy, site.listings), answer = exampleAnswer('Canalizador em Lisboa', reply, site);
  const parts = await collect(exampleResponse(answer, { wait: async () => {}, random: dice(7) }));
  assert.equal(parts.map((p) => p.text ?? '').join(''), answer.text);
  assert.deepEqual(parts.filter((p) => p.action).map((p) => p.action), reply.actions);
  assert.ok(parts.length > 60);
});
test('perguntas feitas como se fala encontram quem existe', async () => {
  const { localReply } = await import('../js/core/assistant-engine.js');
  const { readFileSync } = await import('node:fs');
  const json = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
  const taxonomy = json('taxonomy'), listings = json('listings');
  for (const q of ['E quem me ajuda com aulas de guitarra?', 'Quem é que faz aulas de guitarra?', 'Podem ajudar-me a encontrar aulas de guitarra?', 'Há alguém que dê aulas de guitarra?', 'Onde posso ter aulas de guitarra?', 'Conhece um bom canalizador em Lisboa?', 'Qual é o melhor canalizador?']) assert.match(localReply(q, taxonomy, listings).text, /^Encontrei [1-4] prestador/, q);
});

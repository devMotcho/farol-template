// A conversa com o assistente, em painel e em ecrã inteiro. As regras estão em docs/CHAT.md.
import assert from 'node:assert/strict';
import { browserTest } from './lib/page.mjs';

const PANEL = ['dialog', 'Assistente Farol'], LOG = ['log', 'Conversa'];
/** Servidor de respostas em que o teste decide quando chega cada pedaço. */
function answers() {
  const calls = [];
  return {
    calls,
    config: "config.assistant.endpoint = '/servidor/assistente';",
    routes: { '/servidor/assistente': (req, res, body) => {
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' });
      res.flushHeaders();
      const call = { ...JSON.parse(body), closed: false, text: (text) => res.write(`event: texto\ndata: ${JSON.stringify({ text })}\n\n`), end: () => res.end('event: fim\ndata: {}\n\n'), drop: () => res.destroy() };
      res.on('close', () => { call.closed = true; });
      calls.push(call);
    } },
  };
}
/** Resposta comprida, para a conversa ter de deslizar. */
const long = (name) => Array.from({ length: 40 }, (_, i) => `Parágrafo ${i + 1} da resposta ${name}.`).join('\n\n');
const ask = async (page, text) => { await page.fill('textbox', 'Mensagem', text); await page.press('Enter'); };
const call = (page, server, n) => page.waitFor(`a pergunta ${n} chegar ao servidor`, () => server.calls[n - 1]);
const complete = (page) => page.waitFor('a resposta ficar completa', async () => (await page.all('button', 'Gerar de novo')).length);
/** Distância, em px, entre o topo da conversa e uma pergunta. */
const place = async (page, question) => {
  const top = async (role, name) => page.on(await page.get(role, name), function () { return this.getBoundingClientRect().top; });
  return await top('heading', `A sua pergunta: ${question}`) - await top(...LOG);
};
const atTop = (page, question) => page.waitFor(`“${question}” no topo da conversa`, async () => { const d = await place(page, question); return d >= 0 && d < 60; });

{
  const server = answers();
  browserTest('no painel, a resposta aparece aos poucos, enquanto chega', server, async (page) => {
    await page.open();
    await page.click('button', 'Abrir assistente');
    await page.get(...PANEL);
    await page.hasFocus('Mensagem');
    await ask(page, 'Canalizador em Lisboa');
    await page.get('heading', 'A sua pergunta: Canalizador em Lisboa', PANEL);
    const reply = await call(page, server, 1);
    assert.equal(reply.message, 'Canalizador em Lisboa');
    reply.text('Primeira parte da resposta. ');
    await page.sees('Primeira parte da resposta.');
    await page.get('button', 'Parar resposta');
    assert.equal(await page.run(() => document.body.innerText.includes('Segunda parte')), false);
    reply.text('Segunda parte da **resposta** <b id="intruso">final</b>.');
    await page.sees('Segunda parte da resposta <b id="intruso">final</b>.');
    assert.equal(await page.run(() => !!document.querySelector('#intruso')), false, 'o HTML recebido entrou na página');
    reply.end();
    await complete(page);
    await page.hasFocus('Mensagem');
    await page.press('Escape');
    await page.gone(...PANEL);
    await page.hasFocus('Abrir assistente');
  });
}
{
  const server = answers();
  browserTest('parar interrompe o pedido e guarda o que já chegou', server, async (page) => {
    await page.open('#/assistente');
    await ask(page, 'Pergunta comprida');
    const reply = await call(page, server, 1);
    reply.text('O que já chegou fica aqui. ');
    await page.sees('O que já chegou fica aqui.');
    // Logo a seguir a enviar, um segundo toque não conta: insiste-se, como faria uma pessoa.
    await page.waitFor('a resposta parar', async () => {
      if ((await page.all('button', 'Parar resposta')).length) await page.click('button', 'Parar resposta');
      return page.run(() => document.body.innerText.includes('Resposta interrompida.'));
    });
    await page.sees('O que já chegou fica aqui.');
    await page.waitFor('o servidor deixar de ser ouvido', () => reply.closed);
    await page.get('button', 'Enviar');
    await page.reload();
    await page.click('button', 'Pergunta comprida');
    await page.sees('O que já chegou fica aqui.');
  });
}
{
  const server = answers();
  browserTest('saltar entre perguntas, até à última, e ir para o fim', server, async (page) => {
    await page.open('#/assistente');
    for (const [i, name] of ['um', 'dois'].entries()) {
      await ask(page, `Pergunta ${name}`);
      const reply = await call(page, server, i + 1);
      // A pergunta nova sobe para o topo e a resposta cresce por baixo, sem puxar quem lê.
      reply.text(long(name));
      await atTop(page, `Pergunta ${name}`);
      reply.end();
      await complete(page);
      await page.sees(`Parágrafo 40 da resposta ${name}.`);
      await atTop(page, `Pergunta ${name}`);
    }
    assert.deepEqual(server.calls[1].history.map((m) => m.role), ['user', 'assistant'], 'a segunda pergunta leva a conversa');
    await page.click('button', 'Pergunta anterior');
    await atTop(page, 'Pergunta um');
    await page.click('button', 'Pergunta seguinte');
    await atTop(page, 'Pergunta dois');
    await page.click('button', 'Ir para o fim');
    await page.waitFor('o fim da conversa', async () => page.on(await page.get(...LOG), function () { return this.scrollHeight - this.clientHeight - this.scrollTop < 2; }));
    await page.click('button', 'Pergunta anterior');
    await atTop(page, 'Pergunta dois');
  });
}
{
  const server = answers();
  browserTest('o painel passa para ecrã inteiro a meio da resposta, sem a perder', server, async (page) => {
    await page.open('#/apoio');
    await page.click('button', 'Abrir assistente');
    await ask(page, 'Pintor no Porto');
    const reply = await call(page, server, 1);
    reply.text('Começou no painel. ');
    await page.sees('Começou no painel.');
    await page.click('link', 'Abrir em ecrã inteiro', PANEL);
    await page.arrive('Pintor no Porto');
    assert.equal((await page.all(...PANEL)).length, 0);
    await page.sees('Começou no painel.');
    reply.text('Acabou na página.');
    reply.end();
    await page.sees('Acabou na página.');
    await complete(page);
    assert.equal(server.calls.length, 1, 'a pergunta foi feita outra vez');
    await page.click('button', 'Nova conversa', ['complementary', 'Conversas']);
    await page.arrive('Assistente');
    await page.click('button', 'Pintor no Porto');
    await page.sees('Acabou na página.');
  });
}
{
  const server = answers();
  browserTest('se a ligação cair, o texto fica e pode tentar-se de novo', { ...server, expect: [/ERR_|Failed to load/] }, async (page) => {
    await page.open('#/assistente');
    await ask(page, 'Fotógrafo');
    const first = await call(page, server, 1);
    first.text('Só chegou isto. ');
    await page.sees('Só chegou isto.');
    first.drop();
    await page.sees('A ligação caiu a meio da resposta.');
    await page.sees('Só chegou isto.');
    await page.click('button', 'Tentar de novo');
    const second = await call(page, server, 2);
    second.text('Agora chegou tudo.');
    second.end();
    await page.sees('Agora chegou tudo.');
    await page.notSees('A ligação caiu a meio da resposta.');
  });
}
for (const [where, address] of [['no painel', '#/'], ['em ecrã inteiro', '#/assistente']]) {
  const server = answers();
  browserTest(`${where}, não há espaço vazio para lá do campo de mensagem`, server, async (page) => {
    await page.open(address);
    if (address === '#/') await page.click('button', 'Abrir assistente');
    for (const [i, question] of ['Canalizador em Lisboa', 'Eletricista no Porto'].entries()) {
      await ask(page, question);
      const reply = await call(page, server, i + 1);
      reply.text(long(question));
      reply.end();
      // Só com as respostas completas: interrompidas, o defeito não aparecia.
      await page.sees(`Parágrafo 40 da resposta ${question}.`);
      await complete(page);
    }
    // Com a conversa no início, tenta deslizar o que está à volta dela.
    await page.on(await page.get(...LOG), function () { this.scrollTop = 0; });
    const push = function () { const el = this.nodeType === 9 ? this.scrollingElement : this; el.scrollTop = 9999; return { deslizou: el.scrollTop, sobra: el.scrollHeight - el.clientHeight }; };
    const around = address === '#/' ? await page.on(await page.get(...PANEL), push) : await page.run(`function () { return (${push}).call(document); }`);
    assert.deepEqual(around, { deslizou: 0, sobra: 0 });
  });
}
browserTest('sem servidor, uma pergunta pronta recebe uma resposta de exemplo com resultados do site', { width: 375 }, async (page) => {
  await page.open('#/assistente');
  await page.click('button', 'Canalizador em Lisboa');
  await page.sees('Encontrei 1 prestador para “Canalizador” em Lisboa.');
  await page.sees('Resposta de exemplo.');
  await page.click('link', 'Torneira Certa');
  await page.arrive('Torneira Certa');
});
browserTest('percebe uma pergunta feita por outras palavras e indica o único prestador', async (page) => {
  await page.open('#/assistente');
  await ask(page, 'E quem me ajuda com aulas de guitarra?');
  await page.sees('Encontrei 1 prestador');
  await page.click('link', 'Compasso Livre', LOG);
  await page.arrive('Compasso Livre');
});

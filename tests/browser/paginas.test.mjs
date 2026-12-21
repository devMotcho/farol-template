// Todas as páginas abrem, têm conteúdo e cabem no ecrã.
import assert from 'node:assert/strict';
import { browserTest, first, save, second } from './lib/page.mjs';

const one = encodeURIComponent(first.id), two = encodeURIComponent(second.id);
// Endereço, título principal e título do separador.
const PAGES = [
  ['#/', 'Quem resolve, perto de si.', 'Início · Farol'],
  ['#/pesquisar', 'Que serviço procura?', 'Pesquisar · Farol'],
  ['#/pesquisar?q=zzzz', 'Que serviço procura?', 'Pesquisar · Farol'],
  [`#/servico/${one}`, first.name, `${first.name} · Farol`],
  ['#/servico/nao-existe', 'Prestador não encontrado', 'Prestador · Farol'],
  [`#/contacto?servico=${one}`, `Pedir contacto a ${first.name}`, `Pedir contacto a ${first.name} · Farol`],
  // O endereço antigo do pedido continua a abrir.
  [`#/apoio?servico=${one}`, `Pedir contacto a ${first.name}`, `Pedir contacto a ${first.name} · Farol`],
  ['#/guardados', 'Guardados', 'Guardados · Farol'],
  [`#/guardados?comparar=${one},${two}`, 'Comparar 2 prestadores', 'Comparar 2 prestadores · Farol'],
  ['#/apoio', 'Falar com o apoio', 'Apoio · Farol'],
  ['#/assistente', 'Assistente', 'Assistente · Farol'],
  ['#/nao-existe', 'Página não encontrada', 'Página não encontrada · Farol'],
  ['#/servico/%E0%A4%A', 'Página não encontrada', 'Página não encontrada · Farol'],
];
const headings = (page) => page.run(() => [...document.querySelectorAll('h1')].filter((h) => h.getClientRects().length).map((h) => h.innerText.trim()));

browserTest('cada endereço abre a sua página, com um só título principal e sem erros', { realData: true }, async (page) => {
  for (const [address, h1, title] of PAGES) {
    await page.open(address);
    assert.deepEqual(await headings(page), [h1], address);
    assert.equal(await page.run(() => document.title), title, address);
    assert.deepEqual(page.errors, [], address);
  }
});
browserTest('o cabeçalho leva a cada página e marca onde se está', { realData: true }, async (page) => {
  await page.open();
  for (const [link, h1] of [['Pesquisar', 'Que serviço procura?'], ['Início', 'Quem resolve, perto de si.'], [/^Guardados/, 'Guardados']]) {
    await page.click('link', link, ['navigation', 'Principal']);
    await page.arrive(h1);
    assert.deepEqual(await headings(page), [h1]);
    const current = await page.run(() => [...document.querySelectorAll('nav[aria-label=Principal] [aria-current=page]')].map((a) => a.innerText.trim()));
    assert.equal(current.length, 1, h1);
    assert.match(current[0], link instanceof RegExp ? link : new RegExp(`^${link}`));
  }
});
browserTest('no computador, o menu fica ao centro e não se mexe ao mudar de página', { realData: true }, async (page) => {
  const places = () => page.run(() => [...document.querySelectorAll('.nav-topo a')].map((a) => Math.round(a.getBoundingClientRect().x)));
  await page.open();
  const off = await page.run(() => { const r = document.querySelector('.nav-topo').getBoundingClientRect(); return Math.abs(r.x + r.width / 2 - document.documentElement.clientWidth / 2); });
  assert.ok(off <= 1, `está ${off} px ao lado`);
  const before = await places();
  await page.click('link', 'Pesquisar', ['navigation', 'Principal']);
  await page.arrive('Que serviço procura?');
  assert.deepEqual(await places(), before);
  const lines = await page.run(() => { const line = (a) => getComputedStyle(a.querySelector('.nav-texto'), '::before'); const [other, here] = document.querySelectorAll('.nav-topo a'); other.focus(); return [line(other).backgroundColor, line(here).backgroundColor]; });
  assert.notEqual(lines[0], lines[1], 'a linha da página atual distingue-se da outra');
});
browserTest('o menu de apoio abre sem sair da página, fecha com Escape e leva ao apoio e ao assistente', { realData: true }, async (page) => {
  await page.open();
  await page.click('button', 'Apoio');
  await page.sees('Como prefere falar connosco?');
  await page.press('Escape');
  await page.hasFocus('Apoio');
  assert.equal((await page.all('link', /^Escrever à equipa/)).length, 0, 'fechado');
  await page.press('Enter');
  await page.click('link', /^Escrever à equipa/);
  await page.arrive('Falar com o apoio');
  assert.equal(await page.run(() => document.querySelector('.ajuda-botao').getAttribute('aria-current')), 'page');
  await page.click('button', 'Apoio');
  await page.click('button', /^Perguntar ao assistente Resposta/);
  await page.get('dialog', 'Assistente Farol');
});
browserTest('os componentes da página inicial aparecem com conteúdo', { realData: true }, async (page) => {
  await page.open();
  await page.get('searchbox', 'O que procura?');
  for (const h2 of ['Escolha por serviço', 'Em destaque', 'Da procura ao contacto', 'A nossa rede']) await page.get('heading', h2);
  await page.sees('Quantos prestadores posso comparar?');
  assert.ok((await page.names('link')).filter((n) => n.startsWith('Pedir contacto a ')).length >= 3, 'faltam os cartões em destaque');
});
browserTest('o catálogo de componentes abre sem erros', { realData: true }, async (page) => {
  await page.send('Page.navigate', { url: `${page.site.url}catalogo.html` });
  await page.until('os componentes', () => document.querySelectorAll('main h2').length > 10);
  assert.equal(await page.run(() => document.title), 'Catálogo de componentes · Farol');
});

/** Textos e controlos que saem do ecrã para os lados. O que está numa zona que desliza não conta. */
function outside() {
  const wide = document.documentElement.clientWidth, found = new Set();
  const contained = (el) => { for (let e = el; e && e.localName !== 'main' && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflowX !== 'visible') return true; return false; };
  const check = (el, rects, what) => { if (rects.some((r) => r.width > 1 && (r.right > wide + 1 || r.left < -1)) && !contained(el)) found.add(what.trim().slice(0, 60)); };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const { currentNode: n } = walk;
    if (!n.data.trim() || !n.parentElement.checkVisibility({ visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    check(n.parentElement, [...range.getClientRects()], n.data);
  }
  document.querySelectorAll('a, button, input, select, textarea').forEach((el) => { if (el.checkVisibility({ visibilityProperty: true })) check(el, [el.getBoundingClientRect()], el.outerHTML); });
  const total = document.documentElement.scrollWidth;
  return [...found, ...(total > wide ? [`a página tem ${total} px`] : [])];
}
browserTest('nada sai do ecrã a 320, 375 e 1280 px', { realData: true }, async (page) => {
  await save(page, first.name, second.name);
  for (const [address] of PAGES) {
    await page.size(320);
    await page.open(address);
    for (const width of [320, 375, 1280]) {
      await page.size(width);
      await page.until(`a largura de ${width}`, async (w) => { await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); return innerWidth === w; }, width);
      assert.deepEqual(await page.run(outside), [], `${address} a ${width} px`);
    }
  }
});

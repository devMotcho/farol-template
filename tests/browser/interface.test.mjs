// Menu, aparência, movimento reduzido e funcionamento sem rede.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browserTest } from './lib/page.mjs';
import { ROOT } from './lib/site.mjs';

browserTest('o menu abre, Escape fecha e o foco volta ao botão', { width: 375 }, async (page) => {
  await page.open();
  await page.click('button', 'Abrir menu');
  await page.get('dialog', 'Farol');
  await page.get('link', 'Pesquisar', ['dialog', 'Farol']);
  // Enquanto está aberto, o resto da página não se alcança.
  assert.equal((await page.all('button', 'Abrir menu')).length, 0);
  await page.press('Escape');
  await page.gone('dialog', 'Farol');
  await page.hasFocus('Abrir menu');
  await page.press('Enter');
  await page.click('link', 'Apoio', ['dialog', 'Farol']);
  await page.arrive('Falar com o apoio');
  await page.gone('dialog', 'Farol');
});
browserTest('a aparência escolhida muda logo e mantém-se depois de recarregar', async (page) => {
  const look = () => page.run(() => { const s = getComputedStyle(document.body), f = getComputedStyle(document.querySelector('app-footer footer')); return { page: s.backgroundColor, brand: f.backgroundColor }; });
  await page.open();
  const before = await look();
  await page.click('button', 'Aparência');
  await page.click('radio', 'Figo');
  await page.click('radio', 'Escuro');
  await page.press('Escape');
  await page.gone('dialog', 'Aparência');
  const after = await look();
  assert.notEqual(after.page, before.page);
  assert.notEqual(after.brand, before.brand);
  await page.reload();
  assert.deepEqual(await look(), after);
  await page.click('button', 'Aparência');
  assert.equal((await page.get('radio', 'Figo')).checked, 'true');
  assert.equal((await page.get('radio', 'Escuro')).checked, 'true');
});

/** Guarda o nome de cada animação que chega a andar. */
function watchMotion() {
  window.moved = new Set();
  const look = () => { document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().duration > 0).forEach((a) => window.moved.add(`${a.animationName ?? a.transitionProperty ?? 'script'} ${a.effect.pseudoElement ?? a.effect.target?.className ?? ''}`)); requestAnimationFrame(look); };
  requestAnimationFrame(look);
}
/** Leva a fila de parceiros, que anda sozinha, para o ecrã e guarda onde está. */
const showPartners = (page) => page.run(async () => {
  // Uma pessoa só desliza depois de ver a página: deixa a fila saber primeiro que está fora do ecrã.
  await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); await new Promise((ok) => setTimeout(ok));
  const box = document.querySelector('partner-list');
  box.scrollIntoView({ block: 'center', behavior: 'instant' });
  window.placeOf = () => box.querySelector('li').getBoundingClientRect().left;
  window.placed = window.placeOf();
});
/** Muda de página pelo menu e devolve o que se mexeu desde o início. */
async function moved(page) {
  await page.click('button', 'Abrir menu');
  await page.click('link', 'Pesquisar', ['dialog', 'Farol']);
  await page.arrive('Que serviço procura?');
  return page.run(() => [...window.moved]);
}
browserTest('com movimento reduzido, nada se move', { reduced: true, before: watchMotion }, async (page) => {
  await page.open();
  await showPartners(page);
  // Não há condição que prove uma ausência: observa-se durante 60 fotogramas.
  const drift = await page.run(async () => { for (let i = 0; i < 60; i++) await new Promise(requestAnimationFrame); return window.placeOf() - window.placed; });
  assert.equal(drift, 0, 'a fila de parceiros anda');
  assert.deepEqual(await moved(page), []);
});
browserTest('sem essa definição, há movimento', { before: watchMotion }, async (page) => {
  await page.open();
  await showPartners(page);
  await page.until('a fila de parceiros andar', () => Math.abs(window.placeOf() - window.placed) > 1);
  const seen = await moved(page);
  assert.ok(seen.some((m) => m.includes('::view-transition-new(root)')), seen.join(', '));
});

const version = /CACHE\s*=\s*'([^']+)'/.exec(readFileSync(`${ROOT}sw.js`, 'utf8'))[1];
const controlled = (page) => page.until('o site ficar guardado no dispositivo', () => !!navigator.serviceWorker?.controller);
// O mapa guarda-se só quando se usa: sem rede e sem nunca o ter aberto, a ficha abre sem ele. Ver tests/browser/mapa.test.mjs.
browserTest('depois da primeira visita, todo o site abre sem rede', { expect: [/\/data\/mapa\//] }, async (page, site) => {
  await page.open();
  await controlled(page);
  assert.deepEqual(await page.run(() => caches.keys()), [version]);
  await site.stop();
  await assert.rejects(fetch(site.url), 'o servidor ainda responde');
  await page.reload();
  assert.equal(await page.run(() => document.querySelector('h1').innerText), 'Quem resolve, perto de si.');
  // Nada disto foi visitado com rede.
  for (const [address, h1] of [['#/pesquisar', 'Que serviço procura?'], ['#/servico/s01', 'Torneira Certa'], ['#/apoio', 'Falar com o apoio'], ['#/assistente', 'Assistente'], ['#/guardados', 'Guardados']]) {
    await page.open(address);
    await page.arrive(h1);
  }
  // Com estilos: sem eles, a página abre mas não se reconhece.
  assert.notEqual(await page.run(() => getComputedStyle(document.body).backgroundColor), 'rgba(0, 0, 0, 0)');
});
browserTest('uma versão nova só entra quando a pessoa aceita', async (page, site) => {
  await page.open();
  await controlled(page);
  site.changes['/sw.js'] = (text) => text.replace(version, `${version}-nova`);
  await page.reload();
  await page.sees('Nova versão disponível');
  assert.ok((await page.run(() => caches.keys())).includes(version), 'a versão em uso foi apagada antes de tempo');
  await page.run(() => { window.anterior = true; });
  await page.click('button', 'Atualizar');
  await page.until('a página recarregar', () => !window.anterior);
  await page.ready();
  await page.until('só ficar a versão nova', async (v) => (await caches.keys()).join() === v, `${version}-nova`);
});

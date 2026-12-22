// Pesquisar com o mapa: lista e mapa dizem o mesmo, por rato, dedo e teclado, em ecrã largo, estreito e deitado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browserTest, cards } from './lib/page.mjs';

const listings = readFileSync(new URL('./dados/mapa.json', import.meta.url), 'utf8');
const files = { '/data/listings.json': () => listings }, BRAGANCA = '#/pesquisar?mapa=1&distrito=braganca';
const PAIR = /no mesmo sítio: Cano da Serra.*Casa Arrumada/, MAP = ['region', 'Mapa'];
const mapTest = (name, options, body) => browserTest(name, { files, ...options }, body);
/** Espera que o mapa esteja aberto e parado. */
const still = (page) => page.until('o mapa parar', async () => {
  const map = document.querySelector('area-map'), at = () => JSON.stringify(map.place), pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  if (!map?.querySelector('.mapa-ponto')) return false;
  const before = at();
  await pause(120);
  return before === at();
});
const open = async (page, address = BRAGANCA) => { await page.open(address); await still(page); };
const middle = (page, selector) => page.run((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, selector);
async function drag(page, [x, y], [dx, dy]) {
  const send = (type, i, buttons) => page.send('Input.dispatchMouseEvent', { type, x: x + dx * i, y: y + dy * i, button: 'left', buttons, clickCount: 1 });
  await send('mousePressed', 0, 1);
  for (let i = 1; i <= 8; i++) await send('mouseMoved', i / 8, 1);
  await send('mouseReleased', 1, 0);
}
/** Distância, em píxeis, entre o meio do distrito de Bragança e o meio do mapa que se vê. */
const offCentre = (page) => page.run(() => {
  const map = document.querySelector('area-map'), b = map.bounds, sheet = document.querySelector('pull-sheet'), s = { south: 41.0, north: 41.99, west: -7.43, east: -6.19 };
  const box = map.getBoundingClientRect(), tall = Math.min(box.bottom, sheet.active ? sheet.getBoundingClientRect().top : box.bottom) - box.top;
  return { x: Math.abs((s.west + s.east) / 2 - (b.west + b.east) / 2) / (b.east - b.west) * box.width, y: Math.abs((s.south + s.north) / 2 - (b.south + b.north) / 2) / (b.north - b.south) * tall };
});

mapTest('mostrar e esconder o mapa fica no endereço, e a fonte dos limites vê-se', {}, async (page) => {
  await page.open('#/pesquisar');
  await page.click('button', 'Mostrar mapa');
  await still(page);
  await page.until('o endereço com mapa', () => location.hash.includes('mapa=1'));
  await page.sees('Fonte: DGT, CAOP 2025 (CC BY 4.0), limites simplificados');
  await page.reload();
  await page.get('application', 'Mapa dos resultados');
  await page.click('button', 'Esconder mapa');
  await page.until('o endereço sem mapa', () => !location.hash.includes('mapa'));
  assert.equal((await page.all('application')).length, 0);
});
mapTest('dois serviços no mesmo sítio: escolhe-se entre eles com o rato e com o teclado', {}, async (page) => {
  await open(page);
  await page.click('button', PAIR);
  await page.get('link', 'Cano da Serra', MAP);
  await page.sees('1 de 2');
  await page.click('button', 'Seguinte', MAP);
  await page.get('link', 'Casa Arrumada', MAP);
  await page.hasFocus('Seguinte');
  await page.press('Escape');
  await page.hasFocus(PAIR);
  await page.press('Enter');
  await page.sees('1 de 2');
  await page.hasFocus(/^Cano da Serra/);
  for (let i = 0; i < 9 && (await page.focused()) !== 'Seguinte'; i++) await page.press('Tab');
  await page.press('Enter');
  await page.click('link', 'Casa Arrumada', MAP);
  await page.arrive('Casa Arrumada');
  // Voltar repõe o mapa com o mesmo cartão.
  await page.back();
  await page.get('link', 'Casa Arrumada', MAP);
});
mapTest('mover o mapa oferece “Procurar nesta zona”, que filtra a lista e se retira', {}, async (page) => {
  await open(page);
  assert.equal((await page.all('button', 'Procurar nesta zona')).length, 0);
  assert.equal((await cards(page)).length, 7);
  // Leva o sul do distrito para fora da vista.
  await drag(page, await middle(page, '.mapa-tela'), [0, 260]);
  await page.click('button', 'Procurar nesta zona');
  await page.get('button', 'Zona do mapa, retirar filtro');
  const inside = await cards(page);
  assert.ok(inside.includes('Cano da Serra') && !inside.includes('Roda do Miradouro'), inside.join());
  await page.gone('button', 'Bragança, retirar filtro');
  await page.click('button', 'Zona do mapa, retirar filtro');
  await page.until('todos de volta', () => document.querySelectorAll('listing-card').length === 9);
});
mapTest('o teclado move, amplia e volta a ver tudo', { reduced: true }, async (page) => {
  await open(page);
  const zoom = () => page.run(() => document.querySelector('area-map').place.zoom), start = await zoom();
  await page.run(() => document.querySelector('.mapa-tela').focus());
  await page.press('ArrowDown');
  await page.get('button', 'Procurar nesta zona');
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '+', text: '+' });
  await page.waitFor('ampliar', async () => (await zoom()) > start + .9);
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '0', text: '0' });
  await page.waitFor('ver tudo', async () => Math.abs((await zoom()) - start) < .01);
  await page.gone('button', 'Procurar nesta zona');
});
mapTest('a roda do rato desliza a página e só amplia com Ctrl', {}, async (page) => {
  await open(page);
  const [x, y] = await middle(page, '.mapa-tela'), zoom = () => page.run(() => document.querySelector('area-map').place.zoom), start = await zoom();
  const wheel = (deltaY, modifiers = 0) => page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY, modifiers });
  await wheel(200);
  await page.until('a página deslizar', () => scrollY > 50);
  assert.equal(await zoom(), start);
  await wheel(-120, 2);
  await page.waitFor('ampliar', async () => (await zoom()) > start);
});
mapTest('escrever um sítio leva o mapa até lá; uma freguesia é explicada', {}, async (page) => {
  await open(page, '#/pesquisar?mapa=1');
  await page.fill('searchbox', 'Que serviço procura?', 'serviço em Mirandela');
  await page.until('o mapa em Mirandela', () => { const b = document.querySelector('area-map').bounds; return b.north < 42.3 && b.south > 40.8 && b.west < -7.2 && b.east > -7.1; });
  await page.fill('searchbox', 'Que serviço procura?', 'fotógrafo em Izeda');
  await page.sees('fica no concelho de Bragança');
});
mapTest('telemóvel: a zona fica ao centro em cada altura da folha, sem pedir para procurar', { width: 375, height: 812 }, async (page) => {
  await open(page);
  const centred = async (when) => { await still(page); const { x, y } = await offCentre(page); assert.ok(x < 30 && y < 30, `${when}: ${Math.round(x)}, ${Math.round(y)}`); assert.equal((await page.all('button', 'Procurar nesta zona')).length, 0, when); };
  await centred('meia');
  // Com as duas coisas à vista, não há botão para trocar.
  assert.equal((await page.all('button', 'Lista')).length, 0);
  await page.run(() => document.querySelector('.folha-pega').focus());
  await page.press('ArrowDown');
  await page.get('button', 'Lista');
  await centred('baixa');
  await page.click('button', 'Lista');
  await page.click('button', 'Mapa');
  await page.gone('button', 'Mapa');
  await centred('meia outra vez');
});
mapTest('telemóvel: tocar num ponto baixa a folha e abre o cartão por cima do mapa', { width: 375, height: 812 }, async (page) => {
  await open(page);
  await page.click('button', PAIR);
  await page.sees('1 de 2');
  await page.until('o cartão acima da folha', () => document.querySelector('.mapa-cartao').getBoundingClientRect().bottom <= document.querySelector('pull-sheet').getBoundingClientRect().top);
  assert.equal(await page.run(() => document.querySelector('pull-sheet').level), 'baixa');
  await page.click('button', 'Fechar', MAP);
  await page.gone('link', 'Cano da Serra', MAP);
});
mapTest('telemóvel deitado: lista e mapa lado a lado', { width: 812, height: 375 }, async (page) => {
  await open(page);
  const { list, map, sheet } = await page.run(() => { const r = (s) => document.querySelector(s).getBoundingClientRect().toJSON(); return { list: r('.resultados'), map: r('area-map'), sheet: document.querySelector('pull-sheet').active }; });
  assert.equal(sheet, false);
  assert.ok(list.right <= map.left && map.width > 300 && map.height >= 200 && map.bottom <= 375, JSON.stringify({ list, map }));
});
for (const [width, height] of [[320, 640], [375, 812], [768, 1024], [812, 375], [1024, 768]]) mapTest(`nada sai do ecrã nem tapa a fonte a ${width} × ${height}, com texto maior`, { width, height }, async (page) => {
  await open(page);
  await page.run(() => { document.documentElement.dataset.text = 'maior'; });
  await still(page);
  const seen = await page.run(() => {
    const credit = document.querySelector('.mapa-credito').getBoundingClientRect();
    const over = [...document.querySelectorAll('.mapa-botao, .mapa-procurar:not([hidden]), .trocar-vista')].filter((b) => { const o = b.getBoundingClientRect(); return o.width && o.left < credit.right && o.right > credit.left && o.top < credit.bottom && o.bottom > credit.top; });
    return { wide: document.documentElement.scrollWidth, over: over.map((b) => b.ariaLabel ?? b.innerText) };
  });
  assert.ok(seen.wide <= width, `largura ${seen.wide}`);
  assert.deepEqual(seen.over, []);
});
mapTest('sem os limites, a lista continua e pode tentar-se outra vez', { routes: { '/data/mapa/concelhos.json': (req, res) => { res.writeHead(500); res.end(); } }, expect: [/500/] }, async (page) => {
  await page.open(BRAGANCA);
  await page.sees('Não foi possível abrir o mapa.');
  assert.equal((await cards(page)).length, 7);
  await page.get('button', 'Tentar novamente');
});
mapTest('a ficha avisa quando a zona é aproximada, e o mapa só mexe depois de pedido', {}, async (page) => {
  await page.open('#/servico/s28');
  await page.sees('Zona aproximada. O sítio certo combina-se com o prestador.');
  await page.click('button', 'Mexer no mapa');
  await page.hasFocus('Mapa: Bragança');
  assert.equal(await page.run(() => document.querySelectorAll('.mapa-ponto').length), 0);
});

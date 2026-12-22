// Pesquisar com o mapa: lista e mapa dizem o mesmo, por rato, dedo e teclado, em ecrã largo, estreito e deitado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browserTest, cards } from './lib/page.mjs';

const listings = readFileSync(new URL('./dados/mapa.json', import.meta.url), 'utf8');
const files = { '/data/listings.json': () => listings }, BRAGANCA = '#/pesquisar?mapa=1&distrito=braganca';
const PAIR = /no mesmo sítio: Cano da Serra.*Casa Arrumada/, MAP = ['region', 'Mapa'];
/** Os 58 prestadores fixos, 31 deles em Bragança: chegam para haver grupos. */
const many = { '/data/listings.json': () => readFileSync(new URL('../dados/listings.json', import.meta.url), 'utf8') };
const mapTest = (name, options, body) => browserTest(name, { files, ...options }, body);
/** Espera que o mapa esteja aberto e parado. */
const still = (page) => page.until('o mapa parar', async () => {
  const map = document.querySelector('area-map'), at = () => JSON.stringify(map.bounds), pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  if (!map?.querySelector('.mapa-ponto')) return false;
  const before = at();
  await pause(120);
  return before === at();
});
const open = async (page, address = BRAGANCA) => { await page.open(address); await still(page); };
/** De longe, estão num grupo com o vizinho: o primeiro toque amplia. */
const openPair = async (page) => { await page.click('button', /^3 resultados em Bragança/); await still(page); await page.click('button', PAIR); };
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
  await openPair(page);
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
  await openPair(page);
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
/** As marcas à vista: o que dizem, onde estão, e se se consegue tocar-lhes. */
const marks = (page) => page.run(() => [...document.querySelectorAll('.mapa-ponto:not(.mapa-fora)')].map((el) => {
  const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return { text: el.innerText, n: el.matches('.mapa-conta') ? Number(el.innerText) : 1, name: el.ariaLabel, x: r.x, y: r.y, w: r.width, h: r.height, free: el.contains(hit) };
}));
const sum = (list) => list.reduce((n, m) => n + m.n, 0);
const status = (page) => page.run(() => document.querySelector('area-map > [role=status]').textContent);
const placeOf = (page) => page.run(() => document.querySelector('area-map').place);
const near = (a, b, why) => assert.ok(Math.abs(a.lat - b.lat) < .02 && Math.abs(a.lng - b.lng) < .02 && Math.abs(a.zoom - b.zoom) < .05, `${why}: ${JSON.stringify([a, b])}`);
/** Cor da tela num sítio do mundo, e se há lá qualquer coisa desenhada. */
const pixel = (page, at) => page.run(({ lat, lng }) => {
  const map = document.querySelector('area-map'), c = map.canvas, { lat: cy, lng: cx, zoom } = map.place, y = (v) => Math.asinh(Math.tan(v * Math.PI / 180)), k = 256 * 2 ** zoom / (2 * Math.PI), ratio = c.width / map.clientWidth;
  const px = map.clientWidth / 2 + (lng - cx) * Math.PI / 180 * k, py = map.clientHeight / 2 - (y(lat) - y(cy)) * k;
  return [...c.getContext('2d').getImageData(Math.round(px * ratio), Math.round(py * ratio), 1, 1).data];
}, at);
const differ = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

for (const [width, height, address] of [[1440, 900, '#/pesquisar?q=Bragança&mapa=1'], [375, 812, '#/pesquisar?mapa=1']]) mapTest(`nenhum resultado fica escondido por outro a ${width} × ${height}`, { files: many, width, height }, async (page) => {
  await open(page, address);
  const total = Number((await page.run(() => document.querySelector('.total').textContent)).match(/\d+/)[0]), all = await marks(page);
  assert.equal(sum(all), total);
  assert.deepEqual(all.filter((m) => !m.free).map((m) => m.name), []);
  for (const a of all) for (const b of all) if (a !== b) assert.ok(a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1, `${a.name} toca em ${b.name}`);
  for (const m of all) assert.ok(m.name.startsWith(m.text) || m.name.includes(m.text), `${m.text}: ${m.name}`);
  // Tocar num grupo separa-o, ou abre o cartão se for o mesmo sítio. Não perde ninguém.
  const big = all.filter((m) => m.n > 2).sort((a, b) => b.n - a.n)[0], { zoom } = await placeOf(page);
  await page.click('button', big.name);
  await page.waitFor('ampliar', async () => (await placeOf(page)).zoom > zoom + .2);
  await still(page);
  const count = await page.run(() => [...document.querySelectorAll('.mapa-ponto')].reduce((n, el) => n + (el.matches('.mapa-conta') ? Number(el.textContent) : 1), 0));
  assert.equal(count, total);
  assert.equal((await marks(page)).some((m) => m.name === big.name), false);
});
mapTest('ao parar, diz onde está e quantos resultados se veem', {}, async (page) => {
  await open(page);
  await page.run(() => document.querySelector('.mapa-tela').focus());
  await page.press('ArrowRight');
  await page.waitFor('a contagem', async () => /Centro em .+\. \d+ resultados? à vista\./.test(await status(page)));
  assert.equal(Number((await status(page)).match(/(\d+) resultado/)[1]), sum(await marks(page)));
  for (let i = 0; i < 8; i++) await page.press('ArrowLeft', { shift: true });
  await page.waitFor('sair dos resultados', async () => /\b0 resultados/.test(await status(page)));
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '0', text: '0' });
  // O fim da viagem, e não o sítio de onde se saiu.
  await page.waitFor('a contagem de tudo', async () => / 7 resultados/.test(await status(page)));
});
mapTest('o mapa da ficha não anuncia resultados', {}, async (page) => {
  await page.open('#/servico/s46');
  await page.run(() => document.querySelector('.ficha-mapa').scrollIntoView());
  await page.click('button', 'Mexer no mapa');
  await page.press('ArrowLeft');
  await page.waitFor('o centro', async () => (await status(page)).startsWith('Centro em'));
  assert.doesNotMatch(await status(page), /resultado/);
});
mapTest('no fim da página, o mapa não tapa o campo de pesquisa', { width: 1440, height: 900 }, async (page) => {
  await open(page);
  await page.run(() => scrollTo({ top: 1e6, behavior: 'instant' }));
  await page.until('o campo à vista', () => { const f = document.querySelector('.procura-campo'), r = f.getBoundingClientRect(); return [.05, .5, .95].every((x) => f.contains(document.elementFromPoint(r.x + r.width * x, r.y + r.height / 2))); });
});
for (const [width, height] of [[320, 568], [375, 812], [1280, 800]]) mapTest(`voltar da ficha, e recarregar, repõe zona, cartão e folha a ${width} × ${height}`, { width, height }, async (page) => {
  await open(page);
  await page.run(() => document.querySelector('.mapa-tela').focus());
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '+', text: '+' });
  await still(page);
  await page.run(() => document.querySelector('area-map').select('s28', { by: 'pessoa' }));
  await page.get('link', 'Cano da Serra', MAP);
  await still(page);
  await page.until('a vista guardada', () => !!history.state.vista && Math.abs(history.state.vista.lat - document.querySelector('area-map').place.lat) < 1e-6);
  const before = await placeOf(page), level = await page.run(() => document.querySelector('pull-sheet').level);
  const same = async (when) => {
    await page.get('link', 'Cano da Serra', MAP);
    await still(page);
    near(before, await placeOf(page), when);
    assert.equal(await page.run(() => document.querySelector('pull-sheet').level), level, when);
  };
  await page.click('link', 'Cano da Serra', MAP);
  await page.arrive('Cano da Serra');
  await page.back();
  await page.arrive('Que serviço procura?');
  await same('voltar');
  await page.reload();
  await same('recarregar');
});
/** O ponto escolhido vê-se, e o cartão fica dentro do que se vê do mapa. */
const cardFits = (page) => page.until('o cartão e o ponto à vista', () => {
  const r = (s) => document.querySelector(s).getBoundingClientRect(), card = r('.mapa-cartao'), map = r('area-map'), pin = r('.mapa-aceso'), sheet = document.querySelector('pull-sheet'), credit = r('.mapa-credito');
  if (card.bottom > credit.top && card.top < credit.bottom && card.left < credit.right && card.right > credit.left) return false; // A fonte lê-se sempre.
  const end = sheet.active ? sheet.getBoundingClientRect().top : map.bottom, x = pin.x + pin.width / 2, y = pin.y + pin.height / 2;
  return card.top >= map.top - 1 && card.bottom <= end + 1 && card.left >= map.left - 1 && card.right <= map.right + 1 && x > map.left && x < map.right && y > map.top && y < end && !(x > card.left && x < card.right && y > card.top && y < card.bottom);
});
for (const [width, height] of [[320, 568], [320, 640], [375, 812], [673, 841], [768, 1024], [1280, 800]]) mapTest(`cartão aberto a ${width} × ${height}: cabe, e rodar o ecrã volta a dar espaço ao ponto`, { width, height }, async (page) => {
  await open(page);
  await page.run(() => document.querySelector('area-map').select('s58', { by: 'pessoa' }));
  await cardFits(page);
  await page.size(height, width);
  await page.waitFor('a página rodada', () => page.run((w) => innerWidth === w, height));
  await cardFits(page);
});
for (const [width, height] of [[375, 812], [1280, 800]]) {
  let fail = true;
  const routes = { '/data/mapa/vizinhos.json': async (req, res) => { if (fail) { res.writeHead(500); return res.end(); } res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(readFileSync(new URL('../../data/mapa/vizinhos.json', import.meta.url))); } };
  mapTest(`depois de uma falha, tenta-se outra vez sem perder o foco a ${width} × ${height}`, { width, height, routes, expect: [/500/] }, async (page) => {
    await page.open(BRAGANCA);
    await page.click('button', 'Tentar novamente');
    await page.hasFocus('Tentar novamente');
    fail = false;
    await page.click('button', 'Tentar novamente');
    await page.hasFocus('Mapa dos resultados');
  });
}
mapTest('telemóvel: ao carregar em “Mapa”, o foco passa para a pega; tocar nela chega às três alturas', { width: 375, height: 812 }, async (page) => {
  await open(page, '#/pesquisar?mapa=1');
  const level = () => page.run(() => document.querySelector('pull-sheet').level), at = (l) => page.waitFor(`a folha ${l}`, async () => (await level()) === l);
  await page.click('button', 'Subir a lista'); await at('alta');
  await page.click('button', 'Mapa'); await at('meia');
  await page.hasFocus('Subir a lista');
  await page.click('button', 'Subir a lista'); await at('alta');
  await page.click('button', 'Baixar a lista'); await at('baixa');
  await page.click('button', 'Subir a lista'); await at('meia');
});
mapTest('largar o botão do rato fora do mapa não o deixa agarrado', {}, async (page) => {
  await open(page);
  const box = await page.run(() => document.querySelector('area-map').getBoundingClientRect().toJSON()), y = box.y + box.height / 2, before = await placeOf(page);
  const mouse = (type, x, buttons) => page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: 1 });
  await mouse('mousePressed', box.x + 2, 1);
  await mouse('mouseMoved', box.x - 3, 1);
  await mouse('mouseReleased', box.x - 3, 0);
  for (const dx of [20, 80, 200]) await mouse('mouseMoved', box.x + dx, 0);
  await still(page);
  near(before, await placeOf(page), 'o mapa mexeu');
});
mapTest('dedos: um move, dois ampliam, e levantar um de três não parte nada', { width: 375, height: 812 }, async (page) => {
  await open(page);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const [x] = await middle(page, '.mapa-tela'), y = 260, touch = (type, ...pts) => page.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([dx, dy, id]) => ({ x: x + dx, y: y + dy, id })) }), start = await placeOf(page);
  await touch('touchStart', [0, 0, 0]);
  for (let i = 1; i <= 5; i++) await touch('touchMove', [i * 12, 0, 0]);
  await touch('touchEnd');
  await still(page);
  const moved = await placeOf(page);
  assert.ok(moved.lng < start.lng - .05 && moved.zoom === start.zoom, 'um dedo move');
  await touch('touchStart', [-30, 0, 0], [30, 0, 1]);
  for (let i = 1; i <= 6; i++) await touch('touchMove', [-30 - i * 10, 0, 0], [30 + i * 10, 0, 1]);
  await touch('touchEnd');
  await still(page);
  assert.ok((await placeOf(page)).zoom > moved.zoom + .8, 'dois dedos ampliam');
  await touch('touchStart', [-40, 0, 0], [0, 40, 1], [40, 0, 2]);
  await touch('touchMove', [-45, 0, 0], [0, 45, 1], [45, 0, 2]);
  // Levantar um dedo é deixar de o enviar.
  for (const by of [45, 60, 75]) await touch('touchMove', [-by, 0, 0], [0, by, 1]);
  await touch('touchEnd');
  await still(page); // Um erro na página reprova o teste.
});
mapTest('sem arrastar: há botões para as quatro direções, e fecham com Escape', { reduced: true }, async (page) => {
  await open(page);
  await page.click('button', 'Mover com botões');
  for (const [name, moves] of [['Mover para este', (a, b) => b.lng > a.lng], ['Mover para oeste', (a, b) => b.lng < a.lng], ['Mover para norte', (a, b) => b.lat > a.lat], ['Mover para sul', (a, b) => b.lat < a.lat]]) {
    const before = await placeOf(page), box = await page.on(await page.get('button', name), function () { return this.getBoundingClientRect().toJSON(); });
    assert.ok(box.width >= 44 && box.height >= 44, name);
    await page.click('button', name);
    await page.waitFor(name, async () => moves(before, await placeOf(page)));
  }
  await page.press('Escape');
  await page.hasFocus('Mover com botões');
  await page.gone('button', 'Mover para sul');
});
mapTest('teclado: os pontos são uma só paragem, e as setas passam por todos', { files: many }, async (page) => {
  await open(page);
  assert.equal(await page.run(() => document.querySelectorAll('.mapa-ponto[tabindex="0"]').length), 1);
  await page.run(() => document.querySelector('.mapa-tela').focus());
  let tabs = 0;
  do { await page.press('Tab'); tabs++; } while (tabs < 12 && !(await page.run(() => document.activeElement.matches('.mapa-ponto'))));
  assert.ok(tabs <= 7, `${tabs} Tabs`);
  const all = (await marks(page)).map((m) => m.name), met = new Set([await page.focused()]);
  for (let i = 1; i < all.length; i++) { await page.press('ArrowRight'); met.add(await page.focused()); }
  assert.deepEqual([...met].sort(), all.sort());
});
mapTest('com pouca altura não há folha: o mapa e a seguir a lista', { width: 320, height: 256 }, async (page) => {
  await open(page);
  const { active, map, list, wide } = await page.run(() => { const r = (s) => document.querySelector(s).getBoundingClientRect().toJSON(); return { active: document.querySelector('pull-sheet').active, map: r('area-map'), list: r('.resultados'), wide: document.documentElement.scrollWidth }; });
  assert.ok(!active && map.bottom <= list.top && map.height <= 256 && wide <= 320, JSON.stringify({ active, map, list, wide }));
  await page.click('button', 'Ver tudo');
});
mapTest('telemóvel pequeno a meia altura: botões inteiros e a zona à vista', { width: 320, height: 568 }, async (page) => {
  await open(page);
  for (const name of ['Ampliar', 'Afastar', 'Ver tudo', 'Mover com botões']) await page.click('button', name);
  await page.click('button', 'Ver tudo');
  await still(page);
  assert.equal(sum(await marks(page)), 7);
  assert.ok((await marks(page)).every((m) => m.free), JSON.stringify(await marks(page)));
  const { credit, sheet } = await page.run(() => ({ credit: document.querySelector('.mapa-credito').getBoundingClientRect().toJSON(), sheet: document.querySelector('pull-sheet').getBoundingClientRect().top }));
  assert.ok(credit.height < 24 && credit.bottom <= sheet, JSON.stringify({ credit, sheet }));
});
mapTest('a tela tem o mapa: destaca a zona escolhida e o círculo de uma zona aproximada', {}, async (page) => {
  await open(page, '#/pesquisar?mapa=1');
  // Terra entre nomes, longe de pontos: em Bragança.
  const inside = { lat: 41.62, lng: -6.72 }, sea = { lat: 41.62, lng: -9.1 };
  const land = await pixel(page, inside);
  assert.equal(land[3], 255);
  assert.ok(differ(land, await pixel(page, sea)) > 15, 'terra e mar iguais');
  await page.open(BRAGANCA);
  await still(page);
  const chosen = await pixel(page, inside);
  await page.run(() => { document.querySelector('area-map').area = []; });
  await page.waitFor('a zona escolhida deixar de se distinguir', async () => differ(chosen, await pixel(page, inside)) > 8);
  // s50 é aproximado; s46 é exato.
  const map = (id) => page.run((v) => document.querySelector('area-map').select(v), id);
  await map('s50');
  await still(page);
  await page.run(() => { const m = document.querySelector('area-map'); m.close(); m.place = { lat: 41.17, lng: -7.05, zoom: 12.5 }; });
  await still(page);
  const edge = { lat: 41.17 + .0072, lng: -7.05 + .002 }, bare = await pixel(page, edge);
  await map('s50');
  await page.waitFor('o círculo', async () => differ(bare, await pixel(page, edge)) > 4);
});
mapTest('a lista e o mapa realçam-se um ao outro', {}, async (page) => {
  await open(page);
  const over = async (selector) => { const [x, y] = await middle(page, selector); await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' }); };
  await over('listing-card[data-id=s28] .servico-imagem');
  await page.until('o ponto aceso', () => /Cano da Serra|resultados/.test(document.querySelector('.mapa-aceso')?.ariaLabel));
  await over('.mapa-credito');
  await page.until('nenhum aceso', () => !document.querySelector('.mapa-aceso'));
  const lone = await page.run(() => { const el = document.querySelector('.mapa-ponto:not(.mapa-conta, .mapa-fora)'); el.id = 'alvo'; return el.ariaLabel.split(',')[0]; });
  await over('#alvo');
  await page.until('o cartão realçado', (name) => document.querySelector('listing-card.apontado h3')?.innerText === name, lone);
  await over('.mapa-credito');
  await page.until('nenhum realçado', () => !document.querySelector('listing-card.apontado'));
});
mapTest('“Atualizar ao mover o mapa” procura logo, sem botão', {}, async (page) => {
  await open(page);
  await page.click('checkbox', 'Atualizar ao mover o mapa');
  await drag(page, await middle(page, '.mapa-tela'), [0, 260]);
  await page.get('button', 'Zona do mapa, retirar filtro');
  await page.until('a lista só com o que se vê', () => { const n = document.querySelectorAll('listing-card').length; return n > 0 && n < 7; });
  assert.equal((await page.all('button', 'Procurar nesta zona')).length, 0);
});
mapTest('os nomes do mar e de Espanha leem-se, em claro e em escuro', {}, async (page) => {
  await open(page);
  for (const mode of ['light', 'dark']) {
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: mode }] });
    const ratios = await page.run(() => {
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const light = (name) => { c.fillStyle = getComputedStyle(document.querySelector(`.mapa-cor-${name}`)).color; c.fillRect(0, 0, 1, 1); const [r, g, b] = [...c.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= .04045 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
      const text = light('nome-mar');
      return ['mar', 'costa', 'vizinho'].map((n) => { const back = light(n); return (Math.max(text, back) + .05) / (Math.min(text, back) + .05); });
    });
    assert.ok(ratios.every((v) => v >= 4.5), `${mode}: ${ratios}`);
  }
});
mapTest('a contagem só se anuncia quando se para de escrever', {}, async (page) => {
  await open(page);
  await page.sees('7 resultados');
  await new Promise((ok) => setTimeout(ok, 700));
  await page.run(() => { window.ditos = []; const el = document.querySelector('[data-total]'); new MutationObserver(() => window.ditos.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true }); });
  await page.click('searchbox', 'Que serviço procura?');
  for (const text of 'cano') await page.send('Input.insertText', { text });
  await page.until('um anúncio', () => window.ditos.length > 0);
  await new Promise((ok) => setTimeout(ok, 600));
  assert.equal((await page.run(() => window.ditos)).length, 1);
});
mapTest('ao mudar de página, a pesquisa e o mapa saem da memória', {}, async (page) => {
  await page.open('#/');
  await page.run(() => { window.vistos = []; });
  for (let i = 0; i < 4; i++) {
    await page.run((a) => { location.hash = a; }, BRAGANCA);
    await still(page);
    await page.run(() => { const m = document.querySelector('area-map'); window.tela = m.canvas; window.vistos.push(new WeakRef(m), new WeakRef(document.querySelector('.pesquisa'))); });
    await page.run(() => { location.hash = '#/guardados'; });
    await page.until('sair da pesquisa', () => !document.querySelector('.pesquisa'));
    assert.equal(await page.run(() => { const { width } = window.tela; window.tela = null; return width; }), 0);
  }
  await page.ready();
  await page.waitFor('ficarem livres', async () => { await page.send('HeapProfiler.collectGarbage'); return page.run(() => window.vistos.every((v) => !v.deref())); });
});
mapTest('“Onde?” aceita um concelho ou uma freguesia, com sugestões', {}, async (page) => {
  const go = async (where, wanted) => {
    await page.open('#/');
    await page.fill('combobox', 'Onde?', where);
    await page.click('button', 'Procurar');
    await page.until(`${where}: ${wanted}`, (w) => decodeURIComponent(location.hash).includes(w), wanted);
  };
  await page.open('#/');
  await page.fill('combobox', 'Onde?', 'Miran');
  await page.until('as sugestões', () => [...document.querySelectorAll('search-box option')].some((o) => o.value === 'Mirandela, Bragança'));
  await go('Mirandela, Bragança', 'distrito=braganca&concelho=mirandela');
  await go('Mirandela', 'distrito=braganca&concelho=mirandela');
  await go('Izeda', 'distrito=braganca&concelho=braganca');
  await go('Bragança', 'distrito=braganca');
  assert.equal(await page.run(() => location.hash.includes('concelho')), false);
  await go('Sítio Nenhum', 'q=em+Sítio+Nenhum');
});
mapTest('sem ninguém no concelho pedido, mostra os mais próximos com a distância; uma freguesia não precisa de “em”', {}, async (page) => {
  await open(page, `#/pesquisar?mapa=1&q=${encodeURIComponent('torneira em Mirandela')}`);
  await page.sees('Sem resultados em Mirandela');
  await page.until('a distância', () => /a \d+ km de Mirandela/.test(document.querySelector('listing-card').innerText));
  await page.fill('searchbox', 'Que serviço procura?', 'torneira Izeda');
  await page.sees('fica no concelho de Bragança');
});
mapTest('depois de aberto uma vez, o mapa funciona sem rede', {}, async (page, site) => {
  await page.open('#/');
  await page.until('o site ficar guardado', () => !!navigator.serviceWorker?.controller);
  assert.deepEqual(await page.run(async () => (await (await caches.open((await caches.keys())[0])).keys()).filter((r) => r.url.includes('/data/mapa/')).length), 0);
  await open(page);
  await site.stop();
  await page.reload();
  await still(page);
  assert.equal(sum(await marks(page)), 7);
});
for (const width of [1024, 1180, 1440]) mapTest(`a ${width} px, os botões do mapa não tapam o cartão`, { width, height: 900, files: many }, async (page) => {
  await open(page, '#/pesquisar?mapa=1&q=Bragan%C3%A7a');
  // Amplia o maior grupo até se abrir um cartão.
  for (let i = 0; i < 8 && !(await page.run(() => { const c = document.querySelector('.mapa-cartao'); return !!c && !c.hidden; })); i++) {
    await page.run(() => [...document.querySelectorAll('.mapa-conta')].sort((a, b) => b.textContent - a.textContent)[0].click());
    await still(page);
  }
  await still(page);
  const covered = await page.run(() => {
    const card = document.querySelector('.mapa-cartao'), out = [];
    if (card.hidden) return ['sem cartão'];
    for (const el of [card, ...card.querySelectorAll('a, button')]) {
      const r = el.getBoundingClientRect();
      for (const [x, y] of [[r.left + 6, r.top + 6], [r.right - 6, r.top + 6], [r.x + r.width / 2, r.y + r.height / 2]]) {
        const hit = document.elementFromPoint(x, y);
        if (!card.contains(hit)) out.push(`${el.tagName} ${el.ariaLabel ?? ''}: ${hit?.className}`);
      }
    }
    return out;
  });
  assert.deepEqual(covered, []);
});

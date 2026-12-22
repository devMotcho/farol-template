// A galeria da ficha: cada nível no seu endereço, Voltar fecha um de cada vez, e o foco volta ao sítio.
import assert from 'node:assert/strict';
import { browserTest } from './lib/page.mjs';

const FILE = '#/servico/s01', ALL = 'Todas as imagens (5)', VIEWER = 'Imagens de Torneira Certa';
const hash = (page, wanted) => page.until(`o endereço ${wanted}`, (h) => location.hash === h, wanted);
const opened = (page) => page.run(() => document.querySelectorAll('dialog[open]').length);
const count = (page, text) => page.until(`a conta ${text}`, (t) => document.querySelector('.galeria-visor[open] .galeria-conta')?.textContent.replace(/[^\d/]/g, '').startsWith(t), text);
const photo = (width, height) => (req, res) => { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="teal"/></svg>`); };
/** Dá estas imagens ao primeiro prestador. */
const withImages = (images) => ({ '/data/listings.json': (text) => { const all = JSON.parse(text); all.find((l) => l.id === 's01').images = images; return JSON.stringify(all); } });
const routes = { '/f/1.svg': photo(1200, 800), '/f/2.svg': photo(800, 1200), '/f/3.svg': photo(1600, 900), '/f/4.svg': photo(900, 900) };

browserTest('voltar fecha o visor, depois todas as imagens, e só depois sai da ficha', async (page) => {
  await page.open('#/pesquisar?q=canalizador');
  await page.click('link', 'Torneira Certa');
  await page.arrive('Torneira Certa');
  await page.click('button', 'Ver todas (5)');
  await page.get('dialog', ALL);
  await hash(page, `${FILE}?imagens=todas`);
  await page.click('button', /Casa de banho/, ['dialog', ALL]);
  await page.get('dialog', VIEWER);
  await hash(page, `${FILE}?imagens=todas&imagem=3`);
  await page.click('button', 'Imagem seguinte');
  await count(page, '4/5');
  await page.back();
  await page.hasFocus(/^Abrir: .*Casa de banho/);
  assert.equal(await opened(page), 1);
  await page.back();
  await page.hasFocus('Ver todas (5)');
  assert.equal(await opened(page), 0);
  await hash(page, FILE);
  // Os níveis abertos não podem baralhar o caminho para a lista.
  await page.click('link', 'Voltar aos resultados');
  await page.arrive('Que serviço procura?');
  assert.equal((await page.get('searchbox', 'Que serviço procura?')).value, 'canalizador');
});
browserTest('recarregar com uma imagem aberta mantém o nível e o caminho de volta', async (page) => {
  await page.open('#/pesquisar?q=canalizador');
  await page.click('link', 'Torneira Certa');
  await page.arrive('Torneira Certa');
  await page.click('button', /^Abrir: .*Sifão/);
  await count(page, '2/5');
  await page.reload();
  await count(page, '2/5');
  await page.click('button', 'Fechar', ['dialog', VIEWER]);
  await hash(page, FILE);
  await page.hasFocus(/^Abrir: .*Sifão/);
  await page.click('link', 'Voltar aos resultados');
  await page.arrive('Que serviço procura?');
});
browserTest('um endereço partilhado abre na imagem, e fechar sobe um nível de cada vez', async (page) => {
  await page.open(`${FILE}?imagens=todas&imagem=2`);
  await count(page, '2/5');
  await page.press('Escape');
  await hash(page, `${FILE}?imagens=todas`);
  // Sem um toque antes, o Chrome fecha as duas vistas com um Escape; a galeria volta a abrir a de trás.
  await page.waitFor('ficar só uma vista aberta', async () => (await opened(page)) === 1);
  await page.click('button', 'Fechar', ['dialog', ALL]);
  await hash(page, FILE);
  await page.open(`${FILE}?imagem=99`);
  assert.equal(await opened(page), 0, 'uma imagem que não existe não abre nada');
});
browserTest('só com o teclado: abrir, percorrer, chegar às pontas e fechar', async (page) => {
  await page.open(FILE);
  await page.on(await page.get('button', /^Abrir: Ilustração: Canalização/), function () { this.focus(); });
  await page.press('Enter');
  await count(page, '1/5');
  assert.equal((await page.get('button', 'Imagem anterior')).disabled, true);
  await page.press('ArrowRight');
  await count(page, '2/5');
  await page.press('End');
  await count(page, '5/5');
  assert.equal((await page.get('button', 'Imagem seguinte')).disabled, true);
  await page.press('ArrowRight');
  await page.press('ArrowLeft');
  await count(page, '4/5');
  await page.press('Escape');
  await page.hasFocus(/^Abrir: Ilustração: Canalização/);
  await hash(page, FILE);
});
for (const total of [1, 2, 3, 4, 5, 9]) {
  browserTest(`com ${total} ${total === 1 ? 'imagem' : 'imagens'}, o mosaico não tem buracos`, { files: withImages(Array.from({ length: total }, (_, i) => ({ src: `f/${(i % 4) + 1}.svg`, alt: `Obra ${i + 1}` }))), routes }, async (page) => {
    await page.open(FILE);
    const { area, filled, shown } = await page.run(() => {
      const list = document.querySelector('.galeria-mosaico'), box = list.getBoundingClientRect();
      const places = [...list.children].map((x) => x.getBoundingClientRect()).filter((r) => r.width);
      return { area: box.width * box.height, filled: places.reduce((sum, r) => sum + r.width * r.height, 0), shown: places.length };
    });
    assert.equal(shown, Math.min(total, 5));
    assert.ok(filled / area > 0.95, `só ${Math.round((filled / area) * 100)}% está ocupado`);
    assert.equal((await page.all('button', `Ver todas (${total})`)).length, total > 1 ? 1 : 0);
    assert.ok(!(await page.run(() => document.body.innerText)).includes('Ilustrações de exemplo'), 'são fotografias');
  });
}
browserTest('uma imagem que não abre dá o lugar às outras; sem nenhuma, voltam as ilustrações', { files: withImages(['f/1.svg', 'f/falta.svg', 'f/3.svg'].map((src, i) => ({ src, alt: `Obra ${i + 1}` }))), routes, expect: [/404/] }, async (page, site) => {
  await page.open(FILE);
  await page.get('button', 'Ver todas (2)');
  assert.equal((await page.all('button', 'Abrir: Obra 2')).length, 0);
  Object.assign(site.changes, withImages([{ src: 'f/falta.svg', alt: 'Obra' }]));
  await page.open(FILE);
  await page.get('button', 'Ver todas (5)');
  await page.sees('Ilustrações de exemplo');
  await page.open('#/pesquisar?q=canalizador');
  await page.until('a ilustração no cartão', () => !document.querySelector('.galeria-capa > img') && !!document.querySelector('.servico-imagem svg')?.getClientRects().length);
});
browserTest('uma fotografia amplia-se com o botão e com dois cliques; uma ilustração não', { files: withImages([{ src: 'f/1.svg', alt: 'Obra' }, { src: 'f/2.svg', alt: 'Outra' }]), routes }, async (page) => {
  const wide = () => page.run(() => document.querySelector('.galeria-imagem img').getBoundingClientRect().width);
  await page.open(`${FILE}?imagem=1`);
  await page.until('a fotografia', () => document.querySelector('.galeria-imagem img')?.naturalWidth);
  const before = await wide();
  await page.click('button', 'Ampliar');
  await page.get('button', 'Reduzir');
  assert.ok(await wide() > before * 1.5);
  await page.click('button', 'Reduzir');
  const [x, y] = [400, 350];
  for (const clickCount of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount });
  await page.get('button', 'Reduzir');
  await page.click('button', 'Reduzir');
  await page.click('button', 'Imagem seguinte');
  await count(page, '2/2');
  await page.open('#/servico/s02?imagem=1');
  assert.equal((await page.all('button', 'Ampliar')).length, 0);
});
browserTest('no telemóvel desliza-se entre imagens, com a conta certa', { width: 375, height: 720 }, async (page) => {
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.open(FILE);
  await page.send('Input.synthesizeScrollGesture', { x: 300, y: 200, xDistance: -240, yDistance: 0, gestureSourceType: 'touch', speed: 1200 });
  await page.until('a conta 2 / 5', () => document.querySelector('.galeria-quadro > .galeria-conta').textContent === '2 / 5');
  await page.open(`${FILE}?imagem=2`);
  await count(page, '2/5');
  const touch = (type, x) => page.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 350 }] : [] });
  await touch('touchStart', 300);
  for (const x of [250, 180, 90]) await touch('touchMove', x);
  await touch('touchEnd');
  await count(page, '3/5');
  await hash(page, `${FILE}?imagem=3`);
});
browserTest('partilhar copia a ligação da ficha, sem o nível aberto', { before: () => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } } }); } }, async (page) => {
  await page.open(FILE);
  await page.click('button', 'Partilhar');
  await page.sees('Ligação copiada');
  assert.ok((await page.run(() => window.copied)).endsWith('/#/servico/s01'));
});

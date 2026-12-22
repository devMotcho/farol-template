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
    assert.equal(shown, Math.min(total, 4), 'ao lado do cartão cabem quatro');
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

const REAL = [[1920, 1080], [1440, 900], [1366, 768], [1280, 720], [1366, 650], [1024, 768], [768, 1024], [375, 667], [360, 640], [844, 390], [667, 375], [568, 320]];
browserTest('“Pedir contacto” está inteiro à vista ao abrir a ficha, em todos os ecrãs', async (page) => {
  const wrong = [];
  for (const [width, height] of REAL) {
    await page.size(width, height);
    await page.open(FILE);
    const seen = await page.run(() => [...document.querySelectorAll('.ficha .botao, .ficha-barra .botao')].filter((b) => b.getClientRects().length && b.innerText === 'Pedir contacto').map((b) => {
      const r = b.getBoundingClientRect(), hit = [[r.left + 4, r.top + 4], [r.right - 4, r.bottom - 4]].map(([x, y]) => document.elementFromPoint(x, y));
      return { bottom: Math.round(r.bottom), clear: hit.every((h) => b.contains(h)) };
    }));
    if (seen.length !== 1 || !seen[0].clear || seen[0].bottom > height) wrong.push([width, height, seen]);
  }
  assert.deepEqual(wrong, []);
});
browserTest('o esbatido do fim da página nunca passa por cima de uma ação', async (page) => {
  const wrong = [];
  for (const address of [FILE, '#/contacto?servico=s01', '#/pesquisar', '#/apoio']) for (const [width, height] of [[1280, 620], [1024, 768], [375, 667]]) {
    await page.size(width, height);
    await page.open(address);
    if (address === FILE) await page.until('o botão do mapa', () => { document.querySelector('.ficha-mapa').scrollIntoView(); return document.querySelector('.mapa-acordar'); });
    const found = await page.run(async () => {
      const fade = document.querySelector('.desvanecer-pagina'), bad = new Set();
      fade.style.pointerEvents = 'auto'; // Para elementFromPoint dizer quando é ele que está por cima.
      for (const b of document.querySelectorAll('main .botao, main .ficha-lado, main .contacto-resumo')) {
        if (!b.getClientRects().length) continue;
        b.scrollIntoView({ block: 'end', behavior: 'instant' });
        for (const move of [0, 30, 60, 90, 120]) {
          scrollBy({ top: move ? -30 : 0, behavior: 'instant' });
          await new Promise(requestAnimationFrame);
          const r = b.getBoundingClientRect();
          for (const y of [r.top + 3, (r.top + r.bottom) / 2, r.bottom - 3]) if (y > 0 && y < innerHeight && document.elementFromPoint(r.left + r.width / 2, y) === fade) bad.add(b.innerText.slice(0, 30));
        }
      }
      return [...bad];
    });
    if (found.length) wrong.push([address, width, found]);
  }
  assert.deepEqual(wrong, []);
});
const private1 = (more) => ({ '/data/listings.json': (text) => { const all = JSON.parse(text); Object.assign(all.find((l) => l.id === 's01'), { address: 'Rua do Segredo, 7', lat: 38.72345, lng: -9.13456, exact: false }, more); return JSON.stringify(all); } });
browserTest('sem exact, a ficha não mostra a morada nem a ligação para ela', { files: private1() }, async (page) => {
  await page.open(FILE);
  await page.sees('combina-se com o prestador');
  assert.ok(!(await page.run(() => document.querySelector('main').innerHTML)).match(/Segredo|openstreetmap/));
});
browserTest('com exact, mostra a morada e não diz que se combina', { files: private1({ exact: true }) }, async (page) => {
  await page.open(FILE);
  await page.sees('Rua do Segredo, 7');
  await page.get('link', 'Ver no mapa');
  assert.ok(!(await page.run(() => document.querySelector('main').innerText)).includes('O sítio certo combina-se'));
});
browserTest('cinquenta mudanças entre fichas não acumulam memória', async (page) => {
  await page.open(FILE);
  const visit = async (from, to) => { for (let i = from; i < to; i++) { const id = `s0${(i % 8) + 2}`; await page.run((h) => { location.hash = h; }, `#/servico/${id}`); await page.until(`a ficha ${id}`, (h) => location.hash === h && !!document.querySelector('.ficha-nota') && !document.documentElement.dataset.passagem, `#/servico/${id}`); } };
  const measure = async () => { for (let i = 0; i < 3; i++) await page.send('HeapProfiler.collectGarbage'); return page.send('Memory.getDOMCounters'); };
  await visit(0, 10);
  const before = await measure();
  await visit(10, 60);
  const after = await measure();
  assert.ok(after.nodes - before.nodes < 3000 && after.jsEventListeners - before.jsEventListeners < 100, JSON.stringify({ before, after }));
});
browserTest('se só a versão pequena falhar, mostra-se a grande, na galeria e no cartão', { files: withImages([{ src: 'f/1.svg', alt: 'Obra 1' }, { src: 'f/2.svg', small: 'f/falta.svg', alt: 'Obra 2' }]), routes, expect: [/404/] }, async (page, site) => {
  await page.open(FILE);
  await page.until('a imagem grande', () => { const img = document.querySelector('.galeria-mosaico [data-imagem="1"] img'); return img?.getAttribute('src') === 'f/2.svg' && img.naturalWidth; });
  await page.get('button', 'Ver todas (2)');
  Object.assign(site.changes, withImages([{ src: 'f/1.svg', small: 'f/falta.svg', alt: 'Obra 1' }]));
  await page.open('#/pesquisar?q=canalizador');
  await page.until('a imagem grande no cartão', () => document.querySelector('.galeria-capa > img')?.getAttribute('src') === 'f/1.svg');
});
browserTest('um toque duplo em “Fechar” não carrega no que está por baixo', async (page) => {
  for (const [level, wait, left] of [['?imagem=2', 60, 0], ['?imagem=2', 200, 0], ['?imagens=todas', 60, 0], ['?imagens=todas', 200, 0], ['?imagens=todas&imagem=2', 120, 1]]) for (const shared of [true, false]) {
    if (shared) await page.open(`${FILE}${level}`);
    else {
      await page.open(FILE);
      if (level.includes('todas')) await page.click('button', 'Ver todas (5)');
      if (level.includes('imagem=2')) await page.click('button', /^Abrir: .*Sif/, level.includes('todas') ? ['dialog', ALL] : undefined);
      await hash(page, `${FILE}${level}`);
    }
    await page.until('a vista abrir', () => { const d = [...document.querySelectorAll('dialog[open]')].at(-1); return d && getComputedStyle(d).opacity === '1'; });
    const [x, y] = await page.run(() => { const r = [...document.querySelectorAll('dialog[open]')].at(-1).querySelector('[data-fechar]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const tap = async () => { for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
    await tap();
    await new Promise((ok) => setTimeout(ok, wait));
    await tap();
    await new Promise((ok) => setTimeout(ok, 500));
    assert.equal(await opened(page), left, `${level}, ${wait} ms, ${shared ? 'partilhado' : 'aberto na página'}`);
  }
  // Passado esse instante, o menu abre como sempre.
  await page.open(FILE);
  await page.click('button', 'Abrir menu');
  await page.until('o menu', () => document.querySelectorAll('dialog[open]').length === 1);
});
browserTest('no visor, a ilustração fica inteira dentro da moldura', async (page) => {
  for (const [width, height] of [[844, 390], [1366, 768], [375, 667], [1920, 1080]]) {
    await page.size(width, height);
    await page.open(`${FILE}?imagem=1`);
    const { ratio, inside } = await page.run(() => {
      const r = document.querySelector('.galeria-imagem svg').getBoundingClientRect(), s = document.querySelector('.galeria-imagem').getBoundingClientRect();
      return { ratio: r.width / r.height, inside: r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1 };
    });
    assert.ok(Math.abs(ratio - 1.5) < 0.02 && inside, `${width}×${height}: ${ratio}`);
  }
});
browserTest('uma fotografia ampliada tem nome e percorre-se com as setas a partir de “Reduzir”', { files: withImages([{ src: 'f/1.svg', alt: 'Obra' }, { src: 'f/3.svg', alt: 'Outra' }]), routes }, async (page) => {
  await page.open(`${FILE}?imagem=1`);
  await page.until('a fotografia', () => document.querySelector('.galeria-imagem img')?.naturalWidth);
  await page.click('button', 'Ampliar');
  await page.hasFocus('Reduzir');
  await page.get('region', /ampliada/);
  const at = () => page.run(() => { const s = document.querySelector('.galeria-imagem'); return [s.scrollLeft, s.scrollTop]; });
  const [x, y] = await at();
  await page.press('ArrowRight'); await page.press('ArrowDown');
  await page.waitFor('a fotografia andar', async () => { const [a, b] = await at(); return a > x && b > y; });
  await count(page, '1/2');
  await page.click('button', 'Reduzir');
  assert.equal((await page.all('region', /ampliada/)).length, 0);
});
browserTest('a barra da ficha tem uma linha, e o lugar reservado é o real', async (page) => {
  for (const text of ['normal', 'maior']) for (const [width, height] of [[320, 640], [360, 640], [375, 667], [430, 900], [768, 1024]]) {
    await page.size(width, height);
    await page.open('#/');
    await page.run((t) => localStorage.setItem('farol:prefs', JSON.stringify({ text: t })), text);
    await page.open(FILE);
    const { real, kept, lines, over } = await page.run(() => {
      const bar = document.querySelector('.ficha-barra'), probe = document.body.appendChild(Object.assign(document.createElement('div')));
      probe.style.height = 'var(--barra)';
      const kept = probe.offsetHeight; probe.remove();
      return { real: bar.offsetHeight, kept, lines: new Set([...bar.querySelectorAll('.botao, .botao-icone')].map((b) => Math.round((b.getBoundingClientRect().top + b.getBoundingClientRect().bottom) / 2 / 8))).size, over: document.documentElement.scrollWidth - innerWidth };
    });
    assert.ok(lines === 1 && Math.abs(real - kept) <= 1 && over <= 0, JSON.stringify({ text, width, real, kept, lines, over }));
  }
});

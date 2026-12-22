// Galeria: níveis, encaixe das imagens, grupos, gestos e dados. Só lógica, sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.HTMLElement ??= class {};
globalThis.customElements ??= { define() {} };
const { above, coverOf, fitOf, groupImages, picture, swipeStep, usable, validLevel } = await import('../components/gallery/gallery.js');
const { sceneSet } = await import('../components/illustration/illustration.js');
const { imagesOf, readLevel, writeLevel } = await import('../js/views/photos.js');
const { normalizeData } = await import('../js/core/data.js');
const { readRoute, to } = await import('../js/routes.js');
const { specialties } = JSON.parse(readFileSync(new URL('../data/taxonomy.json', import.meta.url)));

test('só entram imagens que se podem mostrar', () => {
  assert.deepEqual(usable([{ src: 'a.jpg' }, { src: ' ' }, null, {}, { html: '<svg></svg>' }, 'x']).length, 2);
  for (const nothing of [undefined, null, 'a.jpg', {}]) assert.deepEqual(usable(nothing), []);
});
test('se a versão pequena não abrir, há a grande para tentar', () => {
  assert.match(picture({ src: 'a.jpg', small: 'p.jpg' }, { small: true }), /src="p\.jpg"[^>]* data-grande="a\.jpg"/);
  assert.doesNotMatch(picture({ src: 'a.jpg' }, { small: true }) + picture({ src: 'a.jpg', small: 'p.jpg' }), /data-grande/);
});
test('prestadores da mesma especialidade têm capas diferentes, sempre a mesma em cada um', async () => {
  const { data } = await import('../js/core/data.js'), { pictureOf } = await import('../js/wiring.js');
  const all = Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, category: 'casa', specialty: 'canalizacao', images: [] }));
  Object.assign(data, { listings: all, taxonomy: { categories: [], districts: [], specialties } });
  const covers = all.map(pictureOf);
  assert.equal(new Set(covers.slice(0, 5)).size, 5);
  for (let i = 1; i < all.length; i++) assert.notEqual(covers[i], covers[i - 1]);
  for (const [i, l] of all.entries()) {
    const { images } = imagesOf(l);
    assert.ok(covers[i].includes(images[0].html), 'a capa é a primeira da galeria');
    assert.equal(new Set(images.map((x) => x.html)).size, 5, 'e as outras continuam todas lá');
  }
  data.listings = [...all, { ...all[0], id: 'novo' }];
  assert.deepEqual(all.map(pictureOf), covers, 'juntar um prestador no fim não muda as capas dos outros');
  Object.assign(data, { listings: [], taxonomy: { categories: [], districts: [], specialties: [] } });
});
test('uma imagem muito alta ou muito larga mostra-se inteira, sem cortar o que interessa', () => {
  assert.equal(fitOf({ width: 1200, height: 800 }), 'cheia');
  assert.equal(fitOf({ width: 1600, height: 900 }), 'cheia');
  assert.equal(fitOf({ width: 1000, height: 1000 }), 'cheia');
  assert.equal(fitOf({ width: 900, height: 1200 }), 'inteira');
  assert.equal(fitOf({ width: 3000, height: 900 }), 'inteira');
  for (const unknown of [undefined, {}, { width: 0, height: 0 }, { width: 10 }]) assert.equal(fitOf(unknown), 'cheia');
});
test('os grupos seguem a ordem das imagens e o que não tem grupo fica no fim', () => {
  const groups = groupImages([{ src: 1 }, { group: 'Obra' }, { group: 'Equipa' }, { group: 'Obra' }]);
  assert.deepEqual(groups.map((g) => [g.name, g.items.map((x) => x.index)]), [['Obra', [1, 3]], ['Equipa', [2]], ['', [0]]]);
  assert.equal(groupImages([{}, {}]).length, 1);
});
test('um nível que não existe não abre nada', () => {
  assert.deepEqual(validLevel({ all: true, index: 2 }, 5), { all: true, index: 2 });
  assert.deepEqual(validLevel({ index: 5 }, 5), { all: false, index: null });
  assert.deepEqual(validLevel({ index: -1 }, 5), { all: false, index: null });
  assert.deepEqual(validLevel({ all: true, index: 0 }, 1), { all: false, index: 0 }, 'com uma só imagem não há “Ver todas”');
  assert.deepEqual(validLevel(undefined, 0), { all: false, index: null });
});
test('fechar sobe um só nível', () => {
  assert.deepEqual(above({ all: true, index: 3 }), { all: true, index: null });
  assert.deepEqual(above({ all: false, index: 3 }), { all: false, index: null });
  assert.deepEqual(above({ all: true, index: null }), { all: false, index: null });
});
test('o endereço diz o nível e lê-se de volta', () => {
  for (const level of [{ all: false, index: null }, { all: true, index: null }, { all: true, index: 2 }, { all: false, index: 0 }]) {
    const { id, query } = readRoute(to.listing('s01', writeLevel(level)));
    assert.equal(id, 's01');
    assert.deepEqual(readLevel(query), level);
  }
  assert.equal(to.listing('s01', writeLevel({ all: false, index: null })), to.listing('s01'));
  for (const bad of ['imagem=abc', 'imagem=0', 'imagem=-2', 'imagem=1.5', 'imagens=x', '']) assert.deepEqual(readLevel(bad), { all: false, index: null }, bad);
});
test('o gesto só conta se for horizontal e decidido', () => {
  const step = (dx, dy = 0, ms = 300) => swipeStep({ dx, dy, ms, width: 360 });
  assert.deepEqual([step(-120), step(120), step(-50), step(-120, 130), step(-10, 0, 10)], [1, -1, 0, 0, 0]);
  assert.equal(step(-50, 0, 80), 1, 'curto mas rápido');
});
test('os textos das imagens são escapados e a imagem tem medidas e carregamento tardio', () => {
  const bad = '"><img src=x onerror=alert(1)>';
  for (const html of [picture({ src: bad, alt: bad, width: 4, height: 3 }, { named: true }), coverOf({ src: bad, alt: bad })]) assert.equal((html.match(/<img/g) ?? []).length, 1, html);
  const html = picture({ src: 'a.jpg', small: 'p.jpg', alt: 'Obra', width: 1200, height: 800 }, { small: true });
  assert.match(html, /src="p\.jpg" alt="" width="1200" height="800".*loading="lazy"/);
  assert.match(picture({ src: 'a.jpg', small: 'p.jpg', alt: 'Obra' }, { eager: true, named: true }), /src="a\.jpg" alt="Obra".*fetchpriority="high"/);
  assert.doesNotMatch(html, /style=/);
});
test('a capa de um cartão é a primeira imagem, com a ilustração por trás', () => {
  assert.match(coverOf({ src: 'a.jpg' }, '<svg></svg>'), /^<span class="galeria-capa"><img[^>]+><svg><\/svg><\/span>$/);
  assert.equal(coverOf(undefined, '<svg></svg>'), '<svg></svg>');
});
test('cada especialidade tem cinco cenas próprias e diferentes, descritas como ilustrações', () => {
  const drawn = specialties.flatMap((s) => {
    const set = sceneSet(s.id, s.category, s.name);
    assert.equal(set.length, 5, s.id);
    for (const x of set) assert.ok(/^Ilustração: ./.test(x.alt) && x.caption && x.group, `${s.id}: ${x.caption}`);
    return set.map((x) => x.html);
  });
  assert.equal(new Set(drawn).size, drawn.length, 'há cenas repetidas');
  // As cores vêm das classes, os id repetiam-se na página e a política de segurança proíbe estilos no HTML.
  for (const html of drawn) assert.doesNotMatch(html, /undefined|NaN|style=|fill=|\sid=|#[0-9a-f]{3,8}\b/i);
  assert.equal(sceneSet('nova', 'casa').length, 1);
  assert.deepEqual(sceneSet('nova', 'nova'), []);
});
test('sem fotografias, a ficha diz que são ilustrações; com elas, não', () => {
  const own = imagesOf({ name: 'Casa', images: [{ src: 'a.jpg', alt: '' }, { src: 'b.jpg', alt: 'Obra' }] });
  assert.deepEqual([own.note, own.images.map((x) => x.alt)], ['', ['Casa, imagem 1 de 2', 'Obra']]);
  assert.match(imagesOf({ name: 'Casa', category: 'casa', specialty: 'pintura', images: [] }).note, /^Ilustrações de exemplo/);
});
test('images nos dados: aceita só o endereço e ignora o que não tem src', () => {
  const { listings: [l, m] } = normalizeData({ listings: [{ id: 'a', name: 'A', images: ['x.jpg', { src: 'y.jpg', alt: 'Y', width: '800', height: 600 }, { alt: 'sem src' }, null] }, { id: 'b', name: 'B', images: 'x' }] });
  assert.deepEqual(l.images.map((x) => [x.src, x.alt, x.width]), [['x.jpg', '', 0], ['y.jpg', 'Y', 800]]);
  assert.deepEqual(m.images, []);
});

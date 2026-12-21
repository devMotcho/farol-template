import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { hiddenSides } from '../components/scroll-fade/scroll-fade.js';
import { emptyState } from '../components/empty-state/empty-state.js';
import { segmented } from '../components/segmented/segmented.js';
import { categoryCard } from '../components/category-card/category-card.js';
globalThis.HTMLElement ??= class {};
globalThis.customElements ??= { define() {} };
const { activeSlide } = await import('../components/service-carousel/service-carousel.js');
const { fillLoop, partnerCard } = await import('../components/partner-list/partner-list.js');
const { appCard } = await import('../components/app-card/app-card.js');
const { socialLinks } = await import('../components/social-links/social-links.js');
const { transitionKind } = await import('../components/page-transition/page-transition.js');
const { MENU, NAMES, ORDER, PAGES, isInternal, readRoute, to } = await import('../js/routes.js');
const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const folders = readdirSync(new URL('components/', root), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const files = (dir) => readdirSync(new URL(dir, root), { recursive: true }).map((f) => `${dir}${f}`);
test('cada componente tem especificação, estilos e exemplo', () => {
  const css = read('components/index.css'), catalog = read('catalogo/catalogo.js'), index = read('docs/COMPONENTES.md');
  for (const name of folders) {
    const spec = read(`components/${name}/README.md`);
    for (const title of ['Quando usar', 'API', 'Exemplo', 'Estados', 'Usabilidade', 'Acessibilidade']) assert.ok(spec.includes(`## ${title}`), `${name}: ${title}`);
    assert.ok(css.includes(`./${name}/${name}.css`), `${name}: css`);
    assert.ok(catalog.includes(`['${name}',`), `${name}: catálogo`);
    assert.ok(index.includes(`components/${name}/README.md`), `${name}: índice`);
  }
});
test('todos os ficheiros do site funcionam offline', () => {
  const sw = read('sw.js');
  for (const f of ['css/', 'js/', 'components/', 'data/', 'vendor/'].flatMap(files).filter((f) => /\.(css|js|json)$/.test(f))) assert.ok(sw.includes(`'./${f}'`), f);
});
test('ligações da documentação existem', () => {
  const docs = ['README.md', ...files('docs/').filter((f) => f.endsWith('.md')), ...folders.map((n) => `components/${n}/README.md`)];
  for (const d of docs) for (const [, link] of read(d).matchAll(/\]\((?!https?:)([^)#]+)[^)]*\)/g)) assert.ok(existsSync(new URL(link, new URL(d, root))), `${d}: ${link}`);
});
test('esbatimento indica os lados com conteúdo', () => {
  assert.equal(hiddenSides({ position: 0, visible: 100, total: 100 }), '');
  assert.equal(hiddenSides({ position: 0, visible: 100, total: 300 }), 'fim');
  assert.equal(hiddenSides({ position: 90, visible: 100, total: 300 }), 'inicio fim');
  assert.equal(hiddenSides({ position: 199, visible: 100, total: 300 }), 'inicio');
});
test('componentes escapam HTML', () => {
  const bad = '<img src=x onerror=alert(1)>';
  for (const html of [emptyState({ title: bad, text: bad, action: { label: bad } }), segmented({ name: 'a', legend: bad, options: [['x', bad]], value: 'x' }), categoryCard({ id: 'x', name: bad, href: bad, icon: 'casa', total: bad })]) assert.ok(!html.includes('<img'));
});
test('carrossel identifica o cartão ativo', () => {
  const at = (position) => activeSlide({ position, visible: 100, total: 260, centers: [40, 130, 220] });
  assert.deepEqual([at(0), at(80), at(160)], [0, 1, 2]);
});
test('lojas e redes sem endereço não são ligações', () => {
  assert.ok(!appCard({ title: 'a', text: 'b' }).includes('<a '));
  assert.ok(appCard({ title: 'a', text: 'b', app: { ios: 'https://exemplo.test/app' } }).includes('href="https://exemplo.test/app"'));
  assert.equal(socialLinks({ title: 'a', text: 'b', items: [{ network: 'outra' }] }), '');
  assert.ok(!socialLinks({ title: 'a', text: 'b', items: [{ network: 'youtube', href: 'javascript:alert(1)' }] }).includes('<a '));
  assert.ok(!partnerCard({ name: '<img>', area: 'x', href: 'javascript:alert(1)' }).match(/<a |<img>/));
});
test('fila de parceiros repete até dar a volta', () => {
  assert.deepEqual(fillLoop([]), []);
  const cards = fillLoop(['a', 'b', 'c', 'd', 'e']);
  assert.equal(cards.length, 15);
  assert.equal(cards.filter((c) => !c.copy).length, 5);
  assert.ok(partnerCard({ name: 'Casa', area: 'x', href: 'https://exemplo.test' }, true).includes('tabindex="-1"'));
});
test('direção da passagem segue a barra, o detalhe e a sidebar', () => {
  const k = (from, to, more) => transitionKind({ from, to, order: ORDER, ...more });
  assert.equal(k('', 'pesquisar'), 'direita');
  assert.equal(k('apoio', 'guardados'), 'esquerda');
  assert.equal(k('pesquisar', 'pesquisar'), '');
  assert.equal(k('pesquisar', 'servico'), 'entrar');
  assert.equal(k('servico', 'pesquisar', { back: true }), 'sair');
  assert.equal(k('', 'apoio', { menu: true }), 'menu');
});
test('os endereços, o menu e as páginas vêm todos de js/routes.js', () => {
  assert.deepEqual(ORDER, ['', 'pesquisar', 'guardados', 'apoio']);
  assert.deepEqual(MENU.map((p) => p.id), ORDER);
  const views = [...read('js/app.js').match(/const views = \{(.*)\}/)[1].matchAll(/\[NAMES\.(\w+)\]: \w+View/g)].map((m) => NAMES[m[1]]);
  assert.deepEqual(views.sort(), PAGES.map((p) => p.name).sort(), 'cada página tem a sua vista em app.js');
  assert.deepEqual(Object.values(NAMES).sort(), PAGES.map((p) => p.name).sort());
  for (const p of PAGES) assert.ok(p.title && (!p.under || ORDER.includes(p.under)), p.name);
  const built = [to.home(), to.search({ cat: 'casa' }), to.search(), to.listing('s01'), to.contact('s01'), to.saved(), to.compare(['s01', 's02']), to.support(), to.assistant()];
  assert.equal(built.length, Object.keys(to).length + 1);
  for (const href of built) assert.ok(isInternal(href) && PAGES.some((p) => p.name === readRoute(href).name), href);
});

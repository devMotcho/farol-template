import { config } from '../js/config.js';
// Confirma as regras de docs/REGRAS.md que se conseguem verificar com código.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const styles = ['components/', 'css/', 'catalogo/'].flatMap((d) => readdirSync(new URL(d, root), { recursive: true }).filter((f) => f.endsWith('.css')).map((f) => d + f));
const clean = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '');
test('regra 2: cada biblioteca tem licença', () => {
  for (const d of readdirSync(new URL('vendor/', root), { withFileTypes: true }).filter((d) => d.isDirectory())) assert.ok(existsSync(new URL(`vendor/${d.name}/LICENSE`, root)), d.name);
});
test('regra 7: as cores vêm do tema', () => {
  for (const f of styles.filter((f) => !/css\/(tokens|themes)\.css$/.test(f))) {
    const fixed = (clean(f).match(/#[0-9a-f]{3,8}\b/gi) ?? []).filter((c) => !['#fff', '#000', '#111b1c'].includes(c.toLowerCase()));
    assert.deepEqual(fixed, [], f);
  }
});
test('regra 11: só o componente de esbatimento cria zonas que deslizam', () => {
  for (const f of styles.filter((f) => !f.includes('scroll-fade'))) assert.ok(!/overflow(-[xy])?:[^;]*\b(auto|scroll)\b/.test(clean(f)), `${f}: use data-desvanecer`);
});
test('regra 14: o movimento respeita a definição do dispositivo', () => {
  assert.match(read('css/base.css'), /prefers-reduced-motion:\s*reduce\)\s*\{\s*\*\s*\{\s*transition:\s*none\s*!important;\s*animation:\s*none\s*!important/);
  for (const f of readdirSync(new URL('components/', root), { recursive: true }).filter((f) => f.endsWith('.js'))) {
    const js = read(`components/${f}`);
    if (/\.animate\(|AutoScroll\(|startViewTransition\(|behavior: '?smooth/.test(js)) assert.match(js, /calm\(\)|prefers-reduced-motion/, f);
  }
});
test('regra 22: as passagens demoram no máximo 400 ms', () => {
  const css = ['page-transition/page-transition', 'side-nav/side-nav', 'panel/panel'].map((f) => clean(`components/${f}.css`)).join('');
  const times = [...css.matchAll(/(?<![\w.])(\d*\.?\d+)(ms|s)\b/g)].map(([, n, u]) => Number(n) * (u === 's' ? 1000 : 1));
  assert.ok(times.length > 4);
  assert.ok(Math.max(...times) <= 400, String(Math.max(...times)));
});
test('regra 26: categorias e especialidades têm imagem própria', async () => {
  const { icon } = await import('../js/core/icons.js');
  const { categoryScene, specialtyScene } = await import('../components/illustration/illustration.js');
  const { categories, specialties } = JSON.parse(read('data/taxonomy.json'));
  const drawn = [...categories.map((c) => [c.id, categoryScene(c.id)]), ...specialties.map((s) => [s.id, specialtyScene(s.id)])];
  for (const [id, scene] of drawn) assert.ok(scene, `${id}: falta a ilustração`);
  assert.equal(new Set(drawn.map(([, scene]) => scene)).size, drawn.length, 'há ilustrações repetidas');
  for (const c of categories) assert.ok(c.text && c.icon && icon(c.icon).includes('d='), `${c.id}: falta texto ou ícone`);
  for (const s of specialties) assert.ok(categories.some((c) => c.id === s.category), `${s.id}: categoria inexistente`);
});
/** Ficheiros que se carregam ao importar file, incluindo os indiretos. */
function loaded(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, path] of read(file).matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) loaded(new URL(path, new URL(file, 'file:///')).pathname.slice(1), seen);
  return seen;
}
const parts = readdirSync(new URL('components/', root), { recursive: true }).filter((f) => f.endsWith('.js') && f !== 'index.js').map((f) => `components/${f}`);
test('regra 5: um componente não conhece os dados, a configuração, o que está guardado nem os endereços', () => {
  const site = /^js\/(app|config|routes|wiring|views\/.*|core\/(data|store|theme|chat-session|assistant-engine))(\.js)?$/;
  for (const f of parts) {
    assert.deepEqual([...loaded(f)].filter((x) => site.test(x)), [], `${f}: receba isto por propriedades`);
    assert.doesNotMatch(read(f), /#\\?\//, `${f}: receba os endereços já feitos`);
  }
});
test('os endereços só se escrevem em js/routes.js', () => {
  for (const f of readdirSync(new URL('js/', root), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`)) if (!['js/routes.js', 'js/core/links.js'].includes(f)) assert.doesNotMatch(read(f), /#\\?\/(?!\/)/, f);
});
test('a aparência guardada aplica-se antes da primeira pintura', () => {
  for (const page of ['index.html', 'catalogo.html']) {
    const html = read(page), script = html.match(/<script src="js\/first-paint\.js" data-app="([^"]+)"><\/script>/);
    assert.equal(script?.[1], config.id, `${page}: data-app igual a id, em js/config.js`);
    assert.ok(script.index < html.indexOf('rel="stylesheet"'), page);
  }
});
test('um observador usa o último registo que recebe, e não o primeiro, que pode já não ser verdade', () => {
  for (const f of parts) assert.doesNotMatch(read(f), /Observer\(\(\[/, f);
});

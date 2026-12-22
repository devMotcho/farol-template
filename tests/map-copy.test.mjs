// Levar um componente para outro projeto: o que o README manda copiar tem de chegar para ele arrancar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), read = (f) => readFileSync(join(ROOT, f), 'utf8');
const names = readdirSync(join(ROOT, 'components'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const paths = (text) => [...text.matchAll(/`((?:components|js|css|assets|vendor)\/[^`]*)`/g)].map((m) => m[1]);
const guide = read('docs/COMPONENTES.md'), BASE = paths(guide.split(/\n#{2,3} A base\n/)[1].split(/\n#{2,3} /)[0]);

/** Tudo o que um componente pede ao arrancar, direta ou indiretamente. */
function needs(start) {
  const seen = new Set(), wait = [...start];
  while (wait.length) {
    const file = wait.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const [, to] of read(file).matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) wait.push(normalize(join(dirname(file), to)));
  }
  return [...seen];
}
/** O que a secção “Usar noutro projeto” manda copiar, com o que mandam os componentes para que ela remete. */
function copied(name, done = new Set()) {
  if (done.has(name)) return [];
  done.add(name);
  const text = read(`components/${name}/README.md`), part = text.split('## Usar noutro projeto')[1] ?? '';
  const others = [...part.matchAll(/\]\(\.\.\/([\w-]+)\/README\.md#usar-noutro-projeto\)/g)].flatMap((m) => copied(m[1], done));
  return [...paths(part), ...others];
}
test('a base existe', () => { assert.ok(BASE.length > 2, BASE.join()); for (const f of BASE) assert.ok(existsSync(join(ROOT, f)), f); });
for (const name of names) test(`${name}: copiar o que o README diz chega para arrancar`, () => {
  const list = [...BASE, `components/${name}/`, ...copied(name)], own = readdirSync(join(ROOT, 'components', name)).filter((f) => f.endsWith('.js')).map((f) => `components/${name}/${f}`);
  const missing = needs(own).filter((f) => !list.some((p) => f === p || (p.endsWith('/') && f.startsWith(p))));
  assert.deepEqual(missing, []);
});

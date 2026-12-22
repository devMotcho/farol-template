import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (f) => readFile(new URL(`../${f}`, import.meta.url), 'utf8');

test('a imagem Docker leva tudo o que o site usa, e nada mais', async () => {
  const [docker, sw] = await Promise.all([read('Dockerfile'), read('sw.js')]);
  const copied = [...docker.matchAll(/^COPY (.+) \S+$/gm)].flatMap((m) => m[1].split(' ')).filter((f) => f !== 'Caddyfile');
  assert.ok(!copied.includes('.'), 'COPY . publica documentação e ficheiros internos');
  const used = new Set([...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1].split('/')[0]));
  for (const f of [...used, 'index.html', 'sw.js']) assert.ok(copied.includes(f), `falta ${f} no Dockerfile`);
  for (const f of ['docs', 'tests', 'ferramentas', 'package.json', 'CLAUDE.md']) assert.ok(!copied.includes(f), `${f} não é para publicar`);
});

test('a publicação usa a política de segurança dos testes', async () => {
  const [caddy, site] = await Promise.all([read('Caddyfile'), read('tests/browser/lib/site.mjs')]);
  const tested = site.match(/const CSP = "([^"]+)"/)[1];
  assert.ok(caddy.includes(tested), 'Caddyfile e tests/browser/lib/site.mjs têm políticas diferentes');
});

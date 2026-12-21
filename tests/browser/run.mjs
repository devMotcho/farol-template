// npm run test:browser [-- nome…]  Arranca um Chrome, corre os testes e fecha tudo, mesmo que falhem.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { startChrome } from './lib/chrome.mjs';

const here = fileURLToPath(new URL('./', import.meta.url)), names = process.argv.slice(2);
const files = readdirSync(here).filter((f) => f.endsWith('.test.mjs') && (!names.length || names.some((n) => f.includes(n)))).map((f) => here + f);
const stopWith = (message) => { console.error(`\n${message}\n`); process.exit(1); };
if (typeof WebSocket === 'undefined') stopWith(`Estes testes precisam do Node 22 ou superior. Está a usar o ${process.version}.`);
if (!files.length) stopWith(`Nenhum ficheiro de teste corresponde a: ${names.join(', ')}`);

const starting = startChrome();
let tests, code = 1;
// Ligado antes de o Chrome estar pronto, para uma interrupção cedo também o fechar.
const interrupt = async () => { tests?.kill(); await (await starting.catch(() => null))?.stop(); process.exit(130); };
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, interrupt);
const chrome = await starting.catch((e) => stopWith(e.message));
try {
  const parallel = Math.max(1, Math.min(files.length, 5, availableParallelism() >> 1)); // Mais do que isto disputa o mesmo Chrome e demora mais.
  tests = spawn(process.execPath, ['--test', '--test-force-exit', `--test-concurrency=${parallel}`, ...files], { stdio: 'inherit', env: { ...process.env, FAROL_CHROME: chrome.url } });
  code = await new Promise((ok, fail) => { tests.once('error', fail); tests.once('exit', (c) => ok(c ?? 1)); });
} finally { await chrome.stop(); }
process.exit(code);

// Encontra e arranca um Chrome só para os testes, com perfil temporário.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

const MISSING = 'Não encontrei o Chrome nem o Chromium. Instale um deles ou indique o caminho do executável em CHROME_PATH.';

export function findChrome({ env = process.env, platform = process.platform, exists = existsSync } = {}) {
  if (env.CHROME_PATH) {
    if (exists(env.CHROME_PATH)) return env.CHROME_PATH;
    throw new Error(`CHROME_PATH indica um ficheiro que não existe: ${env.CHROME_PATH}`);
  }
  const places = {
    darwin: () => ['/Applications', join(homedir(), 'Applications')].flatMap((d) => ['Google Chrome', 'Google Chrome for Testing', 'Chromium', 'Google Chrome Canary'].map((n) => `${d}/${n}.app/Contents/MacOS/${n}`)),
    win32: () => [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((d) => ['Google\\Chrome', 'Chromium'].map((n) => `${d}\\${n}\\Application\\chrome.exe`)),
  }[platform] ?? (() => [...(env.PATH ?? '').split(delimiter), '/usr/bin', '/usr/local/bin', '/snap/bin'].filter(Boolean).flatMap((d) => ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].map((n) => join(d, n))));
  const found = places().find((p) => exists(p));
  if (!found) throw new Error(MISSING);
  return found;
}

/** Devolve { url, stop() }. stop() pode chamar-se mais de uma vez. */
export async function startChrome() {
  const path = findChrome(), profile = await mkdtemp(join(tmpdir(), 'farol-chrome-'));
  const chrome = spawn(path, [
    '--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-sync', '--disable-extensions', '--disable-component-update', '--disable-background-networking',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--use-mock-keychain', '--password-store=basic', '--mute-audio', '--hide-scrollbars',
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ended = new Promise((ok) => { chrome.once('exit', ok); chrome.once('error', ok); });
  // Última rede: se este processo acabar sem passar por stop(), o Chrome acaba com ele.
  const kill = () => chrome.kill('SIGKILL');
  process.once('exit', kill);
  let stopping;
  const stop = () => (stopping ??= (async () => {
    chrome.kill();
    const late = setTimeout(kill, 3000);
    await ended;
    clearTimeout(late);
    process.off('exit', kill);
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch((e) => console.error(`Perfil temporário por apagar: ${profile} (${e.code})`));
  })());
  try {
    const url = await new Promise((ok, fail) => {
      let log = '';
      const late = setTimeout(() => fail(new Error(`O Chrome não respondeu em 20 segundos.\n${log}`)), 20000);
      const done = (f, v) => { clearTimeout(late); f(v); };
      chrome.stderr.on('data', (d) => {
        if (log.length < 20000) log += d;
        const found = /DevTools listening on (ws:\S+)/.exec(log)?.[1];
        if (found) done(ok, found);
      });
      ended.then(() => done(fail, new Error(`O Chrome fechou ao arrancar (${path}).\n${log}`)));
    });
    return { url, path, stop };
  } catch (e) { await stop(); throw e; }
}

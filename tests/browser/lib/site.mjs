// Servidor estático de um teste, numa porta livre. Pode trocar ficheiros e responder como um servidor a sério.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
// O projeto evita estilos e scripts no HTML para poder usar uma política destas. Aqui é mesmo aplicada.
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'";

const FIXED = ['listings', 'taxonomy', 'faq', 'partners', 'reviews'].map((n) => [`/data/${n}.json`, join(ROOT, 'tests/browser/dados', `${n}.json`)]);

/**
 * Serve dados fixos, de tests/browser/dados/, para os testes não mudarem com os do negócio. realData: usa os de data/.
 * config: código acrescentado a js/config.js · files: { '/caminho': (original) => novo texto } ·
 * routes: { '/caminho': (pedido, resposta, corpo) => {} }.
 */
export async function startSite({ config = '', files = {}, routes = {}, realData = false } = {}) {
  const changes = { ...files }, places = new Map(realData ? [] : FIXED);
  if (config) changes['/js/config.js'] = (text) => `${text}\n${config}`;
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    try {
      if (routes[path]) {
        let body = '';
        for await (const part of req) body += part;
        return await routes[path](req, res, body);
      }
      const file = normalize(join(ROOT, path.endsWith('/') ? `${path}index.html` : path));
      if (!file.startsWith(normalize(ROOT)) || file.slice(ROOT.length).split(sep).some((p) => p.startsWith('.'))) throw new Error('fora do site');
      let content = await readFile(places.get(path) ?? file);
      if (changes[path]) content = changes[path](content.toString('utf8'));
      res.writeHead(200, { 'Content-Type': `${TYPES[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP });
      res.end(content);
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    changes,
    /** Desliga o servidor: para o navegador, é ficar sem rede. */
    stop: () => new Promise((ok) => { server.close(ok); server.closeAllConnections(); }),
  };
}

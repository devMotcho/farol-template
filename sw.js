// Aumente a versão ao acrescentar ou retirar ficheiros. As edições são atualizadas a cada visita com rede.
const CACHE = 'farol-v4';
const FILES = [
  './index.html',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon.svg',
  './css/base.css',
  './css/components/illustrations.css',
  './css/components/listing.css',
  './css/components/navigation.css',
  './css/components/panels.css',
  './css/components/search.css',
  './css/components/support.css',
  './css/themes.css',
  './css/tokens.css',
  './data/faq.json',
  './data/listings.json',
  './data/taxonomy.json',
  './js/app.js',
  './js/components/assistant-panel.js',
  './js/components/filter-form.js',
  './js/components/listing-card.js',
  './js/components/navigation.js',
  './js/components/page-band.js',
  './js/components/search-box.js',
  './js/components/support-form.js',
  './js/components/theme-panel.js',
  './js/config.js',
  './js/core/assistant-engine.js',
  './js/core/color.js',
  './js/core/data.js',
  './js/core/dom.js',
  './js/core/icons.js',
  './js/core/illustrations.js',
  './js/core/search.js',
  './js/core/store.js',
  './js/core/theme.js',
  './js/views/home.js',
  './js/views/listing.js',
  './js/views/saved.js',
  './js/views/search.js',
  './js/views/support.js',
];
const KNOWN = new Set(FILES.map((f) => new URL(f, self.location).pathname));
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('farol-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Rede primeiro; cópia guardada se falhar, der erro 5xx ou demorar mais de 5 segundos.
async function answer(request, key) {
  const cache = await caches.open(CACHE), saved = await cache.match(key);
  try {
    const res = await fetch(request, { cache: 'no-cache', ...(saved && { signal: AbortSignal.timeout(5000) }) });
    if (res.ok) await cache.put(key, res.clone());
    return res.status >= 500 && saved ? saved : res;
  } catch { return saved ?? Response.error(); }
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const root = new URL('./', self.location).pathname;
  const key = url.pathname === root ? root + 'index.html' : url.pathname;
  // APIs e outros endereços passam sem ser guardados.
  if (KNOWN.has(key)) e.respondWith(answer(e.request.mode === 'navigate' ? e.request.url : e.request, key));
});

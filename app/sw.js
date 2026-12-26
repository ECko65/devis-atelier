// version 1.0.15
// Service worker : tout en cache pour le hors ligne. Nouvelle version = nouveau cache.
importScripts('version.js');
const CACHE = 'devis-' + self.APP_VERSION;
const FICHIERS = ['./', 'index.html', 'version.js', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/calcul.js', 'js/donnees.js', 'js/stockage.js', 'js/echange.js', 'js/silhouette.js',
  'fonts/saira-600.woff2', 'fonts/saira-700.woff2', 'fonts/barlow-400.woff2', 'fonts/barlow-500.woff2',
  'fonts/barlow-600.woff2', 'fonts/michroma-400.woff2',
  'icons/icone.svg', 'icons/icone-180.png', 'icons/icone-192.png', 'icons/icone-512.png', 'icons/icone-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('devis-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'maj') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(m => m ||
      (r.mode === 'navigate' ? caches.match('index.html') : null) || fetch(r))
      .then(res => res || fetch(r))
  );
});

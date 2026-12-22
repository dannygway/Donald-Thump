// Offline play for the installed game. Bump VERSION when shipping changes.
const VERSION = 'hollowbell-v3';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'vendor/three.js', ...['game', 'gfx', 'world', 'actors', 'story', 'glyphs', 'audio', 'textures', 'islands', 'items', 'rpg', 'quests'].map(f => `js/${f}.js`),
  'fonts/alegreya-sans-latin-400-normal.woff2', 'fonts/alegreya-sans-latin-700-normal.woff2', 'fonts/grenze-gotisch-latin-500-normal.woff2', 'fonts/grenze-gotisch-latin-700-normal.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Network first so updates land together, cache when offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

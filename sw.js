// Offline cache for the installed game. Bump VERSION whenever index.html changes.
const VERSION = 'game-v24';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const page = e.request.mode === 'navigate';
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (page) { try { const r = await fetch(e.request); cache.put(e.request, r.clone()); return r; } catch (err) { return (await cache.match(e.request)) || (await cache.match('index.html')); } }
    const hit = await cache.match(e.request); if (hit) return hit;
    try { const r = await fetch(e.request); if (r.ok || r.type === 'opaque') cache.put(e.request, r.clone()); return r; } catch (err) { return new Response('', { status: 504 }); }
  })());
});

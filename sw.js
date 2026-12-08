// Serves the unlocked playtest from Cache Storage. The gate page (index.html)
// decrypts payload.bin and puts every file under app/; this worker answers
// requests for app/... from that cache, or sends the visitor back to the gate.
const BUILD = '332cd86e4228';
const CACHE = `plinko-${BUILD}`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const app = new URL('app/', self.registration.scope);
  if (url.origin !== app.origin || !url.pathname.startsWith(app.pathname)) return; // gate, payload, CDN: network
  e.respondWith((async () => {
    let path = url.pathname;
    if (path.endsWith('/')) path += 'index.html';
    const hit = await (await caches.open(CACHE)).match(new URL(path, url.origin).href);
    return hit ?? Response.redirect(self.registration.scope, 302);
  })());
});

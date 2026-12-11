// Serves the unlocked playtest from Cache Storage. The gate page (index.html)
// decrypts payload.bin and puts every file under app/; this worker answers
// requests for app/... from that cache, or sends the visitor back to the gate.
// Offline (proposal 19): the gate page and three.js from the CDN are kept in
// their own cache, so an unlocked device can start the game without a network.
const BUILD = '00eacefc0193';
const CACHE = `plinko-${BUILD}`;
const SHELL = 'legion-shell'; // not cleared by unlocking: nothing in it comes from the payload

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then((c) => c.add(self.registration.scope)).catch(() => {}));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const scope = new URL(self.registration.scope), app = new URL('app/', scope);
  if (url.origin === app.origin && url.pathname.startsWith(app.pathname)) {
    e.respondWith((async () => {
      let path = url.pathname;
      if (path.endsWith('/')) path += 'index.html';
      const hit = await (await caches.open(CACHE)).match(new URL(path, url.origin).href);
      return hit ?? Response.redirect(self.registration.scope, 302);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  const gate = url.origin === scope.origin && (url.pathname === scope.pathname || url.pathname === `${scope.pathname}index.html`);
  const cdn = url.hostname === 'cdn.jsdelivr.net';
  if (!gate && !cdn) return; // payload.bin and the rest: network only
  e.respondWith((async () => {
    const shell = await caches.open(SHELL);
    if (cdn) { // a pinned version: the cached copy is always right
      const hit = await shell.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) shell.put(e.request, r.clone());
      return r;
    }
    try { // the gate: the network first (a new build), the cached copy offline
      const r = await fetch(e.request);
      if (r.ok) shell.put(scope.href, r.clone());
      return r;
    } catch {
      return (await shell.match(scope.href)) ?? Response.error();
    }
  })());
});

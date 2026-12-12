// Serves the unlocked playtest from Cache Storage. The gate page (index.html)
// decrypts payload.bin and puts every file under app/; this worker answers
// requests for app/... from that cache, or sends the visitor back to the gate.
// Offline (proposal 19): the gate page and three.js from the CDN are kept in
// their own cache, so an unlocked device can start the game without a network.
// The home-screen icons and the manifest are kept the same way.
const BUILD = '647654905730';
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
  const own = url.origin === scope.origin;
  const gate = own && (url.pathname === scope.pathname || url.pathname === `${scope.pathname}index.html`);
  const icon = own && (url.pathname === `${scope.pathname}manifest.webmanifest` || url.pathname.startsWith(`${scope.pathname}icons/`)); // the home-screen icon and its manifest
  const cdn = url.hostname === 'cdn.jsdelivr.net';
  if (!gate && !icon && !cdn) return; // payload.bin and the rest: network only
  e.respondWith((async () => {
    const shell = await caches.open(SHELL);
    if (cdn) { // a pinned version: the cached copy is always right
      const hit = await shell.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) shell.put(e.request, r.clone());
      return r;
    }
    const key = gate ? scope.href : url.href;
    try { // the gate and the icons: the network first (a new build), the cached copy offline
      const r = await fetch(e.request);
      if (r.ok) shell.put(key, r.clone());
      return r;
    } catch {
      return (await shell.match(key)) ?? Response.error();
    }
  })());
});

// DarkReave asset cache. Model/texture URLs carry ?v=<content hash> (see game.js), so a cached file is reused until it really changes.
// v2 (David t497u): old caches are purged on activate, and the page itself (index.html) is always revalidated, never served stale.
const CACHE = 'dr-assets-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k); // purge every older cache (dr-assets-v1 ...)
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === 'navigate' || /\/(index\.html|version\.json)$/.test(u.pathname)) { // the page: network first (GitHub Pages' 10-minute browser cache must not keep an old build alive)
    e.respondWith(fetch(new Request(r.url, { cache: 'no-cache' })).catch(() => caches.match(r.url)));
    return;
  }
  if (!/\/models\/|\/[a-z]+\.webp$/.test(u.pathname) || !u.search.includes('v=')) return; // only versioned static art
  e.respondWith((async () => {
    const c = await caches.open(CACHE); const hit = await c.match(r.url);
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok && res.status === 200) { c.put(r.url, res.clone()); // drop older versions of the same file
      const base = u.origin + u.pathname; c.keys().then((ks) => ks.forEach((k) => { if (k.url.startsWith(base + '?') && k.url !== r.url) c.delete(k); })); }
    return res;
  })());
});

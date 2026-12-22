// Zwischenspeicher: einmal geladene Kapitel, Wortkarten und Artikel stehen auch ohne Netz bereit.
// Daten (d/…?v=Fassung) kommen zuerst aus dem Speicher, die Seite selbst zuerst aus dem Netz.
const SHELL = 'safran-seite', DATA = 'safran-daten', PAGE = ['./', 'lesen.css', 'lesen.js', 'hebrew.woff2', 'icon-192.png', 'manifest.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(PAGE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.includes('/d/o/')) return; // Pakete legt die Seite selbst einzeln ab
  const data = u.searchParams.has('v');
  e.respondWith((async () => {
    const c = await caches.open(data ? DATA : SHELL), hit = await c.match(e.request, { ignoreSearch: false }), net = () => fetch(e.request).then(r => { if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r; });
    if (data) return hit || net();
    try { return await Promise.race([net(), ...(hit ? [new Promise((_, no) => setTimeout(() => no(new Error('langsam')), 3000))] : [])]); } catch (err) { if (hit) return hit; throw err; }
  })());
});

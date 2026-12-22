// MAREA sin conexión. Se abre siempre la copia guardada; la página avisa si hay versión nueva y solo la cambia si la persona acepta. Un enlace con ?v= pide la más nueva.
const CACHE = 'marea-1', PAGE = './', FILES = [PAGE, 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => { for (const f of FILES) if (f !== PAGE || !(await c.match(f))) await c.add(new Request(f, { cache: 'reload' })); }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('marea-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') { if (u.pathname === root || u.pathname === root + 'index.html') e.respondWith(page(e)); return; }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
async function page(e) {
  const c = await caches.open(CACHE), old = await c.match(PAGE);
  if (old && !new URL(e.request.url).searchParams.has('v')) return old;
  const net = fetch(e.request.url, { cache: 'no-cache' }).then(async r => { if (!r.ok) throw Error(r.status); await c.put(PAGE, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));                                   // aunque se sirva la copia, la nueva queda lista para la próxima
  if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, 5000, old))]);
}

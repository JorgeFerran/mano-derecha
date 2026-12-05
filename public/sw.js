/**
 * Service worker de Mano Derecha: la app funciona sin conexión (por ejemplo, en ruta por Francia).
 *  - Páginas: primero la red; sin conexión, la copia guardada.
 *  - Archivos estáticos: se sirven de la caché y se actualizan en segundo plano.
 *  - /api/prices: primero la red; sin conexión, los últimos precios conocidos.
 *  - El resto de /api (cuenta, datos guardados) nunca se guarda en caché.
 * Cambia VERSION al publicar cambios grandes para limpiar las cachés viejas.
 */
const VERSION = 'md-v8';
const SHELL = ['/', '/css/styles.css', '/js/app.js', '/manifest.webmanifest', '/img/icon-192.png'];
// En local (desarrollo) siempre se pide primero a la red para ver los cambios al momento.
const DEV = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(req, fallbackKey) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(fallbackKey || req, res.clone());
    return res;
  } catch {
    const hit = await cache.match(fallbackKey || req);
    if (hit) return hit;
    throw new Error('sin conexión');
  }
}
async function staleWhileRevalidate(req, event) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  const update = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => null);
  if (hit) { event.waitUntil(update); return hit; }
  return (await update) || new Response('', { status: 504 });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // La portada se guarda como '/'; otras páginas (legales) con su propia dirección.
  if (req.mode === 'navigate') { e.respondWith(url.pathname === '/' ? networkFirst(req, '/') : networkFirst(req)); return; }
  if (url.origin === location.origin) {
    if (url.pathname === '/api/prices') { e.respondWith(networkFirst(req)); return; }
    if (url.pathname.startsWith('/api/')) return;
    e.respondWith(DEV ? networkFirst(req) : staleWhileRevalidate(req, e));
  }
  // Lo de otros dominios (fuentes de Google) lo gestiona el navegador; sin conexión se usan fuentes del sistema.
});

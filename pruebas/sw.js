// Service worker: permite instalar la app y abrirla aunque la página publicada falle.
//
// Estrategia: "copia guardada primero, actualizar en segundo plano".
//  - La app siempre abre al instante con la copia guardada en el dispositivo.
//  - Al mismo tiempo pide la versión publicada; si llega bien (200), la guarda
//    para la próxima vez que se abra la app.
//  - Si la página publicada no responde o da error (404, 500…), se ignora y la
//    copia guardada sigue intacta.
// Las imágenes y los datos siempre se piden a Google en vivo (no pasan por aquí).
// Versión de PRUEBAS: usa su propio nombre de caché para no borrar ni mezclar
// la copia guardada de la versión principal (comparten el mismo dominio).
const PREFIX = 'pruebas-catalogo-';
const CACHE = PREFIX + 'v1';
const SHELL = [
  './',
  'index.html',
  'styles.css',
  'config.js',
  'js/app.js',
  'js/theme.js',
  'js/util.js',
  'js/fields.js',
  'js/demo.js',
  'js/drive.js',
  'js/camera.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'fonts/newsreader.woff2',
  'fonts/newsreader-italic.woff2',
  'fonts/plex-sans-400.woff2',
  'fonts/plex-sans-500.woff2',
  'fonts/plex-sans-600.woff2',
  'fonts/plex-mono-400.woff2',
  'fonts/plex-mono-500.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Pide la versión publicada y solo la guarda si llegó completa y correcta.
async function refresh(req, cacheKey) {
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res.ok && res.type === 'basic') {
      const c = await caches.open(CACHE);
      await c.put(cacheKey, res.clone());
    }
    return res;
  } catch {
    return null; // sin conexión o página caída
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Abrir la app (navegación): siempre la página principal guardada
  const isNav = req.mode === 'navigate';
  const key = isNav ? new URL('index.html', self.registration.scope).href : req;

  e.respondWith(
    (async () => {
      const cached = await caches.match(key, { ignoreSearch: true });
      const fresh = refresh(isNav ? key : req, key);
      if (cached) {
        e.waitUntil(fresh); // actualiza para la próxima vez, sin hacer esperar
        return cached;
      }
      const res = await fresh;
      return res || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    })()
  );
});

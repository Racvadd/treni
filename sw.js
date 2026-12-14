const CACHE_NAME = 'treni-pwa-v2';
const ASSETS = ['./', './index.html', './manifest.json', './icon.png'];
// Librerie e font esterni: messi in cache per usare l'app (e i grafici) anche offline
const CHART_JS = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
const RUNTIME_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache =>
    cache.addAll(ASSETS).then(() => cache.add(new Request(CHART_JS, { mode: 'no-cors' })).catch(() => {}))
  ));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const sameOrigin = url.origin === self.location.origin;
  const external = RUNTIME_HOSTS.includes(url.hostname);
  if (!sameOrigin && !external) return;

  // Librerie e font esterni: prima la cache (non cambiano), poi la rete
  if (external) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
        }
        return res;
      }))
    );
    return;
  }

  // File dell'app: prima la rete (aggiornamenti subito), la cache se offline
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

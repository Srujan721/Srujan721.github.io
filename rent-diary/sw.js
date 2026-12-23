/* Rent & EMI Diary service worker: offline app shell + serving calendar files to Safari. */
const SHELL = 'rentdiary-shell-v3';
const ICS = 'rentdiary-ics';
const ASSETS = ['./', './index.html', './app.css?v=3', './model.js?v=3', './app.js?v=3', './manifest.webmanifest',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('rentdiary-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/ics/')) {
    e.respondWith(caches.open(ICS).then(c => c.match(url.origin + url.pathname, { ignoreSearch: true }))
      .then(r => r || new Response('Calendar file not found. Go back and tap the calendar button again.', { status: 404 })));
    return;
  }
  if (req.mode === 'navigate') {
    // Network first for the page so updates arrive; fall back to the cached copy offline.
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(SHELL).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)); }
    return res;
  })));
});

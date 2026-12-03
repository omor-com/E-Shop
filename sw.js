// Caches the app shell only. Never caches cross-origin transfers or Range requests.
const VERSION = 'data-burner-1.0.0';
const SHELL = ['./', './index.html', './manifest.webmanifest', './css/app.css', './js/app.js',
  './js/i18n.js', './js/calc.js', './js/db.js', './js/burner.js', './js/speedtest.js',
  './config/app-config.js', './assets/icons/icon-192.png', './assets/icons/icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(SHELL))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skip-waiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || e.request.headers.has('range')) return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)
    .then(res => { if (res.ok) caches.open(VERSION).then(c => c.put(e.request, res.clone())); return res; })
    .catch(() => caches.match('./index.html'))));
});

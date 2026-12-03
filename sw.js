const C = 'vizzion-v13';
const SHELL = ['./', 'index.html', 'style.css?v=5', 'core.js?v=5', 'home.js?v=5', 'earn.js?v=5', 'stats.js?v=5', 'compete.js?v=5', 'social.js?v=5', 'more.js?v=5', 'admin.js?v=5', 'admin2.js?v=5', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

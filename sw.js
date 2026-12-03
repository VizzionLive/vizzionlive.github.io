const C = 'vizzion-v7';
const SHELL = ['./', 'index.html', 'style.css?v=4', 'core.js?v=4', 'home.js?v=4', 'earn.js?v=4', 'stats.js?v=4', 'compete.js?v=4', 'social.js?v=4', 'more.js?v=4', 'admin.js?v=4', 'admin2.js?v=4', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

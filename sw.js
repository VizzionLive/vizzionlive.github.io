const C = 'vizzion-v15';
const SHELL = ['./', 'index.html', 'style.css?v=7', 'core.js?v=7', 'home.js?v=7', 'earn.js?v=7', 'stats.js?v=7', 'compete.js?v=7', 'social.js?v=7', 'more.js?v=7', 'admin.js?v=7', 'admin2.js?v=7', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

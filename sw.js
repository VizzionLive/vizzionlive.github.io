const C = 'vizzion-v18';
const SHELL = ['./', 'index.html', 'style.css?v=10', 'core.js?v=10', 'home.js?v=10', 'earn.js?v=10', 'stats.js?v=10', 'compete.js?v=10', 'social.js?v=10', 'more.js?v=10', 'team.js?v=10', 'live.js?v=10', 'admin.js?v=10', 'admin2.js?v=10', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

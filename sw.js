const C = 'vizzion-v22';
const SHELL = ['./', 'index.html', 'style.css?v=14', 'core.js?v=14', 'home.js?v=14', 'earn.js?v=14', 'stats.js?v=14', 'compete.js?v=14', 'social.js?v=14', 'more.js?v=14', 'team.js?v=14', 'live.js?v=14', 'admin.js?v=14', 'admin2.js?v=14', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

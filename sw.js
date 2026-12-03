const C = 'vizzion-v27';
const SHELL = ['./', 'index.html', 'style.css?v=19', 'core.js?v=19', 'home.js?v=19', 'earn.js?v=19', 'stats.js?v=19', 'compete.js?v=19', 'social.js?v=19', 'more.js?v=19', 'team.js?v=19', 'fun.js?v=19', 'hq.js?v=19', 'live.js?v=19', 'admin.js?v=19', 'admin2.js?v=19', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

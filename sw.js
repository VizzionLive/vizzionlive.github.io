const C = 'vizzion-v21';
const SHELL = ['./', 'index.html', 'style.css?v=13', 'core.js?v=13', 'home.js?v=13', 'earn.js?v=13', 'stats.js?v=13', 'compete.js?v=13', 'social.js?v=13', 'more.js?v=13', 'team.js?v=13', 'live.js?v=13', 'admin.js?v=13', 'admin2.js?v=13', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

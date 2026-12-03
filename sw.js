const C = 'vizzion-v23';
const SHELL = ['./', 'index.html', 'style.css?v=15', 'core.js?v=15', 'home.js?v=15', 'earn.js?v=15', 'stats.js?v=15', 'compete.js?v=15', 'social.js?v=15', 'more.js?v=15', 'team.js?v=15', 'live.js?v=15', 'admin.js?v=15', 'admin2.js?v=15', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

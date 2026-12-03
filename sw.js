const C = 'vizzion-v28';
const SHELL = ['./', 'index.html', 'style.css?v=20', 'core.js?v=20', 'home.js?v=20', 'earn.js?v=20', 'stats.js?v=20', 'compete.js?v=20', 'social.js?v=20', 'more.js?v=20', 'team.js?v=20', 'fun.js?v=20', 'hq.js?v=20', 'live.js?v=20', 'admin.js?v=20', 'admin2.js?v=20', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

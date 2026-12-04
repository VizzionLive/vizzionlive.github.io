const C = 'vizzion-v44';
const SHELL = ['./', 'index.html', 'style.css?v=36', 'core.js?v=36', 'home.js?v=36', 'earn.js?v=36', 'stats.js?v=36', 'compete.js?v=36', 'social.js?v=36', 'more.js?v=36', 'team.js?v=36', 'fun.js?v=36', 'hq.js?v=36', 'mgr.js?v=36', 'profile.js?v=36', 'live.js?v=36', 'admin.js?v=36', 'admin2.js?v=36', 'notify.js?v=36', 'mgr2.js?v=36', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

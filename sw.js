const C = 'vizzion-v29';
const SHELL = ['./', 'index.html', 'style.css?v=21', 'core.js?v=21', 'home.js?v=21', 'earn.js?v=21', 'stats.js?v=21', 'compete.js?v=21', 'social.js?v=21', 'more.js?v=21', 'team.js?v=21', 'fun.js?v=21', 'hq.js?v=21', 'mgr.js?v=21', 'profile.js?v=21', 'live.js?v=21', 'admin.js?v=21', 'admin2.js?v=21', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

const C = 'vizzion-v39';
const SHELL = ['./', 'index.html', 'style.css?v=31', 'core.js?v=31', 'home.js?v=31', 'earn.js?v=31', 'stats.js?v=31', 'compete.js?v=31', 'social.js?v=31', 'more.js?v=31', 'team.js?v=31', 'fun.js?v=31', 'hq.js?v=31', 'mgr.js?v=31', 'profile.js?v=31', 'live.js?v=31', 'admin.js?v=31', 'admin2.js?v=31', 'notify.js?v=31', 'mgr2.js?v=31', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

const C = 'vizzion-v43';
const SHELL = ['./', 'index.html', 'style.css?v=35', 'core.js?v=35', 'home.js?v=35', 'earn.js?v=35', 'stats.js?v=35', 'compete.js?v=35', 'social.js?v=35', 'more.js?v=35', 'team.js?v=35', 'fun.js?v=35', 'hq.js?v=35', 'mgr.js?v=35', 'profile.js?v=35', 'live.js?v=35', 'admin.js?v=35', 'admin2.js?v=35', 'notify.js?v=35', 'mgr2.js?v=35', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

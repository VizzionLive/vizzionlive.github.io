const C = 'vizzion-v45';
const SHELL = ['./', 'index.html', 'style.css?v=37', 'core.js?v=37', 'home.js?v=37', 'earn.js?v=37', 'stats.js?v=37', 'compete.js?v=37', 'social.js?v=37', 'more.js?v=37', 'team.js?v=37', 'fun.js?v=37', 'hq.js?v=37', 'mgr.js?v=37', 'profile.js?v=37', 'live.js?v=37', 'admin.js?v=37', 'admin2.js?v=37', 'notify.js?v=37', 'mgr2.js?v=37', 'grow.js?v=37', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

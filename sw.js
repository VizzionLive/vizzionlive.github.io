const C = 'vizzion-v48';
const SHELL = ['./', 'index.html', 'style.css?v=40', 'core.js?v=40', 'home.js?v=40', 'earn.js?v=40', 'stats.js?v=40', 'compete.js?v=40', 'social.js?v=40', 'more.js?v=40', 'team.js?v=40', 'fun.js?v=40', 'hq.js?v=40', 'mgr.js?v=40', 'profile.js?v=40', 'live.js?v=40', 'admin.js?v=40', 'admin2.js?v=40', 'notify.js?v=40', 'mgr2.js?v=40', 'grow.js?v=40', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

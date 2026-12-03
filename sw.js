const C = 'vizzion-v34';
const SHELL = ['./', 'index.html', 'style.css?v=26', 'core.js?v=26', 'home.js?v=26', 'earn.js?v=26', 'stats.js?v=26', 'compete.js?v=26', 'social.js?v=26', 'more.js?v=26', 'team.js?v=26', 'fun.js?v=26', 'hq.js?v=26', 'mgr.js?v=26', 'profile.js?v=26', 'live.js?v=26', 'admin.js?v=26', 'admin2.js?v=26', 'notify.js?v=26', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

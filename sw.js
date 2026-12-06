const C = 'vizzion-v55';
const SHELL = ['./', 'index.html', 'style.css?v=47', 'core.js?v=47', 'home.js?v=47', 'earn.js?v=47', 'stats.js?v=47', 'compete.js?v=47', 'social.js?v=47', 'more.js?v=47', 'team.js?v=47', 'fun.js?v=47', 'hq.js?v=47', 'mgr.js?v=47', 'profile.js?v=47', 'live.js?v=47', 'admin.js?v=47', 'admin2.js?v=47', 'notify.js?v=47', 'mgr2.js?v=47', 'grow.js?v=47', 'gallery.js?v=47', 'room.js?v=47', 'install.js?v=47', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

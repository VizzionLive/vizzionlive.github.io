const C = 'vizzion-v53';
const SHELL = ['./', 'index.html', 'style.css?v=45', 'core.js?v=45', 'home.js?v=45', 'earn.js?v=45', 'stats.js?v=45', 'compete.js?v=45', 'social.js?v=45', 'more.js?v=45', 'team.js?v=45', 'fun.js?v=45', 'hq.js?v=45', 'mgr.js?v=45', 'profile.js?v=45', 'live.js?v=45', 'admin.js?v=45', 'admin2.js?v=45', 'notify.js?v=45', 'mgr2.js?v=45', 'grow.js?v=45', 'gallery.js?v=45', 'room.js?v=45', 'install.js?v=45', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

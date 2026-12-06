const C = 'vizzion-v58';
const SHELL = ['./', 'index.html', 'style.css?v=50', 'core.js?v=50', 'home.js?v=50', 'earn.js?v=50', 'stats.js?v=50', 'compete.js?v=50', 'social.js?v=50', 'more.js?v=50', 'team.js?v=50', 'fun.js?v=50', 'hq.js?v=50', 'mgr.js?v=50', 'profile.js?v=50', 'live.js?v=50', 'admin.js?v=50', 'admin2.js?v=50', 'notify.js?v=50', 'mgr2.js?v=50', 'grow.js?v=50', 'gallery.js?v=50', 'bracket.js?v=50', 'room.js?v=50', 'install.js?v=50', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

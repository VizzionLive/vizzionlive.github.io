const C = 'vizzion-v60';
const SHELL = ['./', 'index.html', 'style.css?v=52', 'core.js?v=52', 'home.js?v=52', 'earn.js?v=52', 'stats.js?v=52', 'compete.js?v=52', 'social.js?v=52', 'more.js?v=52', 'team.js?v=52', 'fun.js?v=52', 'hq.js?v=52', 'mgr.js?v=52', 'profile.js?v=52', 'live.js?v=52', 'admin.js?v=52', 'admin2.js?v=52', 'notify.js?v=52', 'mgr2.js?v=52', 'grow.js?v=52', 'gallery.js?v=52', 'bracket.js?v=52', 'room.js?v=52', 'install.js?v=52', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

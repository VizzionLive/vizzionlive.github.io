const C = 'vizzion-v57';
const SHELL = ['./', 'index.html', 'style.css?v=49', 'core.js?v=49', 'home.js?v=49', 'earn.js?v=49', 'stats.js?v=49', 'compete.js?v=49', 'social.js?v=49', 'more.js?v=49', 'team.js?v=49', 'fun.js?v=49', 'hq.js?v=49', 'mgr.js?v=49', 'profile.js?v=49', 'live.js?v=49', 'admin.js?v=49', 'admin2.js?v=49', 'notify.js?v=49', 'mgr2.js?v=49', 'grow.js?v=49', 'gallery.js?v=49', 'bracket.js?v=49', 'room.js?v=49', 'install.js?v=49', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

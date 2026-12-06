const C = 'vizzion-v54';
const SHELL = ['./', 'index.html', 'style.css?v=46', 'core.js?v=46', 'home.js?v=46', 'earn.js?v=46', 'stats.js?v=46', 'compete.js?v=46', 'social.js?v=46', 'more.js?v=46', 'team.js?v=46', 'fun.js?v=46', 'hq.js?v=46', 'mgr.js?v=46', 'profile.js?v=46', 'live.js?v=46', 'admin.js?v=46', 'admin2.js?v=46', 'notify.js?v=46', 'mgr2.js?v=46', 'grow.js?v=46', 'gallery.js?v=46', 'room.js?v=46', 'install.js?v=46', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

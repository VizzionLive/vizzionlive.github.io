const C = 'vizzion-v61';
const SHELL = ['./', 'index.html', 'style.css?v=53', 'core.js?v=53', 'home.js?v=53', 'earn.js?v=53', 'stats.js?v=53', 'compete.js?v=53', 'social.js?v=53', 'more.js?v=53', 'team.js?v=53', 'fun.js?v=53', 'hq.js?v=53', 'mgr.js?v=53', 'profile.js?v=53', 'live.js?v=53', 'admin.js?v=53', 'admin2.js?v=53', 'notify.js?v=53', 'mgr2.js?v=53', 'grow.js?v=53', 'gallery.js?v=53', 'bracket.js?v=53', 'room.js?v=53', 'install.js?v=53', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

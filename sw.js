const C = 'vizzion-v59';
const SHELL = ['./', 'index.html', 'style.css?v=51', 'core.js?v=51', 'home.js?v=51', 'earn.js?v=51', 'stats.js?v=51', 'compete.js?v=51', 'social.js?v=51', 'more.js?v=51', 'team.js?v=51', 'fun.js?v=51', 'hq.js?v=51', 'mgr.js?v=51', 'profile.js?v=51', 'live.js?v=51', 'admin.js?v=51', 'admin2.js?v=51', 'notify.js?v=51', 'mgr2.js?v=51', 'grow.js?v=51', 'gallery.js?v=51', 'bracket.js?v=51', 'room.js?v=51', 'install.js?v=51', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

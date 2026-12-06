const C = 'vizzion-v56';
const SHELL = ['./', 'index.html', 'style.css?v=48', 'core.js?v=48', 'home.js?v=48', 'earn.js?v=48', 'stats.js?v=48', 'compete.js?v=48', 'social.js?v=48', 'more.js?v=48', 'team.js?v=48', 'fun.js?v=48', 'hq.js?v=48', 'mgr.js?v=48', 'profile.js?v=48', 'live.js?v=48', 'admin.js?v=48', 'admin2.js?v=48', 'notify.js?v=48', 'mgr2.js?v=48', 'grow.js?v=48', 'gallery.js?v=48', 'bracket.js?v=48', 'room.js?v=48', 'install.js?v=48', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

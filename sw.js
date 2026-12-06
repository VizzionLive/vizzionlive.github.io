const C = 'vizzion-v52';
const SHELL = ['./', 'index.html', 'style.css?v=44', 'core.js?v=44', 'home.js?v=44', 'earn.js?v=44', 'stats.js?v=44', 'compete.js?v=44', 'social.js?v=44', 'more.js?v=44', 'team.js?v=44', 'fun.js?v=44', 'hq.js?v=44', 'mgr.js?v=44', 'profile.js?v=44', 'live.js?v=44', 'admin.js?v=44', 'admin2.js?v=44', 'notify.js?v=44', 'mgr2.js?v=44', 'grow.js?v=44', 'gallery.js?v=44', 'install.js?v=44', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

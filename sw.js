const C = 'vizzion-v36';
const SHELL = ['./', 'index.html', 'style.css?v=28', 'core.js?v=28', 'home.js?v=28', 'earn.js?v=28', 'stats.js?v=28', 'compete.js?v=28', 'social.js?v=28', 'more.js?v=28', 'team.js?v=28', 'fun.js?v=28', 'hq.js?v=28', 'mgr.js?v=28', 'profile.js?v=28', 'live.js?v=28', 'admin.js?v=28', 'admin2.js?v=28', 'notify.js?v=28', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

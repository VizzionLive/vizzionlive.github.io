const C = 'vizzion-v30';
const SHELL = ['./', 'index.html', 'style.css?v=22', 'core.js?v=22', 'home.js?v=22', 'earn.js?v=22', 'stats.js?v=22', 'compete.js?v=22', 'social.js?v=22', 'more.js?v=22', 'team.js?v=22', 'fun.js?v=22', 'hq.js?v=22', 'mgr.js?v=22', 'profile.js?v=22', 'live.js?v=22', 'admin.js?v=22', 'admin2.js?v=22', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

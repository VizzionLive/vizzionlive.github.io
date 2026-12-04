const C = 'vizzion-v38';
const SHELL = ['./', 'index.html', 'style.css?v=30', 'core.js?v=30', 'home.js?v=30', 'earn.js?v=30', 'stats.js?v=30', 'compete.js?v=30', 'social.js?v=30', 'more.js?v=30', 'team.js?v=30', 'fun.js?v=30', 'hq.js?v=30', 'mgr.js?v=30', 'profile.js?v=30', 'live.js?v=30', 'admin.js?v=30', 'admin2.js?v=30', 'notify.js?v=30', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

const C = 'vizzion-v31';
const SHELL = ['./', 'index.html', 'style.css?v=23', 'core.js?v=23', 'home.js?v=23', 'earn.js?v=23', 'stats.js?v=23', 'compete.js?v=23', 'social.js?v=23', 'more.js?v=23', 'team.js?v=23', 'fun.js?v=23', 'hq.js?v=23', 'mgr.js?v=23', 'profile.js?v=23', 'live.js?v=23', 'admin.js?v=23', 'admin2.js?v=23', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

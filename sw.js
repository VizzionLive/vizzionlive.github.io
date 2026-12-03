const C = 'vizzion-v24';
const SHELL = ['./', 'index.html', 'style.css?v=16', 'core.js?v=16', 'home.js?v=16', 'earn.js?v=16', 'stats.js?v=16', 'compete.js?v=16', 'social.js?v=16', 'more.js?v=16', 'team.js?v=16', 'fun.js?v=16', 'live.js?v=16', 'admin.js?v=16', 'admin2.js?v=16', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

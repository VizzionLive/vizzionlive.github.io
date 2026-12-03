const C = 'vizzion-v26';
const SHELL = ['./', 'index.html', 'style.css?v=18', 'core.js?v=18', 'home.js?v=18', 'earn.js?v=18', 'stats.js?v=18', 'compete.js?v=18', 'social.js?v=18', 'more.js?v=18', 'team.js?v=18', 'fun.js?v=18', 'live.js?v=18', 'admin.js?v=18', 'admin2.js?v=18', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

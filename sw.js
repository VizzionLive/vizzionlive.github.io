const C = 'vizzion-v25';
const SHELL = ['./', 'index.html', 'style.css?v=17', 'core.js?v=17', 'home.js?v=17', 'earn.js?v=17', 'stats.js?v=17', 'compete.js?v=17', 'social.js?v=17', 'more.js?v=17', 'team.js?v=17', 'fun.js?v=17', 'live.js?v=17', 'admin.js?v=17', 'admin2.js?v=17', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

const C = 'vizzion-v46';
const SHELL = ['./', 'index.html', 'style.css?v=38', 'core.js?v=38', 'home.js?v=38', 'earn.js?v=38', 'stats.js?v=38', 'compete.js?v=38', 'social.js?v=38', 'more.js?v=38', 'team.js?v=38', 'fun.js?v=38', 'hq.js?v=38', 'mgr.js?v=38', 'profile.js?v=38', 'live.js?v=38', 'admin.js?v=38', 'admin2.js?v=38', 'notify.js?v=38', 'mgr2.js?v=38', 'grow.js?v=38', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

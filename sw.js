const C = 'vizzion-v40';
const SHELL = ['./', 'index.html', 'style.css?v=32', 'core.js?v=32', 'home.js?v=32', 'earn.js?v=32', 'stats.js?v=32', 'compete.js?v=32', 'social.js?v=32', 'more.js?v=32', 'team.js?v=32', 'fun.js?v=32', 'hq.js?v=32', 'mgr.js?v=32', 'profile.js?v=32', 'live.js?v=32', 'admin.js?v=32', 'admin2.js?v=32', 'notify.js?v=32', 'mgr2.js?v=32', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

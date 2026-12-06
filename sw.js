const C = 'vizzion-v51';
const SHELL = ['./', 'index.html', 'style.css?v=43', 'core.js?v=43', 'home.js?v=43', 'earn.js?v=43', 'stats.js?v=43', 'compete.js?v=43', 'social.js?v=43', 'more.js?v=43', 'team.js?v=43', 'fun.js?v=43', 'hq.js?v=43', 'mgr.js?v=43', 'profile.js?v=43', 'live.js?v=43', 'admin.js?v=43', 'admin2.js?v=43', 'notify.js?v=43', 'mgr2.js?v=43', 'grow.js?v=43', 'install.js?v=43', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

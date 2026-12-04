const C = 'vizzion-v42';
const SHELL = ['./', 'index.html', 'style.css?v=34', 'core.js?v=34', 'home.js?v=34', 'earn.js?v=34', 'stats.js?v=34', 'compete.js?v=34', 'social.js?v=34', 'more.js?v=34', 'team.js?v=34', 'fun.js?v=34', 'hq.js?v=34', 'mgr.js?v=34', 'profile.js?v=34', 'live.js?v=34', 'admin.js?v=34', 'admin2.js?v=34', 'notify.js?v=34', 'mgr2.js?v=34', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

const C = 'vizzion-v41';
const SHELL = ['./', 'index.html', 'style.css?v=33', 'core.js?v=33', 'home.js?v=33', 'earn.js?v=33', 'stats.js?v=33', 'compete.js?v=33', 'social.js?v=33', 'more.js?v=33', 'team.js?v=33', 'fun.js?v=33', 'hq.js?v=33', 'mgr.js?v=33', 'profile.js?v=33', 'live.js?v=33', 'admin.js?v=33', 'admin2.js?v=33', 'notify.js?v=33', 'mgr2.js?v=33', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

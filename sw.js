const C = 'vizzion-v33';
const SHELL = ['./', 'index.html', 'style.css?v=25', 'core.js?v=25', 'home.js?v=25', 'earn.js?v=25', 'stats.js?v=25', 'compete.js?v=25', 'social.js?v=25', 'more.js?v=25', 'team.js?v=25', 'fun.js?v=25', 'hq.js?v=25', 'mgr.js?v=25', 'profile.js?v=25', 'live.js?v=25', 'admin.js?v=25', 'admin2.js?v=25', 'notify.js?v=25', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

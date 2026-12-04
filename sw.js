const C = 'vizzion-v37';
const SHELL = ['./', 'index.html', 'style.css?v=29', 'core.js?v=29', 'home.js?v=29', 'earn.js?v=29', 'stats.js?v=29', 'compete.js?v=29', 'social.js?v=29', 'more.js?v=29', 'team.js?v=29', 'fun.js?v=29', 'hq.js?v=29', 'mgr.js?v=29', 'profile.js?v=29', 'live.js?v=29', 'admin.js?v=29', 'admin2.js?v=29', 'notify.js?v=29', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

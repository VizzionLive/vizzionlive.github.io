const C = 'vizzion-v49';
const SHELL = ['./', 'index.html', 'style.css?v=41', 'core.js?v=41', 'home.js?v=41', 'earn.js?v=41', 'stats.js?v=41', 'compete.js?v=41', 'social.js?v=41', 'more.js?v=41', 'team.js?v=41', 'fun.js?v=41', 'hq.js?v=41', 'mgr.js?v=41', 'profile.js?v=41', 'live.js?v=41', 'admin.js?v=41', 'admin2.js?v=41', 'notify.js?v=41', 'mgr2.js?v=41', 'grow.js?v=41', 'install.js?v=41', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

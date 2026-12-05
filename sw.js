const C = 'vizzion-v47';
const SHELL = ['./', 'index.html', 'style.css?v=39', 'core.js?v=39', 'home.js?v=39', 'earn.js?v=39', 'stats.js?v=39', 'compete.js?v=39', 'social.js?v=39', 'more.js?v=39', 'team.js?v=39', 'fun.js?v=39', 'hq.js?v=39', 'mgr.js?v=39', 'profile.js?v=39', 'live.js?v=39', 'admin.js?v=39', 'admin2.js?v=39', 'notify.js?v=39', 'mgr2.js?v=39', 'grow.js?v=39', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

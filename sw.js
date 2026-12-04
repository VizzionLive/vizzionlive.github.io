const C = 'vizzion-v35';
const SHELL = ['./', 'index.html', 'style.css?v=27', 'core.js?v=27', 'home.js?v=27', 'earn.js?v=27', 'stats.js?v=27', 'compete.js?v=27', 'social.js?v=27', 'more.js?v=27', 'team.js?v=27', 'fun.js?v=27', 'hq.js?v=27', 'mgr.js?v=27', 'profile.js?v=27', 'live.js?v=27', 'admin.js?v=27', 'admin2.js?v=27', 'notify.js?v=27', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

const C = 'vizzion-v50';
const SHELL = ['./', 'index.html', 'style.css?v=42', 'core.js?v=42', 'home.js?v=42', 'earn.js?v=42', 'stats.js?v=42', 'compete.js?v=42', 'social.js?v=42', 'more.js?v=42', 'team.js?v=42', 'fun.js?v=42', 'hq.js?v=42', 'mgr.js?v=42', 'profile.js?v=42', 'live.js?v=42', 'admin.js?v=42', 'admin2.js?v=42', 'notify.js?v=42', 'mgr2.js?v=42', 'grow.js?v=42', 'install.js?v=42', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

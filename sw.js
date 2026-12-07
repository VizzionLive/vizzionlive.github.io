const C = 'vizzion-v62';
const SHELL = ['./', 'index.html', 'style.css?v=54', 'core.js?v=54', 'home.js?v=54', 'earn.js?v=54', 'stats.js?v=54', 'compete.js?v=54', 'social.js?v=54', 'more.js?v=54', 'team.js?v=54', 'fun.js?v=54', 'hq.js?v=54', 'mgr.js?v=54', 'profile.js?v=54', 'live.js?v=54', 'admin.js?v=54', 'admin2.js?v=54', 'notify.js?v=54', 'mgr2.js?v=54', 'grow.js?v=54', 'gallery.js?v=54', 'bracket.js?v=54', 'room.js?v=54', 'install.js?v=54', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // the page itself is always checked with the server, so a new version shows up right away
  const page = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html') || u.pathname.endsWith('.webmanifest');
  const net = page ? fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request);
  e.respondWith(net.then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request).then(m => m || caches.match('index.html'))));
});

const C = 'vizzion-v64';
const SHELL = ['./', 'index.html', 'style.css?v=56', 'core.js?v=56', 'home.js?v=56', 'earn.js?v=56', 'stats.js?v=56', 'compete.js?v=56', 'social.js?v=56', 'more.js?v=56', 'team.js?v=56', 'fun.js?v=56', 'hq.js?v=56', 'mgr.js?v=56', 'profile.js?v=56', 'live.js?v=56', 'admin.js?v=56', 'admin2.js?v=56', 'notify.js?v=56', 'mgr2.js?v=56', 'grow.js?v=56', 'gallery.js?v=56', 'bracket.js?v=56', 'room.js?v=56', 'alerts.js?v=56', 'install.js?v=56', 'manifest.webmanifest', 'icon.png'];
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
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  const jobs = [self.registration.showNotification(d.title || 'Vizzion', { body: d.body || '', icon: 'icon.png', tag: d.id ? 'n' + d.id : undefined, data: { route: d.route || '' } })];
  if (d.unread && self.navigator && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(d.unread).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const route = (e.notification.data && e.notification.data.route) || '';
  const url = new URL(route ? './#' + route : './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    if (w) { w.postMessage({ go: route || 'home' }); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});

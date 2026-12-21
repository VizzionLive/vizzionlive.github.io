(function () {
  /* Vizzion: "Get the app" install guide */
  const KEY = 'vz_install';
  const ua = navigator.userAgent || '';
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const IOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const ANDROID = /Android/i.test(ua);
  const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|Twitter|Line\//i.test(ua);
  const APP_NAME = /Instagram/i.test(ua) ? 'Instagram' : /TikTok|musical_ly|Bytedance/i.test(ua) ? 'TikTok' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'Facebook' : /Snapchat/i.test(ua) ? 'Snapchat' : 'another app';
  const IOS_OTHER = IOS && /CriOS|FxiOS|EdgiOS/i.test(ua);
  const MOBILE = IOS || ANDROID || /Mobi/i.test(ua);
  const URL_ = location.origin + location.pathname;
  let deferred = null, el = null, keyH = null;

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    const b = document.getElementById('vziNative'); if (b) b.classList.remove('hide');
    const o = document.getElementById('vziOr'); if (o) o.classList.remove('hide');
  });
  window.addEventListener('appinstalled', () => { save({ done: 1 }); close(); });

  const SVG = {
    share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
    dots: '<svg viewBox="0 0 24 24" class="fill"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
    hdots: '<svg viewBox="0 0 24 24" class="fill"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>'
  };
  const icon = '<img src="icon.png" alt="">';
  const step = (n, html, ic) => `<li><span class="vzi-n">${n}</span><div>${html}</div>${ic ? `<span class="vzi-ic">${ic}</span>` : ''}</li>`;

  const iosSteps = () => `<ol class="vzi-steps">
    ${step(1, IOS_OTHER ? 'Tap the <b>Share</b> button in the address bar.' : 'Tap the <b>Share</b> button. It’s at the bottom of Safari, or inside the <b>•••</b> menu.', SVG.share)}
    ${step(2, 'Scroll down and tap <b>Add to Home Screen</b>.', SVG.plus)}
    ${step(3, 'Tap <b>Add</b> in the top right corner.', SVG.check)}
    ${step(4, 'Open <b>Vizzion</b> from your home screen and sign in.', icon)}
    ${step(5, 'Tap <b>Turn on notifications</b> so you don’t miss anything.', SVG.check)}
  </ol>`;
  const androidSteps = () => `<button id="vziNative" class="btn primary block ${deferred ? '' : 'hide'}" type="button">${SVG.phone} Install Vizzion</button>
    <p id="vziOr" class="vzi-or ${deferred ? '' : 'hide'}">Or from Chrome’s menu</p>
    <ol class="vzi-steps">
    ${step(1, 'Tap the <b>⋮</b> menu in the top right corner of Chrome.', SVG.dots)}
    ${step(2, 'Tap <b>Add to Home screen</b> or <b>Install app</b>.', SVG.plus)}
    ${step(3, 'Tap <b>Install</b>.', SVG.check)}
    ${step(4, 'Open <b>Vizzion</b> from your home screen and sign in.', icon)}
  </ol>`;

  function close(snooze) {
    if (!el) return;
    if (snooze) { const s = read(); if (!s.done) save(MOBILE ? { snooze: Date.now() } : { done: 1 }); }
    el.remove(); el = null; document.body.style.overflow = '';
    if (keyH) document.removeEventListener('keydown', keyH);
  }

  function open(opts) {
    opts = opts || {};
    if (el) close();
    const plat = opts.platform || (IOS ? 'ios' : ANDROID ? 'android' : 'desktop');
    const inApp = opts.inApp != null ? opts.inApp : IN_APP;
    const iosLike = plat === 'ios' || (plat === 'desktop' && !opts.android);
    let tab = plat === 'android' ? 'android' : 'ios';
    el = document.createElement('div');
    el.className = 'vzi';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'vziT');
    el.innerHTML = `<div class="vzi-card">
      <button class="vzi-x" type="button" aria-label="Close">${SVG.x}</button>
      <img class="vzi-logo" src="icon.png" alt="">
      <h2 id="vziT">Get the Vizzion app</h2>
      <p class="vzi-sub">Add Vizzion to your home screen. It opens full screen like a normal app, one tap away.</p>
      ${inApp ? `<div class="vzi-warn"><b>You’re inside ${opts.appName || APP_NAME}.</b> You can’t add apps from here. Tap ${SVG.hdots.replace('<svg', '<svg class="vzi-inl"')} in the top right corner and choose <b>Open in browser</b>${plat === 'ios' ? ' (Safari)' : plat === 'android' ? ' (Chrome)' : ''}, then follow the steps below.<button class="btn sm mt" id="vziCopy" type="button">Copy link instead</button></div>` : ''}
      ${plat === 'desktop' ? `<div class="vzi-qr"><div class="q" id="vziQr"></div><div>Scan this with your phone’s camera to open Vizzion, then follow the steps for your phone.</div></div>` : ''}
      <div class="seg full mb"><button type="button" data-t="ios">iPhone</button><button type="button" data-t="android">Android</button></div>
      <div id="vziBody"></div>
      <button class="btn primary block" id="vziDone" type="button">I added it</button>
      <button class="btn block" id="vziLater" type="button">Not now</button>
    </div>`;
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const body = el.querySelector('#vziBody');
    const setTab = t => {
      tab = t;
      el.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
      body.innerHTML = t === 'ios' ? iosSteps() : androidSteps();
      const nb = body.querySelector('#vziNative');
      if (nb) nb.onclick = async () => { if (!deferred) return; deferred.prompt(); const r = await deferred.userChoice.catch(() => null); deferred = null; if (r && r.outcome === 'accepted') { save({ done: 1 }); close(); } };
    };
    el.querySelectorAll('.seg button').forEach(b => b.onclick = () => setTab(b.dataset.t));
    setTab(tab);
    el.querySelector('.vzi-x').onclick = () => close(true);
    el.querySelector('#vziLater').onclick = () => close(true);
    el.querySelector('#vziDone').onclick = () => { save({ done: 1 }); close(); };
    el.onclick = e => { if (e.target === el) close(true); };
    const cp = el.querySelector('#vziCopy');
    if (cp) cp.onclick = () => { if (typeof copyText === 'function') copyText(URL_, 'Link copied. Paste it in your browser.'); else navigator.clipboard && navigator.clipboard.writeText(URL_); };
    const qr = el.querySelector('#vziQr');
    if (qr && window.QRCode) { try { new QRCode(qr, { text: URL_, width: 168, height: 168, colorDark: '#05070F', colorLight: '#ffffff' }); } catch (e) {} }
    keyH = e => { if (e.key === 'Escape') close(true); };
    document.addEventListener('keydown', keyH);
    void iosLike;
  }

  function shouldShow() {
    if (standalone()) return false;
    const s = read();
    if (s.done) return false;
    if (s.snooze && Date.now() - s.snooze < 3 * 864e5) return false;
    return true;
  }

  function addLinks() {
    if (standalone()) return;
    for (const id of ['auth', 'wait']) {
      const g = document.getElementById(id);
      if (!g || g.querySelector('.vzi-link')) continue;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'vzi-link'; b.innerHTML = `${SVG.phone} Get Vizzion on your phone`;
      b.onclick = () => open();
      g.appendChild(b);
    }
  }

  window.VzInstall = { open, close, shouldShow, standalone };
  addLinks();
  if (shouldShow()) setTimeout(() => { if (!el && shouldShow()) open(); }, 1200);
})();

/* auto-update: when a newer version of the app is published, load it */
(function () {
  // any script's version changing counts as a new version, not just core.js
  const sig = s => (String(s).match(/[a-z0-9]+\.js\?v=\d+/g) || []).sort().join(',');
  // read the loaded scripts when checking: while this file loads, the scripts after it aren't on the page yet
  const cur = () => sig([...document.scripts].map(s => s.src).join(' '));
  let shown = false;
  async function check(reloadNow) {
    try {
      const t = await (await fetch('index.html?x=' + Date.now(), { cache: 'no-store' })).text();
      const v = sig(t);
      const c = cur();
      if (!c || !v || v === c) return;
      if (reloadNow) { location.reload(); return; }
      if (shown) return; shown = true;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'upd-bar'; b.textContent = 'New version of Vizzion available · Tap to update';
      b.onclick = () => location.reload();
      document.body.appendChild(b);
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(true); });
  setInterval(() => { if (document.visibilityState === 'visible') check(false); }, 3 * 60e3);
  setTimeout(() => check(false), 15000);
})();

/* phone notifications (Web Push). On iPhone this only works in the Home Screen app (iOS 16.4+) */
(function () {
  const KEY = 'vz_push';
  const ua = navigator.userAgent || '';
  const IOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(read(), v))); } catch (e) {} };
  const ub64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  const b64u = buf => { let s = ''; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const V = () => window.Vz || {};
  const say = m => { if (V().toast) V().toast(m); };
  const bell = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';

  // on | off | blocked | needs-install | unsupported
  function state() {
    if (IOS && !standalone()) return 'needs-install';
    if (!supported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'blocked';
    if (Notification.permission === 'granted' && read().on) return 'on';
    return 'off';
  }
  async function uid() { try { const { data } = await V().sb.auth.getSession(); return data.session && data.session.user.id; } catch (e) { return null; } }
  async function subscribe() {
    const sb = V().sb, me = await uid(); if (!sb || !me) throw new Error('Sign in first');
    const reg = await navigator.serviceWorker.ready;
    const { data: key, error } = await sb.rpc('push_public_key');
    if (error || !key) throw new Error('Notifications are not ready yet');
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey && b64u(sub.options.applicationServerKey) !== key) { await sub.unsubscribe().catch(() => {}); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ub64(key) });
    const j = sub.toJSON();
    const r = await sb.rpc('push_subscribe', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: ua });
    if (r.error) throw r.error;
    save({ on: 1, uid: me, at: Date.now() });
  }
  // call straight from a tap: iPhone only shows the Allow box for a direct tap
  async function enable() {
    const st = state();
    if (st === 'needs-install') { if (window.VzInstall) VzInstall.open(); return false; }
    if (st === 'unsupported') { say('This browser can’t get notifications. Use Safari on iPhone or Chrome on Android.'); return false; }
    if (st === 'blocked') { help(); return false; }
    let p = Notification.permission;
    if (p !== 'granted') p = await Notification.requestPermission();
    if (p !== 'granted') { if (p === 'denied') help(); return false; }
    try { await subscribe(); say('Notifications are on'); refresh(); return true; }
    catch (e) { say('Couldn’t turn on notifications: ' + (e.message || e)); return false; }
  }
  async function disable() {
    try {
      const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
      if (sub) { await V().sb.rpc('push_unsubscribe', { p_endpoint: sub.endpoint }); await sub.unsubscribe().catch(() => {}); }
    } catch (e) {}
    save({ on: 0 }); say('Notifications are off'); refresh();
  }
  function help() {
    const t = IOS ? 'Open your iPhone <b>Settings</b> → <b>Notifications</b> → <b>Vizzion</b> → turn on <b>Allow Notifications</b>.' : 'Tap the <b>lock</b> or <b>⋮</b> next to the address bar → <b>Site settings</b> → <b>Notifications</b> → <b>Allow</b>.';
    if (V().sheet) V().sheet('<h3>Notifications are blocked</h3><p class="lbl" style="margin-top:8px">' + t + '</p><button class="btn primary block mt" data-close>Got it</button>');
  }
  function cardHtml() {
    const st = state();
    const txt = { on: 'On for this phone. You’ll get a ping for announcements, tournaments, rewards and team updates.',
      off: 'Get a ping on your phone for announcements, tournaments, rewards and team updates.',
      blocked: 'Notifications are blocked for Vizzion on this phone.',
      'needs-install': 'On iPhone, notifications only work in the app on your Home Screen. Add Vizzion to your Home Screen, open it from there, then turn them on here.',
      unsupported: 'This browser can’t get notifications. Use Safari on iPhone or Chrome on Android.' }[st];
    const btn = { on: '<div class="g2"><button class="btn" type="button" data-push="test">Send a test</button><button class="btn" type="button" data-push="off">Turn off</button></div>',
      off: '<button class="btn primary block" type="button" data-push="on">Turn on notifications</button>',
      blocked: '<button class="btn block" type="button" data-push="help">How to unblock</button>',
      'needs-install': '<button class="btn primary block" type="button" data-push="install">Show me how</button>', unsupported: '' }[st];
    return '<div class="card vzp-card"><div class="chead"><h3>Phone notifications</h3><span class="vzp-dot ' + (st === 'on' ? 'on' : '') + '">' + bell + '</span></div><p class="lbl" style="margin:0 0 12px">' + txt + '</p>' + btn + '</div>';
  }
  function bind(root) {
    (root || document).querySelectorAll('[data-push]').forEach(b => b.onclick = async () => {
      const a = b.dataset.push;
      if (a === 'on') enable(); else if (a === 'off') disable(); else if (a === 'help') help();
      else if (a === 'install') { if (window.VzInstall) VzInstall.open(); }
      else if (a === 'test') { const { error } = await V().sb.rpc('push_test'); say(error ? error.message : 'Test sent. It should pop up in a few seconds.'); }
    });
  }
  function refresh() { document.querySelectorAll('.vzp-card').forEach(c => { const d = document.createElement('div'); d.innerHTML = cardHtml(); const n = d.firstChild; c.replaceWith(n); bind(n); }); }

  function prompt() {
    if (state() !== 'off' || Notification.permission !== 'default') return;
    const s = read(); if (s.snooze && Date.now() - s.snooze < 3 * 864e5) return;
    if (document.querySelector('.vzi') || document.querySelector('.vzp')) return;
    const sh = document.getElementById('sheet'); if (sh && !sh.classList.contains('hide')) return;
    const el = document.createElement('div'); el.className = 'vzp';
    el.innerHTML = '<div class="vzp-card2"><span class="vzp-dot on">' + bell + '</span><div class="vzp-t"><b>Turn on notifications</b><span>Get a ping for announcements, tournaments, rewards and team updates.</span></div><div class="vzp-b"><button class="btn primary" type="button" id="vzpOn">Turn on</button><button class="btn" type="button" id="vzpNo">Not now</button></div></div>';
    document.body.appendChild(el);
    const done = () => el.remove();
    el.querySelector('#vzpOn').onclick = () => { done(); enable(); };
    el.querySelector('#vzpNo').onclick = () => { save({ snooze: Date.now() }); done(); };
  }
  function waitButton() {
    const w = document.getElementById('wait');
    if (!w || w.classList.contains('hide') || w.querySelector('.vzp-wait')) return;
    const st = state(); if (st === 'on' || st === 'unsupported') return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn block vzp-wait'; b.style.marginTop = '12px';
    b.innerHTML = bell + (st === 'needs-install' ? ' Get the app to be notified when you’re in' : ' Notify me when I’m approved');
    b.onclick = () => enable().then(ok => { if (ok) b.remove(); });
    w.appendChild(b);
  }

  // keep the subscription linked to whoever is signed in on this phone
  async function resync() {
    if (!supported() || Notification.permission !== 'granted' || (IOS && !standalone())) return;
    const me = await uid(); if (!me) return;
    const s = read(); if (s.on === 0) return;
    if (s.on && s.uid === me && Date.now() - (s.at || 0) < 864e5) return;
    try { await subscribe(); } catch (e) {}
  }
  const clearBadge = () => { if (document.visibilityState === 'visible' && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); };
  document.addEventListener('visibilitychange', clearBadge); clearBadge();
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const r = e.data && e.data.go; if (r != null && V().go) V().go(r); });

  let tries = 0, prompted = false;
  const tick = setInterval(async () => {
    tries++;
    waitButton();
    const S = V().S;
    if (S && S.me && S.me.id && document.getElementById('view')) {
      if (!prompted) { prompted = true; resync(); setTimeout(prompt, 5000); }
    }
    if (tries > 600) clearInterval(tick);
  }, 2000);

  window.VzPush = { state, enable, disable, cardHtml, bind, refresh };
})();

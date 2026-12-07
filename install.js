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
  const vOf = s => +((String(s).match(/core\.js\?v=(\d+)/) || [])[1] || 0);
  const cur = vOf([...document.scripts].map(s => s.src).join(' '));
  let shown = false;
  async function check(reloadNow) {
    try {
      const t = await (await fetch('index.html?x=' + Date.now(), { cache: 'no-store' })).text();
      const v = vOf(t);
      if (!cur || !v || v <= cur) return;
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

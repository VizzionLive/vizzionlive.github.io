/* Vizzion: steady bottom bar on phones.
   The page itself never scrolls any more. Everything scrolls inside .main, and the bottom bar sits outside that box, so it can't get dragged
   up the screen by scrolling, pop-ups or the keyboard. Bigger screens (side menu instead of the bar) work as before. */
(function () {
  const root = document.documentElement, app = document.getElementById('app'), box = app && app.querySelector('.main');
  if (!app || !box || !window.matchMedia) return;
  const small = window.matchMedia('(max-width:1023px)'), on = () => root.classList.contains('shell');
  const st = document.createElement('style'); st.id = 'shellCss';
  st.textContent = `
html.shell,html.shell body{height:100%;overflow:hidden!important;overscroll-behavior:none}
html.shell body{position:fixed;inset:0;width:100%;min-height:0}
html.shell #app{position:absolute;inset:0}
html.shell .main{height:100%;max-width:none;box-sizing:border-box;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain;padding-left:max(16px,calc(50% - 374px));padding-right:max(16px,calc(50% - 374px))}
html.shell .tabs{position:absolute;transition:opacity .15s}
html.shell.kb .tabs{opacity:0;pointer-events:none}
`;
  document.head.appendChild(st);
  /* the rest of the app scrolls and reads "the window": point that at the box */
  const to = window.scrollTo.bind(window), pageY = () => { const s = document.scrollingElement || root; return s.scrollTop; };
  window.scrollTo = function (...a) { if (!on()) return to(...a); a.length === 1 && a[0] && typeof a[0] === 'object' ? box.scrollTo(a[0]) : box.scrollTo(+a[0] || 0, +a[1] || 0); };
  ['scrollY', 'pageYOffset'].forEach(k => { try { Object.defineProperty(window, k, { configurable: true, get: () => on() ? box.scrollTop : pageY() }); } catch (e) {} });

  function sync() {
    const want = small.matches && !app.classList.contains('hide');
    if (want === on()) return;
    const y = want ? pageY() : box.scrollTop;
    root.classList.toggle('shell', want);
    if (want) { to(0, 0); box.scrollTop = y; } else to(0, y);
  }
  /* the keyboard can leave the whole page pushed up on iPhone: put it back once it closes */
  const typing = () => { const e = document.activeElement; return !!e && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable); };
  const vv = window.visualViewport;
  function settle() {
    if (!on()) return root.classList.remove('kb');
    const open = !!vv && vv.scale < 1.05 && window.innerHeight - vv.height > 140 && typing();
    root.classList.toggle('kb', open);
    if (!open && (pageY() || (vv && vv.offsetTop > 0 && vv.scale < 1.05))) to(0, 0);
  }
  const later = () => { settle(); setTimeout(settle, 120); setTimeout(settle, 450); };
  if (vv) vv.addEventListener('resize', later);
  document.addEventListener('focusin', later); document.addEventListener('focusout', later);
  window.addEventListener('orientationchange', later); window.addEventListener('pageshow', () => { sync(); later(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) later(); });
  small.addEventListener ? small.addEventListener('change', sync) : small.addListener(sync);
  new MutationObserver(sync).observe(app, { attributes: true, attributeFilter: ['class'] });
  sync();
})();

/* Vizzion: "your matchup" at the top of Home for every creator in the bracket: who they battle, a button to follow them, and who they'd face next.
   Shows from when the bracket is made until a day and a half after it starts, and updates by itself while Home is open. */
(function () {
  const { sb, $, S, avatar, go } = Vz;
  const P = Vz.pages, KO = window.KO;
  let timer = null;
  const meH = () => String(S.preview || (S.me && S.me.tiktok_handle) || '').toLowerCase();
  async function find() {
    const me = meH(); if (!me) return null;
    const { data } = await sb.from('ko_brackets').select('id,name,starts_at,state,updated_at').gt('starts_at', new Date(Date.now() - 36 * 3600000).toISOString()).order('starts_at').limit(5);
    return (data || []).find(b => KO.path(KO.fix(b.state), me)) || null;
  }
  function put(b) {
    const html = KO.mine(b, { me: meH(), avatar }), old = $('koMine');
    if (!html) { if (old) old.remove(); return; }
    if (old) old.outerHTML = html;
    else {
      const v = document.querySelector('#view .fade') || $('view');
      const first = [...v.children].find(c => !c.classList.contains('row')); /* right under the greeting */
      first ? first.insertAdjacentHTML('beforebegin', html) : v.insertAdjacentHTML('afterbegin', html);
    }
    KO.wireMine($('koMine'), () => go('ko/' + b.id));
  }
  const _home = P.home;
  if (_home) P.home = async (...a) => {
    const got = find().catch(() => null);
    await _home(...a);
    clearInterval(timer);
    try {
      let b = await got; if (!b || S.route !== 'home') return;
      put(b);
      timer = setInterval(async () => {
        if (S.route !== 'home' || !$('koMine')) return clearInterval(timer);
        if (document.hidden) return;
        const n = await find().catch(() => null);
        if (n && S.route === 'home' && $('koMine') && (n.updated_at !== b.updated_at || (Date.now() >= +new Date(b.starts_at)) !== b._on)) { b = n; b._on = Date.now() >= +new Date(b.starts_at); put(b); }
      }, 20000);
      b._on = Date.now() >= +new Date(b.starts_at);
    } catch (e) { console.warn(e); }
  };
})();

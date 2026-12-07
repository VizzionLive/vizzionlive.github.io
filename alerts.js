/* Vizzion · Creator alerts for managers: no LIVE in days, off pace, inconsistent, tier at risk */
(() => {
const { sb, $, esc, toast, err, I, ico, empty, S, ringAv, isStaff, isAdmin, go, setTitle } = Vz;
const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
const KIND = { idle: 'No LIVE', streak: 'Streak broken', pace: 'Off pace', consistency: 'Inconsistent', short: 'Short LIVEs', tier: 'Tier at risk', drop: 'Diamonds down', dormant: 'Inactive' };
const SEV = { red: 'Urgent', amber: 'Watch', gray: 'Inactive' };
let cache = null, cacheAt = 0, view = { who: 'all', kind: 'all', gray: false };

async function load(force) {
  if (!force && cache && Date.now() - cacheAt < 60e3) return cache;
  const { data, error } = await sb.rpc('my_creator_alerts');
  if (error) throw error;
  cache = data || { items: [] }; cacheAt = Date.now();
  return cache;
}
ui.creatorAlerts = load;

const lastLbl = x => {
  if (x.live) return '<span class="al-live">LIVE now</span>';
  if (!x.last) return 'No LIVE on record';
  const d = new Date(x.last + 'T12:00:00');
  return 'Last LIVE ' + d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

function card(x, all) {
  const al = x.alerts || [];
  return `<div class="card al-item ${x.sev}">
    <div class="al-h"><button class="al-av" type="button" data-cr="${esc(x.handle)}" aria-label="Open @${esc(x.handle)}">${ringAv(x.handle, 42)}</button>
      <div class="al-n"><b>${esc(x.nick || x.handle)}</b><span>@${esc(x.handle)}${all && x.manager ? ' · ' + esc(x.manager) : ''}</span></div>
      <span class="al-sev ${x.sev}">${SEV[x.sev]}</span></div>
    <ul class="al-list">${al.map(a => `<li class="${a.sev}"><i></i><div><b>${esc(a.t)}</b>${a.s ? `<span>${esc(a.s)}</span>` : ''}</div></li>`).join('')}</ul>
    <div class="al-f"><span class="lbl">${lastLbl(x)}</span><div class="al-b">
      ${x.user_id ? `<button class="btn sm primary" type="button" data-dm="${x.user_id}">${I.chat} Message</button>` : `<a class="btn sm" href="https://www.tiktok.com/@${encodeURIComponent(x.handle)}" target="_blank" rel="noopener">${I.ext} TikTok</a>`}
      <button class="btn sm" type="button" data-cr="${esc(x.handle)}">Profile</button></div></div>
  </div>`;
}

function bind(root) {
  root.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => go('chat/' + Vz.dmChannel(b.dataset.dm)));
  root.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => go('creator/' + b.dataset.cr));
}

P.alerts = async () => {
  if (!isStaff()) return go('home');
  setTitle('Creator alerts');
  $('view').innerHTML = '<div class="fade"><div class="card"><div class="lbl">Checking your creators…</div></div></div>';
  let d;
  try { d = await load(true); } catch (e) { return err(e); }
  if (S.route !== 'alerts') return;
  const all = !!d.all;
  const render = () => {
    let items = d.items || [];
    if (all && view.who === 'mine') items = items.filter(x => x.manager_id === S.me.id);
    const counts = { red: 0, amber: 0, gray: 0 }; items.forEach(x => counts[x.sev]++);
    const kinds = {}; items.forEach(x => (x.alerts || []).forEach(a => { if (a.k !== 'dormant') kinds[a.k] = (kinds[a.k] || 0) + 1; }));
    const shown = view.kind === 'all' ? items : items.filter(x => (x.alerts || []).some(a => a.k === view.kind));
    const sec = (sev, title, sub) => { const l = shown.filter(x => x.sev === sev); return l.length ? `<div class="sh"><div><h3>${title}</h3><div class="lbl">${sub}</div></div><span class="al-cnt ${sev}">${l.length}</span></div>${l.map(x => card(x, all)).join('')}` : ''; };
    const grayList = shown.filter(x => x.sev === 'gray');
    $('view').innerHTML = `<div class="fade">
      <div class="hero hq"><div class="cap" style="color:#9CC3FF">Creator alerts</div><h2 style="font-size:21px;margin-top:6px">Who needs a check-in</h2>
        <p class="lbl" style="margin:6px 0 0">Built from LIVE data and updated every few minutes. A valid day is a LIVE of 1 hour or more.</p>
        <div class="al-stats"><div><b class="red">${counts.red}</b><span>Urgent</span></div><div><b class="amber">${counts.amber}</b><span>Watch</span></div><div><b>${counts.gray}</b><span>Inactive 30+ days</span></div></div></div>
      ${all ? `<div class="seg full mb"><button type="button" data-who="all" class="${view.who === 'all' ? 'on' : ''}">All managers</button><button type="button" data-who="mine" class="${view.who === 'mine' ? 'on' : ''}">My creators</button></div>` : ''}
      ${Object.keys(kinds).length ? `<div class="chips mb"><button type="button" data-k="all" class="${view.kind === 'all' ? 'on' : ''}">All</button>${Object.keys(KIND).filter(k => kinds[k]).map(k => `<button type="button" data-k="${k}" class="${view.kind === k ? 'on' : ''}">${KIND[k]} · ${kinds[k]}</button>`).join('')}</div>` : ''}
      ${counts.red + counts.amber === 0 && view.kind === 'all' ? `<div class="card">${empty('check', 'All good', 'Nobody on your team needs a check-in right now.')}</div>` : ''}
      ${sec('red', 'Urgent', 'Reach out today')}
      ${sec('amber', 'Watch', 'Worth a quick message')}
      ${grayList.length ? (view.gray ? sec('gray', 'Inactive 30+ days', 'No LIVE all month') : `<button class="btn block" type="button" id="alGray">Show ${grayList.length} inactive for 30+ days</button>`) : ''}
      <p class="lbl" style="text-align:center;margin:16px 0 4px">Managers get a summary notification every day at 12 PM ET.</p>
    </div>`;
    const v = $('view');
    v.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { view.who = b.dataset.who; render(); });
    v.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { view.kind = b.dataset.k; render(); });
    const g = $('alGray'); if (g) g.onclick = () => { view.gray = true; render(); };
    bind(v);
  };
  render();
};

/* summary card at the top of Manager HQ */
const hq = P.hq;
if (hq) P.hq = async (...a) => {
  const r = await hq(...a);
  try {
    if (!S.route.startsWith('hq')) return r;
    const d = await load();
    const v = $('view'), hero = v && v.querySelector('.fade > .hero');
    if (!S.route.startsWith('hq') || !hero || v.querySelector('.al-hq')) return r;
    let items = (d.items || []).filter(x => x.sev !== 'gray');
    if (d.all) { const mine = items.filter(x => x.manager_id === S.me.id); if (mine.length) items = mine.concat(items.filter(x => x.manager_id !== S.me.id)); }
    const red = items.filter(x => x.sev === 'red').length;
    hero.insertAdjacentHTML('afterend', `<div class="card al-hq"><div class="chead"><div><h3>Creator alerts</h3><div class="lbl">${items.length ? items.length + ' need a check-in' + (red ? ' · ' + red + ' urgent' : '') : 'Everyone is on track'}</div></div>${ico('bolt', red ? 'r' : items.length ? 'o' : 'gr')}</div>
      ${items.slice(0, 3).map(x => `<button class="al-row" type="button" data-cr="${esc(x.handle)}"><span class="al-d ${x.sev}"></span><b>@${esc(x.handle)}</b><span>${esc((x.alerts[0] || {}).t || '')}</span></button>`).join('')}
      ${items.length ? `<button class="btn block mt" type="button" data-go-al>See all alerts</button>` : ''}</div>`);
    const c = v.querySelector('.al-hq'); bind(c);
    const s = c.querySelector('[data-go-al]'); if (s) s.onclick = () => go('alerts');
  } catch (e) {}
  return r;
};
})();

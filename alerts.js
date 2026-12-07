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


/* creators on the roster who haven't joined the app yet */
let niCache = null, niAt = 0, niView = { f: 'all', q: '', who: 'all' };
async function niLoad(force) {
  if (!force && niCache && Date.now() - niAt < 60e3) return niCache;
  const { data, error } = await sb.rpc('creators_not_in_app');
  if (error) throw error;
  niCache = data || { items: [] }; niAt = Date.now(); return niCache;
}
const invite = () => location.origin + location.pathname + '?ref=' + encodeURIComponent(S.me.ref_code || '');
const kfmt = n => n >= 1e6 ? (Math.round(n / 1e5) / 10) + 'M' : n >= 1000 ? Math.round(n / 1000) + 'K' : String(n || 0);
P.notinapp = async () => {
  if (!isStaff()) return go('home');
  setTitle('Not in the app');
  $('view').innerHTML = '<div class="fade"><div class="card"><div class="lbl">Loading your roster…</div></div></div>';
  let d; try { d = await niLoad(true); } catch (e) { return err(e); }
  if (S.route !== 'notinapp') return;
  const all = !!d.all;
  const render = () => {
    let items = d.items || [];
    if (all && niView.who === 'mine') items = items.filter(x => x.manager_id === S.me.id);
    const active = items.filter(x => x.active).length, pend = items.filter(x => x.status === 'pending').length;
    let shown = niView.f === 'active' ? items.filter(x => x.active) : niView.f === 'inactive' ? items.filter(x => !x.active) : niView.f === 'pending' ? items.filter(x => x.status === 'pending') : items;
    const q = niView.q.trim().toLowerCase().replace(/^@/, '');
    if (q) shown = shown.filter(x => x.handle.includes(q) || (x.nick || '').toLowerCase().includes(q));
    const sub = x => [x.status === 'pending' ? '<span class="ni-pend">Signed up · waiting for approval</span>' : '', x.live ? '<span class="al-live">LIVE now</span>' : x.last ? 'Last LIVE ' + new Date(x.last + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'No LIVE this month', x.md ? kfmt(x.md) + ' this month' : ''].filter(Boolean).join(' · ');
    $('view').innerHTML = `<div class="fade">
      <div class="hero hq"><div class="cap" style="color:#9CC3FF">Your roster</div><h2 style="font-size:21px;margin-top:6px">Not in the app yet</h2>
        <p class="lbl" style="margin:6px 0 0">Send them your invite link. When they sign up with their TikTok username, they land in the right group on their own.</p>
        <div class="al-stats"><div><b class="gr">${d.in_app}</b><span>In the app</span></div><div><b class="amber">${items.length}</b><span>Not yet</span></div><div><b>${active}</b><span>Active this month</span></div></div></div>
      <div class="g2 mb"><button class="btn primary" type="button" id="niLink">${I.link} Copy invite link</button><button class="btn" type="button" id="niCopy">${I.copy} Copy usernames</button></div>
      ${all ? `<div class="seg full mb"><button type="button" data-who="all" class="${niView.who === 'all' ? 'on' : ''}">All managers</button><button type="button" data-who="mine" class="${niView.who === 'mine' ? 'on' : ''}">My creators</button></div>` : ''}
      <div class="chips mb"><button type="button" data-f="all" class="${niView.f === 'all' ? 'on' : ''}">All · ${items.length}</button><button type="button" data-f="active" class="${niView.f === 'active' ? 'on' : ''}">Active this month · ${active}</button><button type="button" data-f="inactive" class="${niView.f === 'inactive' ? 'on' : ''}">Inactive · ${items.length - active}</button>${pend ? `<button type="button" data-f="pending" class="${niView.f === 'pending' ? 'on' : ''}">Waiting approval · ${pend}</button>` : ''}</div>
      <label class="fld mb"><input id="niQ" type="search" placeholder="Search a username" value="${esc(niView.q)}" autocomplete="off"></label>
      <div class="card tight" id="niList">${shown.length ? shown.map(x => `<div class="ni-row"><button class="al-av" type="button" data-cr="${esc(x.handle)}">${ringAv(x.handle, 40)}</button>
        <div class="ni-t"><b>${esc(x.nick || x.handle)}</b><span>@${esc(x.handle)}${all && x.manager ? ' · ' + esc(x.manager) : ''}</span><span>${sub(x)}</span></div>
        <a class="btn sm" href="https://www.tiktok.com/@${encodeURIComponent(x.handle)}" target="_blank" rel="noopener">${I.ext} TikTok</a></div>`).join('') : empty('check', items.length ? 'No matches' : 'Everyone is in', items.length ? 'Try another filter or username.' : 'All your creators have joined the app.')}</div>
      <p class="lbl" style="text-align:center;margin:14px 0 4px">Tap TikTok to open their profile and message them your link.</p>
    </div>`;
    const v = $('view');
    $('niLink').onclick = () => { Vz.copyText(invite()); toast('Invite link copied'); };
    $('niCopy').onclick = () => { if (!shown.length) return toast('Nobody to copy'); Vz.copyText(shown.map(x => '@' + x.handle).join('\n')); toast(shown.length + ' usernames copied'); };
    v.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { niView.who = b.dataset.who; render(); });
    v.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { niView.f = b.dataset.f; render(); });
    const qi = $('niQ'); qi.oninput = () => { niView.q = qi.value; const pos = qi.selectionStart; render(); const n = $('niQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
    bind(v);
  };
  render();
};

/* summary cards at the top of Manager HQ */
const hq = P.hq;
if (hq && !hq.vzCards) {
  P.hq = async (...args) => {
    const r = await hq(...args);
    const v = $('view'), hero = () => v && v.querySelector('.fade > .hero');
    try {
      const d = await load();
      if (S.route.startsWith('hq') && hero() && !v.querySelector('.al-hq')) {
        let items = (d.items || []).filter(x => x.sev !== 'gray');
        if (d.all) { const mine = items.filter(x => x.manager_id === S.me.id); if (mine.length) items = mine.concat(items.filter(x => x.manager_id !== S.me.id)); }
        const red = items.filter(x => x.sev === 'red').length;
        hero().insertAdjacentHTML('afterend', `<div class="card al-hq"><div class="chead"><div><h3>Creator alerts</h3><div class="lbl">${items.length ? items.length + ' need a check-in' + (red ? ' · ' + red + ' urgent' : '') : 'Everyone is on track'}</div></div>${ico('bolt', red ? 'r' : items.length ? 'o' : 'gr')}</div>
          ${items.slice(0, 3).map(x => `<button class="al-row" type="button" data-cr="${esc(x.handle)}"><span class="al-d ${x.sev}"></span><b>@${esc(x.handle)}</b><span>${esc((x.alerts[0] || {}).t || '')}</span></button>`).join('')}
          ${items.length ? `<button class="btn block mt" type="button" data-go-al>See all alerts</button>` : ''}</div>`);
        const c = v.querySelector('.al-hq'); bind(c);
        const s = c.querySelector('[data-go-al]'); if (s) s.onclick = () => go('alerts');
      }
    } catch (e) {}
    try {
      const n = await niLoad();
      if (S.route.startsWith('hq') && hero() && !v.querySelector('.ni-hq')) {
        let ni = n.items || []; if (n.all) { const mine = ni.filter(x => x.manager_id === S.me.id); if (mine.length) ni = mine.concat(ni.filter(x => x.manager_id !== S.me.id)); }
        const act = ni.filter(x => x.active).length;
        const after = v.querySelector('.al-hq') || hero();
        after.insertAdjacentHTML('afterend', `<div class="card ni-hq"><div class="chead"><div><h3>Not in the app yet</h3><div class="lbl">${ni.length ? ni.length + ' creator' + (ni.length === 1 ? '' : 's') + (act ? ' · ' + act + ' active this month' : '') : 'Everyone on your roster has joined'}</div></div>${ico('user', ni.length ? 'o' : 'gr')}</div>
          ${ni.slice(0, 3).map(x => `<button class="al-row" type="button" data-cr="${esc(x.handle)}"><span class="al-d ${x.active ? 'amber' : ''}"></span><b>@${esc(x.handle)}</b><span>${x.live ? 'LIVE now' : x.md ? kfmt(x.md) + ' this month' : 'Inactive'}</span></button>`).join('')}
          ${ni.length ? `<div class="g2 mt"><button class="btn" type="button" data-ni-link>${I.link} Copy invite</button><button class="btn" type="button" data-ni-all>See who</button></div>` : ''}</div>`);
        const nc = v.querySelector('.ni-hq'); bind(nc);
        const l1 = nc.querySelector('[data-ni-link]'); if (l1) l1.onclick = () => { Vz.copyText(invite()); toast('Invite link copied'); };
        const l2 = nc.querySelector('[data-ni-all]'); if (l2) l2.onclick = () => go('notinapp');
      }
    } catch (e) {}
    return r;
  };
  P.hq.vzCards = true;
}
})();

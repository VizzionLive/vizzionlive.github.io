(() => {
const { sb, $, esc, fmt, short, hrs, hh, usd, today, monthKey, monthName, daysIn, dayOfMonth, ago, when, dateNice, toast, err, countHtml, I, ico, empty, sh, S, avatar, ringAv, tierOf, tierTag, isStaff, isAdmin, dmChannel, myStats, people, sheet, go, setTitle, copyText } = Vz;
const P = Vz.pages;
const ui = Vz.ui = Vz.ui || {};

/* ---------- helpers ---------- */
const dN = () => dayOfMonth(), dIn = () => daysIn(monthKey(0)), dLast = () => daysIn(monthKey(-1));
const daysAgo = d => d ? Math.round((new Date(today() + 'T12:00:00') - new Date(d + 'T12:00:00')) / 86400000) : null;
function enrich(r) {
  const n = dN(), tier = tierOf({ diamonds: r.last_diamonds, valid_days: r.last_days, live_minutes: r.last_minutes });
  const pace = n ? Math.round(r.cur_diamonds / n * dIn()) : 0, lastAt = r.last_diamonds / dLast() * n;
  const delta = lastAt ? Math.round((r.cur_diamonds / lastAt - 1) * 100) : null, since = daysAgo(r.last_live);
  const flags = [];
  if (since != null ? since >= 3 : (r.cur_days === 0 && n >= 3)) flags.push(since == null ? 'No LIVE this month' : 'No LIVE in ' + since + 'd');
  if (n >= 5 && r.cur_days < Math.floor(n * 0.5)) flags.push('Behind on valid days');
  if (n >= 5 && delta != null && delta <= -30) flags.push('Down ' + Math.abs(delta) + '%');
  return { ...r, tier: tier.name, pace, delta, since, flags, onApp: r.app_status === 'approved' };
}
ui.myManager = ppl => { const m = S.me.manager_id && ppl[S.me.manager_id]; if (m) return m; return Object.values(ppl).find(p => p.role === 'manager' && p.manager_group && p.manager_group === S.me.manager_group) || null; };
ui.managerCard = ppl => {
  if (S.me.role !== 'creator') return '';
  const m = ui.myManager(ppl);
  if (!m) return `<div class="annbar" data-pickmgr="1" style="border-color:rgba(169,139,255,.4);background:linear-gradient(90deg,rgba(169,139,255,.16),rgba(169,139,255,.03))">${ico('user', 'v')}<div style="flex:1;min-width:0"><div class="cap" style="color:#D4C5FF">Creator manager</div><div class="t">Pick your manager</div></div><span class="muted">${I.chev}</span></div>`;
  return `<div class="card row between" style="padding:12px 14px"><div class="row" style="gap:12px;min-width:0">${ringAv(m.tiktok_handle, 40)}<div style="min-width:0"><div class="cap">Your manager</div><div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.display_name || '@' + m.tiktok_handle)}</div></div></div><button class="btn primary sm" data-dm="${m.id}">${I.chat} Message</button></div>`;
};
ui.wireManagerCard = (root, ppl) => {
  root.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => go('chat/' + dmChannel(b.dataset.dm)));
  root.querySelectorAll('[data-pickmgr]').forEach(b => b.onclick = () => {
    const ms = Object.values(ppl).filter(p => p.role === 'manager');
    sheet(`<h3>Pick your manager</h3><p class="lbl">Your manager helps you grow, answers questions and backs your LIVEs. Pick the one who brought you in.</p>${ms.map(m => `<div class="li click" data-m="${m.id}">${avatar(m.tiktok_handle, 44)}<div><div class="t">${esc(m.display_name || '@' + m.tiktok_handle)}</div><div class="s">@${esc(m.tiktok_handle)}${m.manager_group ? ' · ' + esc(m.manager_group) : ''}</div></div><span class="muted">${I.chev}</span></div>`).join('') || empty('users', '', 'No managers yet. Your team will assign one.')}`, (el, close) => el.querySelectorAll('[data-m]').forEach(x => x.onclick = async () => { const { error } = await sb.rpc('choose_manager', { p_manager: x.dataset.m }); if (error) return err(error); S.me.manager_id = x.dataset.m; close(); toast("Done. They've been told."); go(S.route, true); }));
  });
};

/* ---------- manager dashboard ---------- */
let tFilter = 'all', tSort = 'd', tGroup = 'All';
P.team = async () => {
  if (!isStaff()) return go('home');
  setTitle(isAdmin() ? 'All creators' : 'My creators');
  const [{ data, error }, ppl, pf, rc, sp] = await Promise.all([sb.rpc('team_overview'), people(),
    sb.from('task_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    sb.from('rank_claims').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    sb.from('support_requests').select('id', { count: 'exact', head: true }).eq('status', 'open')]);
  if (error) { $('view').innerHTML = `<div class="card">${empty('help', 'Could not load your team', error.message)}</div>`; return; }
  const all = (data || []).map(enrich);
  all.forEach(r => { const lv = (S.live || {})[r.handle]; r.liveNow = !!(lv && lv.is_live); });
  all.forEach(r => { if (r.avatar_url) S.avatars[r.handle] = r.avatar_url; });
  const groups = [...new Set(all.map(r => r.group_name).filter(Boolean))].sort();
  let rows = tGroup === 'All' ? all : all.filter(r => r.group_name === tGroup);
  const tot = rows.reduce((a, r) => (a.d += r.cur_diamonds, a.m += r.cur_minutes, a.l += r.last_diamonds, a.live += r.liveNow ? 1 : 0, a.app += r.onApp ? 1 : 0, a.att += r.flags.length ? 1 : 0, a), { d: 0, m: 0, l: 0, live: 0, app: 0, att: 0 });
  const lastAt = tot.l / dLast() * dN(), tDelta = lastAt ? Math.round((tot.d / lastAt - 1) * 100) : null;
  const view = tFilter === 'live' ? rows.filter(r => r.liveNow) : tFilter === 'att' ? rows.filter(r => r.flags.length) : tFilter === 'off' ? rows.filter(r => !r.onApp) : rows;
  const key = { d: r => r.cur_diamonds, h: r => r.cur_minutes, v: r => r.cur_days, t: r => r.today_diamonds }[tSort];
  view.sort((a, b) => key(b) - key(a));
  const review = (pf.count || 0) + (rc.count || 0);
  $('view').innerHTML = `<div class="fade">
    <div class="hero">
      <div class="row between"><span class="cap" style="color:#B3C5EE">${isAdmin() ? 'All Vizzion creators' : 'Your team'} · ${monthName(monthKey(0))}</span>${tDelta != null ? `<span class="delta ${tDelta >= 0 ? 'up' : 'down'}">${tDelta >= 0 ? '▲' : '▼'} ${Math.abs(tDelta)}% vs pace</span>` : ''}</div>
      <div class="big" style="margin:8px 0 6px">${fmt(tot.d)}</div>
      <div class="lbl">team diamonds this month${isAdmin() ? ' · ≈ ' + usd(tot.d) : ''}</div>
      <div class="row wrap mt" style="gap:6px"><span class="chip blue">${rows.length} creators</span><span class="chip">${tot.app} on the app</span><span class="chip green">${I.live} ${tot.live} LIVE now</span><span class="chip">${hh(tot.m)} LIVE</span></div>
    </div>
    <div class="menu mb">
      <button data-act="announce">${ico('mega', 'b')}Message team</button>
      <button data-act="recruit">${ico('rocket', 'p')}Recruit</button>
      <button data-act="review">${ico('tasks', 'gr')}Review${review ? `<span class="dot" style="top:8px;right:8px">${review}</span>` : ''}</button>
    </div>
    ${sp.count ? `<div class="annbar" data-act="support">${ico('help', 'b')}<div style="flex:1"><div class="t">${sp.count} open support request${sp.count === 1 ? '' : 's'}</div><div class="lbl">From your creators</div></div><span class="muted">${I.chev}</span></div>` : ''}
    ${isAdmin() && groups.length > 1 ? `<div class="chips mb">${['All', ...groups].map(g => `<button data-g="${esc(g)}" class="${g === tGroup ? 'on' : ''}">${esc(g)}</button>`).join('')}</div>` : ''}
    <div class="seg full mb">${[['all', 'All ' + rows.length], ['live', 'LIVE ' + tot.live], ['att', 'Alerts ' + tot.att], ['off', 'Off app']].map(([k, l]) => `<button data-f="${k}" class="${k === tFilter ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="row mb" style="gap:8px"><input class="inp" id="tq" placeholder="Search @creator" style="flex:1"><select class="inp" id="ts" style="width:auto">${[['d', 'Diamonds'], ['t', 'Today'], ['h', 'Hours'], ['v', 'Valid days']].map(([k, l]) => `<option value="${k}" ${k === tSort ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="card tight">${view.map((r, i) => `<div class="li click" data-c="${esc(r.handle)}" data-q="${esc(r.handle + ' ' + (r.display_name || ''))}">
      <div class="row" style="gap:10px"><div class="rk ${i < 3 && tFilter === 'all' ? 'r' + (i + 1) : ''}">${i + 1}</div><span style="position:relative">${avatar(r.handle, 42)}${r.liveNow ? '<span style="position:absolute;right:-2px;bottom:-2px;width:13px;height:13px;border-radius:50%;background:#FF3B6B;box-shadow:0 0 0 2px #0C1120"></span>' : r.today_minutes > 0 ? '<span style="position:absolute;right:-2px;bottom:-2px;width:11px;height:11px;border-radius:50%;background:#4ADE9B;box-shadow:0 0 0 2px #0C1120"></span>' : ''}</span></div>
      <div><div class="t">@${esc(r.handle)}${r.liveNow ? ' <span class="livepill">LIVE</span>' : ''}</div><div class="s" style="display:flex;gap:5px;flex-wrap:wrap;margin-top:3px">${tierTag(r.tier, true)}${r.onApp ? '' : '<span class="chip" style="height:20px;font-size:10.5px;padding:0 7px">Not on app</span>'}${r.flags.slice(0, 1).map(f => `<span class="chip red" style="height:20px;font-size:10.5px;padding:0 7px">${esc(f)}</span>`).join('')}</div>
        <div class="tiny dim" style="margin-top:4px">${hh(r.cur_minutes)} · ${r.cur_days} days · ${r.since == null ? 'never LIVE' : r.since === 0 ? 'LIVE today' : 'last LIVE ' + r.since + 'd ago'}</div></div>
      <div style="text-align:right"><div class="num">${tSort === 't' ? short(r.today_diamonds) : tSort === 'h' ? hh(r.cur_minutes) : tSort === 'v' ? r.cur_days + 'd' : short(r.cur_diamonds)}</div>${r.delta != null ? `<div class="tiny ${r.delta >= 0 ? 'up' : 'down'}">${r.delta >= 0 ? '▲' : '▼'}${Math.abs(r.delta)}%</div>` : ''}</div>
    </div>`).join('') || empty('users', 'No one here', tFilter === 'att' ? 'Everyone is on track.' : 'Creators in your Backstage group show up here.')}</div>
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { tFilter = b.dataset.f; P.team(); });
  v.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { tGroup = b.dataset.g; P.team(); });
  $('ts').onchange = () => { tSort = $('ts').value; P.team(); };
  $('tq').oninput = () => { const q = $('tq').value.trim().replace(/^@/, '').toLowerCase(); v.querySelectorAll('[data-q]').forEach(el => el.classList.toggle('hide', !!q && !el.dataset.q.toLowerCase().includes(q))); };
  v.querySelectorAll('[data-c]').forEach(el => el.onclick = () => go('creator/' + el.dataset.c));
  v.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a === 'announce') return go('announcements');
    if (a === 'review') return go(rc.count && !pf.count ? 'rankings' : 'admin');
    if (a === 'support') return go('admin');
    if (a === 'recruit') return recruit();
  });
};
async function recruit() {
  const link = location.origin + location.pathname + '?ref=' + encodeURIComponent(S.me.ref_code || '');
  const { data: refs } = await sb.from('profiles').select('tiktok_handle,status,created_at,avatar_url').eq('referred_by', S.me.ref_code || '___').neq('role', 'supporter').order('created_at', { ascending: false });
  sheet(`<h3>Recruit creators</h3><p class="lbl">Creators who sign up with your link land on your team automatically.</p>
    <div class="linkbox mt"><code>${esc(link.replace(/^https?:\/\//, ''))}</code><button class="btn xs" id="rcp">${I.copy} Copy</button></div>
    <div class="qr mt"><div class="box" id="rqr"></div><div><b>Scan to sign up</b><p class="lbl" style="margin:4px 0 0">Show this on your LIVE or send it in DMs.</p></div></div>
    <div class="cap mt2" style="margin-bottom:4px">Your recruits · ${(refs || []).length}</div>
    ${(refs || []).map(r => `<div class="li">${avatar(r.tiktok_handle, 38, r.avatar_url)}<div><div class="t">@${esc(r.tiktok_handle)}</div><div class="s">Signed up ${ago(r.created_at)}</div></div><span class="chip ${r.status === 'approved' ? 'green' : 'gold'}">${r.status === 'approved' ? 'Joined' : 'Pending'}</span></div>`).join('') || empty('rocket', '', 'No recruits yet.')}`, el => {
    el.querySelector('#rcp').onclick = () => copyText(link, 'Link copied');
    if (window.QRCode) new window.QRCode(el.querySelector('#rqr'), { text: link, width: 264, height: 264, colorDark: '#0B1022', colorLight: '#ffffff' });
  });
}

/* ---------- creator detail ---------- */
P.creator = async (handle) => {
  if (!isStaff()) return go('home');
  handle = String(handle || '').toLowerCase();
  setTitle('@' + handle);
  const [staff, { data: ro }, s, ppl, { data: notes }] = await Promise.all([sb.rpc('staff_profiles'), sb.from('roster').select('*').eq('handle', handle).maybeSingle(), myStats(false, handle), people(), sb.from('manager_notes').select('*').eq('handle', handle).order('created_at', { ascending: false }).limit(30)]);
  const p = (staff.data || []).find(x => x.tiktok_handle.toLowerCase() === handle && x.role !== 'supporter');
  if (p?.avatar_url) S.avatars[handle] = p.avatar_url;
  const onApp = p && p.status === 'approved';
  const [led, bal, subs, bat, claims] = onApp ? await Promise.all([
    sb.from('points_ledger').select('*').eq('user_id', p.id).order('created_at', { ascending: false }).limit(8),
    sb.from('points_balance').select('balance,earned').eq('user_id', p.id).maybeSingle(),
    sb.from('task_submissions').select('*, tasks(title,points)').eq('user_id', p.id).order('created_at', { ascending: false }).limit(6),
    sb.from('battles').select('id,winner_id,status').or(`host_id.eq.${p.id},opponent_id.eq.${p.id}`).eq('status', 'done'),
    sb.from('rank_claims').select('*').eq('user_id', p.id).order('day', { ascending: false }).limit(5)]) : [{}, {}, {}, {}, {}];
  const c = s.cur || { diamonds: 0, live_minutes: 0, valid_days: 0 }, L = s.last || { diamonds: 0, live_minutes: 0, valid_days: 0 };
  const tier = tierOf(s.last), cm = monthKey(0), n = dN(), din = dIn();
  const pace = n ? Math.round(c.diamonds / n * din) : 0, lastAt = L.diamonds / dLast() * n, delta = lastAt ? Math.round((c.diamonds / lastAt - 1) * 100) : null;
  const byDay = Object.fromEntries(s.daily.filter(d => d.day.startsWith(cm)).map(d => [d.day, d.diamonds]));
  const days = Array.from({ length: din }, (_, i) => `${cm}-${String(i + 1).padStart(2, '0')}`), max = Math.max(1, ...days.map(d => byDay[d] || 0));
  const td = s.daily.find(d => d.day === today()) || { diamonds: 0, live_minutes: 0 };
  const lastLive = s.daily.filter(d => d.live_minutes > 0).map(d => d.day).sort().pop();
  const mgr = p?.manager_id ? ppl[p.manager_id] : Object.values(ppl).find(m => m.role === 'manager' && m.manager_group && m.manager_group === (ro?.group_name || p?.manager_group));
  const wins = (bat.data || []).filter(b => b.winner_id === p?.id).length, played = (bat.data || []).length;
  const perH = m => m.live_minutes ? Math.round(m.diamonds / (m.live_minutes / 60)) : 0;
  const managers = Object.values(ppl).filter(m => m.role === 'manager');
  $('view').innerHTML = `<div class="fade">
    <div class="card" style="text-align:center">
      <div style="display:flex;justify-content:center;margin-bottom:10px">${ringAv(handle, 76, tier.rank >= 3 ? 'gold' : '')}</div>
      <h2 style="font-size:23px">@${esc(handle)}</h2>${p?.display_name ? `<div class="lbl">${esc(p.display_name)}</div>` : ''}
      <div class="row wrap" style="justify-content:center;gap:6px;margin-top:10px">${tierTag(tier.name)}${onApp ? '<span class="chip green">On the app</span>' : p ? `<span class="chip gold">${esc(p.status)}</span>` : '<span class="chip">Not on the app</span>'}${ro?.group_name ? `<span class="chip">${I.users} ${esc(ro.group_name)}</span>` : ''}</div>
      <div class="lbl mt">Manager: <b style="color:var(--ink)">${mgr ? esc(mgr.display_name || '@' + mgr.tiktok_handle) : 'not assigned'}</b>${isAdmin() && p ? ' · <button class="link" id="chMgr">Change</button>' : ''}</div>
      <div class="row wrap" style="justify-content:center;gap:8px;margin-top:14px">
        ${onApp && p.id !== S.me.id ? `<button class="btn primary sm" id="cMsg">${I.chat} Message</button>` : ''}
        <a class="btn sm" href="https://www.tiktok.com/@${encodeURIComponent(handle)}" target="_blank" rel="noopener">TikTok ${I.ext}</a>
        ${onApp ? `<button class="btn sm" id="cPts"><i class="coin sm"></i> Points</button><button class="btn sm" id="cRank">${I.crown} Daily rank</button>` : ''}
      </div>
      ${!onApp ? `<button class="btn block mt" id="cInv">${I.link} Copy invite link for them</button>` : ''}
    </div>
    <div class="hero">
      <div class="row between"><span class="cap" style="color:#B3C5EE">Diamonds · ${monthName(cm)}</span>${delta != null ? `<span class="delta ${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% vs pace</span>` : ''}</div>
      <div class="big" style="margin:8px 0 10px">${fmt(c.diamonds)}</div>
      <div class="row wrap" style="gap:6px"><span class="chip blue">On pace for ${short(pace)}</span><span class="chip">Last month ${short(L.diamonds)}</span>${isAdmin() ? `<span class="chip">≈ ${usd(c.diamonds)}</span>` : ''}</div>
      <div class="bars">${days.map(d => `<i class="${d === today() ? 'now' : byDay[d] ? 'has' : ''}" style="height:${Math.max(4, Math.round((byDay[d] || 0) / max * 100))}%"></i>`).join('')}</div>
      <div class="axis"><span>${monthName(cm, 'short')} 1</span><span>Today · ${monthName(cm, 'short')} ${n}</span><span>${monthName(cm, 'short')} ${din}</span></div>
    </div>
    <div class="g3 mb">
      <div class="tile"><div class="lbl" style="margin-top:0">Today</div><div class="v">${short(td.diamonds)}</div><div class="sub dim">${hrs(td.live_minutes)} LIVE</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Valid days</div><div class="v">${c.valid_days}</div><div class="sub dim">${L.valid_days} last mo</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Hours</div><div class="v">${hh(c.live_minutes)}</div><div class="sub dim">${hh(L.live_minutes)} last mo</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Per hour</div><div class="v">${short(perH(c))}</div><div class="sub dim">${short(perH(L))} last mo</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Last LIVE</div><div class="v" style="font-size:18px">${lastLive ? (lastLive === today() ? 'Today' : dateNice(lastLive)) : '–'}</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Battles</div><div class="v">${onApp ? wins + '–' + (played - wins) : '–'}</div></div>
    </div>
    ${ui.goalsCard(c, { title: 'Monthly goals' })}
    <div class="card"><div class="chead"><h3>Month by month</h3></div><div class="scrollx"><table class="tbl"><thead><tr><th>Month</th><th>Diamonds</th><th>Days</th><th>Hours</th></tr></thead><tbody>${s.months.slice(0, 6).map(m => `<tr class="${m.month === cm ? 'cur' : ''}"><td>${monthName(m.month, 'short')} ${m.month.slice(0, 4)}</td><td>${fmt(m.diamonds)}</td><td>${m.valid_days}</td><td>${hh(m.live_minutes)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No data yet</td></tr>'}</tbody></table></div></div>
    ${onApp ? `<div class="card"><div class="chead"><h3>Points</h3><span class="chip gold"><i class="coin sm"></i>${fmt(bal.data?.balance || 0)}</span></div>${(led.data || []).map(l => `<div class="li li2"><div><div class="t">${esc(l.reason)}</div><div class="s">${when(l.created_at)}</div></div><span class="num ${l.amount >= 0 ? 'up' : 'down'}">${l.amount >= 0 ? '+' : ''}${fmt(l.amount)}</span></div>`).join('') || empty('coin', '', 'No points yet.')}</div>
    <div class="card"><div class="chead"><h3>Tasks and proofs</h3></div>${(subs.data || []).map(x => `<div class="li li2"><div><div class="t">${esc(x.tasks?.title || 'Task')}</div><div class="s">${ago(x.created_at)} · +${fmt(x.tasks?.points || 0)}</div></div>${x.status === 'pending' ? `<div class="row" style="gap:6px"><button class="btn xs ok" data-rv="approved" data-id="${x.id}">Approve</button><button class="btn xs no" data-rv="rejected" data-id="${x.id}">Reject</button></div>` : `<span class="chip ${x.status === 'approved' ? 'green' : 'red'}">${x.status}</span>`}</div>`).join('') || empty('tasks', '', 'No proofs sent yet.')}</div>
    ${(claims.data || []).length ? `<div class="card"><div class="chead"><h3>Daily Rankings</h3></div>${claims.data.map(x => `<div class="li li2"><div><div class="t">#${x.place} · ${dateNice(x.day)}</div><div class="s">${x.points ? '+' + fmt(x.points) + ' points' : 'Waiting for review'}</div></div><span class="chip ${x.status === 'approved' ? 'green' : x.status === 'rejected' ? 'red' : 'gold'}">${x.status}</span></div>`).join('')}</div>` : ''}` : ''}
    <div class="card"><div class="chead"><div><h3>Manager notes</h3><div class="lbl">Only managers and admins see these</div></div>${ico('book', 'v')}</div>
      <div class="row" style="gap:8px;align-items:flex-end"><textarea class="inp" id="nBody" placeholder="Goals, check-ins, anything to remember" style="min-height:52px;flex:1"></textarea><button class="btn primary" id="nAdd" style="width:48px;padding:0">${I.plus}</button></div>
      <div class="mt">${(notes || []).map(x => `<div class="li li2"><div><div class="small" style="white-space:pre-wrap;color:var(--ink2)">${esc(x.body)}</div><div class="s">${esc(ppl[x.author]?.display_name || '@' + (ppl[x.author]?.tiktok_handle || 'staff'))} · ${ago(x.created_at)}</div></div>${x.author === S.me.id || isAdmin() ? `<button class="btn xs ghost" data-nd="${x.id}" aria-label="Delete note">${I.trash}</button>` : '<span></span>'}</div>`).join('') || '<div class="lbl">No notes yet.</div>'}</div>
    </div>
    ${p && (p.email || p.phone) ? `<div class="card"><h3 class="mb">Contact</h3>${p.email ? `<div class="li li2"><div><div class="s">Email</div><div class="t">${esc(p.email)}</div></div><button class="btn xs" data-cp="${esc(p.email)}">Copy</button></div>` : ''}${p.phone ? `<div class="li li2"><div><div class="s">Phone</div><div class="t">${esc(p.phone)}</div></div><a class="btn xs" href="tel:${esc(p.phone)}">Call</a></div>` : ''}${p.birthday ? `<div class="li li2"><div><div class="s">Birthday</div><div class="t">${dateNice(p.birthday)}</div></div><span></span></div>` : ''}</div>` : ''}
  </div>`;
  const v = $('view');
  const msg = $('cMsg'); if (msg) msg.onclick = () => go('chat/' + dmChannel(p.id));
  const inv = $('cInv'); if (inv) inv.onclick = () => copyText(location.origin + location.pathname + '?ref=' + encodeURIComponent(S.me.ref_code || ''), 'Invite link copied. Send it to @' + handle);
  v.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copyText(b.dataset.cp));
  const pts = $('cPts'); if (pts) pts.onclick = () => sheet(`<h3>Give or take points</h3><p class="lbl">@${esc(handle)} gets a notification.</p><div class="g2 mt"><label class="fld"><span>Amount</span><input id="pA" type="number" placeholder="500 or -500"></label><label class="fld"><span>Reason</span><input id="pR" placeholder="Great LIVE"></label></div><button class="btn gold block" id="pGo">Apply</button>`, (el, close) => el.querySelector('#pGo').onclick = async () => { const a = parseInt(el.querySelector('#pA').value, 10), r = el.querySelector('#pR').value.trim(); if (!a || !r) return toast('Add an amount and a reason'); const { error } = await sb.rpc('award_points', { p_user: p.id, p_amount: a, p_reason: r }); if (error) return err(error); close(); toast('Points updated'); P.creator(handle); });
  const rk = $('cRank'); if (rk) rk.onclick = () => sheet(`<h3>Record a Daily Ranking</h3><p class="lbl">Pays points straight away based on the place.</p><div class="g2 mt"><label class="fld"><span>Day</span><input id="rD" type="date" value="${today()}"></label><label class="fld"><span>Place (1–99)</span><input id="rP" type="number" min="1" max="99"></label></div><button class="btn gold block" id="rGo">Record and pay</button>`, (el, close) => el.querySelector('#rGo').onclick = async () => { const pl = +el.querySelector('#rP').value; if (!(pl >= 1 && pl <= 99)) return toast('Place must be 1–99'); const { error } = await sb.rpc('record_rank', { p_user: p.id, p_day: el.querySelector('#rD').value, p_place: pl }); if (error) return err(error); close(); toast('Recorded and paid'); P.creator(handle); });
  const ch = $('chMgr'); if (ch) ch.onclick = () => sheet(`<h3>Assign a manager</h3>${managers.map(m => `<div class="li click" data-m="${m.id}">${avatar(m.tiktok_handle, 40)}<div><div class="t">${esc(m.display_name || '@' + m.tiktok_handle)}</div><div class="s">${esc(m.manager_group || '')}</div></div>${p.manager_id === m.id ? '<span class="chip green">Current</span>' : '<span></span>'}</div>`).join('') || empty('users', '', 'No managers yet. Make someone a manager in Admin → Managers.')}<button class="btn block mt" data-m="">No manager</button>`, (el, close) => el.querySelectorAll('[data-m]').forEach(x => x.onclick = async () => { const { error } = await sb.rpc('set_manager', { p_creator: p.id, p_manager: x.dataset.m || null }); if (error) return err(error); close(); toast('Manager updated'); people(true).then(() => P.creator(handle)); }));
  v.querySelectorAll('[data-rv]').forEach(b => b.onclick = async () => { const { error } = await sb.rpc('review_submission', { p_id: +b.dataset.id, p_status: b.dataset.rv }); error ? err(error) : (toast('Done'), P.creator(handle)); });
  $('nAdd').onclick = async () => { const body = $('nBody').value.trim(); if (!body) return; const { error } = await sb.from('manager_notes').insert({ handle, author: S.me.id, body }); error ? err(error) : P.creator(handle); };
  v.querySelectorAll('[data-nd]').forEach(b => b.onclick = async () => { await sb.from('manager_notes').delete().eq('id', +b.dataset.nd); P.creator(handle); });
};

/* ---------- daily rankings ---------- */
const RP = [['Podium 1–3', 90000], ['4–10', 45000], ['11–20', 30000], ['21–50', 10000], ['51–99', 5000]];
const rankPts = p => p <= 3 ? 90000 : p <= 10 ? 45000 : p <= 20 ? 30000 : p <= 50 ? 10000 : p <= 99 ? 5000 : 0;
const nextReset = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date()).filter(x => x.type !== 'literal').map(x => [x.type, +x.value])); let s = 20 * 3600 - ((p.hour % 24) * 3600 + p.minute * 60 + p.second); if (s <= 0) s += 86400; return Date.now() + s * 1000; };
P.rankings = async () => {
  const ppl = await people();
  const since = Vz.dayStr(new Date(Date.now() - 14 * 86400000));
  const [{ data: mine }, { data: board }, pend] = await Promise.all([
    sb.from('rank_claims').select('*').eq('user_id', S.me.id).order('day', { ascending: false }).limit(10),
    sb.from('rank_claims').select('*').eq('status', 'approved').gte('day', since).order('day', { ascending: false }).order('place').limit(40),
    isStaff() ? sb.from('rank_claims').select('*').eq('status', 'pending').order('created_at') : Promise.resolve({ data: [] })]);
  const H = id => ppl[id]?.tiktok_handle || 'creator';
  $('view').innerHTML = `<div class="fade">
    <div class="hero gold">
      <div class="row between"><span class="cap" style="color:#E9D6A6">TikTok US · Daily Ranking</span>${ico('crown', 'g', true)}</div>
      <h2 style="font-size:23px;margin-top:8px;line-height:1.2">Finish in the top 99, get paid in points</h2>
      <div class="lbl" style="margin-top:6px">Paid once a day for where you finish when the board resets.</div>
      <div class="cap mt2" style="color:#E9D6A6">Resets in · 8 PM PT</div>${countHtml(nextReset())}
      <div class="pay">${RP.map(([a, b]) => `<div><span>${a}</span><b>+${short(b)}</b></div>`).join('')}</div>
    </div>
    ${isStaff() && (pend.data || []).length ? `${sh('To review', (pend.data || []).length + ' waiting')}<div class="card tight">${pend.data.map(x => `<div class="li" style="grid-template-columns:auto minmax(0,1fr)">${avatar(H(x.user_id), 40)}<div><div class="t">@${esc(H(x.user_id))} · #${x.place} on ${dateNice(x.day)}</div><div class="s">+${fmt(rankPts(x.place))} points · sent ${ago(x.created_at)}</div>
      <div class="row wrap mt" style="gap:6px">${x.proof && x.proof.startsWith('{') ? `<button class="btn xs" data-pv="${esc(JSON.parse(x.proof).path)}">View screenshot</button>` : ''}<button class="btn xs ok" data-ap="${x.id}" data-pl="${x.place}">Approve</button><button class="btn xs" data-ed="${x.id}" data-pl="${x.place}">Change place</button><button class="btn xs no" data-rj="${x.id}">Reject</button></div></div></div>`).join('')}</div>` : ''}
    ${S.me.role === 'creator' || isStaff() ? `<div class="card"><div class="chead"><div><h3>Claim a placement</h3><div class="lbl">Screenshot your final place on TikTok's Daily Ranking</div></div>${ico('camera', 'g')}</div>
      <div class="g2"><label class="fld"><span>Day</span><input id="cD" type="date" value="${today()}" max="${today()}"></label><label class="fld"><span>Your place</span><input id="cP" type="number" min="1" max="99" placeholder="1–99"></label></div>
      <label class="fld"><span>Screenshot</span><input id="cF" type="file" accept="image/*"></label>
      <div class="lbl mb" id="cPv">Pick your place to see the payout.</div>
      <button class="btn gold block" id="cGo">Send for review</button></div>` : ''}
    ${(mine || []).length ? `${sh('Your placements', '')}<div class="card tight">${mine.map(x => `<div class="li li2"><div><div class="t">#${x.place} · ${dateNice(x.day)}</div><div class="s">${x.status === 'approved' ? 'Paid' : x.status === 'pending' ? 'Waiting for your manager' : 'Not approved. Send a clearer screenshot.'}</div></div><span class="ptsTag">${x.status === 'approved' ? '+' + short(x.points) : x.status === 'pending' ? '<span class="chip gold">pending</span>' : '<span class="chip red">rejected</span>'}</span></div>`).join('')}</div>` : ''}
    ${sh('Vizzion on the board', 'Last 14 days')}
    <div class="card tight">${(board || []).map(x => `<div class="li"><div class="row" style="gap:10px"><div class="rk ${x.place <= 3 ? 'r' + x.place : ''}">${x.place}</div>${avatar(H(x.user_id), 38)}</div><div><div class="t">@${esc(H(x.user_id))}</div><div class="s">${dateNice(x.day)}</div></div><span class="ptsTag">+${short(x.points)}</span></div>`).join('') || empty('crown', 'No placements yet', 'Be the first Vizzion creator on the board.')}</div>
    <p class="tiny dim" style="text-align:center;margin-top:14px">Placements are checked by your manager. Automatic tracking turns on when live data is connected.</p>
  </div>`;
  const v = $('view');
  const cp = $('cP'); if (cp) cp.oninput = () => { const p = +cp.value; $('cPv').innerHTML = p >= 1 && p <= 99 ? `Place #${p} pays <b style="color:var(--gold2)">+${fmt(rankPts(p))} points</b>` : 'Pick your place to see the payout.'; };
  const cg = $('cGo'); if (cg) cg.onclick = async () => {
    const place = +$('cP').value, day = $('cD').value, file = $('cF').files[0];
    if (!(place >= 1 && place <= 99)) return toast('Your place must be 1–99');
    if (!file) return toast('Add a screenshot');
    cg.disabled = true; cg.textContent = 'Sending…';
    const path = `${S.me.id}/rank-${day}-${Date.now()}.${(file.name.split('.').pop() || 'png').toLowerCase()}`;
    const up = await sb.storage.from('proofs').upload(path, file, { upsert: true });
    if (up.error) { cg.disabled = false; cg.textContent = 'Send for review'; return err(up.error); }
    const ex = (mine || []).find(x => x.day === day);
    const r = ex ? await sb.from('rank_claims').update({ place, proof: JSON.stringify({ path }), status: 'pending' }).eq('id', ex.id) : await sb.from('rank_claims').insert({ user_id: S.me.id, day, place, proof: JSON.stringify({ path }) });
    if (r.error) { cg.disabled = false; cg.textContent = 'Send for review'; return err(/duplicate|unique/i.test(r.error.message) ? { message: 'You already claimed that day' } : r.error); }
    toast('Sent. Your manager will check it.'); P.rankings();
  };
  v.querySelectorAll('[data-pv]').forEach(b => b.onclick = async () => { const { data, error } = await sb.storage.from('proofs').createSignedUrl(b.dataset.pv, 300); if (error) return err(error); sheet(`<img src="${esc(data.signedUrl)}" alt="Ranking screenshot" style="width:100%;border-radius:16px"><button class="btn block mt" data-close>Close</button>`); });
  v.querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => { const { error } = await sb.rpc('review_rank_claim', { p_id: +b.dataset.ap, p_status: 'approved', p_place: +b.dataset.pl }); error ? err(error) : (toast('Approved and paid'), P.rankings()); });
  v.querySelectorAll('[data-rj]').forEach(b => b.onclick = async () => { const { error } = await sb.rpc('review_rank_claim', { p_id: +b.dataset.rj, p_status: 'rejected', p_place: null }); error ? err(error) : (toast('Rejected'), P.rankings()); });
  v.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => sheet(`<h3>Change the place</h3><label class="fld mt"><span>Correct place (1–99)</span><input id="ep" type="number" min="1" max="99" value="${b.dataset.pl}"></label><button class="btn gold block" id="eGo">Approve with this place</button>`, (el, close) => el.querySelector('#eGo').onclick = async () => { const pl = +el.querySelector('#ep').value; if (!(pl >= 1 && pl <= 99)) return toast('Place must be 1–99'); const { error } = await sb.rpc('review_rank_claim', { p_id: +b.dataset.ed, p_status: 'approved', p_place: pl }); close(); error ? err(error) : (toast('Approved and paid'), P.rankings()); }));
};
})();

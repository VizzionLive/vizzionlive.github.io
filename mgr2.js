/* Vizzion · manager tools: rank-up & focus, incremental (no money), 8-recruit goal, owner flags, creator coins */
(() => {
const { sb, $, esc, fmt, short, hrs, ago, toast, err, I, empty, S, avatar, isStaff, isAdmin, sheet, go, setTitle, tierOf, tierTag, monthName } = Vz;
const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
const pc = x => Math.max(0, Math.min(100, Math.round((x || 0) * 100)));
const fbar = (p, ghost, cls = '') => `<div class="fbar ${cls}">${ghost != null ? `<i style="width:${pc(ghost)}%"></i>` : ''}<b style="width:${pc(p)}%"></b></div>`;
const dayInfo = () => { const n = new Date(); const day = n.getUTCDate(), days = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 0)).getUTCDate(); return { day, days, left: days - day }; };
const tk = h => `https://www.tiktok.com/@${encodeURIComponent(h)}`;
const msgBtn = c => c.user_id ? `<button class="btn xs" data-dm="${c.user_id}">${I.chat || ''} Message</button>` : `<a class="btn xs" href="${tk(c.handle)}" target="_blank" rel="noopener">TikTok</a>`;
const wire = v => {
  v.querySelectorAll('[data-dm]').forEach(b => b.onclick = e => { e.stopPropagation(); go('chat/' + Vz.dmChannel(b.dataset.dm)); });
  v.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => go('creator/' + b.dataset.cr));
};
const nice = (k, v) => k === 'd' ? short(v) : k === 'h' ? (Math.round(v * 10) / 10) + 'h' : String(Math.round(v));

/* ================= Rank-up & focus ================= */
const BS_TIERS = [[1, 0], [2, 1e5], [3, 2e5], [4, 3e5], [5, 5e5], [6, 1e6], [7, 1.6e6], [8, 3e6], [9, 5e6], [10, 8e6]];
const ACT = [[1, 8, 20], [2, 12, 35], [3, 15, 50], [4, 18, 70], [5, 22, 90]];
const bsTier = d => { let t = 1; for (const [n, m] of BS_TIERS) if (d >= m) t = n; return t; };
const actLevel = (vd, h, d) => { if (d < 100) return 0; let l = 0; for (const [n, v, hh] of ACT) if (vd >= v && h >= hh) l = n; return l; };
function analyze(c, tiers, daily) {
  const { day, days, left } = dayInfo();
  const cur = { diamonds: c.cur_diamonds || 0, valid_days: c.cur_days || 0, live_minutes: c.cur_minutes || 0 };
  const last = { diamonds: c.last_diamonds || 0, valid_days: c.last_days || 0, live_minutes: c.last_minutes || 0 };
  const now = tierOf(last), got = tierOf(cur);
  const base = Math.max(now.rank || 1, got.rank || 1);
  const target = tiers.find(t => t.rank === base + 1) || null;
  const d7 = daily.filter(x => x.handle === c.handle && (Date.now() - new Date(x.day + 'T12:00:00Z')) < 7.5 * 86400000);
  const live7 = d7.filter(x => (x.live_minutes || 0) > 0).length, valid7 = d7.filter(x => (x.live_minutes || 0) >= 60).length, mins7 = d7.reduce((a, x) => a + (x.live_minutes || 0), 0);
  const rate = cur.diamonds / Math.max(1, day);
  const proj = { d: cur.diamonds / Math.max(1, day) * days, vd: Math.min(days, cur.valid_days + valid7 / 7 * left), h: (cur.live_minutes / Math.max(1, day) * days) / 60 };
  let parts = [], prog = 1, bottleneck = null, willHit = false, eta = null;
  if (target) {
    if (target.min_diamonds) parts.push({ k: 'd', label: 'Diamonds', cur: cur.diamonds, need: target.min_diamonds, proj: proj.d });
    if (target.min_valid_days) parts.push({ k: 'vd', label: 'Valid days', cur: cur.valid_days, need: target.min_valid_days, proj: proj.vd });
    if (target.min_live_hours) parts.push({ k: 'h', label: 'LIVE hours', cur: cur.live_minutes / 60, need: target.min_live_hours, proj: proj.h });
    parts.forEach(p => { p.r = Math.min(1, p.cur / p.need); p.left = Math.max(0, p.need - p.cur); });
    prog = parts.length ? parts.reduce((a, p) => a + p.r, 0) / parts.length : 1;
    bottleneck = parts.slice().sort((a, b) => a.r - b.r)[0] || null;
    willHit = parts.every(p => p.proj >= p.need);
    const dp = parts.find(p => p.k === 'd');
    if (dp && dp.left > 0 && rate > 0) eta = Math.ceil(dp.left / rate);
  }
  const projTier = tierOf({ diamonds: proj.d, valid_days: proj.vd, live_minutes: proj.h * 60 });
  const since = c.last_live ? Math.floor((Date.now() - new Date(c.last_live + 'T12:00:00Z')) / 86400000) : null;
  const status = since == null ? 'none' : since <= 0 ? 'today' : since <= 2 ? 'active' : since <= 6 ? 'slipping' : 'inactive';
  const paceVsLast = last.diamonds > 0 ? proj.d / last.diamonds - 1 : null;
  // TikTok Backstage rank-up (Tier 1-10) + activeness levels
  const hrsNow = cur.live_minutes / 60, lt = bsTier(last.diamonds), ct = bsTier(cur.diamonds), pt = bsTier(proj.d);
  const nextT = lt < 10 ? BS_TIERS[lt] : null;
  const bs = { lt, ct, pt, nextT, need: nextT ? Math.max(0, nextT[1] - cur.diamonds) : 0, ratio: nextT ? Math.min(1, cur.diamonds / nextT[1]) : 1, up: ct > lt,
    elig: cur.valid_days >= 7 && hrsNow >= 15, projElig: proj.vd >= 7 && proj.h >= 15, vd: cur.valid_days, h: hrsNow,
    hold: Math.max(0, .8 * last.diamonds - cur.diamonds), eta: nextT && rate > 0 ? Math.ceil(Math.max(0, nextT[1] - cur.diamonds) / rate) : null };
  const al = actLevel(cur.valid_days, hrsNow, cur.diamonds), nextA = ACT.find(a => a[0] === al + 1) || null;
  const act = { al, nextA, dvd: nextA ? Math.max(0, nextA[1] - cur.valid_days) : 0, dh: nextA ? Math.max(0, nextA[2] - hrsNow) : 0, pl: actLevel(proj.vd, proj.h, proj.d) };
  return { c, cur, last, now, got, target, parts, prog, bottleneck, willHit, eta, proj, projTier, live7, valid7, mins7, since, status, paceVsLast, rate, bs, act };
}
function focusItems(list) {
  const out = [], { day, left } = dayInfo();
  for (const a of list) {
    const b = a.bs;
    if (b.up && !b.elig) out.push({ a, pri: 99, tone: 'amber', icon: '⚡', title: 'Ranked up to Tier ' + b.ct + ' — needs 7 valid days + 15h to count', sub: 'Has ' + b.vd + ' valid day' + (b.vd === 1 ? '' : 's') + ' and ' + (Math.round(b.h * 10) / 10) + 'h so far' });
    else if (!b.up && b.nextT && (b.ratio >= .6 || b.pt > b.lt)) out.push({ a, pri: 92 + b.ratio * 6, tone: 'blue', icon: '🚀', title: short(b.need) + ' diamonds from Tier ' + b.nextT[0] + ' (rank-up)', sub: b.pt > b.lt ? 'On pace to rank up' + (b.eta ? ' in about ' + b.eta + ' day' + (b.eta === 1 ? '' : 's') : '') + (b.projElig ? '' : ' — also needs 7 valid days + 15h') : left > 0 ? 'Needs about ' + short(b.need / left) + ' a day' : 'Last day — push now' });
    if (b.lt >= 3 && !b.up && b.hold > 0 && a.proj.d < .8 * a.last.diamonds && day >= 4) out.push({ a, pri: 88, tone: 'red', icon: '🛡️', title: 'At risk of losing Tier ' + b.lt, sub: 'Needs ' + short(b.hold) + ' more to hold it (80% of last month)' });
    if (a.act.nextA && a.act.dvd <= 3 && a.act.dh <= 12 && a.cur.diamonds >= 100) out.push({ a, pri: 66, tone: 'blue', icon: '📅', title: (a.act.dvd ? a.act.dvd + ' valid day' + (a.act.dvd === 1 ? '' : 's') : '') + (a.act.dvd && a.act.dh ? ' + ' : '') + (a.act.dh ? Math.ceil(a.act.dh) + 'h' : '') + ' from Activeness Level ' + a.act.nextA[0], sub: 'Level ' + a.act.nextA[0] + ' = ' + a.act.nextA[1] + ' valid days + ' + a.act.nextA[2] + 'h this month' });
    if (a.target && a.willHit && a.prog < .55) out.push({ a, pri: 58, tone: 'blue', icon: '⭐', title: 'On pace for Vizzion ' + a.target.name, sub: pc(a.prog) + '% there' });
    if (a.target && a.prog >= .7 && a.bottleneck && !a.willHit) out.push({ a, pri: 60, tone: 'blue', icon: '⭐', title: 'Close to Vizzion ' + a.target.name, sub: 'Short on ' + a.bottleneck.label.toLowerCase() });
    if (a.paceVsLast != null && a.last.diamonds >= 50000 && a.paceVsLast <= -.3 && day >= 3) out.push({ a, pri: 70 + Math.min(20, a.last.diamonds / 100000), tone: 'amber', icon: '📉', title: 'On pace for ' + short(a.proj.d) + ' — last month was ' + short(a.last.diamonds), sub: Math.round(a.paceVsLast * 100) + '% vs last month. Check in.' });
    if (a.status === 'inactive' || (a.status === 'none' && a.last.diamonds > 0)) out.push({ a, pri: 62 + Math.min(20, a.last.diamonds / 100000), tone: 'red', icon: '😴', title: a.since == null ? 'Hasn’t gone LIVE this month' : 'No LIVE in ' + a.since + ' days', sub: a.last.diamonds ? 'Made ' + short(a.last.diamonds) + ' last month' : 'Get them back on a schedule' });
    else if (a.status === 'slipping') out.push({ a, pri: 50, tone: 'amber', icon: '⏳', title: 'Last LIVE ' + a.since + ' days ago', sub: a.live7 + ' LIVE day' + (a.live7 === 1 ? '' : 's') + ' this week' });
  }
  out.sort((x, y) => y.pri - x.pri);
  const seen = new Map();
  for (const it of out) { const h = it.a.c.handle; if (!seen.has(h)) seen.set(h, it); else { const top = seen.get(h); (top.more = top.more || []).push(it.title); } }
  return [...seen.values()].map(it => it.more ? { ...it, sub: it.sub + ' · Also: ' + it.more.join(', ') } : it);
}
const ST = { today: ['LIVE today', 'green'], active: ['Active', 'green'], slipping: ['Slipping', 'gold'], inactive: ['Inactive', 'red'], none: ['No LIVE yet', 'red'] };
let focusTab = 'focus', focusMgr = '', rankKind = 'tt';
P.focus = async (arg) => {
  setTitle('Rank-up & focus');
  if (arg !== undefined && arg !== '') focusMgr = arg;
  const since = new Date(Date.now() - 8 * 86400000).toISOString().slice(0, 10);
  const [{ data: team, error }, { data: board }] = await Promise.all([sb.rpc('team_overview'), isAdmin() ? sb.rpc('manager_board') : Promise.resolve({ data: [] })]);
  if (error) return $('view').innerHTML = `<div class="card">${empty('help', 'Could not load your creators', error.message)}</div>`;
  let rows = team || [];
  if (isAdmin() && focusMgr) rows = rows.filter(r => r.manager_id === focusMgr);
  const hs = rows.map(r => r.handle);
  const { data: daily } = hs.length ? await sb.from('stats_daily').select('handle,day,diamonds,live_minutes').in('handle', hs).gte('day', since).limit(5000) : { data: [] };
  const tiers = (S.tiers || []).slice().sort((a, b) => a.rank - b.rank);
  const list = rows.map(r => analyze(r, tiers, daily || []));
  const items = focusItems(list);
  const ups = list.filter(a => a.bs.up).length, close = list.filter(a => !a.bs.up && a.bs.nextT && (a.bs.ratio >= .7 || a.bs.pt > a.bs.lt)).length, act = list.filter(a => a.live7 > 0).length;
  const need = new Set(items.filter(i => i.tone !== 'blue').map(i => i.a.c.handle)).size;
  const mgrSel = isAdmin() ? `<select id="fMgr" class="inp" style="max-width:100%;margin-bottom:12px"><option value="">All creators</option>${(board || []).filter(m => m.manager_id && m.creators > 0).map(m => `<option value="${m.manager_id}" ${m.manager_id === focusMgr ? 'selected' : ''}>${esc(m.display_name || '@' + m.handle)} · ${m.creators}</option>`).join('')}</select>` : '';
  const head = `<div class="hero"><div class="capx">${isAdmin() && !focusMgr ? 'All creators' : 'Your team'} · ${monthName(Vz.monthKey())}</div>
      <div class="fstats"><div><b>${ups}</b><span>ranked up</span></div><div><b>${close}</b><span>close to rank-up</span></div><div><b>${act}</b><span>LIVE this week</span></div><div><b>${need}</b><span>need a check-in</span></div></div></div>`;
  const tabs = `<div class="seg full mb" id="fTabs">${[['focus', 'Who to focus'], ['rank', 'Rank-up'], ['act', 'Activity']].map(([k, l]) => `<button data-t="${k}" class="${k === focusTab ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const row = (a, inner, tag) => `<div class="fx" data-cr="${esc(a.c.handle)}">${avatar(a.c.handle, 42, a.c.avatar_url)}<div class="fxm"><div class="fxt">@${esc(a.c.handle)} ${tag || ''}</div>${inner}</div></div>`;
  const focusHtml = () => items.length ? items.slice(0, 50).map(i => `<div class="fi t-${i.tone}" data-cr="${esc(i.a.c.handle)}"><span class="fie">${i.icon}</span>${avatar(i.a.c.handle, 40, i.a.c.avatar_url)}<div class="fxm"><div class="fxt">@${esc(i.a.c.handle)} <span class="ttag">T${i.a.bs.lt}</span></div><div class="fit">${esc(i.title)}</div><div class="fis">${esc(i.sub)}</div></div>${msgBtn(i.a.c)}</div>`).join('') : `<div class="card">${empty('star', 'Nothing urgent', 'Nobody is slipping and no one is close to a rank-up right now.')}</div>`;
  const ttHtml = () => list.slice().sort((x, y) => (y.bs.up && !y.bs.elig) - (x.bs.up && !x.bs.elig) || (x.bs.up - y.bs.up) || y.bs.ratio - x.bs.ratio).map(a => { const b = a.bs;
      const chip = b.up ? (b.elig ? '<span class="chip green sm">Ranked up ✓</span>' : '<span class="chip gold sm">Ranked up · not eligible yet</span>') : !b.nextT ? '<span class="chip sm">Top tier</span>' : b.pt > b.lt ? '<span class="chip blue sm">On pace</span>' : `<span class="chip sm">${short(b.need)} to go</span>`;
      return row(a, `<div class="fis">Tier ${b.lt} last month → ${b.nextT ? `<b>Tier ${b.nextT[0]}</b> at ${short(b.nextT[1])}` : 'Tier 10 (max)'} ${chip}</div>
        ${b.nextT ? `<div class="rq"><span>Diamonds</span>${fbar(b.ratio, Math.min(1, a.proj.d / b.nextT[1]))}<em>${short(a.cur.diamonds)} / ${short(b.nextT[1])}</em></div>` : ''}
        <div class="rq"><span>Valid days</span>${fbar(Math.min(1, b.vd / 7), Math.min(1, a.proj.vd / 7))}<em>${b.vd} / 7</em></div><div class="rq"><span>LIVE hours</span>${fbar(Math.min(1, b.h / 15), Math.min(1, a.proj.h / 15))}<em>${Math.round(b.h * 10) / 10} / 15</em></div>
        ${b.lt >= 3 && !b.up ? `<div class="fis">Hold Tier ${b.lt}: ${b.hold > 0 ? short(b.hold) + ' more (80% of last month)' : 'on track ✓'}</div>` : ''}`, `<span class="ttag">T${b.ct}</span>`); }).join('');
  const actHtml2 = () => list.slice().sort((x, y) => (y.act.al - x.act.al) || ((x.act.dvd + x.act.dh / 5) - (y.act.dvd + y.act.dh / 5))).map(a => { const t = a.act, n = t.nextA;
      return row(a, `<div class="fis">${t.al ? 'Activeness Level ' + t.al : 'Not at Level 1 yet'}${n ? ` → <b>Level ${n[0]}</b> (${n[1]} valid days + ${n[2]}h)` : ' · max level ✓'}${t.pl > t.al ? ' <span class="chip blue sm">on pace for L' + t.pl + '</span>' : ''}</div>
        ${n ? `<div class="rq"><span>Valid days</span>${fbar(Math.min(1, a.cur.valid_days / n[1]), Math.min(1, a.proj.vd / n[1]))}<em>${a.cur.valid_days} / ${n[1]}</em></div><div class="rq"><span>LIVE hours</span>${fbar(Math.min(1, a.cur.live_minutes / 60 / n[2]), Math.min(1, a.proj.h / n[2]))}<em>${Math.round(a.cur.live_minutes / 6) / 10} / ${n[2]}</em></div>` : ''}`, `<span class="ttag">L${t.al}</span>`); }).join('');
  const vzHtml = () => list.filter(a => a.target).sort((x, y) => y.prog - x.prog).map(a => row(a, `<div class="fis">${a.got.rank > a.now.rank ? 'Already earned <b>' + esc(a.got.name) + '</b> this month · ' : ''}Next: <b>${esc(a.target.name)}</b> · ${pc(a.prog)}% there ${a.willHit ? '<span class="chip green sm">on pace</span>' : ''}</div>
      ${a.parts.map(p => `<div class="rq"><span>${p.label}</span>${fbar(p.r, Math.min(1, p.proj / p.need))}<em>${nice(p.k, p.cur)} / ${nice(p.k, p.need)}</em></div>`).join('')}`, tierTag(a.now.name, 1))).join('') + list.filter(a => !a.target).map(a => row(a, `<div class="fis">Top Vizzion tier — keep ${esc(a.now.name)} locked in.</div>`, tierTag(a.now.name, 1))).join('');
  const rankHtml = () => `<div class="seg full mb" id="rKind">${[['tt', 'TikTok rank-up'], ['act', 'Activeness'], ['vz', 'Vizzion tiers']].map(([k, l]) => `<button data-k="${k}" class="${k === rankKind ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="lbl" style="margin:-4px 0 10px">${rankKind === 'tt' ? 'Backstage tiers: T2 100K · T3 200K · T4 300K · T5 500K · T6 1M · T7 1.6M · T8 3M · T9 5M · T10 8M. A rank-up counts when this month’s tier beats last month’s and they have 7 valid days + 15h.' : rankKind === 'act' ? 'Backstage activeness: L1 8 days + 20h · L2 12 + 35h · L3 15 + 50h · L4 18 + 70h · L5 22 + 90h (and 100+ diamonds).' : 'Vizzion tiers: Silver 15h + 7 days · Gold 200K + 10 days · Platinum 1M + 12 days · Elite 5M + 10 days.'} Striped part = where they’ll land at this pace.</p>
      <div id="rBody">${rankKind === 'tt' ? ttHtml() : rankKind === 'act' ? actHtml2() : vzHtml()}</div>`;
  const actHtml = () => list.slice().sort((x, y) => (x.since ?? 999) - (y.since ?? 999)).map(a => { const [lbl, tone] = ST[a.status]; const dots = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10); const x = (daily || []).find(z => z.handle === a.c.handle && z.day === d); return `<i class="${x && x.live_minutes >= 60 ? 'v' : x && x.live_minutes > 0 ? 'l' : ''}"></i>`; }).join('');
      return row(a, `<div class="fis"><span class="chip ${tone} sm">${lbl}</span> ${a.since == null ? 'No LIVE this month' : a.since <= 0 ? 'LIVE today' : 'Last LIVE ' + a.since + 'd ago'} · ${hrs(a.mins7)} this week · ${short(a.c.today_diamonds || 0)} today</div><div class="dots">${dots}<span>last 7 days</span></div>`); }).join('');
  const body = () => focusTab === 'focus' ? focusHtml() : focusTab === 'rank' ? rankHtml() : actHtml();
  const rewire = () => { const fb = $('fBody'); wire(fb); fb.querySelectorAll('#rKind [data-k]').forEach(b => b.onclick = () => { rankKind = b.dataset.k; fb.innerHTML = body(); rewire(); }); };
  $('view').innerHTML = `<div class="fade">${mgrSel}${head}${tabs}<div id="fBody">${body()}</div><p class="lbl mt" style="text-align:center">Uses this month’s diamonds, valid days and LIVE hours (TikTok day = 11 PM ET). Dots: blue = valid day (1h+), light = went LIVE.</p></div>`;
  const v = $('view'); wire(v.querySelector('.hero') || v); rewire();
  v.querySelectorAll('#fTabs [data-t]').forEach(b => b.onclick = () => { focusTab = b.dataset.t; v.querySelectorAll('#fTabs [data-t]').forEach(x => x.classList.toggle('on', x === b)); $('fBody').innerHTML = body(); rewire(); });
  const sel = $('fMgr'); if (sel) sel.onchange = () => { focusMgr = sel.value; P.focus(); };
};

/* ================= Incremental (no money) ================= */
P.incremental = async () => {
  setTitle('Incremental');
  const { data: d, error } = await sb.rpc('incremental_get');
  if (error || !d) return $('view').innerHTML = `<div class="card">${empty('help', 'Could not load incremental', error ? error.message : '')}</div>`;
  const cfg = d.cfg || {}, bench = Number(cfg.benchmark) || 0, lastTot = Number(d.last_total) || 0;
  const levels = (cfg.levels || []).filter(l => l && l.rate !== '' && l.rate != null).map((l, i) => ({ label: l.label || 'Level ' + (i + 1), rate: Number(l.rate), need: Math.round(bench * Number(l.rate) / 100) })).sort((a, b) => a.rate - b.rate);
  const day = d.day, days = d.days, left = days - day, total = Number(d.total) || 0, rate = total / Math.max(1, day), proj = rate * days;
  const top = levels[levels.length - 1], hundred = levels.find(l => l.rate === 100) || null, next = levels.find(l => total < l.need) || null;
  const ref = bench || lastTot;
  const maxV = Math.max(top ? top.need : 0, proj, total, ref) * 1.04 || 1;
  const comp = bench ? total / bench : null, projComp = bench ? proj / bench : null;
  const mk = monthName(d.month), lk = monthName(d.last_month);
  const landing = levels.filter(l => proj >= l.need).pop();
  const markers = levels.map((l, i) => `<span class="incm ${total >= l.need ? 'hit' : ''}" style="left:${pc(l.need / maxV)}%"><i></i>${i === 0 || l.rate === 100 || i === levels.length - 1 ? `<em>${l.rate}%</em>` : ''}</span>`).join('');
  const nextCard = next ? `<div class="card"><div class="capx">Next level</div><h3 style="margin:6px 0 2px">${esc(next.label)} · ${next.rate}% of benchmark · ${short(next.need)}</h3>
      <p class="lbl">${short(next.need - total)} diamonds to go${left > 0 ? ` — about <b>${short((next.need - total) / left)}</b> a day for the next ${left} days. We're doing <b>${short(rate)}</b> a day.` : ''}</p>${fbar(total / next.need, proj / next.need)}</div>`
    : top ? `<div class="card"><div class="capx">Top level hit</div><h3 style="margin:6px 0 2px">${esc(top.label)} done ✓</h3><p class="lbl">Every diamond from here is extra.</p></div>` : '';
  const ladder = levels.length ? `<div class="card"><div class="capx mb">Levels · benchmark ${short(bench)}</div>${levels.map(l => { const hit = total >= l.need, onp = proj >= l.need; return `<div class="incr"><div><b>${esc(l.label)}</b><span>${l.rate}% · ${short(l.need)} diamonds</span></div><span class="chip sm ${hit ? 'green' : onp ? 'blue' : 'red'}">${hit ? '✓ Hit' : onp ? 'On pace' : short(l.need - total) + ' to go'}</span></div>`; }).join('')}</div>` : '';
  const dl = d.daily || [], needDay = next && left > 0 ? (next.need - total) / left : null;
  const dmax = Math.max(1, ...dl.map(x => Number(x.d) || 0), needDay || 0);
  const chart = `<div class="card"><div class="capx mb">Daily diamonds · ${mk}</div><div class="incc">${Array.from({ length: days }, (_, i) => { const dd = d.month + '-' + String(i + 1).padStart(2, '0'); const x = dl.find(z => String(z.day).slice(0, 10) === dd); const v = x ? Number(x.d) : 0; return `<i class="${i + 1 === day ? 'now' : i + 1 > day ? 'fut' : ''}" style="height:${i + 1 > day ? 4 : Math.max(3, pc(v / dmax))}%" title="${dd}: ${fmt(v)}"></i>`; }).join('')}${needDay ? `<b class="incl" style="bottom:${pc(needDay / dmax)}%"><em>${short(needDay)}/day for ${esc(next.label)}</em></b>` : ''}</div></div>`;
  const goalOf = m => bench && lastTot ? bench * (hundred ? 1 : 1) * Number(m.last) / lastTot : Number(m.last);
  const ms = (d.managers || []).filter(m => m.creators > 0 || m.last > 0).map(m => { const p = Number(m.cur) / Math.max(1, day) * days, goal = goalOf(m); return { ...m, p, goal, needDay: left > 0 ? Math.max(0, goal - Number(m.cur)) / left : 0, ratio: goal ? p / goal : null }; }).sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0));
  const mine = S.me.id;
  const mgrs = `<div class="card"><div class="capx">What each team needs this month</div><p class="lbl" style="margin:4px 0 10px">${bench ? `Goal = each team's share of the ${short(bench)} benchmark, based on ${lk}.` : 'Goal = last month until targets are set.'} Striped = where the team lands at this pace.</p>${ms.map(m => `<div class="incmg ${m.id === mine ? 'me' : ''}"><div class="row between"><b>${esc(m.name || '@' + m.handle)}${m.id === mine ? ' · you' : ''}</b><span class="chip sm ${m.ratio == null ? '' : m.ratio >= 1 ? 'green' : m.ratio >= .9 ? 'gold' : 'red'}">${m.ratio == null ? 'New' : m.ratio >= 1 ? 'On track' : Math.round((m.ratio - 1) * 100) + '%'}</span></div>
      <div class="tiny dim">${m.creators} creators · ${lk} ${short(m.last)} · so far ${short(m.cur)} · pace ${short(m.p)} · goal ${short(m.goal)}</div>${fbar(m.goal ? Number(m.cur) / m.goal : 0, m.goal ? m.p / m.goal : null)}${m.goal > Number(m.cur) && left > 0 ? `<div class="tiny" style="margin-top:4px">Needs <b>${short(m.needDay)}</b> a day</div>` : ''}</div>`).join('') || empty('users', '', 'No teams yet.')}</div>`;
  const setup = !bench ? `<div class="card" style="border-color:rgba(245,196,81,.4)"><b>No ${mk} benchmark yet.</b><p class="lbl">${isAdmin() ? 'Add the Diamond benchmark and levels from Backstage → Revenue → Incentives.' : 'Targets are coming soon.'}</p>${isAdmin() ? '<button class="btn primary sm mt" id="incSet">Set benchmark</button>' : ''}</div>` : '';
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="row between"><div class="capx">${mk} incremental · day ${day} of ${days}</div>${isAdmin() && bench ? '<button class="btn xs ghost" id="incSet">Edit</button>' : ''}</div>
      <div class="big" style="margin:8px 0 2px">${fmt(total)}</div><div class="lbl">diamonds so far${bench ? ` · benchmark ${short(bench)} · <b>${Math.round(comp * 100)}%</b> done` : ` · ${lk}: ${short(lastTot)}`}</div>
      <div class="incb">${fbar(total / maxV, proj / maxV, 'lg')}${markers}</div>
      <div class="fstats" style="margin-top:28px"><div><b>${short(proj)}</b><span>on pace for</span></div><div><b class="${projComp == null ? '' : projComp >= 1 ? 'up' : 'down'}">${projComp == null ? '—' : Math.round(projComp * 100) + '%'}</b><span>${landing ? 'lands ' + esc(landing.label) : 'of benchmark'}</span></div><div><b>${short(rate)}</b><span>a day</span></div><div><b>${left}</b><span>days left</span></div></div>
    </div>${setup}${nextCard}${ladder}${chart}${mgrs}</div>`;
  const s = $('incSet'); if (s) s.onclick = () => editTargets(d);
};
function editTargets(d) {
  const cfg = d.cfg || {}, rows = (cfg.levels && cfg.levels.length ? cfg.levels : [70, 80, 90, 95, 100, 110, 120, 130].map((r, i) => ({ label: 'Level ' + (i + 1), rate: r }))).slice(0, 10);
  sheet(`<h3>${monthName(d.month)} incremental</h3><p class="lbl">From Backstage → Revenue → Incentives → Incremental revenue incentive. Managers see diamonds and percentages only, never money.</p>
    <label class="lbl mt">Diamond benchmark</label><input class="inp" id="tBase" inputmode="numeric" value="${esc(cfg.benchmark || '')}">
    <div class="mt">${rows.map((r, i) => `<div class="g2" style="margin-bottom:8px"><input class="inp" data-l="${i}" placeholder="Level name" value="${esc(r.label || '')}"><input class="inp" data-p="${i}" inputmode="decimal" placeholder="% of benchmark" value="${esc(r.rate ?? '')}"></div>`).join('')}</div>
    <div class="g2 mt"><button class="btn" data-close>Cancel</button><button class="btn primary" id="tSave">Save</button></div>`, (el, close) => {
    el.querySelector('#tSave').onclick = async () => {
      const levels = rows.map((_, i) => ({ label: el.querySelector(`[data-l="${i}"]`).value.trim(), rate: el.querySelector(`[data-p="${i}"]`).value.trim() })).filter(t => t.rate !== '' && !isNaN(Number(t.rate))).map((t, i) => ({ label: t.label || 'Level ' + (i + 1), rate: Number(t.rate) }));
      const b = Number(String(el.querySelector('#tBase').value).replace(/[^\d.]/g, '')) || null;
      const { error } = await sb.rpc('incremental_set', { p: { benchmark: b, levels } });
      if (error) return err(error); close(); toast('Saved for everyone'); P.incremental();
    };
  });
}
/* ================= Recruiting: 8 a month ================= */
P.recruits = async () => {
  setTitle('Recruiting goal');
  const { data: d, error } = await sb.rpc('manager_recruits');
  if (error || !d) return $('view').innerHTML = `<div class="card">${empty('help', 'Could not load recruiting', error ? error.message : '')}</div>`;
  const tgt = d.target, day = d.day, days = d.days, left = days - day, exp = tgt * day / days;
  const list = (d.managers || []).slice().sort((a, b) => b.count - a.count);
  const me = list.find(m => m.id === S.me.id);
  const wk = m => { const w = [0, 0, 0, 0, 0]; (m.list || []).forEach(x => { const dd = new Date(x.at).getUTCDate(); w[Math.min(4, Math.floor((dd - 1) / 7))]++; }); return w; };
  const mine = me ? (() => { const w = wk(me), behind = me.count < Math.floor(exp), toGo = Math.max(0, tgt - me.count);
    return `<div class="hero" style="text-align:center"><div class="capx">Your recruits · ${monthName(d.month)}</div><div class="recn"><b>${me.count}</b><span>/ ${tgt}</span></div>${fbar(me.count / tgt, exp / tgt, 'lg')}
      <p class="lbl" style="margin-top:10px">${me.count >= tgt ? 'Goal hit. Every extra recruit counts toward rewards.' : behind ? `Behind pace — you need <b>${toGo}</b> more in ${left} days.` : `On pace — <b>${toGo}</b> to go.`} Aim for 2 a week.</p>
      <div class="recw">${w.map((n, i) => `<div class="${n >= 2 ? 'ok' : i * 7 + 1 > day ? 'fut' : ''}"><b>${n}</b><span>Week ${i + 1}</span></div>`).join('')}</div></div>`; })() : '';
  const misses = m => m.misses ? `<span class="chip sm ${m.misses >= d.release_after ? 'red' : 'gold'}">${m.misses} missed month${m.misses === 1 ? '' : 's'}</span>` : '';
  const board = `<div class="card"><div class="capx">All managers · goal ${tgt} a month</div><p class="lbl" style="margin:4px 0 10px">Marker shows where everyone should be by today (about ${Math.floor(exp)}).</p>${list.map(m => `<div class="incmg ${me && m.id === me.id ? 'me' : ''}"><div class="row between"><div class="row" style="gap:10px">${avatar(m.handle, 30, m.avatar)}<b>${esc(m.name || '@' + m.handle)}</b></div><div class="row" style="gap:6px">${misses(m)}<b>${m.count}/${tgt}</b></div></div>${fbar(m.count / tgt, exp / tgt)}<div class="tiny dim" style="margin-top:4px">${m.last_activity ? 'Last recruiting activity ' + ago(m.last_activity) : 'No recruiting activity logged yet'}</div></div>`).join('')}</div>`;
  const myList = me && me.list && me.list.length ? `<div class="card"><div class="capx mb">Your ${monthName(d.month)} recruits</div>${me.list.map(x => `<div class="li click" data-cr="${esc(x.h)}">${avatar(x.h, 32)}<div style="flex:1"><b>@${esc(x.h)}</b><div class="tiny dim">${new Date(x.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div></div></div>`).join('')}</div>` : '';
  $('view').innerHTML = `<div class="fade">${mine}${board}${myList}<div class="card"><b>The rule</b><p class="lbl">Every manager recruits at least ${tgt} creators a month (2 a week). New creators count from the day they join in Backstage or get marked Joined in your Pipeline. Missing the goal more than ${d.release_after} months means release.</p><button class="btn sm mt" onclick="Vz.go('pipeline')">Open Pipeline</button></div></div>`;
  wire($('view'));
};

/* ================= Owner flags ================= */
P.flags = async () => {
  setTitle('Owner flags');
  if (!isAdmin()) return go('hq');
  const { data: d, error } = await sb.rpc('owner_flags');
  if (error || !d) return $('view').innerHTML = `<div class="card">${empty('help', 'Could not load flags', error ? error.message : '')}</div>`;
  const flags = d.flags || [], red = flags.filter(f => f.sev === 'red').length;
  const by = {}; flags.forEach(f => { (by[f.id] = by[f.id] || { name: f.name, id: f.id, list: [] }).list.push(f); });
  const groups = Object.values(by).sort((a, b) => b.list.filter(f => f.sev === 'red').length - a.list.filter(f => f.sev === 'red').length || b.list.length - a.list.length);
  const IC = { recruits: '🧲', misses: '⛔', pace: '📉', inactive: '😴', outreach: '📵', unassigned: '👥' };
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="capx">Today · ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</div>
      <div class="fstats" style="margin-top:10px"><div><b class="down">${red}</b><span>urgent</span></div><div><b>${flags.length - red}</b><span>watch</span></div><div><b>${groups.length}</b><span>managers flagged</span></div></div>
      <p class="lbl" style="margin-top:10px">You also get a notification every morning at 9 AM with the count.</p></div>
    ${groups.map(g => `<div class="card flg"><div class="row between"><b>${esc(g.name)}</b>${g.id ? `<div class="row" style="gap:6px"><button class="btn xs" data-dm="${g.id}">Message</button><button class="btn xs ghost" data-va="${g.id}">View as</button></div>` : '<button class="btn xs ghost" onclick="Vz.go(\'team\')">Creators</button>'}</div>${g.list.map(f => `<div class="flr ${f.sev}"><span>${IC[f.kind] || '🚩'}</span><div>${esc(f.text)}</div></div>`).join('')}</div>`).join('') || `<div class="card">${empty('star', 'Everyone is on track', 'No flags right now.')}</div>`}
    <div class="row" style="gap:8px"><button class="btn block" onclick="Vz.go('recruits')">Recruiting board</button><button class="btn block" onclick="Vz.go('incremental')">Incremental</button></div>
  </div>`;
  const v = $('view'); wire(v);
  v.querySelectorAll('[data-va]').forEach(b => b.onclick = () => ui.enterViewAs && ui.enterViewAs(b.dataset.va));
};
/* ================= Creator coins (admin) ================= */
/* How a creator got (and spent) their coins */
const coinKind = r => /^Badge:/.test(r) ? 'Badges' : /^Redeemed:/.test(r) ? 'Redeemed' : /^Reached .* League/.test(r) ? 'Reaching a league' : /gallery/i.test(r) ? 'Gift gallery' : /^Task:/.test(r) ? 'Tasks' : /^Rising Star/.test(r) ? 'Rising Star' : r;
const coinNote = { 'Rising Star': '100K diamonds + 40 LIVE hours in their first 14 days with Vizzion (from their Backstage join date)' };
async function coinHistory(id, h) {
  if (!id) return go('creator/' + h);
  const [{ data: led, error: e1 }, { data: reds }] = await Promise.all([
    sb.from('points_ledger').select('amount,reason,created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(500),
    sb.from('redemptions').select('reward_name,cost,status,created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(100)]);
  if (e1) return err(e1);
  const L = led || [], R = reds || [];
  const earned = L.filter(x => x.amount > 0).reduce((s, x) => s + x.amount, 0);
  const spent = -L.filter(x => x.amount < 0).reduce((s, x) => s + x.amount, 0);
  const G = {};
  L.filter(x => x.amount > 0).forEach(x => { const k = coinKind(x.reason || ''); (G[k] = G[k] || { sum: 0, items: [] }).sum += x.amount; G[k].items.push(x); });
  const groups = Object.entries(G).sort((a, c) => c[1].sum - a[1].sum);
  const d = t => new Date(t).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' });
  const row = (title, sub, val, cls) => `<div class="li" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${title}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div><b class="${cls || ''}" style="font:800 15px var(--hd)">${val}</b></div>`;
  sheet(`<h3>@${esc(h)} \u00b7 coins</h3>
    <p class="lbl">Earned ${fmt(earned)} \u00b7 Redeemed ${fmt(spent)} \u00b7 Has ${fmt(earned - spent)} now</p>
    <h4 class="mt">Where the coins came from</h4>
    <div class="card tight">${groups.map(([k, g]) => row(esc(k), (coinNote[k] ? coinNote[k] + ' \u00b7 ' : '') + (g.items.length > 1 || k === 'Badges' ? g.items.map(x => esc(String(x.reason || '').replace(/^Badge: /, '')) + ' (' + fmt(x.amount) + ', ' + d(x.created_at) + ')').join(' \u00b7 ') : d(g.items[0].created_at)), '+' + fmt(g.sum), 'up')).join('') || empty('coin', 'No coins earned yet', '')}</div>
    <h4 class="mt">Redeemed</h4>
    <div class="card tight">${R.map(x => row(esc(x.reward_name || 'Reward'), d(x.created_at) + ' \u00b7 ' + (x.status === 'sent' ? 'Sent' : x.status === 'pending' ? 'Waiting to send' : esc(x.status || '')), '\u2212' + fmt(x.cost))).join('') || '<div class="empty">Nothing redeemed yet.</div>'}</div>
    <h4 class="mt">Every coin, newest first</h4>
    <div class="card tight">${L.map(x => row(esc(x.reason || ''), d(x.created_at), (x.amount > 0 ? '+' : '\u2212') + fmt(Math.abs(x.amount)), x.amount > 0 ? 'up' : '')).join('') || '<div class="empty">No history yet.</div>'}</div>
    <button class="btn block mt" id="coOpen" data-close>Open their page</button>
    <button class="btn block mt" data-close>Close</button>`);
  const o = document.getElementById('coOpen'); if (o) o.addEventListener('click', () => go('creator/' + h));
}
P.coins = async () => {
  setTitle('Creator coins');
  if (!isAdmin()) return go('hq');
  $('view').innerHTML = '<div class="empty">Loading…</div>';
  const [ppl, { data: bal, error }, { data: rw }, { data: pend }] = await Promise.all([
    Vz.people(true),
    sb.from('points_balance').select('user_id,balance,earned'),
    sb.from('rewards').select('name,cost').eq('active', true).order('cost'),
    sb.from('redemptions').select('user_id,reward_name,cost,created_at').eq('status', 'pending').order('created_at')]);
  if (error) return $('view').innerHTML = `<div class="card">${empty('help', 'Could not load coins', error.message)}</div>`;
  const rewards = rw || [], low = rewards.length ? rewards[0].cost : 0;
  const req = {}; (pend || []).forEach(r => (req[r.user_id] = req[r.user_id] || []).push(r));
  const bmap = Object.fromEntries((bal || []).map(r => [r.user_id, r]));
  const rows = Object.values(ppl).map(p => {
    const x = bmap[p.id] || {}, coins = x.balance || 0;
    const can = rewards.filter(r => r.cost <= coins);
    return { p, coins, earned: x.earned || 0, best: can[can.length - 1] || null, next: rewards.find(r => r.cost > coins) || null, req: req[p.id] || [] };
  }).filter(r => r.p.role === 'creator' || r.coins > 0)
    .sort((a, c) => c.coins - a.coins || String(a.p.tiktok_handle).localeCompare(String(c.p.tiktok_handle)));
  const total = rows.reduce((s, r) => s + Math.max(0, r.coins), 0), canN = rows.filter(r => r.best).length, reqN = (pend || []).length, reqP = rows.filter(r => r.req.length).length;
  let f = reqP ? 'req' : canN ? 'can' : 'all';
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="capx">Coins creators can spend in Rewards</div>
      <div class="fstats" style="grid-template-columns:repeat(3,1fr)"><div><b>${short(total)}</b><span>coins total</span></div><div><b class="up">${canN}</b><span>can redeem now</span></div><div><b>${reqN}</b><span>waiting to send</span></div></div>
      ${reqN ? `<button class="btn gold block mt" id="coSend">${I.gift} Send ${reqN} requested reward${reqN > 1 ? 's' : ''}</button>` : ''}
      <p class="lbl" style="margin-top:10px">Cheapest reward is ${fmt(low)} coins. Tap a creator to see how they got their coins.</p></div>
    <div class="seg full mb" id="coSeg">${[['req', 'Requested', reqP], ['can', 'Can redeem', canN], ['all', 'Everyone', rows.length]].map(([k, l, n]) => `<button data-cf="${k}">${l} · ${n}</button>`).join('')}</div>
    <input class="inp mb" id="coQ" placeholder="Search @username">
    <div class="card tight" id="coL"></div></div>`;
  const line = r => {
    const h = r.p.tiktok_handle || '';
    const status = r.best ? `Can get: ${esc(r.best.name)}` : r.next ? `${fmt(r.next.cost - r.coins)} more for ${esc(r.next.name)}` : 'No rewards set up';
    return `<div class="li click" data-c="${esc(h)}" data-id="${esc(r.p.id)}" style="grid-template-columns:auto minmax(0,1fr) auto">${avatar(h)}<div><div class="t">@${esc(h)} ${r.req.length ? '<span class="chip gold">Requested</span>' : r.best ? '<span class="chip green">Can redeem</span>' : ''}</div>
      <div class="s">${status}${r.p.manager_group ? ' · ' + esc(r.p.manager_group) : ''}</div>
      ${!r.best && r.next ? fbar(r.coins / r.next.cost) : ''}
      ${r.req.length ? `<div class="s">Asked for ${r.req.map(q => esc(q.reward_name)).join(', ')} · ${ago(r.req[0].created_at)}</div>` : ''}</div>
      <div style="text-align:right"><b style="font:800 17px var(--hd)">${fmt(r.coins)}</b><div class="s">${short(r.earned)} earned</div></div></div>`;
  };
  const draw = () => {
    const q = $('coQ').value.trim().replace(/^@/, '').toLowerCase();
    $('coSeg').querySelectorAll('[data-cf]').forEach(b => b.classList.toggle('on', b.dataset.cf === f));
    const list = rows.filter(r => (f === 'all' || (f === 'can' ? r.best : r.req.length)) && (!q || String(r.p.tiktok_handle).toLowerCase().includes(q) || String(r.p.display_name || '').toLowerCase().includes(q)));
    $('coL').innerHTML = list.map(line).join('') || empty('coin', f === 'req' ? 'No requests right now' : f === 'can' ? 'No one can redeem yet' : 'No creators found', '');
    $('coL').querySelectorAll('[data-c]').forEach(el => el.onclick = () => coinHistory(el.dataset.id, el.dataset.c));
  };
  $('coSeg').querySelectorAll('[data-cf]').forEach(b => b.onclick = () => { f = b.dataset.cf; draw(); });
  $('coQ').oninput = draw;
  if ($('coSend')) $('coSend').onclick = () => go('admin/rewards');
  draw();
};
})();

/* Vizzion · live data from tik.tools: LIVE status, recaps, TikTok battles, daily board, top gifters */
(() => {
const { sb, $, esc, fmt, short, hrs, ago, when, dateNice, toast, err, countHtml, I, ico, empty, sh, S, avatar, ringAv, isStaff, isAdmin, isSupporter, people, sheet, go, setTitle } = Vz;
const P = Vz.pages;
const ui = Vz.ui = Vz.ui || {};
S.live = S.live || {};

/* ---------- LIVE map (avatars + who is LIVE) ---------- */
Vz.loadLive = async () => {
  const { data } = await sb.rpc('live_map');
  if (data) S.live = Object.fromEntries(data.map(r => [r.handle, r]));
  return S.live;
};
const L = h => S.live[String(h || '').toLowerCase()];
const isLive = h => !!(L(h) && L(h).is_live);
ui.isLive = isLive;
ui.livePill = h => isLive(h) ? '<span class="livepill">LIVE</span>' : '';
ui.liveAv = (h, size = 42) => `<span class="avl${isLive(h) ? ' on' : ''}">${avatar(h, size)}${isLive(h) ? '<i>LIVE</i>' : ''}</span>`;
const watch = h => `https://www.tiktok.com/@${encodeURIComponent(h)}/live`;
const myH = () => String(S.preview || S.me?.tiktok_handle || '').toLowerCase();
const timeOf = iso => new Date(iso).toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
const dur = secs => hrs(Math.round((secs || 0) / 60));
const perHour = s => s.duration_secs > 600 ? Math.round(s.diamonds / (s.duration_secs / 3600)) : 0;
const rankPts = p => p <= 3 ? 90000 : p <= 10 ? 45000 : p <= 20 ? 30000 : p <= 50 ? 10000 : p <= 99 ? 5000 : 0;
const RP = [['1–3', 90000], ['4–10', 45000], ['11–20', 30000], ['21–50', 10000], ['51–99', 5000]];
const nextReset = () => { const n = new Date(); let t = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 4); if (t <= Date.now()) t += 86400000; return t; };
const resetLabel = () => { const t = new Date(nextReset()); const f = z => t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: z }).replace(':00', ''); return f('America/New_York') + ' ET · ' + f('America/Los_Angeles') + ' PT'; };

/* ---------- data helpers ---------- */
async function streamsFor(h, limit = 30) {
  const { data } = await sb.from('live_streams').select('*').eq('handle', h).order('started_at', { ascending: false }).limit(limit);
  return data || [];
}
async function battlesFor(h, limit = 60) {
  const { data } = await sb.from('live_battles').select('*').eq('handle', h).order('started_at', { ascending: false }).limit(limit);
  return data || [];
}
async function boardNow() {
  const { data } = await sb.from('daily_board').select('*').order('period', { ascending: false }).order('rank').limit(99);
  const rows = data || [];
  const period = rows[0]?.period;
  return { period, rows: rows.filter(r => r.period === period), at: rows[0]?.captured_at };
}
const rec = bs => { const w = bs.filter(b => b.won === true).length, l = bs.filter(b => b.won === false).length; return { w, l, d: bs.length - w - l, n: bs.length, rate: w + l ? Math.round(w / (w + l) * 100) : 0 }; };

/* ---------- recap tips (rule based) ---------- */
function tipFor(s, avgPH) {
  const ph = perHour(s), mins = Math.round((s.duration_secs || 0) / 60);
  if (s.ended_at == null) return ['live', 'Still LIVE. This updates every couple of minutes.'];
  if (avgPH && ph > avgPH * 1.25) return ['fire', `Big one: ${Math.round((ph / avgPH - 1) * 100)}% above your usual diamonds per hour. Do what you did tonight again.`];
  if (s.top_gifter && s.top_gifter_diamonds && s.diamonds && s.top_gifter_diamonds / s.diamonds >= 0.4) return ['heart', `@${s.top_gifter} sent ${Math.round(s.top_gifter_diamonds / s.diamonds * 100)}% of tonight's diamonds. Thank them by name next time you go LIVE.`];
  if (s.battles >= 3 && s.wins / s.battles < 0.4) return ['battle', 'Tough battles tonight. Try matching with creators closer to your size, or save battles for when your room is full.'];
  if (s.battles === 0 && mins >= 60) return ['battle', 'No battles this stream. A few battles usually bring in more gifts.'];
  if (mins > 0 && mins < 60) return ['clock', 'Short stream. LIVEs of an hour or more usually count as a valid day and get more reach.'];
  if (avgPH && ph < avgPH * 0.6) return ['target', 'Slower than usual. Going LIVE at your best time of day can help.'];
  return ['star', 'Solid stream. Going LIVE at the same time each day helps your viewers build a habit.'];
}

/* ---------- recap card ---------- */
function recapCard(s, avgPH, opts = {}) {
  const live = s.ended_at == null, [ti, tip] = tipFor(s, avgPH);
  const lost = Math.max(0, (s.battles || 0) - (s.wins || 0));
  const prev = opts.prev, pct = prev && prev.diamonds > 0 && !live ? Math.round((s.diamonds / prev.diamonds - 1) * 100) : null;
  const dt = new Date(s.started_at), dnum = dt.toLocaleDateString('en-US', { day: 'numeric', timeZone: 'America/New_York' }), dw = dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'America/New_York' }).toUpperCase();
  const cells = [[s.battles ? s.wins + '–' + lost : '–', 'Battles'], [fmt(s.gifters || 0), 'Gifters'], [fmt(s.gift_events || 0), 'Gifts'], s.likes ? [short(s.likes), 'Likes'] : s.joins ? [short(s.joins), 'Joined'] : null].filter(Boolean);
  return `<div class="card recap click${live ? ' on' : pct == null ? '' : pct >= 0 ? ' rup' : ' rdown'}" data-room="${esc(s.room_id)}">
    <div class="row" style="gap:12px;align-items:center"><div class="dbadge"><b>${dnum}</b><span>${dw}</span></div>
      <div style="flex:1;min-width:0"><div class="row" style="gap:6px;flex-wrap:wrap"><b style="font-size:15px">@${esc(s.handle)}</b>${live ? '<span class="livepill">LIVE</span>' : opts.isNew ? '<span class="chip new">NEW</span>' : ''}</div>
      <div class="lbl">${timeOf(s.started_at)}${s.ended_at ? ' – ' + timeOf(s.ended_at) : ''} ET · ${dur(s.duration_secs)}</div></div></div>
    <div class="row" style="gap:10px;align-items:baseline;margin-top:12px;flex-wrap:wrap"><span class="rv">${fmt(s.diamonds)}</span><span class="lbl">diamonds${perHour(s) ? ' · ' + short(perHour(s)) + '/hr' : ''}</span>${pct != null ? `<span class="delta ${pct >= 0 ? 'up' : 'down'}">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)}% vs last</span>` : ''}</div>
    <div class="rgrid">${cells.map(([v, k]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
    ${s.top_gifter ? `<div class="tg">${I.crown}<div style="min-width:0"><div class="t">@${esc(s.top_gifter)}</div><div class="s">Top gifter · ${fmt(s.top_gifter_diamonds || 0)} diamonds</div></div></div>` : ''}
    <div class="tip">${I[ti] || I.star}<span>${live ? '' : '<span class="nextlive">NEXT LIVE</span>'}${esc(tip)}</span></div>
    ${s.partial ? '<div class="tiny dim mt">Tracking started a few minutes into this stream, so the first part is missing.</div>' : ''}
  </div>`;
}

function recapSheet(s, bs, avgPH) {
  const inS = bs.filter(b => b.started_at && b.started_at >= s.started_at && (!s.ended_at || b.started_at <= s.ended_at));
  const ph = perHour(s);
  sheet(`<div class="row between mb"><div><div class="cap">${dateNice(s.started_at)} · ${timeOf(s.started_at)} ET</div><h3 style="margin-top:4px">LIVE recap</h3></div>${s.ended_at ? '' : '<span class="livepill">LIVE</span>'}</div>
    <div class="g2 mb">
      <div class="tile"><div class="lbl" style="margin-top:0">Diamonds</div><div class="v">${fmt(s.diamonds)}</div><div class="sub dim">≈ ${Vz.usd(s.diamonds)}</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Length</div><div class="v">${dur(s.duration_secs)}</div><div class="sub dim">${timeOf(s.started_at)}${s.ended_at ? ' – ' + timeOf(s.ended_at) : ''}</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Per hour</div><div class="v">${ph ? short(ph) : '–'}</div><div class="sub ${avgPH && ph ? (ph >= avgPH ? 'up' : 'down') : 'dim'}">${avgPH && ph ? (ph >= avgPH ? '▲ ' : '▼ ') + Math.abs(Math.round((ph / avgPH - 1) * 100)) + '% vs usual' : 'diamonds / hour'}</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Gifters</div><div class="v">${fmt(s.gifters || 0)}</div><div class="sub dim">${fmt(s.gift_events || 0)} gifts</div></div>
    </div>
    ${s.top_gifter ? `<div class="card tight" style="margin-bottom:12px"><div class="li li2"><div><div class="t">${I.crown} @${esc(s.top_gifter)}</div><div class="s">${esc(s.top_gifter_name || '')} · top gifter</div></div><span class="ptsTag" style="color:var(--blue2)">${fmt(s.top_gifter_diamonds || 0)}</span></div></div>` : ''}
    <h4 class="mb" style="font-size:15px">Battles${inS.length ? ' · ' + rec(inS).w + '–' + rec(inS).l : ''}</h4>
    <div class="card tight">${inS.map(battleRow).join('') || empty('battle', 'No battles', 'Battles from this stream show up here.')}</div>
    <button class="btn block mt" data-close>Close</button>`);
}

function battleRow(b) {
  const res = b.won === true ? '<span class="chip green">Won</span>' : b.won === false ? '<span class="chip red">Lost</span>' : '<span class="chip">Draw</span>';
  return `<div class="li" style="grid-template-columns:minmax(0,1fr) auto auto"><div><div class="t">vs @${esc(b.opponent || 'unknown')}</div><div class="s">${b.started_at ? when(b.started_at) : ''}${b.duration_secs ? ' · ' + Math.round(b.duration_secs / 60) + ' min' : ''}</div></div>
    <div class="num" style="text-align:right">${short(b.own_score || 0)}<span class="dim"> – ${short(b.opp_score || 0)}</span></div>${res}</div>`;
}

/* ---------- LIVE Recaps page ---------- */
const seenKey = () => 'vz_seen_recaps_' + (S.me?.id || '');
const dayLabel = iso => new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'America/New_York' });
let rq = '';
P.recaps = async (arg) => {
  const team = isStaff() && !arg && !S.preview;
  const h = (isStaff() && arg ? String(arg) : myH()).toLowerCase();
  setTitle(team ? 'LIVE Recaps' : arg && isStaff() ? '@' + h + ' · Recaps' : 'LIVE Recaps');
  const [streams, bs] = team
    ? [((await sb.from('live_streams').select('*').order('started_at', { ascending: false }).limit(80)).data || []), ((await sb.from('live_battles').select('*').order('started_at', { ascending: false }).limit(400)).data || [])]
    : await Promise.all([streamsFor(h, 40), battlesFor(h, 200)]);
  const done = streams.filter(s => s.ended_at);
  const live = streams.filter(s => !s.ended_at);
  const wk = done.filter(s => Date.now() - new Date(s.started_at) < 7 * 86400000);
  const sum = wk.reduce((a, s) => (a.d += s.diamonds, a.t += s.duration_secs || 0, a), { d: 0, t: 0 });
  const phs = done.map(perHour).filter(Boolean), avgPH = phs.length ? Math.round(phs.reduce((a, b) => a + b, 0) / phs.length) : 0;
  const r30 = rec(bs.filter(b => b.started_at && Date.now() - new Date(b.started_at) < 30 * 86400000));
  const best = done.slice().sort((a, b) => b.diamonds - a.diamonds)[0];
  let seen = []; try { seen = JSON.parse(localStorage.getItem(seenKey()) || '[]'); } catch (e) {}
  const seenSet = new Set(seen), first = !seen.length;
  const prevOf = s => done.find(x => x.handle === s.handle && x.started_at < s.started_at);
  const list = rq ? done.filter(s => s.handle.includes(rq.toLowerCase())) : done;
  let lastDay = '', groups = '';
  for (const s of list) { const d = dayLabel(s.started_at); if (d !== lastDay) { groups += `<div class="rday">${esc(d)}</div>`; lastDay = d; } groups += recapCard(s, avgPH, { prev: prevOf(s), isNew: !first && !seenSet.has(s.room_id) }); }
  $('view').innerHTML = `<div class="fade">
    <div class="hero">
      <div class="row between"><span class="cap" style="color:#B3C5EE">${team ? (isAdmin() ? 'All creators' : 'Your creators') + ' · ' : arg && isStaff() ? '@' + esc(h) + ' · ' : ''}Last 7 days</span>${ico('live', 'r', true)}</div>
      <div class="big" style="margin:8px 0 6px">${fmt(sum.d)}</div>
      <div class="lbl">diamonds across ${wk.length} stream${wk.length === 1 ? '' : 's'} · ${dur(sum.t)} LIVE</div>
      <div class="row wrap mt" style="gap:6px"><span class="chip blue">${avgPH ? short(avgPH) + ' per hour' : 'Per hour after the first stream'}</span><span class="chip">${I.battle} ${r30.n ? r30.w + 'W · ' + r30.l + 'L · 30d' : 'No battles yet'}</span>${best ? `<span class="chip gold">Best ${short(best.diamonds)}</span>` : ''}</div>
    </div>
    ${live.length ? sh('Happening now', 'Updates every couple of minutes') + live.map(s => recapCard(s, avgPH)).join('') : ''}
    ${team ? `<input class="inp mb" id="rq" placeholder="Search a creator" value="${esc(rq)}">` : ''}
    ${groups || `<div class="card">${empty('live', 'No recaps yet', team ? 'Recaps show up a few minutes after any of your creators ends a stream.' : "Your next LIVE gets a full recap here a few minutes after you end it: diamonds, top gifter, battles and a tip.")}</div>`}
    <p class="tiny dim" style="text-align:center;margin-top:14px">Recaps come from Vizzion's LIVE tracking and may differ slightly from TikTok's own numbers.</p>
  </div>`;
  try { localStorage.setItem(seenKey(), JSON.stringify([...new Set([...seen, ...done.map(s => s.room_id)])].slice(-300))); } catch (e) {}
  $('view').querySelectorAll('[data-room]').forEach(c => c.onclick = () => { const s = streams.find(x => x.room_id === c.dataset.room); if (s) recapSheet(s, bs.filter(b => b.handle === s.handle), avgPH); });
  const q = $('rq'); if (q) q.oninput = () => { rq = q.value.trim(); clearTimeout(q._t); q._t = setTimeout(() => P.recaps(arg).then(() => { const n = $('rq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }), 250); };
};

/* ---------- TikTok battle record card ---------- */
ui.ttBattles = async (h, el, opts = {}) => {
  const bs = await battlesFor(h, 100);
  const d30 = bs.filter(b => b.started_at && Date.now() - new Date(b.started_at) < 30 * 86400000);
  const r = rec(d30);
  let streak = 0; for (const b of bs) { if (b.won === true) streak++; else if (b.won === false) break; }
  el.innerHTML = `<div class="card">
    <div class="chead"><div><h3>TikTok battles</h3><div class="lbl">Last 30 days, tracked automatically</div></div>${ico('battle', 'o')}</div>
    <div class="row" style="gap:16px"><div class="ring" style="--p:${r.rate};--c:var(--green)"><b>${r.rate}%</b></div>
      <div class="g3" style="flex:1;gap:8px"><div><div class="v" style="font:700 22px var(--hd)">${r.w}</div><div class="lbl" style="margin:0">Won</div></div><div><div class="v" style="font:700 22px var(--hd)">${r.l}</div><div class="lbl" style="margin:0">Lost</div></div><div><div class="v" style="font:700 22px var(--hd)">${streak}</div><div class="lbl" style="margin:0">Streak</div></div></div></div>
    ${bs.length ? `<div class="mt">${bs.slice(0, opts.n || 5).map(battleRow).join('')}</div>` : `<div class="lbl mt">No TikTok battles tracked yet. They show up here after your next LIVE.</div>`}
  </div>`;
};

/* ---------- Top gifters ---------- */
let gTab = 'mine';
P.gifters = async (arg) => {
  const h = (isStaff() && arg ? String(arg) : myH()).toLowerCase();
  const [{ data: mine }, { data: us }] = await Promise.all([
    sb.from('top_gifters').select('*').eq('handle', h).order('diamonds', { ascending: false }).limit(10),
    sb.from('gifter_board').select('*').order('rank').limit(50)]);
  const m = mine || [], u = us || [];
  const tot = m.reduce((a, g) => a + (g.diamonds || 0), 0);
  $('view').innerHTML = `<div class="fade">
    <div class="seg full mb">${[['mine', arg && isStaff() ? '@' + h : 'Your top gifters'], ['us', 'Top gifters in the US']].map(([k, l]) => `<button data-gt="${k}" class="${k === gTab ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
    ${gTab === 'mine' ? `
      <div class="hero violet">
        <div class="row between"><span class="cap" style="color:#FF93DC">Last 30 days</span>${ico('heart', 'p', true)}</div>
        <div class="big" style="margin:8px 0 6px">${fmt(tot)}</div>
        <div class="lbl">diamonds from your top ${m.length || ''} gifters</div>
      </div>
      ${m.length >= 3 ? `<div class="podium">${[1, 0, 2].map(i => { const g = m[i]; return `<div class="pod p${i + 1}"><div class="rk r${i + 1}" style="margin:0 auto 8px">${i + 1}</div><div class="t" style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">@${esc(g.gifter)}</div><div class="num" style="color:var(--blue2)">${short(g.diamonds)}</div></div>`; }).join('')}</div>` : ''}
      <div class="card tight">${m.map((g, i) => `<div class="li"><div class="rk ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</div><div><div class="t">@${esc(g.gifter)}</div><div class="s">${esc(g.display_name || '')}${g.gifts ? ' · ' + fmt(g.gifts) + ' gifts' : ''}${g.last_gift_at ? ' · last ' + ago(g.last_gift_at) : ''}</div></div><span class="num" style="color:var(--blue2)">${short(g.diamonds)}</span></div>`).join('') || empty('heart', 'No gifters yet', 'Your top gifters show up here after your next tracked LIVE.')}</div>
      <div class="card"><div class="chead"><div><h3>Turn gifters into supporters</h3><div class="lbl">Invite your top gifters to your fan club</div></div>${ico('qr', 'p')}</div><button class="btn fest block" data-go2="supporters">${I.heart} Open Supporters</button></div>`
    : `
      <div class="lbl mb">The biggest gifters on TikTok US LIVE this week. Updated every 30 minutes.</div>
      <div class="card tight">${u.map(g => `<div class="li"><div class="row" style="gap:10px"><div class="rk ${g.rank <= 3 ? 'r' + g.rank : ''}">${g.rank}</div>${g.avatar_url ? `<img class="av" src="${esc(g.avatar_url)}" alt="" loading="lazy" style="width:38px;height:38px" onerror="this.style.visibility='hidden'">` : avatar(g.unique_id, 38)}</div><div><div class="t">${esc(g.nickname || '@' + g.unique_id)}</div><div class="s">@${esc(g.unique_id || '')} · gifted ${fmt(g.creators_gifted || 0)} creators</div></div><span class="num" style="color:var(--blue2)">${short(g.diamonds)}</span></div>`).join('') || empty('heart', 'Loading soon', 'The US gifter board fills in on the next update.')}</div>`}
  </div>`;
  $('view').querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { gTab = b.dataset.gt; P.gifters(arg); });
  $('view').querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
};

/* ---------- Daily Rankings (automatic from TikTok's US board) ---------- */
let showAll = false;
P.rankings = async () => {
  const ppl = await people();
  const since = Vz.dayStr(new Date(Date.now() - 14 * 86400000));
  const me = myH();
  const [bd, { data: mine }, { data: hist }, pend] = await Promise.all([boardNow(),
    sb.from('rank_claims').select('*').eq('user_id', S.me.id).order('day', { ascending: false }).limit(10),
    sb.from('rank_claims').select('*').eq('status', 'approved').gte('day', since).order('day', { ascending: false }).order('place').limit(40),
    isStaff() ? sb.from('rank_claims').select('*').eq('status', 'pending').order('created_at') : Promise.resolve({ data: [] })]);
  const H = id => ppl[id]?.tiktok_handle || 'creator';
  const ours = new Set([...Object.keys(S.live), ...Object.values(ppl).filter(p => p.role === 'creator').map(p => String(p.tiktok_handle).toLowerCase())]);
  const rows = bd.rows, vz = rows.filter(r => ours.has(r.handle));
  const my = rows.find(r => r.handle === me);
  const cut = n => rows.find(r => r.rank === n);
  let myCard = '';
  if (S.me.role === 'creator' || S.preview) {
    if (my) {
      const nextT = [3, 10, 20, 50].filter(n => n < my.rank).pop(), tgt = nextT && cut(nextT);
      myCard = `<div class="card mine"><div class="row between"><div><div class="cap">Your place right now</div><div class="row" style="gap:10px;margin-top:6px"><span class="rv">#${my.rank}</span>${my.is_live ? '<span class="livepill">LIVE</span>' : ''}</div><div class="lbl">${fmt(my.score)} diamonds today</div></div><div style="text-align:right"><div class="cap">Pays if you hold it</div><div class="rv" style="color:var(--gold2)">+${short(rankPts(my.rank))}</div></div></div>
        ${tgt ? `<div class="tip">${I.target}<span>${fmt(Math.max(0, tgt.score - my.score))} more diamonds reaches #${nextT}, which pays +${short(rankPts(nextT))}.</span></div>` : ''}</div>`;
    } else if (rows.length) {
      const last = rows[rows.length - 1];
      myCard = `<div class="card mine"><div class="cap">Your place right now</div><div class="t" style="font:700 18px var(--hd);margin-top:6px">Not on the board yet</div><div class="lbl">#${last.rank} has ${fmt(last.score)} diamonds today. Pass that to start earning.</div></div>`;
    }
  }
  const list = showAll ? rows : rows.slice(0, 20);
  $('view').innerHTML = `<div class="fade">
    <div class="hero gold">
      <div class="row between"><span class="cap" style="color:#E9D6A6">TikTok US · Daily Ranking</span>${ico('crown', 'g', true)}</div>
      <h2 style="font-size:23px;margin-top:8px;line-height:1.2">Finish in the top 99, get paid in points</h2>
      <div class="lbl" style="margin-top:6px">We watch the board all day. When it resets, points land in your account automatically.</div>
      <div class="cap mt2" style="color:#E9D6A6">Resets at ${resetLabel()}</div>${countHtml(nextReset())}
      <div class="pay">${RP.map(([a, b]) => `<div><span>${a}</span><b>+${short(b)}</b></div>`).join('')}</div>
    </div>
    ${myCard}
    ${sh('Vizzion on the board', vz.length ? vz.length + ' creator' + (vz.length === 1 ? '' : 's') + ' today' : 'Today')}
    <div class="card tight">${vz.map(r => brow(r, true)).join('') || empty('crown', 'No Vizzion creators yet today', 'Go LIVE and climb. Anyone in the top 99 when it resets gets paid.')}</div>
    ${sh('Top 99 right now', bd.at ? 'Updated ' + ago(bd.at) : '')}
    <div class="card tight brd">${list.map(r => brow(r, ours.has(r.handle))).join('') || empty('crown', 'Board loading', 'The live board fills in within a few minutes.')}
      ${rows.length > 20 ? `<button class="btn block mt" id="bAll">${showAll ? 'Show top 20' : 'Show all ' + rows.length}</button>` : ''}</div>
    ${(mine || []).length ? `${sh('Your payouts', '')}<div class="card tight">${mine.map(x => `<div class="li li2"><div><div class="t">#${x.place} · ${dateNice(x.day)}</div><div class="s">${x.status === 'approved' ? (x.proof === 'auto' ? 'Paid automatically' : 'Paid') : x.status === 'pending' ? 'Waiting for your manager' : 'Not approved'}</div></div><span class="ptsTag">${x.status === 'approved' ? '+' + short(x.points) : x.status === 'pending' ? '<span class="chip gold">pending</span>' : '<span class="chip red">rejected</span>'}</span></div>`).join('')}</div>` : ''}
    ${isStaff() && (pend.data || []).length ? `${sh('Claims to review', (pend.data || []).length + ' waiting')}<div class="card tight">${pend.data.map(x => `<div class="li" style="grid-template-columns:auto minmax(0,1fr)">${avatar(H(x.user_id), 40)}<div><div class="t">@${esc(H(x.user_id))} · #${x.place} on ${dateNice(x.day)}</div><div class="s">+${fmt(rankPts(x.place))} points · sent ${ago(x.created_at)}</div>
      <div class="row wrap mt" style="gap:6px">${x.proof && x.proof.startsWith('{') ? `<button class="btn xs" data-pv="${esc(JSON.parse(x.proof).path)}">View screenshot</button>` : ''}<button class="btn xs ok" data-ap="${x.id}" data-pl="${x.place}">Approve</button><button class="btn xs" data-ed="${x.id}" data-pl="${x.place}">Change place</button><button class="btn xs no" data-rj="${x.id}">Reject</button></div></div></div>`).join('')}</div>` : ''}
    ${sh('Paid in the last 14 days', '')}
    <div class="card tight">${(hist || []).map(x => `<div class="li"><div class="row" style="gap:10px"><div class="rk ${x.place <= 3 ? 'r' + x.place : ''}">${x.place}</div>${avatar(H(x.user_id), 38)}</div><div><div class="t">@${esc(H(x.user_id))}</div><div class="s">${dateNice(x.day)}</div></div><span class="ptsTag">+${short(x.points)}</span></div>`).join('') || empty('crown', 'No payouts yet', 'Be the first Vizzion creator on the board.')}</div>
    ${S.me.role === 'creator' || isStaff() ? `<details class="card guide"><summary class="row between"><div><h4>Missing a payout?</h4><p>Send a screenshot of your final place</p></div><span class="chev">${I.chev}</span></summary>
      <div class="mt"><div class="g2"><label class="fld"><span>Day</span><input id="cD" type="date" value="${Vz.today()}" max="${Vz.today()}"></label><label class="fld"><span>Your place</span><input id="cP" type="number" min="1" max="99" placeholder="1–99"></label></div>
      <label class="fld"><span>Screenshot</span><input id="cF" type="file" accept="image/*"></label>
      <div class="lbl mb" id="cPv">Pick your place to see the payout.</div>
      <button class="btn gold block" id="cGo">Send for review</button></div></details>` : ''}
    <p class="tiny dim" style="text-align:center;margin-top:14px">Board updates every 2 minutes from TikTok's US Daily Ranking. Payouts follow the last update before the reset.</p>
  </div>`;
  const v = $('view');
  const ba = $('bAll'); if (ba) ba.onclick = () => { showAll = !showAll; P.rankings(); };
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
    if (ex && ex.status === 'approved') { cg.disabled = false; cg.textContent = 'Send for review'; return toast('That day is already paid'); }
    const r = ex ? await sb.from('rank_claims').update({ place, proof: JSON.stringify({ path }), status: 'pending' }).eq('id', ex.id) : await sb.from('rank_claims').insert({ user_id: S.me.id, day, place, proof: JSON.stringify({ path }) });
    if (r.error) { cg.disabled = false; cg.textContent = 'Send for review'; return err(/duplicate|unique/i.test(r.error.message) ? { message: 'You already claimed that day' } : r.error); }
    toast('Sent. Your manager will check it.'); P.rankings();
  };
  v.querySelectorAll('[data-pv]').forEach(b => b.onclick = async () => { const { data, error } = await sb.storage.from('proofs').createSignedUrl(b.dataset.pv, 300); if (error) return err(error); sheet(`<img src="${esc(data.signedUrl)}" alt="Ranking screenshot" style="width:100%;border-radius:16px"><button class="btn block mt" data-close>Close</button>`); });
  v.querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => { const { error } = await sb.rpc('review_rank_claim', { p_id: +b.dataset.ap, p_status: 'approved', p_place: +b.dataset.pl }); error ? err(error) : (toast('Approved and paid'), P.rankings()); });
  v.querySelectorAll('[data-rj]').forEach(b => b.onclick = async () => { const { error } = await sb.rpc('review_rank_claim', { p_id: +b.dataset.rj, p_status: 'rejected', p_place: null }); error ? err(error) : (toast('Rejected'), P.rankings()); });
  v.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => sheet(`<h3>Change the place</h3><label class="fld mt"><span>Correct place (1–99)</span><input id="ep" type="number" min="1" max="99" value="${b.dataset.pl}"></label><button class="btn gold block" id="eGo">Approve with this place</button>`, (el, close) => el.querySelector('#eGo').onclick = async () => { const pl = +el.querySelector('#ep').value; if (!(pl >= 1 && pl <= 99)) return toast('Place must be 1–99'); const { error } = await sb.rpc('review_rank_claim', { p_id: +b.dataset.ed, p_status: 'approved', p_place: pl }); close(); error ? err(error) : (toast('Approved and paid'), P.rankings()); }));
  v.querySelectorAll('[data-hc]').forEach(b => b.onclick = () => isStaff() && go('creator/' + b.dataset.hc));
};
const fbtn = (h, cls = '') => `<a class="fbtn ${cls}" href="https://www.tiktok.com/@${encodeURIComponent(h)}" target="_blank" rel="noopener" data-f>Follow</a>`;
const cdTxt = t => { let s = Math.max(0, Math.floor((t - Date.now()) / 1000)); const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = n => String(n).padStart(2, '0'); return d ? `${d}d ${h}h ${p(m)}m` : `${h}h ${p(m)}m ${p(x)}s`; };
let lbTick = null;
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-f]')) e.stopPropagation(); }, true);
function brow(r, ours) {
  const img = r.avatar_url ? `<img class="av" src="${esc(r.avatar_url)}" alt="" loading="lazy" style="width:38px;height:38px" onerror="this.style.visibility='hidden'">` : avatar(r.handle, 38);
  return `<div class="li${ours ? ' me' : ''}${ours && isStaff() ? ' click' : ''}"${ours ? ` data-hc="${esc(r.handle)}"` : ''}><div class="row" style="gap:10px"><div class="rk ${r.rank <= 3 ? 'r' + r.rank : ''}">${r.rank}</div>${img}</div>
    <div><div class="t">${esc(r.nickname || '@' + r.handle)}${r.is_live ? ' <span class="livepill">LIVE</span>' : ''}</div><div class="s">@${esc(r.handle)}${ours ? ' · <b style="color:var(--blue2)">Vizzion</b>' : ''}</div></div>
    <div style="text-align:right"><div class="num">${short(r.score)}</div><div class="tiny" style="color:var(--gold2)">+${short(rankPts(r.rank))}</div>${fbtn(r.handle)}</div></div>`;
}

/* ---------- small cards used on other pages ---------- */
async function lastRecapHtml(h) {
  const [streams, bd] = await Promise.all([streamsFor(h, 6), boardNow()]);
  const live = streams.find(s => !s.ended_at), last = streams.find(s => s.ended_at);
  const place = bd.rows.find(r => r.handle === h);
  let html = '';
  if (live) html += `<div class="card recap on click" data-go3="recaps"><div class="row between"><div class="cap"><span class="livepill">LIVE</span> You're LIVE · ${dur(live.duration_secs)}</div><span class="muted">${I.chev}</span></div>
      <div class="row" style="gap:10px;align-items:baseline;margin-top:8px"><span class="rv">${fmt(live.diamonds)}</span><span class="lbl">diamonds so far${live.battles ? ' · battles ' + live.wins + '–' + (live.battles - live.wins) : ''}</span></div></div>`;
  else if (last) html += `<div class="card click" data-go3="recaps"><div class="row between"><div class="cap">Last LIVE · ${dateNice(last.started_at)}</div><span class="muted">${I.chev}</span></div>
      <div class="row" style="gap:10px;align-items:baseline;margin-top:8px"><span class="rv">${fmt(last.diamonds)}</span><span class="lbl">diamonds in ${dur(last.duration_secs)}</span></div>
      <div class="row wrap mt" style="gap:6px">${last.battles ? `<span class="chip">${I.battle} ${last.wins}–${last.battles - last.wins}</span>` : ''}${last.top_gifter ? `<span class="chip violet">${I.crown} @${esc(last.top_gifter)}</span>` : ''}<span class="chip blue">See recap</span></div></div>`;
  if (place) html += `<div class="annbar" data-go3="rankings" style="border-color:rgba(245,196,81,.4);background:linear-gradient(90deg,rgba(245,196,81,.16),rgba(245,196,81,.03))">${ico('crown', 'g')}<div style="flex:1;min-width:0"><div class="cap" style="color:#E9D6A6">TikTok Daily Ranking</div><div class="t">You're #${place.rank} right now · +${short(rankPts(place.rank))} if you hold it</div></div><span class="muted">${I.chev}</span></div>`;
  return html;
}
const wire3 = el => el.querySelectorAll('[data-go3]').forEach(b => b.onclick = () => go(b.dataset.go3));

ui.ttBlock = async (h, el) => {
  const [streams, tg] = await Promise.all([streamsFor(h, 6), sb.from('top_gifters').select('*').eq('handle', h).order('diamonds', { ascending: false }).limit(5)]);
  const live = streams.find(s => !s.ended_at), done = streams.filter(s => s.ended_at);
  const phs = done.map(perHour).filter(Boolean), avgPH = phs.length ? Math.round(phs.reduce((a, b) => a + b, 0) / phs.length) : 0;
  el.innerHTML = `${isLive(h) ? `<a class="annbar" href="${watch(h)}" target="_blank" rel="noopener" style="border-color:rgba(255,59,107,.45);background:linear-gradient(90deg,rgba(255,59,107,.18),rgba(255,59,107,.03))">${ico('live', 'r')}<div style="flex:1;min-width:0"><div class="cap" style="color:#FF9AB2">LIVE now${live ? ' · ' + dur(live.duration_secs) : ''}</div><div class="t">${live ? fmt(live.diamonds) + ' diamonds so far' : 'Watch on TikTok'}</div></div><span class="muted">${I.ext}</span></a>` : ''}
    <div id="ttB"></div>
    ${sh('LIVE recaps', done.length ? '' : 'After their next tracked LIVE', done.length ? `<button class="btn xs" data-go3="recaps/${esc(h)}">All</button>` : '')}
    ${done.slice(0, 2).map(s => recapCard(s, avgPH)).join('') || `<div class="card">${empty('live', 'No recaps yet', 'Recaps appear a few minutes after each stream ends.')}</div>`}
    ${(tg.data || []).length ? `<div class="card"><div class="chead"><h3>Top gifters · 30 days</h3><button class="btn xs" data-go3="gifters/${esc(h)}">All</button></div>${tg.data.map((g, i) => `<div class="li"><div class="rk ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</div><div><div class="t">@${esc(g.gifter)}</div><div class="s">${esc(g.display_name || '')}</div></div><span class="num" style="color:var(--blue2)">${short(g.diamonds)}</span></div>`).join('')}</div>` : ''}`;
  wire3(el);
  el.querySelectorAll('[data-room]').forEach(c => c.onclick = () => go('recaps/' + h));
  ui.ttBattles(h, el.querySelector('#ttB'));
};

/* ---------- hook into existing pages ---------- */
const wrap = (name, after) => { const old = P[name]; if (!old) return; P[name] = async (arg) => { const r = S.route; await old(arg); if (S.route !== r) return; try { await after(arg, r); } catch (e) { console.error(e); } }; };

wrap('home', async (_, r) => {
  const hero = $('view').querySelector('.fade > .hero'); if (!hero) return;
  const html = await lastRecapHtml(myH()); if (S.route !== r || !html) return;
  const box = document.createElement('div'); box.innerHTML = html; wire3(box);
  hero.parentNode.insertBefore(box, hero);
});
wrap('battles', async (_, r) => {
  const top = $('view').querySelector('.fade'); if (!top || S.me.role !== 'creator' && !S.preview) return;
  const box = document.createElement('div'); top.insertBefore(box, top.firstChild);
  await ui.ttBattles(myH(), box, { n: 3 });
  if (S.route === r) box.insertAdjacentHTML('beforeend', '<div class="cap mb" style="margin-top:6px">Vizzion battles</div>');
});
wrap('creator', async (h, r) => {
  h = String(h || '').toLowerCase();
  const g3 = $('view').querySelector('.fade > .g3'); if (!g3) return;
  const box = document.createElement('div'); g3.parentNode.insertBefore(box, g3.nextSibling);
  await ui.ttBlock(h, box);
});
wrap('fan', async (_, r) => {
  const cr = (await people())[S.me.supporting]; if (!cr) return;
  const h = String(cr.tiktok_handle).toLowerCase();
  await Vz.loadLive(); if (S.route !== r) return;
  const btn = $('view').querySelector('.hero a.btn.fest');
  if (isLive(h) && btn) { btn.innerHTML = I.live + ' LIVE now · Watch'; btn.insertAdjacentHTML('beforebegin', '<div class="mt"><span class="livepill">LIVE NOW</span></div>'); }
});


/* ---------- LIVE now strip ---------- */
ui.liveStrip = (handles, staff) => handles.length ? `<div class="card"><div class="chead"><div><h3>LIVE now</h3><div class="lbl">${handles.length} Vizzion creator${handles.length === 1 ? ' is' : 's are'} streaming${staff ? '' : '. Drop in and show love'}</div></div><span class="livepill">LIVE</span></div>
  <div class="lstrip">${handles.map(h => `<a class="ls" ${staff ? `data-go3="creator/${esc(h)}"` : `href="${watch(h)}" target="_blank" rel="noopener"`}>${ui.liveAv(h, 54)}<span>@${esc(h)}</span></a>`).join('')}</div></div>` : '';
const liveHandles = (skip) => Object.values(S.live).filter(r => r.is_live && r.handle !== skip).sort((a, b) => (b.followers || 0) - (a.followers || 0)).map(r => r.handle);

wrap('team', async (_, r) => {
  const hero = $('view').querySelector('.fade > .hero'); if (!hero) return;
  const [st] = await Promise.all([isAdmin() ? sb.rpc('tt_status') : Promise.resolve({ data: null }), Vz.loadLive()]);
  if (S.route !== r) return;
  const box = document.createElement('div');
  const s = st.data?.sync;
  box.innerHTML = ui.liveStrip(liveHandles(), true) + (s ? `<div class="tiny dim" style="margin:-4px 4px 12px;display:flex;gap:6px;align-items:center"><span style="width:7px;height:7px;border-radius:50%;background:${Date.now() - new Date(s.at) < 6 * 60000 ? 'var(--green)' : 'var(--red)'}"></span>LIVE tracking · updated ${ago(s.at)} · ${st.data.tracked} creators tracked${(s.errors || []).length ? ' · ' + s.errors.length + ' issue(s)' : ''}</div>` : '');
  wire3(box);
  hero.parentNode.insertBefore(box, hero.nextSibling);
});
wrap('home', async (_, r) => {
  if (S.preview || S.me.role !== 'creator') return;
  const tiles = $('view').querySelector('.fade > .g2'); if (!tiles) return;
  const html = ui.liveStrip(liveHandles(myH()).slice(0, 12), false); if (!html) return;
  const box = document.createElement('div'); box.innerHTML = html;
  tiles.parentNode.insertBefore(box, tiles.nextSibling);
});


/* ---------- Leaderboard: diamonds or LIVE hours, with podium and rank moves ---------- */
let lbMode = 'month', lbMetric = 'd', lbTier = 'All', lbAll = false;
/* ---------- Owners only: Backstage day, 7 PM to 7 PM ET ---------- */
const isCoOwner = () => !!(S.me && (Vz.ui.coOwners || {})[S.me.id]);
const segModes = () => isCoOwner() ? [['today', 'Today'], ['week', 'Week'], ['month', 'Month'], ['last', 'Last mo.'], ['b7', '7–7 PM']] : [['today', 'Today'], ['week', 'Week'], ['month', 'Month'], ['last', 'Last month']];
let obDay = null;
/* every day of the month at a glance; tap one to see its creators */
function monthCard(days, b, add, lab) {
  if (!Array.isArray(days) || !days.length) return '';
  const first = days[0].day, mName = new Date(first + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const done = days.filter(d => d.source !== 'live'), tot = days.reduce((t, d) => t + Number(d.total || 0), 0);
  const avg = done.length ? done.reduce((t, d) => t + Number(d.total || 0), 0) / done.length : 0;
  const best = days.reduce((m, d) => Number(d.total) > Number(m.total || 0) ? d : m, {});
  const prevEnd = add(first, -1), nextStart = new Date(Date.parse(first + 'T00:00:00Z') + 32 * 864e5).toISOString().slice(0, 8) + '01';
  const nextEnd = add(new Date(Date.parse(nextStart + 'T00:00:00Z') + 32 * 864e5).toISOString().slice(0, 8) + '01', -1);
  const hasNext = nextStart <= b.today, nextPick = nextEnd >= b.today ? 'today' : nextEnd;
  const pm = new Date(prevEnd + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), nm = new Date(nextStart + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const tile = d => { const dt = new Date(d.day + 'T12:00:00Z'), n = Number(d.total || 0); return `<button class="od-t${d.day === b.day ? ' on' : ''}${d.day === best.day && n ? ' best' : ''}${d.source === 'live' ? ' live' : ''}${n ? '' : ' zero'}" data-od="${d.day === b.today ? 'today' : d.day}"><span>${dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })} ${dt.getUTCDate()}</span><b>${n ? short(n) : '0'}</b></button>`; };
  return `<div class="card">
      <div class="od-mon">${first > '2026-12-01' ? `<button class="btn sm" data-od="${prevEnd}">‹ ${pm}</button>` : '<span style="width:64px"></span>'}<div style="text-align:center"><div class="lbl">Every day this month</div><div style="font:700 17px var(--hd)">${esc(mName)}</div></div>${hasNext ? `<button class="btn sm" data-od="${nextPick}">${nm} ›</button>` : '<span style="width:64px"></span>'}</div>
      <div class="g3 mt" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center">
        <div><div class="lbl">Month total</div><div style="font:800 19px var(--hd)">${short(tot)}</div></div>
        <div><div class="lbl">Daily average</div><div style="font:800 19px var(--hd)">${short(Math.round(avg))}</div></div>
        <div><div class="lbl">Best day</div><div style="font:800 19px var(--hd)">${best.day ? new Date(best.day + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '–'}</div></div>
      </div>
      <div class="od-grid">${days.slice().reverse().map(tile).join('')}</div>
      <p class="tiny dim mt">Each day runs 7 PM to 7 PM ET, the same as Backstage. Tap a day to see every creator.</p>
    </div>`;
}
async function ownerBoard() {
  if (!isCoOwner()) { lbMode = 'today'; return P.board(); }
  clearInterval(lbTick);
  const v = $('view');
  const seg = `<div class="seg full mb">${segModes().map(([k, l]) => `<button data-m="${k}" class="${k === lbMode ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  v.innerHTML = `<div class="fade">${seg}<div class="empty">Loading…</div></div>`;
  const wire = () => {
    v.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { lbMode = x.dataset.m; P.board(); });
    v.querySelectorAll('[data-od]').forEach(x => x.onclick = async () => { obDay = x.dataset.od === 'today' ? null : x.dataset.od; const tileTap = x.classList.contains('od-t'); await ownerBoard(); if (tileTap) { const d = $('odDay'); d && d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    v.querySelectorAll('[data-h]').forEach(x => x.onclick = () => go('profile/' + x.dataset.h));
  };
  const [{ data: b, error }, md] = await Promise.all([sb.rpc('owner_daily_board', { p_day: obDay }), sb.rpc('owner_month_days', { p_month: obDay })]);
  if (!String(S.route || '').startsWith('board') || lbMode !== 'b7') return;
  if (error) { v.innerHTML = `<div class="fade">${seg}<div class="card">${empty('help', 'Could not load', esc(error.message))}</div></div>`; return wire(); }
  const rows = b.rows || [], total = rows.reduce((t, r) => t + Number(r.diamonds || 0), 0), G = b.groups || {};
  const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const lab = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const isToday = b.day === b.today;
  const src = { backstage: 'Final numbers from Backstage.', live: 'Live, updates every 2 min. Final numbers come from Backstage a day or so later.', snapshot: 'From the 7 PM snapshots. Final numbers come from Backstage a day or so later.', estimate: 'Estimate from LIVE tracking (streams count on the day they started) until Backstage has the final numbers.' }[b.source] || '';
  v.innerHTML = `<div class="fade">${seg}
    ${monthCard(md && md.data, b, add, lab)}
    <div class="card" id="odDay">
      <div class="row between" style="gap:10px"><div><div class="lbl">Backstage day · only you two can see this</div><div style="font:700 17px var(--hd)">${lab(add(b.day, -1))} 7 PM → ${lab(b.day)} 7 PM ET</div></div>
        <span class="chip ${b.source === 'backstage' ? 'green' : 'gold'}">${b.source === 'backstage' ? 'Final' : isToday ? 'Live' : 'Estimate'}</span></div>
      <div class="row between mt" style="gap:8px"><button class="btn sm" data-od="${add(b.day, -1)}">‹ ${lab(add(b.day, -1))}</button>${isToday ? '' : `<button class="btn sm" data-od="today">Today</button><button class="btn sm" data-od="${add(b.day, 1)}">${lab(add(b.day, 1))} ›</button>`}</div>
      <div class="row between mt"><div><div class="lbl">Total diamonds</div><div style="font:800 24px var(--hd)">${fmt(total)}</div></div><div style="text-align:right"><div class="lbl">Creators</div><div style="font:800 24px var(--hd)">${rows.length}</div></div></div>
      <p class="tiny dim mt">${esc(src)}</p>
    </div>
    <div class="card tight">${rows.map((r, i) => `<div class="li click" data-h="${esc(r.handle)}"><div class="row" style="gap:10px"><div class="rk">${i + 1}</div>${ui.liveAv(r.handle, 36)}</div><div><div class="t">@${esc(r.handle)}</div><div class="s">${esc(G[r.handle] || '')}${r.minutes ? (G[r.handle] ? ' · ' : '') + hrs(r.minutes) + ' LIVE' : ''}</div></div><div style="text-align:right"><div class="num lbv">${I.dia}${fmt(r.diamonds)}</div></div></div>`).join('') || empty('dia', 'No diamonds yet', '')}</div>
  </div>`;
  wire();
}
P.board = async (arg) => {
  if (arg === 'hours') lbMetric = 'h'; else if (arg === 'diamonds') lbMetric = 'd';
  if (lbMode === 'b7') return ownerBoard();
  const { monthKey, today, tierOf, tierTag } = Vz;
  const td = today(), ymd = d => Vz.dayStr(d);
  const yday = ymd(new Date(new Date(td + 'T12:00:00').getTime() - 86400000));
  const dow = (new Date(td + 'T12:00:00').getDay() + 6) % 7, mon = ymd(new Date(new Date(td + 'T12:00:00').getTime() - dow * 86400000));
  const tierMonth = monthKey(lbMode === 'last' ? -2 : -1);
  const [cur, daily, tm] = await Promise.all([
    lbMode === 'today' || lbMode === 'week' ? Promise.resolve({ data: null }) : sb.from('stats_month').select('handle,diamonds,live_minutes,valid_days').eq('month', monthKey(lbMode === 'last' ? -1 : 0)).limit(2000),
    lbMode === 'last' ? Promise.resolve({ data: [] }) : sb.from('stats_daily').select('handle,day,diamonds,live_minutes').gte('day', lbMode === 'week' ? (mon < yday ? mon : yday) : yday).limit(5000),
    sb.from('stats_month').select('handle,diamonds,live_minutes,valid_days').eq('month', tierMonth).limit(2000)]);
  const tierBy = Object.fromEntries((tm.data || []).map(r => [r.handle, tierOf(r).name]));
  const D = daily.data || [];
  const todayBy = Object.fromEntries(D.filter(r => r.day === td).map(r => [r.handle, r]));
  let rows = [], prev = {};
  if (lbMode === 'today') {
    rows = D.filter(r => r.day === td).map(r => ({ handle: r.handle, diamonds: r.diamonds, live_minutes: r.live_minutes }));
    for (const r of D.filter(r => r.day === yday)) prev[r.handle] = { diamonds: r.diamonds, live_minutes: r.live_minutes };
  } else if (lbMode === 'week') {
    const acc = {};
    for (const r of D.filter(r => r.day >= mon)) { const a = acc[r.handle] = acc[r.handle] || { handle: r.handle, diamonds: 0, live_minutes: 0 }; a.diamonds += r.diamonds || 0; a.live_minutes += r.live_minutes || 0; }
    rows = Object.values(acc);
    for (const r of rows) { const t = todayBy[r.handle] || { diamonds: 0, live_minutes: 0 }; prev[r.handle] = { diamonds: r.diamonds - t.diamonds, live_minutes: r.live_minutes - t.live_minutes }; }
  } else {
    rows = (cur.data || []).map(r => ({ ...r }));
    if (lbMode === 'month') for (const r of rows) { const t = todayBy[r.handle] || { diamonds: 0, live_minutes: 0 }; prev[r.handle] = { diamonds: r.diamonds - t.diamonds, live_minutes: r.live_minutes - t.live_minutes }; }
  }
  const key = lbMetric === 'd' ? 'diamonds' : 'live_minutes';
  rows = rows.filter(r => r[key] > 0).map(r => ({ ...r, tier: tierBy[r.handle] || 'Bronze' })).sort((a, b) => b[key] - a[key] || b.diamonds - a.diamonds);
  rows.forEach((r, i) => r.rk = i + 1);
  const pr = Object.entries(prev).filter(([, v]) => v[key] > 0).sort((a, b) => b[1][key] - a[1][key]);
  const prevRank = Object.fromEntries(pr.map(([h], i) => [h, i + 1]));
  const allRows = rows, tenth = rows[9];
  if (lbTier !== 'All') rows = rows.filter(r => r.tier === lbTier);
  const H = lbMetric === 'h';
  const val = r => H ? hrs(r.live_minutes) : short(r.diamonds);
  const bigVal = r => H ? (r.live_minutes >= 600 ? Math.round(r.live_minutes / 60) + 'h' : hrs(r.live_minutes)) : short(r.diamonds);
  const sub = r => H ? short(r.diamonds) + ' diamonds' : hrs(r.live_minutes) + ' LIVE';
  const icon = H ? I.clock : I.dia;
  const mv = r => { if (lbMode === 'last') return ''; const p = prevRank[r.handle]; if (!p) return '<span class="mv new">NEW</span>'; const d = p - r.rk; return d > 0 ? `<span class="mv up">▲${d}</span>` : d < 0 ? `<span class="mv down">▼${-d}</span>` : '<span class="mv same">–</span>'; };
  const meH = String(S.preview || S.me.tiktok_handle).toLowerCase();
  const me = allRows.find(r => r.handle === meH);
  const gap = me && tenth && me.rk > 10 ? (H ? hrs(Math.max(1, tenth.live_minutes - me.live_minutes + 1)) + ' LIVE' : fmt(Math.max(1, tenth.diamonds - me.diamonds + 1)) + ' diamonds') : '';
  const top = rows.slice(0, 3), rest = rows.slice(3, 10);
  const periodLbl = { today: 'today', week: 'this week', month: 'this month', last: 'last month' }[lbMode];
  const ds = Vz.nextDayStart(), etH = new Date(ds).toLocaleTimeString('en-US', { hour: 'numeric', timeZone: 'America/New_York' }) + ' ET';
  const rsT = lbMode === 'today' ? ds : lbMode === 'week' ? ds + (6 - dow) * 864e5 : (() => { const [y, m] = monthKey(1).split('-').map(Number); return Date.UTC(y, m - 1, 1); })();
  const rsL = lbMode === 'today' ? 'every day at ' + etH : lbMode === 'week' ? 'Sundays at ' + etH : 'end of the month, ' + new Date(rsT).toLocaleTimeString('en-US', { hour: 'numeric', timeZone: 'America/New_York' }) + ' ET';
  const pcol = (r, place) => !r ? '<div></div>' : `<div class="pcol p${place} click" data-h="${esc(r.handle)}">${place === 1 ? `<span class="crown">${I.crown}</span>` : ''}<span class="av-ring ${place === 1 ? 'gold' : ''}">${ui.liveAv(r.handle, place === 1 ? 62 : 48)}</span>
      <div class="h">@${esc(r.handle)}</div><div style="margin-top:4px">${tierTag(r.tier, true)}</div><div class="n">${icon}${bigVal(r)}</div>${mv(r)}${r.handle === meH ? '' : fbtn(r.handle, 'sm')}<div class="ped"><b>${place}</b></div></div>`;
  $('view').innerHTML = `<div class="fade">
    <div class="bigseg ${H ? 'hours' : ''}">${[['d', 'Diamonds', 'dia'], ['h', 'LIVE hours', 'clock']].map(([k, l, ic]) => `<button data-k="${k}" class="${k === lbMetric ? 'on' : ''}">${I[ic]}${l}</button>`).join('')}</div>
    <div class="seg full mb">${segModes().map(([k, l]) => `<button data-m="${k}" class="${k === lbMode ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${lbMode !== 'last' ? `<div class="lbt">${I.clock}<span>Resets in <b id="lbCd">${cdTxt(rsT)}</b></span><em>${rsL}</em></div>` : ''}
    <div class="chips mb">${['All', ...S.tiers.map(t => t.name)].map(t => `<button data-t="${t}" class="${t === lbTier ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="lbl mb" style="margin-left:4px">Top 10 ${periodLbl}${lbMode !== 'last' ? ' · updates every 2 min' : ''}</div>
    ${me ? `<div class="card row between" style="border-color:${H ? 'rgba(74,222,155,.45)' : 'rgba(61,139,255,.4)'}"><div class="row" style="gap:12px">${ringAv(meH, 42)}<div><div class="lbl">Your place ${periodLbl}</div><div style="font:700 20px var(--hd)">#${me.rk} ${mv(me)}</div>${gap ? `<div class="lbl" style="margin-top:2px">${gap} away from the top 10</div>` : me.rk <= 10 ? '<div class="lbl" style="margin-top:2px">You\'re in the top 10</div>' : ''}</div></div><div class="num" style="font-size:18px">${val(me)}</div></div>` : ''}
    ${top.length ? `<div class="pod3 ${H ? 'hours' : ''}">${pcol(top[1], 2)}${pcol(top[0], 1)}${pcol(top[2], 3)}</div>` : ''}
    <div class="card tight">${rest.map(r => `<div class="li click ${r.handle === meH ? 'me' : ''}" data-h="${esc(r.handle)}"><div class="row" style="gap:10px"><div class="rkc"><div class="rk">${r.rk}</div>${mv(r)}</div>${ui.liveAv(r.handle, 40)}</div>
      <div><div class="t">@${esc(r.handle)}</div><div class="s">${tierTag(r.tier, true)} <span style="margin-left:6px">${sub(r)}</span></div></div><div style="text-align:right"><div class="num lbv ${H ? 'hours' : ''}">${icon}${val(r)}</div>${r.handle === meH ? '' : fbtn(r.handle)}</div></div>`).join('') || (top.length ? '' : empty(H ? 'clock' : 'trophy', 'No one yet', lbMode === 'today' ? 'Nobody has gone LIVE today yet.' : 'No stats for this period.'))}</div>
    
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { lbMode = b.dataset.m; P.board(); });
  v.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { lbMetric = b.dataset.k; P.board(); });
  v.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { lbTier = b.dataset.t; P.board(); });
  v.querySelectorAll('[data-h]').forEach(b => b.onclick = () => go('profile/' + b.dataset.h));
  const m = $('lbMore'); if (m) m.onclick = () => { lbAll = true; P.board(); };
  clearInterval(lbTick);
  if (lbMode !== 'last') lbTick = setInterval(() => { const el = document.getElementById('lbCd'); if (!el || !String(S.route || '').startsWith('board')) { clearInterval(lbTick); return; } el.textContent = cdTxt(rsT); if (Date.now() >= rsT) { clearInterval(lbTick); setTimeout(() => { if (String(S.route || '').startsWith('board')) P.board(); }, 90000); } }, 1000);
};

/* keep numbers fresh: quietly re-draw data pages every 2 minutes while the app is open */
const AUTO = ['home', 'team', 'board', 'rankings', 'recaps', 'performance', 'creator', 'tasks', 'gifters'];
setInterval(async () => {
  if (!S.me || document.visibilityState !== 'visible') return;
  const route = S.route || '', [name, ...rest] = route.split('/');
  if (!AUTO.includes(name) || !P[name]) return;
  if (!$('sheet').classList.contains('hide')) return;
  const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
  if (document.querySelector('details[open]')) return;
  try {
    await Vz.loadLive(); if (Vz.myStats) await Vz.myStats(true);
    if (S.route !== route) return;
    const y = window.scrollY;
    await P[name](rest.join('/'));
    if (S.route === route) window.scrollTo(0, y);
  } catch (e) { /* try again next time */ }
}, 120000);

/* refresh LIVE status every minute while the app is open */
setInterval(() => { if (S.me && document.visibilityState === 'visible') Vz.loadLive(); }, 60000);
})();

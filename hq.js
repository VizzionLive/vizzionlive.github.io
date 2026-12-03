/* Vizzion · pop-ups for announcements & tournaments, Manager HQ, Scout (tik.tools league boards), recruiting Pipeline, DM scripts */
(() => {
const { sb, $, esc, fmt, short, hrs, hh, ago, when, dateNice, toast, err, I, ico, empty, sh, S, avatar, ringAv, isStaff, isAdmin, isSupporter, people, sheet, go, setTitle, monthKey, monthName, today, tierOf, tierTag, copyText, countHtml } = Vz;
const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
const conf = n => Vz.confetti && Vz.confetti(n);

/* =====================================================================
   POP-UPS: new announcements + tournaments land on screen
   ===================================================================== */
let popQ = [], popOpen = false, popLast = 0;
async function checkPopups(force) {
  if (!S.me || isSupporter() || (!force && Date.now() - popLast < 20000)) return;
  popLast = Date.now();
  const { data } = await sb.rpc('my_popups');
  for (const p of data || []) if (!popQ.some(q => q.kind === p.kind && q.id === p.id)) popQ.push(p);
  nextPopup();
}
ui.checkPopups = checkPopups;
function nextPopup() {
  if (popOpen || !popQ.length) return;
  if (document.querySelector('.tour, .wrapped') || !$('sheet').classList.contains('hide')) { setTimeout(nextPopup, 2500); return; }
  popOpen = true; showPopup(popQ.shift());
}
const TONES = { blue: ['#3D8BFF', '#1B2E6B'], gold: ['#F5C451', '#4A3208'], pink: ['#FF5FC8', '#4A0F3A'], green: ['#34D399', '#063A28'], violet: ['#A98BFF', '#2A1766'], red: ['#FF5A7A', '#4A0A18'] };
function showPopup(p) {
  const [c1, c2] = TONES[p.tone] || TONES.blue, isT = p.kind === 'tournament';
  const ov = document.createElement('div'); ov.className = 'pop'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  const closes = p.signup_closes ? new Date(p.signup_closes).getTime() : null;
  const range = p.starts_on ? `${dateNice(p.starts_on)}${p.ends_on ? ' – ' + dateNice(p.ends_on) : ''}` : '';
  const elig = isT && (p.min_diamonds || p.max_diamonds) ? (p.max_diamonds ? `${short(p.min_diamonds || 0)} – ${short(p.max_diamonds)} diamonds last month` : `${short(p.min_diamonds)}+ diamonds last month`) : '';
  ov.innerHTML = `<div class="popcard" style="--c1:${c1};--c2:${c2}">
    <button class="popx" aria-label="Close">${I.x}</button>
    <div class="popart">${isT ? `<div class="popicon">${I.trophy}</div><div class="popburst"></div>` : `<div class="popicon">${I.mega}</div>`}</div>
    <div class="popbody">
      <div class="popcap">${isT ? 'New tournament' : 'Announcement' + (p.at ? ' · ' + ago(p.at) : '')}</div>
      <h2>${esc(p.title)}</h2>
      ${p.body ? `<p>${esc(p.body)}</p>` : ''}
      ${isT ? `<div class="popinfo">
        ${p.prize ? `<div>${I.gift}<span>Prize</span><b>${esc(p.prize)}</b></div>` : ''}
        ${range ? `<div>${I.cal}<span>When</span><b>${range}</b></div>` : ''}
        ${p.division ? `<div>${I.users}<span>Divisions</span><b>${esc(p.division)}</b></div>` : ''}
        ${elig ? `<div>${I.target}<span>Who can join</span><b>${elig}</b></div>` : ''}
        ${p.join_points ? `<div>${I.coin}<span>Just for joining</span><b>+${fmt(p.join_points)} points</b></div>` : ''}
        ${p.champion_points ? `<div>${I.crown || I.trophy}<span>Champion gets</span><b>+${fmt(p.champion_points)} points</b></div>` : ''}
        <div>${I.fire}<span>Joined so far</span><b>${fmt(p.entries || 0)} creator${p.entries === 1 ? '' : 's'}</b></div>
      </div>
      ${closes ? `<div class="popcap" style="margin-top:14px">Sign-ups close in</div>${countHtml(closes)}` : ''}` : ''}
      <div class="popbtns">
        ${isT ? `<button class="btn gold block" data-a="join">${I.trophy} Join tournament</button><button class="btn block" data-a="open">See details</button>`
          : p.cta_route ? `<button class="btn primary block" data-a="open">${esc(p.cta_label || 'Open')} ${I.chev}</button><button class="btn block" data-a="read">Got it</button>`
          : `<button class="btn primary block" data-a="read">Got it</button>`}
      </div>
    </div></div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  if (isT) setTimeout(() => conf(40), 250);
  const done = async (action) => {
    sb.rpc('popup_mark', { p_kind: p.kind, p_ref: p.id, p_action: action });
    ov.classList.add('out'); setTimeout(() => { ov.remove(); document.body.style.overflow = ''; popOpen = false; setTimeout(nextPopup, 350); }, 220);
  };
  ov.querySelector('.popx').onclick = () => done('dismiss');
  ov.addEventListener('click', e => { if (e.target === ov) done('dismiss'); });
  ov.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    const a = b.dataset.a;
    if (a === 'join') {
      b.disabled = true; b.textContent = 'Joining…';
      const { error } = await sb.rpc('join_tournament', { p_id: p.id });
      if (error) { b.disabled = false; b.innerHTML = `${I.trophy} Join tournament`; return toast(error.message.replace(/^.*?: /, '')); }
      conf(90); toast("You're in! Good luck 🏆"); done('join'); setTimeout(() => go('tournaments/' + p.id), 400);
    } else if (a === 'open') { done('open'); go(isT ? 'tournaments/' + p.id : p.cta_route); }
    else done('read');
  });
}
let popCh = null;
function popListen() {
  if (popCh || !S.me) return;
  popCh = sb.channel('pop-' + S.me.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + S.me.id }, p => {
    const k = (p.new || {}).kind; if (k === 'announce' || k === 'tournament') setTimeout(() => checkPopups(true), 900);
  }).subscribe();
}
const popBoot = setInterval(() => {
  if (!S.me || !$('app') || $('app').classList.contains('hide')) return;
  clearInterval(popBoot); popListen(); setTimeout(() => checkPopups(true), 2600);
  setInterval(() => checkPopups(false), 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkPopups(false); });
}, 900);

/* =====================================================================
   tik.tools helper for Scout (managers get read-only recruiting data)
   ===================================================================== */
const ttCache = new Map();
async function tt(path, params = {}, ttl = 5 * 60 * 1000) {
  const key = path + JSON.stringify(params), hit = ttCache.get(key);
  if (hit && Date.now() - hit.t < ttl) return hit.v;
  const { data, error } = await sb.functions.invoke('tiktools', { body: { path, method: 'GET', params } });
  if (error) throw new Error(error.message || 'Could not reach live data');
  if (!data || data.status >= 400) throw new Error((data && data.data && (data.data.error || data.data.message)) || 'Live data error');
  ttCache.set(key, { t: Date.now(), v: data.data }); return data.data;
}
const tiktok = h => `https://www.tiktok.com/@${encodeURIComponent(h)}`;
/* availability: TikTok Backstage's own invite check, run by the tik.tools extension and read back here */
const AV = { eligible: ['Free to join', 'av-ok'], premium_only: ['Premium slot only', 'av-prem'], pending: ['Invited / with Vizzion', 'av-us'], ineligible: ['Not available', 'av-no'] };
const AV_TIP = { eligible: 'Backstage says they can be invited. They are not in another agency.', premium_only: 'They can only be invited with a premium invite slot.', pending: 'Already invited by or connected to Vizzion.', ineligible: 'Backstage blocks the invite. Usually this means they are already in another agency or don\'t meet TikTok\'s rules yet.' };
let avMap = {}, avQueued = new Set((() => { try { return JSON.parse(localStorage.getItem('vz_avq') || '[]'); } catch (e) { return []; } })());
async function loadAvail(handles) {
  const need = [...new Set(handles)].filter(h => h && (!(h in avMap) || (avMap[h] === null && avQueued.has(h))));
  for (let i = 0; i < need.length; i += 100) {
    const chunk = need.slice(i, i + 100);
    try {
      const d = await tt('webcast/backstage_checks', { usernames: chunk.join(','), limit: 200 }, 2 * 60 * 1000);
      (d.results || []).forEach(r => { const h = String(r.username || r.unique_id || r.uniqueId || r.handle || '').toLowerCase().replace(/^@/, ''); if (h) avMap[h] = { cat: r.category || r.verdict || r.status, reason: r.reason, at: r.checked_at || r.checkedAt || r.created_at }; });
    } catch (e) {}
    chunk.forEach(h => { if (!(h in avMap)) avMap[h] = null; });
  }
}
const avCat = (h, r) => { const v = avMap[h]; return (v && v.cat) || (r && r.bs && AV[r.bs] ? r.bs : null); };
function avChip(h, r) {
  if (S.live[h]) return '';
  const cat = avCat(h, r);
  if (cat && AV[cat]) return `<span class="chip ${AV[cat][1]}" style="height:22px;font-size:11px" title="${esc(AV_TIP[cat])}">${AV[cat][0]}</span>`;
  if (avQueued.has(h)) return '<span class="chip av-wait" style="height:22px;font-size:11px">Check queued</span>';
  return `<button class="chip" data-chk="${esc(h)}" style="height:22px;font-size:11px;cursor:pointer">${I.target} Check if free</button>`;
}
async function queueChecks(hs) {
  hs = [...new Set(hs)].filter(h => h && !S.live[h] && !avCat(h)).slice(0, 200);
  if (!hs.length) { toast('Everyone here already has a result'); return 0; }
  const { data, error } = await sb.functions.invoke('tiktools', { body: { path: 'webcast/backstage_checks/queue', method: 'POST', body: { usernames: hs } } });
  if (error || !data || data.status >= 400) { toast('Could not send the check. Try again in a minute.'); return 0; }
  hs.forEach(h => avQueued.add(h)); try { localStorage.setItem('vz_avq', JSON.stringify([...avQueued].slice(-3000))); } catch (e) {}
  ttCache.forEach((v, k) => { if (k.startsWith('webcast/backstage_checks')) ttCache.delete(k); });
  toast(`${hs.length} creator${hs.length === 1 ? '' : 's'} sent for a Backstage check`); return hs.length;
}
ui.loadAvail = loadAvail; ui.avChip = avChip; ui.queueChecks = queueChecks;
const LEAGUES = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'B4', 'B5', 'C1', 'C2', 'C3', 'C4', 'C5', 'D1', 'D2', 'D3', 'D4', 'D5'];
const lgColor = l => ({ A: 'gold', B: 'blue', C: 'teal', D: 'dim' }[String(l || '')[0]] || 'dim');
const lgChip = l => l ? `<span class="lgb ${lgColor(l)}">${I.medal}${esc(l)}</span>` : '';
const STAGES = [['new', 'New', 'b'], ['contacted', 'Contacted', 'v'], ['talking', 'Talking', 'o'], ['invited', 'Invited', 'p'], ['joined', 'Joined', 'gr'], ['passed', 'Passed', 'r']];
const stageLbl = s => (STAGES.find(x => x[0] === s) || [s, s])[1];
async function prospectMap() { const { data } = await sb.from('prospects').select('id,handle,owner,stage').limit(5000); return Object.fromEntries((data || []).map(p => [p.handle, p])); }
function inviteLink() { return location.origin + location.pathname + '?ref=' + encodeURIComponent(S.me.ref_code || ''); }

/* =====================================================================
   MANAGER HQ
   ===================================================================== */
P.hq = async () => {
  if (!isStaff()) return go('home');
  setTitle('Manager HQ');
  const cm = monthKey(0), dN = Vz.dayOfMonth(), dIn = Vz.daysIn(cm), lastIn = Vz.daysIn(monthKey(-1));
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const [{ data: team, error }, ppl, { data: board }, { data: pros }, { data: days }, { data: wins }, { data: ranks }] = await Promise.all([
    sb.rpc('team_overview'), people(), sb.rpc('manager_board'),
    sb.from('prospects').select('id,handle,stage,owner,next_step_at,joined_at').limit(5000),
    sb.from('stats_daily').select('handle,day,diamonds,live_minutes').gte('day', cm + '-01').limit(5000),
    sb.from('live_streams').select('handle,room_id,started_at,diamonds,duration_secs,top_gifter').not('ended_at', 'is', null).gte('started_at', weekAgo).order('diamonds', { ascending: false }).limit(6),
    sb.from('rank_claims').select('user_id,day,place,points').eq('status', 'approved').gte('day', Vz.dayStr(new Date(Date.now() - 7 * 86400000))).order('place').limit(10)]);
  if (error) { $('view').innerHTML = `<div class="card">${empty('help', 'Could not load your team', error.message)}</div>`; return; }
  const T = team || [], mine = new Set(T.map(r => r.handle));
  T.forEach(r => { if (r.avatar_url) S.avatars[r.handle] = r.avatar_url; });
  const live = T.filter(r => (S.live[r.handle] || {}).is_live);
  const sum = (k) => T.reduce((a, r) => a + (r[k] || 0), 0);
  const month = sum('cur_diamonds'), lastM = sum('last_diamonds'), todayD = sum('today_diamonds'), mins = sum('cur_minutes');
  const lastAt = lastM / lastIn * dN, delta = lastAt ? Math.round((month / lastAt - 1) * 100) : null, pace = dN ? Math.round(month / dN * dIn) : 0;
  const daysAgo = d => d ? Math.round((new Date(today() + 'T12:00:00') - new Date(d + 'T12:00:00')) / 86400000) : null;
  const active7 = T.filter(r => { const a = daysAgo(r.last_live); return a != null && a <= 7; }).length;
  const onApp = T.filter(r => r.app_status === 'approved').length;
  const flags = T.map(r => {
    const since = daysAgo(r.last_live), lastPace = r.last_diamonds / lastIn * dN, dl = lastPace ? Math.round((r.cur_diamonds / lastPace - 1) * 100) : null, f = [];
    if (since == null ? dN >= 3 && r.cur_days === 0 : since >= 3) f.push([since == null ? 'No LIVE this month' : `No LIVE in ${since} days`, 3]);
    if (dN >= 5 && dl != null && dl <= -30 && r.last_diamonds > 20000) f.push([`Down ${Math.abs(dl)}% vs last month`, 2]);
    if (dN >= 5 && r.cur_days < Math.floor(dN * 0.4)) f.push(['Behind on valid days', 1]);
    if (onApp && r.app_status !== 'approved') f.push(['Not on the app yet', 0]);
    return { ...r, f, w: f.reduce((a, x) => a + x[1], 0) + (r.last_diamonds > 100000 ? 2 : 0) };
  }).filter(r => r.f.some(x => x[1] > 0)).sort((a, b) => b.w - a.w);
  const byDay = {}; (days || []).filter(d => mine.has(d.handle)).forEach(d => byDay[d.day] = (byDay[d.day] || 0) + (d.diamonds || 0));
  const dkeys = Array.from({ length: dIn }, (_, i) => `${cm}-${String(i + 1).padStart(2, '0')}`), dmax = Math.max(1, ...dkeys.map(k => byDay[k] || 0));
  const bestDay = dkeys.reduce((b, k) => (byDay[k] || 0) > (byDay[b] || 0) ? k : b, dkeys[0]);
  const myPros = (pros || []).filter(p => isAdmin() || p.owner === S.me.id);
  const cnt = s => myPros.filter(p => p.stage === s).length;
  const due = myPros.filter(p => p.next_step_at && new Date(p.next_step_at) <= new Date() && !['joined', 'passed'].includes(p.stage)).length;
  const joinedM = myPros.filter(p => p.stage === 'joined' && p.joined_at && p.joined_at >= cm + '-01').length;
  const tiers = {}; T.forEach(r => { const t = tierOf({ diamonds: r.last_diamonds, valid_days: r.last_days, live_minutes: r.last_minutes }).name; tiers[t] = (tiers[t] || 0) + 1; });
  const H = id => ppl[id]?.tiktok_handle || '';
  const name = (S.me.display_name || S.me.tiktok_handle || '').split(' ')[0];
  const funnel = STAGES.slice(0, 5).map(([k, l]) => [l, cnt(k)]), fmax = Math.max(1, ...funnel.map(f => f[1]));
  const mb = (board || []).filter(m => m.creators > 0 || m.recruits_month > 0).sort((a, b) => b.month_diamonds - a.month_diamonds);
  $('view').innerHTML = `<div class="fade">
    <div class="hero hq">
      <div class="row between"><span class="cap" style="color:#B3C5EE">${Vz.greet()}, ${esc(name)} · ${isAdmin() ? 'All of Vizzion' : esc(S.me.manager_group || 'Your team')}</span>${delta != null ? `<span class="delta ${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% vs pace</span>` : ''}</div>
      <div class="big" style="margin:8px 0 6px">${fmt(month)}</div>
      <div class="lbl">team diamonds in ${monthName(cm)} · on pace for ${short(pace)} · ≈ ${Vz.usd(month)}</div>
      <div class="row wrap mt" style="gap:6px"><span class="chip blue">${T.length} creators</span><span class="chip ${live.length ? 'live' : ''}">${I.live} ${live.length} LIVE now</span><span class="chip">${active7} active this week</span><span class="chip">${onApp} on the app</span></div>
    </div>
    <div class="qa">
      <button data-go6="scout">${ico('target', 'o')}<b>Scout</b><span>Find creators</span></button>
      <button data-go6="pipeline">${ico('link', 'p')}<b>Pipeline</b><span>${myPros.filter(p => !['joined', 'passed'].includes(p.stage)).length} in progress</span></button>
      <button data-go6="team">${ico('users', 'b')}<b>Creators</b><span>All ${T.length}</span></button>
      <button id="hqMsg">${ico('mega', 'g')}<b>Message</b><span>Your team</span></button>
    </div>
    <div class="g2 mb">
      <div class="tile">${ico('dia', 'b')}<div class="lbl">Today</div><div class="v">${short(todayD)}</div><div class="sub dim">since ${Vz.dayReset()} ET</div></div>
      <div class="tile">${ico('clock', 'gr')}<div class="lbl">LIVE hours</div><div class="v">${fmt(Math.round(mins / 60))}</div><div class="sub dim">this month</div></div>
      <div class="tile">${ico('chart', 'v')}<div class="lbl">Per active creator</div><div class="v">${short(active7 ? Math.round(month / active7) : 0)}</div><div class="sub dim">diamonds this month</div></div>
      <div class="tile">${ico('help', 'r')}<div class="lbl">Need attention</div><div class="v ${flags.length ? 'down' : ''}">${flags.length}</div><div class="sub dim">creators</div></div>
    </div>
    ${live.length ? `<div class="card"><div class="chead"><div><h3>LIVE right now</h3><div class="lbl">Tap a creator to open their stats</div></div><span class="livepill">LIVE</span></div><div class="lstrip">${live.map(r => `<a class="ls" data-go6="creator/${esc(r.handle)}">${ui.liveAv ? ui.liveAv(r.handle, 54) : avatar(r.handle, 54)}<span>@${esc(r.handle)}</span></a>`).join('')}</div></div>` : ''}
    <div class="card">
      <div class="chead"><div><h3>Team diamonds by day</h3><div class="lbl">Best day so far: ${byDay[bestDay] ? dateNice(bestDay) + ' · ' + short(byDay[bestDay]) : '–'}</div></div>${ico('chart', 'b')}</div>
      <div class="bars tall">${dkeys.map(k => `<i class="${k === today() ? 'now' : byDay[k] ? 'has' : ''}" title="${k}: ${fmt(byDay[k] || 0)}" style="height:${Math.max(4, Math.round((byDay[k] || 0) / dmax * 100))}%"></i>`).join('')}</div>
      <div class="axis"><span>${monthName(cm, 'short')} 1</span><span>Today</span><span>${monthName(cm, 'short')} ${dIn}</span></div>
    </div>
    ${sh('Needs you today', flags.length ? 'Sorted by who matters most' : 'Everyone is on track 🎉')}
    ${flags.length ? `<div class="card tight">${flags.slice(0, 7).map(r => `<div class="li"><div class="row" style="gap:10px">${ui.liveAv ? ui.liveAv(r.handle, 40) : avatar(r.handle, 40)}</div>
      <div class="click" data-go6="creator/${esc(r.handle)}"><div class="t">@${esc(r.handle)}</div><div class="s" style="display:flex;gap:5px;flex-wrap:wrap;margin-top:3px">${r.f.slice(0, 2).map(x => `<span class="chip ${x[1] >= 2 ? 'red' : ''}" style="height:20px;font-size:10.5px;padding:0 7px">${esc(x[0])}</span>`).join('')}</div></div>
      <div class="row" style="gap:6px">${r.app_status === 'approved' && r.user_id ? `<button class="btn xs" data-dm="${esc(r.user_id)}">${I.chat}</button>` : ''}<a class="btn xs" href="${tiktok(r.handle)}" target="_blank" rel="noopener">${I.ext}</a></div></div>`).join('')}
      ${flags.length > 7 ? `<button class="btn block mt" data-go6="team">See all ${flags.length}</button>` : ''}</div>` : ''}
    ${(wins || []).length || (ranks || []).length ? `${sh('Wins this week', 'Shout them out')}<div class="card tight">
      ${(ranks || []).filter(x => mine.has(H(x.user_id))).slice(0, 4).map(x => `<div class="li"><div class="rk ${x.place <= 3 ? 'r' + x.place : ''}">${x.place}</div><div><div class="t">@${esc(H(x.user_id))} hit #${x.place} on TikTok</div><div class="s">Daily Ranking · ${dateNice(x.day)}</div></div><span class="ptsTag">+${short(x.points)}</span></div>`).join('')}
      ${(wins || []).filter(w => mine.has(w.handle)).slice(0, 5).map(w => `<div class="li click" data-go6="recaps/${esc(w.handle)}">${avatar(w.handle, 38)}<div><div class="t">@${esc(w.handle)} · ${short(w.diamonds)} in one LIVE</div><div class="s">${dateNice(w.started_at)} · ${hrs(Math.round((w.duration_secs || 0) / 60))}${w.top_gifter ? ' · top gifter @' + esc(w.top_gifter) : ''}</div></div><span class="muted">${I.chev}</span></div>`).join('')}</div>` : ''}
    <div class="card">
      <div class="chead"><div><h3>Recruiting</h3><div class="lbl">${joinedM} joined this month${due ? ` · <b style="color:var(--gold2)">${due} follow-up${due === 1 ? '' : 's'} due</b>` : ''}</div></div><button class="btn xs" data-go6="pipeline">Open</button></div>
      <div class="funnel">${funnel.map(([l, n], i) => `<div><span>${l}</span><i style="width:${Math.max(4, Math.round(n / fmax * 100))}%" class="f${i}"></i><b>${n}</b></div>`).join('')}</div>
      <div class="row mt" style="gap:8px"><button class="btn sm" style="flex:1" id="hqLink">${I.link} Copy my invite link</button><button class="btn sm primary" style="flex:1" data-go6="scout">${I.target} Find creators</button></div>
    </div>
    ${mb.length ? `${sh('Manager leaderboard', monthName(cm) + ' · team diamonds')}<div class="card tight">${mb.map((m, i) => `<div class="li ${m.manager_id === S.me.id ? 'me' : ''}"><div class="row" style="gap:10px"><div class="rk ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</div>${avatar(m.handle, 38, m.avatar_url)}</div>
      <div><div class="t">${esc(m.display_name || '@' + m.handle)}</div><div class="s">${m.manager_group && m.manager_group !== m.display_name ? esc(m.manager_group) + ' · ' : ''}${m.creators} creators · ${m.live_now} LIVE · ${m.recruits_month} recruited</div></div>
      <div style="text-align:right"><div class="num">${short(m.month_diamonds)}</div>${m.last_month_diamonds ? (() => { const pc = Math.round((m.month_diamonds / Math.max(1, m.last_month_diamonds / lastIn * dN) - 1) * 100); return `<div class="tiny ${pc >= 0 ? 'up' : 'down'}">${pc >= 0 ? '▲' : '▼'} ${Math.abs(pc)}% vs pace</div>`; })() : ''}</div></div>`).join('')}</div>` : ''}
    <div class="card"><div class="chead"><h3>Tier mix</h3><span class="lbl">based on last month</span></div>
      <div class="tmix">${S.tiers.slice().reverse().map(t => `<div><span>${tierTag(t.name, true)}</span><i style="width:${Math.round((tiers[t.name] || 0) / Math.max(1, T.length) * 100)}%"></i><b>${tiers[t.name] || 0}</b></div>`).join('')}</div></div>
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-go6]').forEach(b => b.onclick = e => { e.preventDefault(); go(b.dataset.go6); });
  v.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => go('chat/' + Vz.dmChannel(b.dataset.dm)));
  $('hqLink').onclick = () => { copyText(inviteLink()); toast('Invite link copied. Creators who sign up with it land on your team.'); };
  $('hqMsg').onclick = () => go('announcements');
};

/* =====================================================================
   SCOUT: browse TikTok's boards to find creators to recruit
   ===================================================================== */
let scSrc = 'league', scLeague = 'C1', scLive = false, scHide = true, scFree = false, scQ = '', scPage = 1, scRows = [];
const SOURCES = [['league', 'Leagues', 'medal'], ['daily', 'Daily top 99', 'crown'], ['earners', 'Top earners', 'dia'], ['climbers', 'Climbing', 'rocket'], ['dropped', 'Just dropped', 'target'], ['free', 'Free agents', 'star']];
const SRC_TIP = {
  league: 'Every TikTok LIVE creator is in a weekly league from D5 up to A1. Each board shows the top 99. C and D leagues are full of growing creators who are easier to sign.',
  daily: 'TikTok\'s US Daily Ranking right now, live. It resets every night at 11 PM ET, so anyone on here is having a big day.',
  earners: 'US creators ranked by estimated LIVE earnings over the last 30 days, tracked by tik.tools. Great for finding proven earners who aren\'t with an agency.',
  climbers: 'Creators moving up TikTok\'s US Daily Ranking right now. Catch them while they\'re hot.',
  dropped: 'Creators who just fell off their league board. They\'re often looking for help to get back up.',
  free: 'Creators tik.tools lists as possible agency candidates. Tap Check if free to confirm with Backstage before you invite.'
};
async function scoutLoad() {
  if (scSrc === 'league') {
    const d = await tt('webcast/leaderboard/league_divisions', { region: 'US+', league: scLeague });
    return (d.entries || []).map(e => ({ h: String(e.unique_id || '').toLowerCase(), nick: e.nickname, league: e.league || scLeague, score: e.score, live: !!e.is_live, rank: e.rank, metric: short(e.score) + ' pts' }));
  }
  if (scSrc === 'daily') {
    const d = await tt('webcast/leaderboard', { region: 'US+' }, 2 * 60 * 1000);
    return (d.entries || []).map(e => ({ h: String(e.unique_id || '').toLowerCase(), nick: e.nickname, img: e.avatar, live: !!e.is_live, rank: e.rank, score: e.score, metric: short(e.score) + ' today' }));
  }
  if (scSrc === 'earners') {
    const d = await tt('webcast/creator_digest', { region: 'US+', page: scPage, limit: 50 });
    return (d.results || []).map(e => ({ h: String(e.username || '').toLowerCase(), nick: e.display_name, usd: e.usd_30d, metric: '$' + fmt(Math.round(e.usd_30d || 0)) + ' / 30d', sub: 'last active ' + (e.last_active ? dateNice(e.last_active) : '–'), bs: e.backstage }));
  }
  if (scSrc === 'climbers') {
    const d = await tt('webcast/leaderboard/region_movers', { region: 'US+' });
    return (d.movers || []).map(e => ({ h: String(e.unique_id || '').toLowerCase(), nick: e.nickname, img: e.avatar, live: !!e.live_now, score: e.peak_score, metric: 'peak #' + e.peak_rank, sub: short(e.peak_score) + ' diamonds at peak' }));
  }
  if (scSrc === 'dropped') {
    const d = await tt('webcast/league_dropouts', { region: 'US+', hours: 48, limit: 200 });
    return (d.dropouts || []).map(e => ({ h: String(e.unique_id || '').toLowerCase(), nick: e.nickname, league: e.league, score: e.last_score, metric: short(e.last_score) + ' pts', sub: 'dropped ' + ago(String(e.dropped_at).replace(' ', 'T') + 'Z') + ' ago · needs ' + short(e.diamonds_to_reenter) + ' to get back on' }));
  }
  const d = await tt('webcast/eligible_creators', { region: 'US+', page: scPage, limit: 100 });
  return (d.results || []).map(e => ({ h: String(e.username || '').toLowerCase(), league: e.current_league, score: e.current_snapshot_score, metric: short(e.current_snapshot_score) + ' pts', bs: e.backstage }));
}
P.scout = async () => {
  if (!isStaff()) return go('home');
  setTitle('Scout');
  $('view').innerHTML = `<div class="fade"><div class="card">${empty('target', 'Loading TikTok boards…', 'One second.')}</div></div>`;
  let rows = [], loadErr = null;
  try { rows = await scoutLoad(); } catch (e) { loadErr = e.message; }
  const [pm, ppl] = await Promise.all([prospectMap(), people()]);
  scRows = rows;
  const ours = h => !!S.live[h];
  let list = rows.filter(r => r.h);
  if (scHide) list = list.filter(r => !ours(r.h) && !(pm[r.h] && pm[r.h].owner && pm[r.h].owner !== S.me.id));
  if (scLive) list = list.filter(r => r.live);
  await loadAvail(list.map(r => r.h));
  if (scFree) list = list.filter(r => avCat(r.h, r) === 'eligible');
  let qs = null; try { qs = await tt('webcast/backstage_checks/queue', {}, 60 * 1000); } catch (e) {}
  const unchecked = list.filter(r => !S.live[r.h] && !avCat(r.h, r) && !avQueued.has(r.h)).length;
  if (scQ) list = list.filter(r => r.h.includes(scQ) || String(r.nick || '').toLowerCase().includes(scQ));
  const own = id => ppl[id] ? (ppl[id].display_name || '@' + ppl[id].tiktok_handle) : 'someone';
  $('view').innerHTML = `<div class="fade">
    <div class="hero scout"><div class="row between"><span class="cap" style="color:#FFD2A8">Scout · TikTok US</span>${ico('target', 'o', true)}</div>
      <h2 style="font-size:22px;margin-top:8px;line-height:1.2">Find your next creators</h2>
      <p class="lbl" style="margin:6px 0 0">${esc(SRC_TIP[scSrc])}</p></div>
    <div class="srcs">${SOURCES.map(([k, l, ic]) => `<button data-src="${k}" class="${k === scSrc ? 'on' : ''}">${I[ic]}${l}</button>`).join('')}</div>
    ${scSrc === 'league' ? `<div class="chips mb lgchips">${LEAGUES.map(l => `<button data-lg="${l}" class="${l === scLeague ? 'on' : ''} ${lgColor(l)}">${l}</button>`).join('')}</div>` : ''}
    <div class="row mb" style="gap:8px"><input class="inp" id="scQ" placeholder="Search @creator" value="${esc(scQ)}" style="flex:1"><button class="btn sm ${scLive ? 'primary' : ''}" id="scLive">${I.live} LIVE</button><button class="btn sm ${scHide ? 'primary' : ''}" id="scHide" title="Hide Vizzion creators and ones other managers claimed">${I.users} New only</button></div>
    <div class="row mb" style="gap:8px"><button class="btn sm ${scFree ? 'primary' : ''}" id="scFree" style="flex:1">${I.check || I.star} Free to join only</button><button class="btn sm" id="scChkAll" style="flex:1" ${unchecked ? '' : 'disabled'}>${I.target} Check ${unchecked ? 'all ' + unchecked : 'done'}</button></div>
    <div class="qbar">${I.help}<span>“Free to join” comes from TikTok Backstage's own invite check. ${qs ? `<b>${fmt(qs.pending || 0)}</b> waiting · <b>${fmt(qs.checked_total || 0)}</b> checked so far. ` : ''}Checks run when someone opens Backstage with the tik.tools extension.</span></div>
    ${loadErr ? `<div class="card">${empty('help', 'Could not load this board', loadErr)}</div>` : `
    <div class="lbl mb" style="margin-left:4px">${list.length} creator${list.length === 1 ? '' : 's'}${scHide ? ' · hiding Vizzion and claimed' : ''}</div>
    <div class="card tight">${list.map(r => { const p = pm[r.h], mine = p && p.owner === S.me.id; return `<div class="li click" data-pv="${esc(r.h)}"><div class="row" style="gap:10px">${r.rank ? `<div class="rk ${r.rank <= 3 ? 'r' + r.rank : ''}">${r.rank}</div>` : ''}${r.img ? `<img class="av" src="${esc(r.img)}" alt="" loading="lazy" style="width:40px;height:40px" onerror="this.style.visibility='hidden'">` : avatar(r.h, 40)}</div>
      <div><div class="t">${esc(r.nick || '@' + r.h)}${r.live ? ' <span class="livepill">LIVE</span>' : ''}</div><div class="s">${[r.nick ? '@' + esc(r.h) : '', r.sub ? esc(r.sub) : ''].filter(Boolean).join(' · ')}</div>
        <div class="row wrap" style="gap:5px;margin-top:4px">${lgChip(r.league)}${ours(r.h) ? '<span class="chip blue" style="height:22px;font-size:11px">Vizzion</span>' : ''}${p ? `<span class="chip ${mine ? 'violet' : ''}" style="height:22px;font-size:11px">${mine ? 'In your pipeline · ' + stageLbl(p.stage) : 'Claimed · ' + esc(own(p.owner))}</span>` : ''}${avChip(r.h, r)}</div></div>
      <div style="text-align:right"><div class="num">${esc(r.metric || '')}</div>${!p && !ours(r.h) ? `<button class="btn xs primary mt" data-add="${esc(r.h)}">${I.plus} Add</button>` : ''}</div></div>`; }).join('') || empty('target', 'Nobody here', scHide ? 'Everyone on this board is already with Vizzion or claimed. Try another league.' : 'Try another board.')}</div>
    ${['earners', 'free'].includes(scSrc) ? `<div class="row" style="gap:8px">${scPage > 1 ? '<button class="btn" style="flex:1" id="scPrev">Previous</button>' : ''}<button class="btn" style="flex:1" id="scNext">Next page</button></div>` : ''}`}
    <p class="tiny dim" style="text-align:center;margin-top:14px">Boards come from tik.tools and refresh every few minutes. Green “Free to join” means Backstage will accept your invite.</p>
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-src]').forEach(b => b.onclick = () => { scSrc = b.dataset.src; scPage = 1; P.scout(); });
  v.querySelectorAll('[data-lg]').forEach(b => b.onclick = () => { scLeague = b.dataset.lg; P.scout(); });
  $('scLive').onclick = () => { scLive = !scLive; P.scout(); };
  $('scHide').onclick = () => { scHide = !scHide; P.scout(); };
  $('scFree').onclick = () => { scFree = !scFree; P.scout(); };
  const ca = $('scChkAll'); if (ca) ca.onclick = async () => { ca.disabled = true; if (await queueChecks(list.map(r => r.h))) P.scout(); else ca.disabled = false; };
  v.querySelectorAll('[data-chk]').forEach(b => b.onclick = async e => { e.stopPropagation(); if (await queueChecks([b.dataset.chk])) b.outerHTML = '<span class="chip av-wait" style="height:22px;font-size:11px">Check queued</span>'; });
  const qi = $('scQ'); qi.oninput = () => { clearTimeout(qi._t); qi._t = setTimeout(() => { scQ = qi.value.trim().toLowerCase().replace(/^@/, ''); P.scout().then(() => { const n = $('scQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); }, 300); };
  const nx = $('scNext'); if (nx) nx.onclick = () => { scPage++; P.scout(); };
  const pv = $('scPrev'); if (pv) pv.onclick = () => { scPage = Math.max(1, scPage - 1); P.scout(); };
  v.querySelectorAll('[data-add]').forEach(b => b.onclick = async e => { e.stopPropagation(); const r = scRows.find(x => x.h === b.dataset.add); if (await addProspect(r, SOURCES.find(s => s[0] === scSrc)[1] + (scSrc === 'league' ? ' · ' + scLeague : ''))) b.outerHTML = '<span class="chip violet" style="height:24px">Added ✓</span>'; });
  v.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => profileSheet(b.dataset.pv, scRows.find(x => x.h === b.dataset.pv)));
};
async function addProspect(r, source) {
  const row = { handle: r.h, nickname: r.nick || null, avatar_url: r.img || null, source, league: r.league || null, score: r.score || null, usd_30d: r.usd || null, followers: r.followers || null, owner: S.me.id, stage: 'new' };
  const { error } = await sb.from('prospects').insert(row);
  if (error) { err(/duplicate|unique/i.test(error.message) ? { message: 'Another manager already has @' + r.h } : error); return false; }
  toast('@' + r.h + ' added to your pipeline'); return true;
}
async function profileSheet(h, r = {}) {
  r = r || {};
  sheet(`<div class="row" style="gap:12px">${avatar(h, 56)}<div><h3>@${esc(h)}</h3><div class="lbl">Loading profile…</div></div></div>`);
  let prof = null, lg = null;
  try { const d = await tt('webcast/user_profile', { unique_id: h }, 30 * 60 * 1000); prof = d.data?.profile || d.profile || null; lg = d.data?.league || null; } catch (e) {}
  const [{ data: p }, ppl] = await Promise.all([sb.from('prospects').select('*').eq('handle', h).maybeSingle(), people(), loadAvail([h])]);
  const st = prof?.stats || {}, img = prof?.avatarMedium || prof?.avatarThumb || r.img;
  const league = (lg && typeof lg === 'object' ? (lg.league || lg.label) : lg) || r.league;
  const mine = p && p.owner === S.me.id;
  sheet(`<div class="row" style="gap:14px">${img ? `<img class="av" src="${esc(img)}" alt="" style="width:64px;height:64px" onerror="this.style.visibility='hidden'">` : avatar(h, 64)}<div style="min-width:0"><h3 style="overflow:hidden;text-overflow:ellipsis">${esc(prof?.nickname || r.nick || '@' + h)}</h3><div class="lbl">@${esc(h)}${prof?.region ? ' · ' + esc(prof.region) : ''}${prof?.verified ? ' · verified' : ''}</div>
      <div class="row wrap" style="gap:5px;margin-top:6px">${typeof league === 'string' ? lgChip(league) : ''}${r.live ? '<span class="livepill">LIVE</span>' : ''}${S.live[h] ? '<span class="chip blue">Vizzion</span>' : ''}</div></div></div>
    ${prof ? `<div class="g3 mt">${[['Followers', short(st.followerCount)], ['Likes', short(st.heartCount)], ['Videos', short(st.videoCount)]].map(([k, v]) => `<div class="tile" style="padding:10px;text-align:center"><div class="v" style="font-size:18px">${v}</div><div class="lbl" style="margin:0">${k}</div></div>`).join('')}</div>` : ''}
    ${prof?.signature ? `<p class="small" style="white-space:pre-wrap;color:var(--ink2);margin:12px 0 0">${esc(prof.signature)}</p>` : ''}
    ${r.metric ? `<div class="tip">${I.chart}<span>On this board: <b>${esc(r.metric)}</b>${r.sub ? ' · ' + esc(r.sub) : ''}</span></div>` : ''}
    ${S.live[h] ? '' : (() => { const c = avCat(h, r); return c && AV[c] ? `<div class="tip">${I.target}<span><b>${AV[c][0]}.</b> ${esc(AV_TIP[c])}</span></div>` : `<div class="tip">${I.target}<span>${avQueued.has(h) ? 'Availability check queued. The result shows here after someone opens Backstage with the tik.tools extension.' : 'Not checked yet. Find out if they are free to join or already in an agency.'}</span>${avQueued.has(h) ? '' : '<button class="btn xs" id="psChk" style="margin-left:auto">Check</button>'}</div>`; })()}
    ${p ? `<div class="tip">${I.link}<span>${mine ? 'In your pipeline' : 'Claimed by ' + esc(ppl[p.owner] ? (ppl[p.owner].display_name || '@' + ppl[p.owner].tiktok_handle) : 'another manager')} · ${esc(stageLbl(p.stage))}</span></div>` : ''}
    <div class="g2 mt">
      <a class="btn" href="${tiktok(h)}" target="_blank" rel="noopener">${I.ext} TikTok</a>
      ${r.live ? `<a class="btn" href="${tiktok(h)}/live" target="_blank" rel="noopener">${I.live} Watch LIVE</a>` : `<button class="btn" id="psDm">${I.copy} Copy first DM</button>`}
    </div>
    ${S.live[h] ? '' : p ? (mine ? `<button class="btn primary block mt" id="psOpen">Open in pipeline</button>` : '') : `<button class="btn primary block mt" id="psAdd">${I.plus} Add to my pipeline</button>`}`, (el, close) => {
    const a = el.querySelector('#psAdd'); if (a) a.onclick = async () => { if (await addProspect({ ...r, h, nick: prof?.nickname || r.nick, img, followers: st.followerCount }, r.metric ? 'Scout' : 'Added by hand')) { close(); if (S.route.startsWith('pipeline')) P.pipeline(); } };
    const o = el.querySelector('#psOpen'); if (o) o.onclick = () => { close(); go('pipeline'); setTimeout(() => prospectSheet(p.id), 700); };
    const ck = el.querySelector('#psChk'); if (ck) ck.onclick = async () => { if (await queueChecks([h])) { ck.closest('.tip').querySelector('span').textContent = 'Availability check queued. The result shows here after someone opens Backstage with the tik.tools extension.'; ck.remove(); } };
    const d = el.querySelector('#psDm'); if (d) d.onclick = async () => { const s = await scripts(); copyText(fill(s[0].body, { name: prof?.nickname || r.nick || h })); toast('First message copied'); };
  });
}

/* =====================================================================
   PIPELINE: every recruit from first DM to joined
   ===================================================================== */
let plStage = 'active', plMine = true;
P.pipeline = async () => {
  if (!isStaff()) return go('home');
  setTitle('Pipeline');
  const [{ data }, ppl] = await Promise.all([sb.from('prospects').select('*').order('updated_at', { ascending: false }).limit(2000), people()]);
  const all = data || [], scope = plMine ? all.filter(p => p.owner === S.me.id) : all;
  const cnt = s => scope.filter(p => p.stage === s).length;
  const now = new Date(), dueList = scope.filter(p => p.next_step_at && new Date(p.next_step_at) <= now && !['joined', 'passed'].includes(p.stage));
  await loadAvail(scope.filter(p => !['joined', 'passed'].includes(p.stage)).map(p => p.handle));
  const list = plStage === 'active' ? scope.filter(p => !['joined', 'passed'].includes(p.stage)) : plStage === 'due' ? dueList : scope.filter(p => p.stage === plStage);
  const idx = s => STAGES.findIndex(x => x[0] === s);
  const reach = s => scope.filter(p => p.stage !== 'passed' && idx(p.stage) >= idx(s)).length;
  const conv = (a, b) => reach(a) ? Math.round(reach(b) / reach(a) * 100) : 0;
  const own = id => ppl[id] ? (ppl[id].display_name || '@' + ppl[id].tiktok_handle) : 'unassigned';
  $('view').innerHTML = `<div class="fade">
    <div class="hero pipe"><div class="row between"><span class="cap" style="color:#E3C8FF">${plMine ? 'Your' : 'Team'} recruiting pipeline</span>${ico('link', 'p', true)}</div>
      <div class="pfun">${STAGES.slice(0, 5).map(([k, l]) => `<div data-st="${k}" class="${plStage === k ? 'on' : ''}"><b>${cnt(k)}</b><span>${l}</span></div>`).join('<i>›</i>')}</div>
      <div class="lbl" style="margin-top:10px">${conv('new', 'contacted')}% get a message · ${conv('contacted', 'talking')}% reply · ${conv('new', 'joined')}% join</div></div>
    <div class="row mb" style="gap:8px"><button class="btn primary" style="flex:1" id="plAdd">${I.plus} Add a creator</button><button class="btn" style="flex:1" data-go7="scout">${I.target} Scout</button><button class="btn" data-go7="scripts" aria-label="DM scripts">${I.chat}</button></div>
    ${dueList.length ? `<div class="annbar" id="plDue" style="border-color:rgba(245,196,81,.45);background:linear-gradient(90deg,rgba(245,196,81,.16),rgba(245,196,81,.03))">${ico('clock', 'g')}<div style="flex:1"><div class="t">${dueList.length} follow-up${dueList.length === 1 ? '' : 's'} due</div><div class="lbl">Don't let them go cold</div></div><span class="muted">${I.chev}</span></div>` : ''}
    <div class="row between mb" style="gap:8px"><div class="seg">${[['active', 'Active'], ['joined', 'Joined ' + cnt('joined')], ['passed', 'Passed']].map(([k, l]) => `<button data-st="${k}" class="${plStage === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="seg">${[[true, 'Mine'], [false, 'Team']].map(([k, l]) => `<button data-mine="${k}" class="${plMine === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${list.map(p => { const overdue = p.next_step_at && new Date(p.next_step_at) <= now && !['joined', 'passed'].includes(p.stage); const si = idx(p.stage), next = STAGES[si + 1]; return `<div class="card pcard click" data-p="${p.id}">
      <div class="row" style="gap:12px">${p.avatar_url ? `<img class="av" src="${esc(p.avatar_url)}" alt="" style="width:46px;height:46px" onerror="this.style.visibility='hidden'">` : avatar(p.handle, 46)}
        <div style="flex:1;min-width:0"><div class="t" style="font-weight:700">${esc(p.nickname || '@' + p.handle)}</div><div class="lbl">@${esc(p.handle)}${!plMine ? ' · ' + esc(own(p.owner)) : ''}</div>
          <div class="row wrap" style="gap:5px;margin-top:5px"><span class="stg ${p.stage}">${esc(stageLbl(p.stage))}</span>${['joined', 'passed'].includes(p.stage) ? '' : avChip(p.handle)}${lgChip(p.league)}${p.usd_30d ? `<span class="chip" style="height:22px;font-size:11px">$${fmt(Math.round(p.usd_30d))}/30d</span>` : p.score ? `<span class="chip" style="height:22px;font-size:11px">${short(p.score)} pts</span>` : ''}</div></div></div>
      ${p.notes ? `<div class="pnote">${esc(p.notes.slice(0, 140))}${p.notes.length > 140 ? '…' : ''}</div>` : ''}
      <div class="row between mt" style="gap:8px"><span class="lbl ${overdue ? 'goldc' : ''}">${p.next_step_at ? (overdue ? 'Follow up now' : 'Follow up ' + dateNice(p.next_step_at)) : p.last_contact_at ? 'Last contact ' + ago(p.last_contact_at) : 'Added ' + ago(p.created_at)}</span>
        ${next && p.stage !== 'passed' && (p.owner === S.me.id || isAdmin()) ? `<button class="btn xs primary" data-adv="${p.id}" data-to="${next[0]}">Mark ${next[1].toLowerCase()} ${I.chev}</button>` : ''}</div>
    </div>`; }).join('') || `<div class="card">${empty('link', plStage === 'active' ? 'Your pipeline is empty' : 'Nothing here yet', plStage === 'active' ? 'Find creators in Scout and tap Add. Every message, reply and invite gets tracked here.' : 'Creators show up here as they move along.')}</div>`}
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { plStage = b.dataset.st; P.pipeline(); });
  v.querySelectorAll('[data-mine]').forEach(b => b.onclick = () => { plMine = b.dataset.mine === 'true'; P.pipeline(); });
  v.querySelectorAll('[data-go7]').forEach(b => b.onclick = () => go(b.dataset.go7));
  const d = $('plDue'); if (d) d.onclick = () => { plStage = 'due'; P.pipeline(); };
  $('plAdd').onclick = () => sheet(`<h3>Add a creator</h3><p class="lbl">Type their TikTok @ and we'll pull their profile.</p><label class="fld mt"><span>TikTok username</span><input id="naH" placeholder="@username" autocomplete="off"></label><button class="btn primary block" id="naGo">Look up</button>`, (el, close) => { el.querySelector('#naGo').onclick = () => { const h = el.querySelector('#naH').value.trim().toLowerCase().replace(/^@/, ''); if (!/^[a-z0-9._]{2,30}$/.test(h)) return toast('That doesn\'t look like a TikTok username'); close(); setTimeout(() => profileSheet(h, {}), 250); }; });
  v.querySelectorAll('[data-adv]').forEach(b => b.onclick = async e => { e.stopPropagation(); const to = b.dataset.to; const { error } = await sb.from('prospects').update({ stage: to }).eq('id', +b.dataset.adv); if (error) return err(error); if (to === 'joined') conf(70); toast('Moved to ' + stageLbl(to)); P.pipeline(); });
  v.querySelectorAll('[data-chk]').forEach(b => b.onclick = async e => { e.stopPropagation(); if (await queueChecks([b.dataset.chk])) b.outerHTML = '<span class="chip av-wait" style="height:22px;font-size:11px">Check queued</span>'; });
  v.querySelectorAll('[data-p]').forEach(c => c.onclick = () => prospectSheet(+c.dataset.p));
};
async function prospectSheet(id) {
  const [{ data: p }, { data: ev }, ppl] = await Promise.all([sb.from('prospects').select('*').eq('id', id).maybeSingle(), sb.from('prospect_events').select('*').eq('prospect_id', id).order('created_at', { ascending: false }).limit(40), people()]);
  if (!p) return toast('Not found');
  const can = p.owner === S.me.id || isAdmin();
  const staff = Object.values(ppl).filter(x => ['manager', 'admin'].includes(x.role));
  const local = d => d ? new Date(new Date(d).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10) : '';
  sheet(`<div class="row" style="gap:12px">${p.avatar_url ? `<img class="av" src="${esc(p.avatar_url)}" alt="" style="width:54px;height:54px" onerror="this.style.visibility='hidden'">` : avatar(p.handle, 54)}<div style="min-width:0;flex:1"><h3>${esc(p.nickname || '@' + p.handle)}</h3><div class="lbl">@${esc(p.handle)} · ${esc(p.source || 'added by hand')}</div><div class="row wrap" style="gap:5px;margin-top:5px">${lgChip(p.league)}${p.followers ? `<span class="chip" style="height:22px;font-size:11px">${short(p.followers)} followers</span>` : ''}</div></div></div>
    <div class="cap" style="margin:16px 0 8px">Stage</div>
    <div class="stgpick">${STAGES.map(([k, l]) => `<button data-s="${k}" class="${p.stage === k ? 'on ' + k : ''}" ${can ? '' : 'disabled'}>${l}</button>`).join('')}</div>
    <div class="g2 mt"><label class="fld"><span>Follow up on</span><input type="date" id="psN" value="${local(p.next_step_at)}" ${can ? '' : 'disabled'}></label>
      ${isAdmin() ? `<label class="fld"><span>Owner</span><select id="psO">${staff.map(x => `<option value="${x.id}" ${x.id === p.owner ? 'selected' : ''}>${esc(x.display_name || '@' + x.tiktok_handle)}</option>`).join('')}</select></label>` : `<div class="fld"><span>Owner</span><div class="inp" style="display:flex;align-items:center">${esc(ppl[p.owner] ? (ppl[p.owner].display_name || '@' + ppl[p.owner].tiktok_handle) : '–')}</div></div>`}</div>
    <label class="fld"><span>Notes</span><textarea id="psT" placeholder="What did they say? What do they want?" ${can ? '' : 'disabled'}>${esc(p.notes || '')}</textarea></label>
    ${can ? '<button class="btn primary block" id="psSave">Save</button>' : ''}
    <div class="g3 mt"><a class="btn sm" href="${tiktok(p.handle)}" target="_blank" rel="noopener">${I.ext} TikTok</a><button class="btn sm" id="psCopy">${I.copy} DM</button><button class="btn sm" id="psLink">${I.link} Invite</button></div>
    <div class="cap" style="margin:18px 0 8px">History</div>
    <div class="tline">${(ev || []).map(e => `<div><i></i><div><b>${esc(e.kind === 'stage' ? 'Moved: ' + String(e.body || '').replace(/\b(new|contacted|talking|invited|joined|passed)\b/g, m => stageLbl(m)) : e.kind === 'added' ? 'Added from ' + e.body : e.kind === 'joined' ? 'Joined · ' + e.body : e.kind === 'note' ? 'Note' : e.body || e.kind)}</b><span>${ago(e.created_at)}${e.actor && ppl[e.actor] ? ' · ' + esc(ppl[e.actor].display_name || '@' + ppl[e.actor].tiktok_handle) : ''}</span>${e.kind === 'note' && e.body ? `<p>${esc(e.body)}</p>` : ''}</div></div>`).join('') || '<div class="lbl">No history yet</div>'}</div>
    ${can ? `<button class="btn no block mt" id="psDel">Remove from pipeline</button>` : ''}`, (el, close) => {
    let stage = p.stage;
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { stage = b.dataset.s; el.querySelectorAll('[data-s]').forEach(x => x.className = x.dataset.s === stage ? 'on ' + stage : ''); });
    const sv = el.querySelector('#psSave'); if (sv) sv.onclick = async () => {
      const notes = el.querySelector('#psT').value.trim(), nd = el.querySelector('#psN').value;
      const upd = { stage, notes: notes || null, next_step_at: nd ? new Date(nd + 'T15:00:00').toISOString() : null };
      const o = el.querySelector('#psO'); if (o) upd.owner = o.value;
      const { error } = await sb.from('prospects').update(upd).eq('id', p.id);
      if (error) return err(error);
      if (notes && notes !== (p.notes || '')) await sb.from('prospect_events').insert({ prospect_id: p.id, actor: S.me.id, kind: 'note', body: notes.slice(0, 500) });
      if (stage === 'joined' && p.stage !== 'joined') conf(80);
      close(); toast('Saved'); if (S.route.startsWith('pipeline')) P.pipeline();
    };
    el.querySelector('#psCopy').onclick = async () => { const s = await scripts(), pick = p.stage === 'new' ? 0 : p.stage === 'contacted' ? 3 : p.stage === 'talking' ? 1 : 2; copyText(fill(s[pick].body, { name: p.nickname || p.handle })); toast('"' + s[pick].title + '" copied'); };
    el.querySelector('#psLink').onclick = () => { copyText(inviteLink()); toast('Invite link copied'); };
    const dl = el.querySelector('#psDel'); if (dl) dl.onclick = async () => { const { error } = await sb.from('prospects').delete().eq('id', p.id); if (error) return err(error); close(); toast('Removed'); if (S.route.startsWith('pipeline')) P.pipeline(); };
  });
}
ui.prospectSheet = prospectSheet;

/* =====================================================================
   DM SCRIPTS (admin can edit the team versions)
   ===================================================================== */
const DEFAULT_SCRIPTS = [
  { title: 'First message', when: 'Cold DM after you watch them LIVE', body: "Hey {name}! I'm {me} from Vizzion Live, a TikTok LIVE agency. Just caught your stream and you've got real energy. We help creators grow with 1-on-1 coaching, battle support and rewards like coin gifts. Open to a quick chat about it?" },
  { title: 'They replied', when: 'Explain the value, keep it short', body: "Love it! Quick version: you get me as your manager, our app with your live stats and rewards, help with battles and TikTok events, and a community of creators to battle with. Want me to send your invite so you can see it?" },
  { title: 'Send the invite', when: 'Once they say yes', body: "Here's your invite: {link}\nSign up with your TikTok @ and you'll land on my team automatically. I'll message you as soon as you're in 🙌" },
  { title: 'Follow-up', when: 'No reply after 2-3 days', body: "Hey {name}, just bumping this in case it got buried! Happy to walk you through how Vizzion works, no pressure at all." },
  { title: 'After a big LIVE', when: 'Warm reconnect', body: "{name} that LIVE was crazy 🔥 You're exactly the kind of creator we love working with. If you ever want a team behind your battles, I'm here." },
  { title: 'Welcome aboard', when: 'Right after they join', body: "Welcome to Vizzion, {name}! 🎉 I'm your manager. Open the app, set your photo, and check Tasks for your first rewards. Message me anytime." }
];
async function scripts() { const s = await ui.content('dm_scripts'); return Array.isArray(s) && s.length ? s : DEFAULT_SCRIPTS; }
const fill = (t, v) => t.replace(/\{name\}/g, v.name || 'there').replace(/\{me\}/g, (S.me.display_name || '@' + S.me.tiktok_handle).split(' ')[0]).replace(/\{link\}/g, inviteLink());
P.scripts = async () => {
  if (!isStaff()) return go('home');
  setTitle('DM scripts');
  const list = await scripts();
  $('view').innerHTML = `<div class="fade">
    <div class="hero violet"><div class="cap" style="color:#C9B8FF">Recruiting playbook</div><h2 style="font-size:21px;margin-top:6px">Messages that get replies</h2><p class="lbl" style="margin:6px 0 0">Tap Copy and paste into TikTok DMs. Your name and invite link fill in for you.</p></div>
    <div class="card"><div class="chead"><div><h3>Your invite link</h3><div class="lbl">Creators who sign up with it join your team</div></div>${ico('link', 'gr')}</div><div class="inp" style="font-size:12.5px;word-break:break-all;height:auto;padding:10px 12px">${esc(inviteLink())}</div><div class="g2 mt"><button class="btn" id="slCopy">${I.copy} Copy</button><button class="btn" id="slQr">${I.qr} QR code</button></div></div>
    ${list.map((s, i) => `<div class="card script"><div class="row between"><div><div class="cap">${i + 1} · ${esc(s.when || '')}</div><h3 style="margin-top:4px">${esc(s.title)}</h3></div><button class="btn sm primary" data-cp="${i}">${I.copy} Copy</button></div><p>${esc(fill(s.body, { name: 'Sam' })).replace(/\n/g, '<br>')}</p></div>`).join('')}
    ${isAdmin() ? `<button class="btn block" id="slEdit">${I.gear} Edit scripts for the whole team</button>` : ''}
  </div>`;
  $('view').querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { copyText(fill(list[+b.dataset.cp].body, { name: '' }).replace(/Hey !/, 'Hey!').replace(/^ /, '')); toast('Copied'); });
  $('slCopy').onclick = () => { copyText(inviteLink()); toast('Invite link copied'); };
  $('slQr').onclick = () => sheet(`<h3>Your invite QR</h3><p class="lbl">Show this on your LIVE or send a screenshot.</p><div id="slQrBox" style="background:#fff;padding:14px;border-radius:18px;width:max-content;margin:14px auto"></div><button class="btn block" data-close>Done</button>`, el => { try { new QRCode(el.querySelector('#slQrBox'), { text: inviteLink(), width: 200, height: 200 }); } catch (e) {} });
  const ed = $('slEdit'); if (ed) ed.onclick = () => sheet(`<h3>Edit team scripts</h3><p class="lbl">Use {name}, {me} and {link}. Every manager sees these.</p>${list.map((s, i) => `<label class="fld mt"><span>${esc(s.title)}</span><textarea data-ed="${i}" style="min-height:110px">${esc(s.body)}</textarea></label>`).join('')}<button class="btn primary block mt" id="slSave">Save for everyone</button>`, (el, close) => el.querySelector('#slSave').onclick = async () => {
    const next = list.map((s, i) => ({ ...s, body: el.querySelector(`[data-ed="${i}"]`).value.trim() || s.body }));
    const { error } = await sb.from('content').upsert({ slug: 'dm_scripts', data: next, updated_at: new Date().toISOString() });
    if (error) return err(error); ui.clearContent && ui.clearContent('dm_scripts'); close(); toast('Saved for the whole team'); P.scripts();
  });
};
})();

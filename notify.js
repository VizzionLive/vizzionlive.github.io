/* Vizzion · phone-style notification banners, big-moment pop-ups, and the notification center with tabs */
(() => {
const { sb, $, esc, fmt, short, hrs, ago, I, empty, S, sheet, go, isStaff, isAdmin, isSupporter } = Vz;
const ui = Vz.ui = Vz.ui || {};
const conf = n => Vz.confetti && Vz.confetti(n);
const wait = ms => new Promise(r => setTimeout(r, ms));
const myH = () => String(S.me?.tiktok_handle || '').toLowerCase();

/* ---------- kinds ---------- */
const K = {
  milestone: ['💎', 'live', 'blue'], rank: ['🏆', 'live', 'gold'], valid: ['✅', 'live', 'green'], recap: ['🎬', 'live', 'blue'],
  live: ['🔴', 'live', 'red'], league: ['🏅', 'live', 'violet'], ping: ['📣', 'live', 'blue'], battle: ['⚔️', 'live', 'red'],
  points: ['🪙', 'rewards', 'gold'], reward: ['🎁', 'rewards', 'gold'], reward_unlock: ['🎁', 'rewards', 'gold'], cosmetic: ['✨', 'rewards', 'violet'], task: ['📝', 'rewards', 'green'],
  team: ['💬', 'team', 'blue'], announce: ['📣', 'team', 'blue'], tournament: ['🏆', 'team', 'gold'], supporter: ['💙', 'team', 'pink'], support: ['🛟', 'team', 'blue'],
  signup: ['👤', 'team', 'violet'], welcome: ['👋', 'team', 'blue'], recruit: ['🚀', 'team', 'green'], flag: ['🚩', 'team', 'red'], info: ['🔔', 'team', 'blue']
};
const kOf = n => K[n.kind] || K.info;
const LEAD = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)\s*/u;
const split = t => { const m = String(t || '').match(LEAD); return m ? [m[1], t.slice(m[0].length)] : [null, String(t || '')]; };
const OWN = new Set(['milestone', 'rank', 'valid', 'reward_unlock', 'recap', 'team', 'cosmetic']);
ui.notifyOwns = n => OWN.has(n && n.kind);
const rankOf = n => +((String(n.title || '').match(/#(\d+)/) || [])[1] || 0);
const isMoment = n => n.kind === 'milestone' || n.kind === 'reward_unlock' || n.kind === 'recap' || n.kind === 'cosmetic' || (n.kind === 'rank' && rankOf(n) > 0 && rankOf(n) <= 10);

/* ---------- seen + sound settings ---------- */
const seenKey = () => 'vz_mo_seen_' + (S.me?.id || '');
const seenSet = () => { try { return new Set(JSON.parse(localStorage.getItem(seenKey()) || '[]')); } catch (e) { return new Set(); } };
const markSeen = ids => { try { const s = seenSet(); ids.forEach(i => s.add(String(i))); localStorage.setItem(seenKey(), JSON.stringify([...s].slice(-300))); } catch (e) {} };
const soundOn = () => { try { return localStorage.getItem('vz_sound') !== 'off'; } catch (e) { return true; } };
const setSound = on => { try { localStorage.setItem('vz_sound', on ? 'on' : 'off'); } catch (e) {} };

let ac = null;
const unlockAudio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} };
document.addEventListener('pointerdown', unlockAudio, { passive: true });
function chime(big) {
  try { if (navigator.vibrate) navigator.vibrate(big ? [18, 50, 28] : 16); } catch (e) {}
  if (!soundOn() || !ac || ac.state !== 'running') return;
  const t = ac.currentTime, notes = big ? [784, 1175, 1568] : [1047, 1568];
  notes.forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), s = t + i * .085;
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(big ? .1 : .08, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + .6);
    o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + .65);
  });
}

/* ---------- banners ---------- */
function stack() { let s = $('nbStack'); if (!s) { s = document.createElement('div'); s.id = 'nbStack'; s.className = 'nbs'; s.setAttribute('aria-live', 'polite'); document.body.appendChild(s); } return s; }
function banner(n, opts = {}) {
  const s = stack();
  while (s.children.length >= 3) s.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'nbn'; el.setAttribute('role', 'status');
  el.innerHTML = `<img src="icon.png" alt=""><div class="nbx"><div class="nbh"><span>VIZZION</span><span>now</span></div><div class="nbt">${esc(n.title)}</div>${n.body ? `<div class="nbs2">${esc(n.body)}</div>` : ''}</div>`;
  s.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  let gone = false, y0 = null, dy = 0, timer;
  const hide = () => { if (gone) return; gone = true; clearTimeout(timer); el.classList.add('out'); setTimeout(() => el.remove(), 380); };
  timer = setTimeout(hide, opts.ms || 5200);
  el.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; clearTimeout(timer); });
  el.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.min(0, e.clientY - y0); el.style.transform = `translateY(${dy}px)`; });
  const up = () => {
    if (y0 == null) return; y0 = null;
    if (dy < -28) { el.style.transform = ''; hide(); return; }
    el.style.transform = '';
    if (Math.abs(dy) < 6) { hide(); if (opts.onTap) opts.onTap(); else if (n.route) go(n.route); }
    else timer = setTimeout(hide, 2500);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { y0 = null; el.style.transform = ''; timer = setTimeout(hide, 2500); });
  return hide;
}
ui.banner = banner;

/* ---------- big-moment pop-ups ---------- */
const TONE = { blue: ['#3D8BFF', '#14296A'], gold: ['#F5C451', '#4A3208'], green: ['#4ADE9B', '#063A28'], violet: ['#A98BFF', '#2A1766'], pink: ['#FF6FCF', '#4A0F3A'], red: ['#FF6B7A', '#4A0A18'] };
const moQ = []; let moOpen = false, moAt = 0;
function queueMoment(n) { if (moQ.some(x => String(x.id) === String(n.id))) return; moQ.push(n); nextMoment(); }
function busy() { return (moOpen && Date.now() - moAt < 6000) || document.querySelector('.pop, .tour, .wrapped, .mo') || !$('sheet').classList.contains('hide') || document.visibilityState !== 'visible'; }
function nextMoment() {
  if (!moQ.length) return;
  if (busy()) { setTimeout(nextMoment, 2200); return; }
  moOpen = true; moAt = Date.now(); const n = moQ.shift();
  if (!n._demo) markSeen([n.id]);
  Promise.resolve(showMoment(n)).catch(e => { console.error(e); moOpen = false; nextMoment(); });
}
function countUp(el, to, ms = 1100, f = fmt) {
  if (!el) return; const t0 = performance.now();
  const step = t => { const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = f(Math.round(to * e)); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function moShell(tone, inner, btns, after) {
  const [c1, c2] = TONE[tone] || TONE.blue;
  const ov = document.createElement('div'); ov.className = 'mo'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = `<div class="mocard" style="--c1:${c1};--c2:${c2}"><div class="morays"></div><button class="popx" aria-label="Close">${I.x || '×'}</button><div class="moin">${inner}</div><div class="mobtns ${btns.length === 1 ? 'one' : ''}">${btns.map((b, i) => `<button class="btn ${b[2] || (i === btns.length - 1 ? 'primary' : '')}" data-b="${i}">${b[0]}</button>`).join('')}</div></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('in'));
  const close = () => { ov.classList.remove('in'); ov.classList.add('out'); setTimeout(() => { ov.remove(); moOpen = false; setTimeout(nextMoment, 500); }, 260); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  ov.querySelector('.popx').onclick = close;
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  ov.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const fn = btns[+b.dataset.b][1]; close(); if (fn) setTimeout(fn, 280); });
  after && after(ov);
  return close;
}
const COS = { 'banner:neon': 'Neon banner', 'banner:gold': 'Gold rush banner', 'banner:diamond': 'Diamond banner', 'banner:elite': 'Elite banner', 'banner:league': 'League star banner', 'banner:crown': 'Top 10 banner',
  'frame:neon': 'Neon frame', 'frame:gold': 'Gold frame', 'frame:diamond': 'Diamond frame', 'frame:league': 'League frame', 'frame:crown': 'Crown frame', 'name:glow': 'Glow name' };

async function showMoment(n) {
  chime(true);
  const [emo, text] = split(n.title);
  if (n.kind === 'milestone') {
    const today = /today/i.test(n.title);
    let val = 0; const m1 = n.title.match(/([\d,]+)\+?\s*diamonds/i), m2 = n.title.match(/([\d.]+)\s*([KM])\s*diamonds/i);
    if (m2) val = Math.round(parseFloat(m2[1]) * (m2[2].toUpperCase() === 'M' ? 1e6 : 1e3)); else if (m1) val = +m1[1].replace(/,/g, '');
    moShell(today ? 'blue' : 'violet', `<div class="moemo">${emo || '💎'}</div><div class="mocap">New milestone · ${today ? 'today' : 'this month'}</div><div class="mobig" id="moNum">0</div><div class="mot">diamonds</div>${n.body ? `<p class="mos">${esc(n.body)}</p>` : ''}`,
      [['Nice', null, ''], ['See my stats', () => go(n.route || 'performance')]], ov => { countUp(ov.querySelector('#moNum'), val, 1200, v => fmt(v) + '+'); setTimeout(() => conf(today ? 90 : 140), 500); });
  } else if (n.kind === 'rank') {
    const r = rankOf(n);
    moShell('gold', `<div class="mocap">Leaderboard</div><div class="morank"><span class="moup">▲</span><b id="moR">#${r + 1}</b></div><div class="mot">${esc(text.replace(/^You moved up to #\d+ on the leaderboard/i, 'You moved up to #' + r))}</div>${n.body ? `<p class="mos">${esc(n.body)}</p>` : ''}`,
      [['Later', null, ''], ['See leaderboard', () => go(n.route || 'board')]], ov => { setTimeout(() => { const b = ov.querySelector('#moR'); if (b) { b.classList.add('flip'); setTimeout(() => { b.textContent = '#' + r; }, 180); } conf(r <= 3 ? 160 : 90); }, 650); });
  } else if (n.kind === 'reward_unlock') {
    const name = text.replace(/\s*unlocked$/i, '');
    let rw = null; if (!n._demo) { const { data } = await sb.from('rewards').select('id,name,cost').eq('name', name).limit(1); rw = data && data[0]; }
    const cost = rw?.cost || n._cost || 0, art = ui.giftArt && cost ? ui.giftArt(cost, ui.giftLabel ? ui.giftLabel({ name, cost }) : short(cost)) : `<div class="moemo">🎁</div>`;
    moShell('gold', `<div class="mocap">Reward unlocked</div><div class="moart">${art}</div><div class="mot">${esc(name)}</div>${n.body ? `<p class="mos">${esc(n.body)}</p>` : ''}`,
      [['Later', null, ''], ['Redeem now', async () => { go('rewards'); if (!rw) return; for (let i = 0; i < 25; i++) { await wait(200); const b = document.querySelector(`[data-rd="${rw.id}"]`); if (b) { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); await wait(350); b.click(); break; } } }, 'gold']], () => setTimeout(() => conf(120), 450));
  } else if (n.kind === 'recap') {
    let st = n._stream || null, prev = n._prev || null, bt = n._bt || null;
    if (!st && !n._demo) {
      const { data } = await sb.from('live_streams').select('*').eq('handle', myH()).not('ended_at', 'is', null).order('started_at', { ascending: false }).limit(15);
      st = data && data[0]; prev = (data || []).slice(1).find(x => (x.duration_secs || 0) >= 600) || null;
      if (st) {
        const from = new Date(new Date(st.started_at).getTime() - 120000).toISOString();
        const { data: bs } = await sb.from('live_battles').select('won,own_score,opp_score').eq('handle', myH()).gte('started_at', from).lte('started_at', st.ended_at);
        if (bs && bs.length) bt = { w: bs.filter(b => b.won).length, l: bs.filter(b => !b.won && b.own_score < b.opp_score).length, t: bs.filter(b => b.own_score === b.opp_score).length };
        else if (st.battles) bt = { w: st.wins || 0, l: Math.max(0, st.battles - (st.wins || 0)), t: 0 };
      }
    }
    const fromTitle = +((String(n.title || '').match(/([\d,]+)\s*diamonds/i) || [0, '0'])[1].replace(/,/g, ''));
    const dia = st ? st.diamonds : fromTitle;
    const mins = st ? Math.round((st.duration_secs || 0) / 60) : 0;
    const pct = prev && prev.diamonds ? Math.round((dia - prev.diamonds) * 100 / prev.diamonds) : null;
    const pctTxt = pct == null ? '—' : pct > 999 ? '▲ 999%+' : pct > 0 ? '▲ ' + pct + '%' : pct < 0 ? '▼ ' + Math.abs(pct) + '%' : 'Same';
    const pctCls = pct == null ? '' : pct > 0 ? 'up' : pct < 0 ? 'down' : '';
    const btTxt = bt && (bt.w + bt.l + bt.t) ? bt.w + 'W · ' + bt.l + 'L' + (bt.t ? ' · ' + bt.t + 'T' : '') : 'None';
    const grid = st ? `<div class="mogrid"><div><b>${hrs(mins)}</b><span>LIVE time</span></div><div><b>${btTxt}</b><span>Battles</span></div><div class="${pctCls}"><b>${pctTxt}</b><span>${prev ? 'vs last LIVE' : 'First to compare'}</span></div></div>${prev ? `<div class="mocmp">Last LIVE: <b>${fmt(prev.diamonds)}</b> diamonds in ${hrs(Math.round((prev.duration_secs || 0) / 60))}</div>` : ''}${st.top_gifter ? `<div class="motop">👑 Top gifter <b>@${esc(st.top_gifter)}</b><span>${fmt(st.top_gifter_diamonds || 0)} 💎</span></div>` : ''}` : (n.body ? `<p class="mos">${esc(n.body)}</p>` : '');
    moShell(pct != null && pct < 0 ? 'violet' : 'blue', `<div class="mocap">Your LIVE recap</div><div class="mobig" id="moNum">0</div><div class="mot">diamonds this LIVE</div>${grid}`,
      [['Later', null, ''], ['Open recap', () => go(n.route || 'recaps')]], ov => { countUp(ov.querySelector('#moNum'), dia, 1300); if (pct == null || pct >= 0) setTimeout(() => conf(80), 600); });
  } else if (n.kind === 'cosmetic') {
    const it = (n._items || [])[0] || '', [type, key] = it.split(':');
    const prev = type === 'banner' ? `<div class="pbanner bn-${esc(key)} mocos"></div>` : type === 'frame' && ui.framedAv ? `<div class="mofr">${ui.framedAv(S.me.tiktok_handle, 88, S.me.avatar_url, key)}</div>` : type === 'name' && ui.profileName ? `<div class="monm">${ui.profileName(S.me.display_name || S.me.tiktok_handle, key)}</div>` : `<div class="moemo">✨</div>`;
    const more = (n._items || []).length - 1;
    moShell('violet', `<div class="mocap">New look unlocked</div>${prev}<div class="mot">${esc(COS[it] || 'New profile style')}</div><p class="mos">${more > 0 ? `Plus ${more} more. ` : ''}Put it on your profile so everyone sees it.</p>`,
      [['Later', null, ''], ['Try it on', () => go('editprofile')]], () => setTimeout(() => conf(70), 400));
  } else { moOpen = false; nextMoment(); }
}
ui.moment = queueMoment;

/* ---------- live events ---------- */
let cosT = null;
function onNotif(n) {
  if (!n) return;
  const visible = document.visibilityState === 'visible';
  if (visible) chime(isMoment(n));
  banner(n);
  if (isMoment(n)) { markSeen([n.id]); setTimeout(() => queueMoment(n), 1500); }
  else if (n.kind === 'valid') setTimeout(() => conf(50), 300);
  if (n.kind === 'reward_unlock' || n.kind === 'rank' || n.kind === 'points' || n.kind === 'league') { clearTimeout(cosT); cosT = setTimeout(() => checkCosmetics(), 4000); }
}
ui.notify = onNotif;

const msgSeen = {};
async function onMsg(m) {
  if (!S.me || !m || m.sender_id === S.me.id || m.kind === 'join') return;
  const ch = String(m.channel || '');
  const dm = ch.startsWith('dm:') && ch.includes(S.me.id), team = ch.startsWith('team:') && ch !== 'team:' + m.sender_id;
  if (!dm && !team) return;
  if (team && Date.now() - (msgSeen[ch] || 0) < 20000) return;
  msgSeen[ch] = Date.now();
  let who = 'New message';
  try { const ps = await Vz.people(); const p = ps && ps[m.sender_id]; if (p) who = p.display_name || '@' + p.tiktok_handle; } catch (e) {}
  if (document.visibilityState === 'visible') chime(false);
  banner({ title: '💬 ' + (team ? who + ' · team chat' : who), body: String(m.body || '').slice(0, 120), route: 'chat/' + ch });
}
ui.onMsg = onMsg;

/* ---------- unlocked looks (checked on the phone) ---------- */
const cosKey = () => 'vz_cos_' + (S.me?.id || '');
async function checkCosmetics() {
  if (!S.me || isSupporter() || isStaff()) return;
  const { data } = await sb.rpc('my_cosmetics'); if (!data) return;
  const now = (data.unlocked || []).filter(x => COS[x]);
  let prev = null; try { prev = JSON.parse(localStorage.getItem(cosKey()) || 'null'); } catch (e) {}
  try { localStorage.setItem(cosKey(), JSON.stringify(now)); } catch (e) {}
  if (!prev) return;
  const fresh = now.filter(x => !prev.includes(x));
  if (fresh.length) { const n = { id: 'cos:' + fresh.join(','), kind: 'cosmetic', title: '✨ New look unlocked', body: COS[fresh[0]], route: 'editprofile', _items: fresh }; chime(true); banner(n); setTimeout(() => queueMoment(n), 1500); }
}

/* ---------- catch-up when the app opens ---------- */
async function catchUp() {
  const since = new Date(Date.now() - 36 * 3600e3).toISOString();
  const { data } = await sb.from('notifications').select('*').eq('user_id', S.me.id).is('read_at', null).gte('created_at', since).order('created_at', { ascending: false }).limit(40);
  const list = data || [], seen = seenSet();
  const picks = {};
  for (const n of list) if (isMoment(n) && !seen.has(String(n.id)) && !picks[n.kind]) picks[n.kind] = n;
  markSeen(list.filter(isMoment).map(n => n.id));
  await wait(1400);
  if (list.length >= 2) {
    const top = list.slice(0, 2).map(n => split(n.title)[1]).join(' · ');
    banner({ title: `🔔 ${list.length} new notification${list.length === 1 ? '' : 's'}`, body: top }, { onTap: () => openCenter(), ms: 6500 });
  } else if (list.length === 1 && !isMoment(list[0])) banner(list[0]);
  const ms = ['reward_unlock', 'rank', 'milestone', 'recap'].map(k => picks[k]).filter(Boolean).slice(0, 3);
  ms.forEach((n, i) => setTimeout(() => queueMoment(n), 1800 + i * 400));
  setTimeout(() => checkCosmetics(), 6000);
}

/* ---------- notification center ---------- */
let ntab = 'all';
const TABS = [['all', 'All'], ['live', 'LIVE'], ['rewards', 'Rewards'], ['team', 'Team']];
const tabOf = n => kOf(n)[1];
function rowHtml(n) {
  const [lead, text] = split(n.title), k = kOf(n), [c1] = TONE[k[2]] || TONE.blue;
  return `<div class="nt2 ${n.read_at ? '' : 'unread'}" data-r="${esc(n.route || '')}"><span class="nemo" style="--c1:${c1}">${lead || k[0]}</span><div><div class="t">${esc(text)}</div>${n.body ? `<div class="s">${esc(n.body)}</div>` : ''}</div><div class="w">${ago(n.created_at)}</div></div>`;
}
function listHtml(list, t) {
  const items = list.filter(n => t === 'all' || tabOf(n) === t);
  if (!items.length) return empty('mega', 'Nothing here yet', { all: 'Diamonds, rank moves, rewards and team messages show up here.', live: 'Diamond milestones, valid days, rank moves and LIVE recaps land here.', rewards: 'Points, unlocked gifts and new profile looks land here.', team: 'Team chat, tournaments and announcements land here.' }[t]);
  const day0 = new Date(); day0.setHours(0, 0, 0, 0);
  const wk = Date.now() - 7 * 86400e3, groups = [['Today', []], ['This week', []], ['Earlier', []]];
  for (const n of items) { const ts = new Date(n.created_at).getTime(); (ts >= day0.getTime() ? groups[0] : ts >= wk ? groups[1] : groups[2])[1].push(n); }
  return groups.filter(g => g[1].length).map(([h, arr]) => `<div class="ngh">${h}</div>${arr.map(rowHtml).join('')}`).join('');
}
async function openCenter() {
  const { data } = await sb.from('notifications').select('*').eq('user_id', S.me.id).order('created_at', { ascending: false }).limit(80);
  const list = data || [], unread = list.filter(n => !n.read_at).length;
  const cnt = t => list.filter(n => !n.read_at && (t === 'all' || tabOf(n) === t)).length;
  const head = () => `<div class="nch"><div><h3>Notifications</h3><p class="lbl">${unread ? unread + ' new' : 'All caught up'}</p></div><div class="row" style="gap:6px">${isAdmin() ? '<button class="btn xs ghost" id="nDemo">Preview</button>' : ''}<button class="btn xs ghost" id="nSnd">${soundOn() ? 'Sound on' : 'Sound off'}</button>${list.length ? '<button class="btn xs ghost" id="nClear">Clear</button>' : ''}</div></div>`;
  sheet(`${head()}<div class="seg full nseg" id="nTabs">${TABS.map(([k, l]) => `<button data-t="${k}" class="${k === ntab ? 'on' : ''}">${l}${cnt(k) ? `<i class="nbadge">${cnt(k) > 9 ? '9+' : cnt(k)}</i>` : ''}</button>`).join('')}</div><div id="nList" class="ncl">${listHtml(list, ntab)}</div>`, (el, close) => {
    const wire = () => el.querySelectorAll('#nList [data-r]').forEach(x => x.onclick = () => { const r = x.dataset.r; close(); if (r) go(r); });
    wire();
    el.querySelectorAll('#nTabs [data-t]').forEach(b => b.onclick = () => { ntab = b.dataset.t; el.querySelectorAll('#nTabs [data-t]').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('#nList').innerHTML = listHtml(list, ntab); wire(); });
    el.querySelector('#nSnd').onclick = e => { const on = !soundOn(); setSound(on); e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; if (on) { unlockAudio(); setTimeout(() => chime(false), 60); } };
    const c = el.querySelector('#nClear'); if (c) c.onclick = async () => { await sb.from('notifications').delete().eq('user_id', S.me.id); S.notifUnread = 0; Vz.refreshNotifs(); close(); Vz.toast('Cleared'); };
    const d = el.querySelector('#nDemo'); if (d) d.onclick = () => { close(); demo(); };
  });
  if (unread) { await sb.rpc('mark_notifications_read'); S.notifUnread = 0; Vz.refreshNotifs(); }
}
ui.openNotifs = openCenter;

/* ---------- admin preview of everything creators get ---------- */
async function demo() {
  unlockAudio();
  const seq = [
    { kind: 'milestone', title: '💎 You made 25,000+ diamonds today', body: "You're at 26,410 today. Keep it going.", route: 'performance' },
    { kind: 'rank', title: '🏆 You moved up to #5 on the leaderboard', body: 'You just passed @sarah_k.', route: 'board' },
    { kind: 'reward_unlock', title: '🎁 5,000 Coin Gift unlocked', body: 'You have 5,400 points. Redeem it now.', route: 'rewards', _cost: 5000 },
    { kind: 'valid', title: '✅ Valid day locked in', body: "You streamed an hour today. That's 12 valid days this month.", route: 'tiers' },
    { kind: 'team', title: '💬 Keyon in team chat', body: 'Battle night at 9 PM. Who is in?', route: 'messages' },
    { kind: 'recap', title: '🎬 LIVE recap: 48,920 diamonds', body: '2h 48m LIVE · 4W 1L · ▲ 23% vs your last LIVE (39,770)', route: 'recaps', _stream: { diamonds: 48920, duration_secs: 10080, battles: 5, wins: 4, gifters: 63, top_gifter: 'big.mike.77', top_gifter_diamonds: 18200 }, _prev: { diamonds: 39770, duration_secs: 8400 }, _bt: { w: 4, l: 1, t: 0 } },
    { kind: 'cosmetic', title: '✨ New look unlocked', body: 'Gold frame', route: 'editprofile', _items: ['frame:gold'] }
  ];
  for (let i = 0; i < 5; i++) { const n = { ...seq[i], id: 'demo' + i, _demo: 1 }; chime(isMoment(n)); banner(n, { ms: 4200 }); await wait(900); }
  await wait(1500);
  [0, 1, 2, 5, 6].forEach(i => queueMoment({ ...seq[i], id: 'demo-m' + i, _demo: 1 }));
}
ui.notifyDemo = demo;

/* ---------- start once signed in ---------- */
const bootT = setInterval(() => {
  if (S.me && $('app') && !$('app').classList.contains('hide')) {
    clearInterval(bootT);
    if (!isSupporter()) catchUp().catch(e => console.error(e));
  }
}, 900);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(nextMoment, 600); });
})();

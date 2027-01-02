window.Vz = (() => {
const SUPABASE_URL = 'https://gbinxmdedzpvmxftlses.supabase.co';
const SUPABASE_KEY = 'sb_publishable_RWnMQiXM7Lm6eqsRbn-ARg_NXuXhh7G';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n || 0).toLocaleString('en-US');
const short = n => { n = Number(n || 0); const a = Math.abs(n); if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'M'; if (a >= 1e4) return Math.round(n / 1e3) + 'K'; if (a >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'; return fmt(n); };
const hrs = m => { m = Math.round(m || 0); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'; };
const hh = m => (Math.round((m || 0) / 6) / 10).toString().replace(/\.0$/, '') + 'h';
const usd = d => { const v = (d || 0) * 0.005; return '$' + (v < 100 ? v.toFixed(2) : fmt(Math.round(v))); };
const etParts = (d = new Date()) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' }).formatToParts(d).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
/* The creator day starts at 04:00 UTC: 11 PM ET (midnight during daylight time). A new month starts at 00:00 UTC: 7 PM ET (8 PM during daylight time), same as Backstage, so the 1st starts then too */
const tkParts = (d = new Date()) => { let x = new Date(d); if (!(x.getUTCDate() === 1 && x.getUTCHours() < 4)) x = new Date(x.getTime() - 4 * 3600e3); return { year: String(x.getUTCFullYear()), month: String(x.getUTCMonth() + 1).padStart(2, '0'), day: String(x.getUTCDate()).padStart(2, '0') }; };
const nextDayStart = () => { const n = Date.now(), d = new Date(n); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 4); const fix = x => new Date(x).getUTCDate() === 1 ? x - 4 * 3600e3 : x; while (fix(t) <= n) t += 864e5; return fix(t); };
const dayReset = () => new Date(nextDayStart()).toLocaleTimeString('en-US', { hour: 'numeric', timeZone: 'America/New_York' });
const today = () => { const p = tkParts(); return `${p.year}-${p.month}-${p.day}`; };
const dayStr = d => { const p = tkParts(d); return `${p.year}-${p.month}-${p.day}`; };
const monthKey = (off = 0) => { const p = tkParts(); let y = +p.year, m = +p.month + off; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${String(m).padStart(2, '0')}`; };
const monthName = (k, len = 'long') => new Date(k + '-15T12:00:00').toLocaleString('en-US', { month: len });
const daysIn = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const dayOfMonth = () => +tkParts().day;
const ago = iso => { if (!iso) return ''; const s = (Date.now() - new Date(iso)) / 1000; if (s < 60) return 'now'; if (s < 3600) return Math.round(s / 60) + 'm'; if (s < 86400) return Math.round(s / 3600) + 'h'; if (s < 604800) return new Date(iso).toLocaleString('en-US', { weekday: 'short', timeZone: 'America/New_York' }); return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' }); };
const when = iso => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
const dateNice = s => new Date((s.length <= 10 ? s + 'T12:00:00' : s)).toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' });
const toast = msg => { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3000); };
const err = e => toast(e?.message || String(e));
const show = id => { for (const s of ['boot', 'auth', 'join', 'wait', 'app']) $(s).classList.toggle('hide', s !== id); };
const greet = () => { const h = +etParts().hour; return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const countParts = target => { let s = Math.max(0, Math.floor((new Date(target).getTime() - Date.now()) / 1000)); const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; return { d, h, m: Math.floor(s / 60) }; };
const countHtml = target => { const c = countParts(target); const p = n => String(n).padStart(2, '0'); return `<div class="count"><div><b>${p(c.d)}</b><span>days</span></div><div><b>${p(c.h)}</b><span>hrs</span></div><div><b>${p(c.m)}</b><span>min</span></div></div>`; };
const etMidnight = day => new Date(day + (String(day).slice(8, 10) === '01' ? 'T00:00:00Z' : 'T04:00:00Z')); /* start of that creator day (11 PM ET the evening before; 7 PM ET for the 1st of a month) */
async function copyText(text, msg = 'Copied') { try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { sheet(`<h3>Copy this</h3><input class="inp mt" value="${esc(text)}" readonly onclick="this.select()">`); } }

/* ---------- icons ---------- */
const P = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  home: P('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  chat: P('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),
  tasks: P('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  battle: P('<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>'),
  more: P('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
  fest: P('<path d="M12 2l2.4 6.6L21 9l-5 4.6L17.5 21 12 17.3 6.5 21 8 13.6 3 9l6.6-.4z"/>'),
  gift: P('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8S10.5 3 7.5 3a2.5 2.5 0 0 0 0 5M12 8s1.5-5 4.5-5a2.5 2.5 0 0 1 0 5"/>'),
  trophy: P('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
  cup: P('<path d="M6 3h12l-1 7a5 5 0 0 1-10 0zM9 21h6M12 15v6"/>'),
  star: P('<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>'),
  users: P('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>'),
  help: P('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.5v.01"/>'),
  user: P('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  shield: P('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
  bolt: P('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
  clock: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  cal: P('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  dia: P('<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18 3-18"/>'),
  fire: P('<path d="M12 22c4 0 7-3 7-7 0-5-5-7-4-12-3 1-6 5-6 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/>'),
  send: P('<path d="M4 12l16-8-6 17-3-7z"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  mega: P('<path d="M3 10v4h4l6 4V6L7 10zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>'),
  link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  out: P('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>'),
  check: P('<path d="M5 12l4 4 10-10"/>'),
  wait: P('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>'),
  heart: P('<path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/>'),
  chart: P('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  medal: P('<circle cx="12" cy="15" r="6"/><path d="M8 3h8l-2 6h-4zM12 12.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z"/>'),
  crown: P('<path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/>'),
  book: P('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6"/>'),
  copy: P('<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  share: P('<path d="M12 3v13M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
  camera: P('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  gear: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  x: P('<path d="M6 6l12 12M18 6L6 18"/>'),
  chev: P('<path d="M9 6l6 6-6 6"/>'),
  lock: P('<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  target: P('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'),
  rocket: P('<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 12a12 12 0 0 1 9-9c1 3 0 7-3 10l-3 2-3-3z"/><circle cx="15" cy="9" r="1.5"/>'),
  cake: P('<path d="M4 21h16v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM4 16c2 1 4 1 6 0s4-1 6 0 3 1 4 0M12 11V7M12 4.5v.01"/>'),
  qr: P('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3M21 14v.01M14 21h3M20 18v3M17 17h.01"/>'),
  live: P('<circle cx="12" cy="12" r="2.5"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>'),
  ext: P('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  trash: P('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  pin: P('<path d="M9 3h6l-1 6 4 3v2H6v-2l4-3zM12 14v7"/>'),
  coin: '<i class="coin sm"></i>'
};
const ico = (name, c = 'b', lg) => `<span class="ico ${c}${lg ? ' lg' : ''}">${I[name] || I.star}</span>`;
const empty = (icon, title, text) => `<div class="empty">${I[icon] || ''}${title ? `<b>${esc(title)}</b>` : ''}${esc(text || '')}</div>`;
const sh = (title, sub, right) => `<div class="sh"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${right || ''}</div>`;
const skel = () => `<div class="fade"><div class="skel" style="height:64px"></div><div class="skel" style="height:220px"></div><div class="g2"><div class="skel" style="height:110px"></div><div class="skel" style="height:110px"></div></div><div class="skel" style="height:160px"></div></div>`;

/* ---------- state ---------- */
const S = { me: null, tiers: [], balance: 0, unread: 0, notifUnread: 0, channels: [], avatars: {}, route: 'home' };

/* ---------- avatars ---------- */
const AVC = [['#5B9BFF', '#2A5BDB'], ['#B49BFF', '#6B3DF0'], ['#FF86D5', '#C2389B'], ['#5FE0DA', '#1E9C97'], ['#FFB085', '#D9622B'], ['#FFD36E', '#C98E18'], ['#7BEBBC', '#1FAF78'], ['#FF8A97', '#C93B4B']];
const avatar = (handle, size = 38, url) => {
  const h = String(handle || '?').toLowerCase(), u = url || S.avatars[h] || (S.live && S.live[h] && S.live[h].avatar_url);
  if (u) return `<img class="av" src="${esc(u)}" alt="" loading="lazy" style="width:${size}px;height:${size}px" onerror="this.style.visibility='hidden'">`;
  let n = 0; for (const c of h) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = AVC[n % AVC.length];
  return `<span class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .36)}px;background:linear-gradient(135deg,${a},${b})">${esc(h.replace(/[^a-z0-9]/g, '').slice(0, 2) || '?')}</span>`;
};
const ringAv = (handle, size = 44, cls = '') => `<span class="av-ring ${cls}">${avatar(handle, size)}</span>`;

/* ---------- data ---------- */
const tierOf = s => { let best = S.tiers[0]; for (const t of S.tiers) if ((s?.diamonds || 0) >= t.min_diamonds && (s?.valid_days || 0) >= t.min_valid_days && (s?.live_minutes || 0) >= t.min_live_hours * 60) best = t; return best || { name: 'Bronze', rank: 1, benefits: [], points_multiplier: 1, min_diamonds: 0, min_valid_days: 0, min_live_hours: 0 }; };
const tierTag = (n, sm) => `<span class="tier ${esc(n)}${sm ? ' sm' : ''}">${esc(n)}</span>`;
const isStaff = () => !!S.me && (S.me.role === 'admin' || S.me.role === 'manager');
const isAdmin = () => !!S.me && S.me.role === 'admin';
const isSupporter = () => !!S.me && S.me.role === 'supporter';
const dmChannel = otherId => 'dm:' + [S.me.id, otherId].sort().join(':');
const LEVELS = [{ l: 1, h: 20, d: 8, p: 150 }, { l: 2, h: 35, d: 12, p: 300 }, { l: 3, h: 50, d: 15, p: 600 }, { l: 4, h: 70, d: 18, p: 1000 }, { l: 5, h: 90, d: 22, p: 1500 }];
const levelOf = (mins, days) => { let l = 0; for (const x of LEVELS) if (mins >= x.h * 60 && days >= x.d) l = x.l; return l; };

let statsCache = null;
async function myStats(force, handle) {
  const h = handle || S.preview || S.me.tiktok_handle;
  if (!handle && statsCache && !force && Date.now() - statsCache.t < 60000) return statsCache.v;
  const cur = monthKey(0), last = monthKey(-1);
  const [m, d] = await Promise.all([
    sb.from('stats_month').select('*').eq('handle', h).order('month', { ascending: false }).limit(12),
    sb.from('stats_daily').select('*').eq('handle', h).gte('day', last + '-01').order('day')]);
  const rows = m.data || [];
  const v = { cur: rows.find(r => r.month === cur) || null, last: rows.find(r => r.month === last) || null, months: rows, daily: d.data || [] };
  if (!handle) statsCache = { t: Date.now(), v };
  return v;
}
async function refreshPoints() {
  if (isSupporter()) return;
  const { data } = await sb.from('points_balance').select('balance,earned').eq('user_id', S.me.id).maybeSingle();
  S.balance = data?.balance || 0; S.earned = data?.earned || 0; $('ptsVal').textContent = fmt(S.balance);
}
function setCount(sel, n) { document.querySelectorAll(sel).forEach(b => { b.textContent = n > 99 ? '99+' : n; b.classList.toggle('hide', !n); }); }
async function refreshUnread() {
  const { data } = await sb.rpc('my_channels');
  S.channels = (data || []).filter(c => c.channel !== 'global' && !String(c.channel).startsWith('team:'));
  S.unread = S.channels.reduce((a, c) => a + (c.unread || 0), 0);
  setCount('[data-badge="messages"]', S.unread);
}
async function refreshNotifs() {
  const { count } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', S.me.id).is('read_at', null);
  S.notifUnread = count || 0; setCount('#bellDot', S.notifUnread);
}
let peopleCache = null;
async function people(force) {
  if (peopleCache && !force) return peopleCache;
  let q = sb.from('profiles').select('id,tiktok_handle,display_name,role,manager_group,status,avatar_url,bio,created_at');
  q = isSupporter() ? q.eq('id', S.me.supporting) : q.eq('status', 'approved').neq('role', 'supporter');
  const { data } = await q;
  peopleCache = Object.fromEntries((data || []).map(p => [p.id, p]));
  for (const p of data || []) if (p.avatar_url) S.avatars[p.tiktok_handle] = p.avatar_url;
  return peopleCache;
}

/* ---------- sheet ---------- */
/* every panel gets a top bar with a close button that stays put while the panel scrolls, and can be pulled down to close */
let sheetBox = null, sheetClose = null;
function sheetFrame() {
  if (sheetBox) return sheetBox;
  const body = $('sheetCard'); sheetBox = document.createElement('div'); sheetBox.className = 'sheet-card'; body.className = 'sheet-body';
  sheetBox.innerHTML = `<div class="shbar"><i></i><button type="button" class="shx" aria-label="Close">${I.x}</button></div>`;
  body.parentNode.insertBefore(sheetBox, body); sheetBox.appendChild(body);
  sheetBox.querySelector('.shx').onclick = () => sheetClose && sheetClose();
  let y0 = null, dy = 0;
  const inner = t => { for (let e = t; e && e !== body; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return true; return false; };
  sheetBox.addEventListener('touchstart', e => { const t = e.target; y0 = e.touches.length === 1 && !t.closest('input,textarea,select,.shx') && (t.closest('.shbar') || (body.scrollTop <= 0 && !inner(t))) ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  sheetBox.addEventListener('touchmove', e => {
    if (y0 == null) return; dy = e.touches[0].clientY - y0;
    if (dy < -4 || (body.scrollTop > 0 && !e.target.closest('.shbar'))) { y0 = null; dy = 0; sheetBox.style.transform = ''; return; }
    if (dy > 6) { if (e.cancelable) e.preventDefault(); sheetBox.style.transition = 'none'; sheetBox.style.transform = `translateY(${dy}px)`; }
  }, { passive: false });
  const end = () => { if (y0 == null) return; y0 = null; sheetBox.style.transition = ''; const go = dy > 90; dy = 0; sheetBox.style.transform = ''; if (go && sheetClose) sheetClose(); };
  sheetBox.addEventListener('touchend', end); sheetBox.addEventListener('touchcancel', end);
  return sheetBox;
}
function sheet(html, onMount) {
  sheetFrame().style.transform = '';
  const nb = $('nbStack'); if (nb) nb.textContent = ''; /* banners would sit on top of the close button */
  $('sheetCard').innerHTML = html; $('sheetCard').scrollTop = 0; $('sheet').classList.remove('hide'); document.body.style.overflow = 'hidden';
  const close = () => { document.removeEventListener('keydown', onKey); if (sheetClose !== close) return; sheetClose = null; $('sheet').classList.add('hide'); document.body.style.overflow = ''; };
  const onKey = e => { if (e.key === 'Escape') close(); };
  sheetClose = close;
  document.addEventListener('keydown', onKey);
  $('sheet').querySelector('.sheet-bg').onclick = close;
  $('sheetCard').querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  onMount && onMount($('sheetCard'), close);
  return close;
}

/* ---------- auth ---------- */
const params = new URLSearchParams(location.search);
function wireAuth() {
  $('tIn').onclick = () => { $('tIn').classList.add('on'); $('tUp').classList.remove('on'); $('fIn').classList.remove('hide'); $('fUp').classList.add('hide'); };
  $('tUp').onclick = () => { $('tUp').classList.add('on'); $('tIn').classList.remove('on'); $('fUp').classList.remove('hide'); $('fIn').classList.add('hide'); };
  const r = params.get('ref'); if (r) { $('upRef').value = r.toUpperCase(); $('tUp').click(); }
  $('fIn').onsubmit = async e => {
    e.preventDefault(); $('inErr').textContent = '';
    const { error } = await sb.auth.signInWithPassword({ email: $('inEmail').value.trim(), password: $('inPass').value });
    if (error) { $('inErr').textContent = error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message; return; }
    boot();
  };
  $('fUp').onsubmit = async e => {
    e.preventDefault(); $('upErr').textContent = '';
    const handle = $('upHandle').value.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.|m\.|vm\.)?tiktok\.com\//, '').replace(/^@+/, '').replace(/[\/?#\s].*$/, '');
    if (!/^[a-z0-9._]{2,24}$/.test(handle)) { $('upErr').textContent = 'Enter your TikTok username, like @yourhandle.'; return; }
    const { error } = await sb.auth.signUp({ email: $('upEmail').value.trim(), password: $('upPass').value,
      options: { data: { tiktok_handle: handle, display_name: $('upName').value.trim(), phone: $('upPhone').value.trim(), ref: $('upRef').value.trim() } } });
    if (error) { $('upErr').textContent = /duplicate|unique|Database error/i.test(error.message) ? 'That TikTok username already has an account.' : error.message; return; }
    boot();
  };
  $('forgot').onclick = async e => {
    e.preventDefault(); const email = $('inEmail').value.trim();
    if (!email) { $('inErr').textContent = 'Type your email above first.'; return; }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    $('inErr').textContent = error ? error.message : 'Check your email for a reset link.';
  };
  $('waitRefresh').onclick = () => boot();
  $('waitFix').onclick = e => { e.preventDefault(); sheet(`<h3>Fix your TikTok username</h3><p class="lbl mt">Type it exactly as it shows on your TikTok profile.</p><label class="fld mt"><span>TikTok username</span><input id="fxH" placeholder="@yourhandle" autocapitalize="off" autocorrect="off" value="@${esc((S.me && S.me.tiktok_handle) || '')}"></label><div class="err" id="fxErr"></div><button class="btn primary block" id="fxGo" type="button">Save</button>`, (el, close) => { el.querySelector('#fxGo').onclick = async () => { el.querySelector('#fxErr').textContent = ''; const { error } = await sb.rpc('fix_my_handle', { p_handle: el.querySelector('#fxH').value }); if (error) { el.querySelector('#fxErr').textContent = error.message; return; } close(); boot(); }; }); };
  $('waitOut').onclick = async e => { e.preventDefault(); await sb.auth.signOut(); location.reload(); };
  sb.auth.onAuthStateChange(ev => {
    if (ev === 'PASSWORD_RECOVERY') sheet(`<h3>Choose a new password</h3><label class="fld mt"><span>New password</span><input id="npw" type="password" minlength="8"><small>8 or more characters</small></label><button class="btn primary block" id="npwGo">Save password</button>`,
      (el, close) => el.querySelector('#npwGo').onclick = async () => { const pw = el.querySelector('#npw').value; if (pw.length < 8) return toast('Use 8 or more characters'); const { error } = await sb.auth.updateUser({ password: pw }); error ? err(error) : (toast('Password updated'), close()); });
  });
}
async function renderJoin(code) {
  const { data } = await sb.rpc('gifter_lookup', { p_code: code });
  const c = (data || [])[0];
  if (!c) { show('auth'); return; }
  show('join');
  $('join').innerHTML = `<div class="join-hero">${avatar(c.handle, 88, c.avatar_url)}<div class="cap" style="color:#FF93DC">Supporter club</div><h1 class="gate-title" style="margin:0">Join @${esc(c.handle)}</h1><p class="gate-sub" style="margin:0">Get their LIVE alerts and chat with them and other supporters.</p></div>
  <div class="gate-card">
    <form id="fJoin">
      <label class="fld"><span>Your TikTok username</span><input id="jHandle" placeholder="@yourhandle" autocapitalize="off" autocorrect="off" required></label>
      <label class="fld"><span>Your name</span><input id="jName" autocomplete="name" required></label>
      <label class="fld"><span>Email</span><input id="jEmail" type="email" autocomplete="email" required></label>
      <label class="fld"><span>Password</span><input id="jPass" type="password" minlength="8" autocomplete="new-password" required><small>8 or more characters</small></label>
      <div class="err" id="jErr"></div>
      <button class="btn fest block" type="submit">${I.heart} Join the club</button>
    </form>
    <p class="gate-sub small">Already joined? <a href="#" id="jIn">Sign in</a></p>
  </div>`;
  $('jIn').onclick = e => { e.preventDefault(); show('auth'); };
  $('fJoin').onsubmit = async e => {
    e.preventDefault(); $('jErr').textContent = '';
    const handle = $('jHandle').value.trim().replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9._]{2,24}$/.test(handle)) { $('jErr').textContent = 'Enter your TikTok username, like @yourhandle.'; return; }
    const { error } = await sb.auth.signUp({ email: $('jEmail').value.trim(), password: $('jPass').value, options: { data: { tiktok_handle: handle, display_name: $('jName').value.trim(), gifter: code } } });
    if (error) { $('jErr').textContent = /duplicate|unique|Database error/i.test(error.message) ? 'That TikTok username already has an account. Sign in instead.' : error.message; return; }
    try { history.replaceState(null, '', location.pathname + '#fan'); } catch (x) {}
    boot();
  };
}

/* ---------- boot ---------- */
let booted = false;
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { const g = params.get('gifter'); if (g) return renderJoin(g); show('auth'); return; }
  const { data: profs, error } = await sb.rpc('my_profile');
  const prof = (profs || [])[0];
  if (!prof) { show('wait'); $('waitTitle').textContent = 'Almost there'; $('waitText').textContent = error ? error.message : "We couldn't find your profile yet. Try again in a moment."; return; }
  S.me = prof; if (prof.avatar_url) S.avatars[prof.tiktok_handle] = prof.avatar_url;
  if (prof.status !== 'approved') {
    show('wait');
    if (prof.status === 'rejected') { $('waitTitle').textContent = 'Not approved'; $('waitText').textContent = "This account wasn't approved. If that's a mistake, message your Vizzion manager."; }
    else if (prof.role === 'creator') {
      $('waitTitle').textContent = "You're on the list"; $('waitText').textContent = `Thanks, @${prof.tiktok_handle}. We couldn't find that username in Vizzion's Backstage yet, so the team will review your account. If you're added to Backstage, you'll get in automatically within a few minutes.`;
      sb.rpc('my_signup_status').then(({ data: st }) => {
        if (!st || st.launched || !st.launch_at) return;
        const at = new Date(st.launch_at), ms = at - Date.now(), et = o => at.toLocaleString('en-US', Object.assign({ timeZone: 'America/New_York' }, o));
        const when = ms > 0 && ms < 864e5 && et({ hour: 'numeric' }) === '12 AM' ? 'tonight at 12 AM ET' : 'on ' + et({ weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET';
        if (st.in_backstage) { $('waitTitle').textContent = "You're all set"; $('waitText').textContent = `Thanks, @${prof.tiktok_handle}. We found you in Vizzion's Backstage. The app opens ${when}, and you'll get in automatically then.`; $('waitFixP').classList.add('hide'); }
        else $('waitText').textContent = `Thanks, @${prof.tiktok_handle}. The app opens ${when}. We couldn't find that username in Vizzion's Backstage yet, so the team will review your account.`;
        if (ms > 0 && ms < 864e5) setTimeout(() => boot(), ms + 90e3);
      }).catch(() => {});
    }
    else { $('waitTitle').textContent = "You're on the list"; $('waitText').textContent = `Thanks, @${prof.tiktok_handle}. The Vizzion team reviews every new account. You'll get in as soon as you're approved.`; }
    $('waitFixP').classList.toggle('hide', !(prof.status === 'pending' && prof.role === 'creator'));
    return;
  }
  const t = await sb.from('tiers').select('*').order('rank'); S.tiers = t.data || [];
  await loadTeamName();
  show('app'); buildNav(); if (Vz.ui && Vz.ui.growthBoot) Vz.ui.growthBoot();
  await people();
  if (Vz.loadLive) await Vz.loadLive().catch(() => {});
  refreshPoints(); refreshUnread(); refreshNotifs(); listen();
  if (!booted) { booted = true; setInterval(() => { refreshUnread(); refreshNotifs(); }, 60000); }
  go(location.hash.slice(1) || (isSupporter() ? 'fan' : 'home'), true);
  if (!isSupporter()) claimBadges(true);
}
async function claimBadges(quiet) {
  const { data } = await sb.rpc('claim_badges');
  if (data && data.length) {
    const pts = data.reduce((a, b) => a + (b.b_points || 0), 0);
    toast(data.length === 1 ? `Unlocked: ${data[0].b_name} · +${fmt(pts)} points` : `Unlocked ${data.length} badges · +${fmt(pts)} points`);
    refreshPoints();
  }
  return data || [];
}
let rt = null;
function listen() {
  if (rt) return;
  rt = sb.channel('live-' + S.me.id)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => { const m = payload.new; if (S.onMessage && S.onMessage(m)) return; if (m.sender_id !== S.me.id) { refreshUnread(); if (Vz.ui && Vz.ui.onMsg) Vz.ui.onMsg(m); } })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + S.me.id }, payload => { S.notifUnread++; setCount('#bellDot', S.notifUnread); (Vz.ui && Vz.ui.notify ? Vz.ui.notify(payload.new) : toast(payload.new.title)); if (payload.new.kind === 'points' || payload.new.kind === 'reward_unlock') refreshPoints(); })
    .subscribe();
}

/* ---------- notifications ---------- */
const NK = { points: ['coin', 'g'], task: ['tasks', 'r'], reward: ['gift', 'g'], battle: ['battle', 'o'], support: ['help', 'b'], signup: ['user', 'v'], welcome: ['star', 'b'], announce: ['mega', 'b'], tournament: ['trophy', 'g'], ping: ['live', 'p'], supporter: ['heart', 'p'], live: ['live', 'r'], recap: ['live', 'b'], league: ['medal', 'v'], recruit: ['rocket', 'gr'], info: ['bell', 'b'] };
async function openNotifs() {
  const { data } = await sb.from('notifications').select('*').eq('user_id', S.me.id).order('created_at', { ascending: false }).limit(50);
  const list = data || [];
  const close = sheet(`<div class="row between mb"><div class="row"><h3>Notifications</h3>${S.notifUnread ? `<span class="chip blue">${S.notifUnread} new</span>` : ''}</div>${list.length ? '<button class="btn xs ghost" id="nClear">Clear all</button>' : ''}</div>
    <div>${list.map(n => { const k = NK[n.kind] || NK.info; return `<div class="nt ${n.read_at ? '' : 'unread'}" data-r="${esc(n.route || '')}">${k[0] === 'coin' ? '<span class="ico g"><i class="coin"></i></span>' : ico(k[0] === 'bell' ? 'mega' : k[0], k[1])}<div><div class="t">${esc(n.title)}</div>${n.body ? `<div class="s">${esc(n.body)}</div>` : ''}</div><div class="w">${ago(n.created_at)}</div></div>`; }).join('') || empty('mega', 'All caught up', 'Points, battle requests, replies and announcements show up here.')}</div>`, el => {
    el.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { const r = x.dataset.r; close(); if (r) go(r); });
    const c = el.querySelector('#nClear'); if (c) c.onclick = async () => { await sb.from('notifications').delete().eq('user_id', S.me.id); S.notifUnread = 0; setCount('#bellDot', 0); close(); toast('Cleared'); };
  });
  if (S.notifUnread) { await sb.rpc('mark_notifications_read'); S.notifUnread = 0; setCount('#bellDot', 0); }
}

/* ---------- nav + routing ---------- */
const NAV = [
    ['', [['home', 'Home', 'home'], ['announcements', 'Announcements', 'mega', 'ann'], ['messages', 'Messages', 'chat', 'msg'], ['tasks', 'Tasks', 'tasks'], ['tiers', 'Tiers', 'star'], ['gallery', 'Gift Gallery', 'gift'], ['board', 'Leaderboard', 'trophy']]],
    ['', [['compete', 'Compete', 'cup'], ['mystats', 'My stats', 'chart'], ['rewardhub', 'Rewards', 'gift'], ['fans', 'Fans', 'heart'], ['learnhub', 'Learn', 'book']]],
    ['', [['support', 'Support', 'help']]]
  ];
const FAN_NAV = () => [[S.teamName || 'Fan club', [['fan', 'Home', 'home'], ['fanchat', S.teamName ? S.teamName + ' chat' : 'Fan chat', 'chat', 'msg'], ['account', 'Account', 'gear']]]];
const TITLES = { month: 'Game plan', plan: 'Daily plan', leads: 'Leads', compete: 'Compete', mystats: 'My stats', rewardhub: 'Rewards', fans: 'Fans', learnhub: 'Learn', tools: 'Manager tools', tulum: 'Road to Tulum', room: 'Training room', alerts: 'Creator alerts', notinapp: 'Not in the app', gallery: 'Gift Gallery', goals: 'Goals', learn: 'Training', livefest: 'LIVE Fest', tasks: 'Tasks', announcements: 'Announcements', supporters: 'Supporters', messages: 'Messages', chat: 'Chat', performance: 'Performance', board: 'Leaderboard', tiers: 'Tiers', battles: 'Battles', tournaments: 'Tournaments', achievements: 'Achievements', rewards: 'Rewards', refer: 'Bring a friend', guides: 'LIVE Guides', support: 'Support', account: 'Account', admin: 'Admin', team: 'My creators', creator: 'Creator', rankings: 'Daily Rankings', recaps: 'LIVE Recaps', gifters: 'Top Gifters', coach: 'Vizzion Coach', wrapped: 'Vizzion Wrapped', hq: 'Manager HQ', mrewards: 'Rewards & challenges', focus: 'Rank-up & focus', incremental: 'Incremental', recruits: 'Recruiting goal', flags: 'Owner flags', coins: 'Creator coins', profile: 'Profile', editprofile: 'Edit profile', scout: 'Scout', pipeline: 'Pipeline', you: 'You', fan: 'Fan club', fanchat: 'Fan chat', points: 'Rewards', more: 'You' };
const ROOTS = ['home', 'messages', 'tasks', 'compete', 'gallery', 'you', 'fan', 'fanchat'];
/* the menu item a page sits under, so it stays lit */
const PARENT = { battles: 'compete', tournaments: 'compete', tulum: 'compete', livefest: 'compete', rankings: 'compete', bracket: 'compete', performance: 'mystats', goals: 'mystats', recaps: 'mystats', rewards: 'rewardhub', points: 'rewardhub', achievements: 'rewardhub', supporters: 'fans', gifters: 'fans', learn: 'learnhub', room: 'learnhub', guides: 'learnhub', coach: 'learnhub', alerts: 'tools', notinapp: 'tools', mrewards: 'tools', focus: 'tools', incremental: 'tools', recruits: 'tools', flags: 'tools', coins: 'tools', scout: 'tools', pipeline: 'tools', creator: 'team' };
const parentOf = n => (isStaff() && n === 'goals') ? 'tools' : PARENT[n];
function navItems() { const n = isSupporter() ? FAN_NAV() : NAV.slice(); if (S.referOn && !isSupporter()) n[0] = ['', [...NAV[0][1], ['refer', 'Bring a friend', 'users']]]; if (isStaff()) n.push(['Manage', [...(isAdmin() ? [['month', 'Game plan', 'target']] : []), ...(isAdmin() || S.planOn ? [['plan', 'Daily plan', 'tasks'], ['leads', 'Leads', 'link']] : []), ['hq', 'Manager HQ', 'rocket'], ['team', isAdmin() ? 'All creators' : 'My creators', 'users'], ['tools', 'Manager tools', 'bolt'], ['admin', isAdmin() ? 'Admin' : 'Review and support', 'shield']]]); return n; }
/* the name a creator gives their supporter team, shown instead of "fan club" */
async function loadTeamName() {
  const cid = S.me.role === 'supporter' ? S.me.supporting : S.me.role === 'creator' ? S.me.id : null;
  S.teamName = null;
  if (cid) { const { data } = await sb.from('fan_settings').select('team_name').eq('creator_id', cid).maybeSingle(); S.teamName = (data && data.team_name || '').trim() || null; }
  TITLES.fan = S.teamName || 'Fan club'; TITLES.fanchat = S.teamName ? S.teamName + ' chat' : 'Fan chat';
}
function buildNav() {
  const tabs = isSupporter() ? [['fan', 'Home', 'home'], ['fanchat', 'Chat', 'chat', 'msg'], ['you', 'You', 'me']] : [['home', 'Home', 'home'], ['compete', 'Compete', 'cup'], ['gallery', 'Gallery', 'gift'], ['tasks', 'Tasks', 'tasks'], ['announcements', 'News', 'mega', 'ann'], ['messages', 'Messages', 'chat', 'msg'], ['you', 'You', 'me']];
  $('tabs').innerHTML = tabs.map(([k, l, ic, b]) => `<button data-go="${k}" aria-label="${l}">${ic === 'me' ? avatar(S.me.tiktok_handle, 24) : I[ic]}<span>${l}</span>${b ? `<i class="dot hide" data-badge="${b === 'ann' ? 'ann' : 'messages'}"></i>` : ''}</button>`).join('');
  $('sideNav').innerHTML = navItems().map(([h, items], gi) => (h ? `<h5>${esc(h)}</h5>` : gi ? '<hr class="side-sep">' : '') + items.map(([k, l, ic, x]) => `<button class="nav" data-go="${k}">${I[ic] || ''}<span>${l}</span>${x ? `<i class="cnt hide" data-badge="${x === 'ann' ? 'ann' : 'messages'}"></i>` : ''}</button>`).join('')).join('');
  $('sideMe').innerHTML = `${avatar(S.me.tiktok_handle, 40)}<div style="flex:1;text-align:left;min-width:0"><div class="t">@${esc(S.me.tiktok_handle)}</div><div class="s">${esc(S.me.role)}</div></div><span class="muted">${I.gear}</span>`;
  $('meBtn').innerHTML = avatar(S.me.tiktok_handle, 38);
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  $('sideMe').onclick = () => go('account');
  $('meBtn').onclick = () => go('you');
  $('ptsPill').onclick = () => go('rewards');
  $('ptsPill').classList.toggle('hide', isSupporter());
  $('bellBtn').onclick = () => (Vz.ui && Vz.ui.openNotifs ? Vz.ui.openNotifs() : openNotifs());
  $('menuBtn').onclick = () => openSide(true);
  $('sideClose').onclick = () => openSide(false);
  $('scrim').onclick = () => openSide(false);
  $('backBtn').onclick = goBack;
  window.onhashchange = () => { const r = location.hash.slice(1) || 'home'; if (r !== S.route) go(r, true); };
}
function openSide(on) { $('side').classList.toggle('open', on); $('scrim').classList.toggle('on', on); }
/* Back steps back inside the app. When the app was opened straight onto a page (from a phone notification or a link) there is nothing to step back to, so go up a level, then Home */
const depth = () => { try { return (history.state && history.state.vz) || 0; } catch (e) { return 0; } };
const UP = { chat: 'messages', creator: 'team', ko: 'tournaments', tlive: 'tournaments' };
function goBack() {
  const home = isSupporter() ? 'fan' : 'home', was = S.route, name = was.split('/')[0];
  if (depth() > 0) { history.back(); setTimeout(() => { if (S.route === was && document.visibilityState === 'visible') go(home, true); }, 700); return; }
  const up = UP[name] || parentOf(name);
  go(up && up !== was && Vz.pages[up] ? up : home, true);
}
let navId = 0, navDone = 0, navEl = null;
const FAN_OK = ['fan', 'fanchat', 'chat', 'account', 'you'];
function go(route, fromHash) {
  let [name, ...rest] = route.split('/'); let arg = rest.join('/');
  if (name === 'chat' && (arg === 'global' || arg.startsWith('team:'))) { name = 'messages'; arg = ''; route = 'messages'; }
  if (isSupporter() && !FAN_OK.includes(name)) { name = 'fan'; arg = ''; route = 'fan'; }
  if (!Vz.pages[name]) { name = isSupporter() ? 'fan' : 'home'; route = name; }
  if (name === 'admin' && !isStaff()) { name = 'home'; route = 'home'; }
  if (S.leave) { try { S.leave(); } catch (e) {} S.leave = null; }
  const same = S.route === route, d = depth();
  if (!same && sheetClose) sheetClose();
  S.onMessage = null; S.route = route;
  try { if (!fromHash && !(same && location.hash.slice(1) === route)) history.pushState({ vz: d + 1 }, '', '#' + route); else history.replaceState({ vz: d }, '', '#' + route); } catch (e) {}
  openSide(false);
  const tabKey = name === 'chat' ? (arg.startsWith('fans:') && isSupporter() ? 'fanchat' : 'messages') : ['account', 'more'].includes(name) ? 'you' : (parentOf(name) === 'compete' ? 'compete' : name);
  document.querySelectorAll('.tabs [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === tabKey));
  document.querySelectorAll('.side [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === route || (b.dataset.go === name && !route.includes('/')) || (name === 'chat' && b.dataset.go === 'messages' && arg !== 'global') || b.dataset.go === parentOf(name)));
  const root = ROOTS.includes(name);
  $('brand').classList.toggle('hide', name !== 'home' && name !== 'fan');
  $('ptitle').classList.toggle('hide', name === 'home' || name === 'fan');
  $('ptitle').textContent = TITLES[name] || '';
  $('backBtn').classList.toggle('hide', root);
  $('menuBtn').classList.toggle('hide', !root);
  $('meBtn').classList.toggle('hide', !root);
  window.scrollTo(0, 0);
  $('view').innerHTML = skel();
  const id = ++navId;
  Promise.resolve(Vz.pages[name](arg)).then(() => {
    if (id === navId) { navDone = id; navEl = $('view').firstElementChild; return; }
    /* a page you already left finished loading late: if it drew over the page you're on, draw yours again */
    if (navDone === navId && $('view').firstElementChild !== navEl) go(S.route, true);
  }).catch(e => { console.error(e); if (id !== navId) return; $('view').innerHTML = `<div class="card">${empty('help', 'Something went wrong', e.message || String(e))}</div>`; });
}
function setTitle(t) { $('ptitle').textContent = t; }
function setPreview(h) { S.preview = h || null; statsCache = null; toast(h ? 'Showing stats for @' + h : 'Back to your own stats'); go(S.route, true); }

function start() { wireAuth(); boot(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); }); }).catch(() => {}); }

return { sb, $, esc, fmt, short, hrs, hh, usd, etParts, tkParts, dayReset, nextDayStart, today, dayStr, monthKey, monthName, daysIn, dayOfMonth, ago, when, dateNice, toast, err, greet, countParts, countHtml, etMidnight, copyText, I, ico, empty, sh, skel, S, avatar, ringAv, tierOf, tierTag, isStaff, isAdmin, isSupporter, dmChannel, LEVELS, levelOf, myStats, refreshPoints, refreshUnread, refreshNotifs, people, sheet, go, setTitle, claimBadges, openNotifs, setPreview, start, buildNav, loadTeamName, pages: {} };
})();

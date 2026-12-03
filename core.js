window.Vz = (() => {
const SUPABASE_URL = 'https://gbinxmdedzpvmxftlses.supabase.co';
const SUPABASE_KEY = 'sb_publishable_RWnMQiXM7Lm6eqsRbn-ARg_NXuXhh7G';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Number(n || 0).toLocaleString('en-US');
const short = n => { n = Number(n || 0); const a = Math.abs(n); return a >= 1e6 ? (n/1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/,'') + 'M' : a >= 1e4 ? Math.round(n/1e3) + 'K' : fmt(n); };
const hrs = m => { m = Math.round(m || 0); return m >= 60 ? Math.floor(m/60) + 'h ' + (m%60) + 'm' : m + 'm'; };
const etParts = (d = new Date()) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hour12:false}).formatToParts(d).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
const today = () => { const p = etParts(); return `${p.year}-${p.month}-${p.day}`; };
const dayStr = d => { const p = etParts(d); return `${p.year}-${p.month}-${p.day}`; };
const monthKey = (off = 0) => { const p = etParts(); let y = +p.year, m = +p.month + off; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${String(m).padStart(2,'0')}`; };
const monthName = (k, len = 'long') => new Date(k + '-15T12:00:00').toLocaleString('en-US', {month: len});
const ago = iso => { if (!iso) return '—'; const s = (Date.now() - new Date(iso)) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.round(s/60) + 'm ago' : s < 86400 ? Math.round(s/3600) + 'h ago' : Math.round(s/86400) + 'd ago'; };
const when = iso => new Date(iso).toLocaleString('en-US', {month:'short', day:'numeric', hour:'numeric', minute:'2-digit', timeZone:'America/New_York'});
const dateNice = s => new Date(s + 'T12:00:00').toLocaleString('en-US', {month:'short', day:'numeric'});
const toast = msg => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
const show = id => { for (const s of ['boot','auth','wait','app']) $(s).classList.toggle('hide', s !== id); };
const COLORS = ['#3D7BFF','#8B5CF6','#FF4FA3','#2BD4A0','#FF8A3D','#F4C04E','#22B8F0','#E5484D'];
const avatar = (handle, size = 38) => { const h = String(handle || '?'); let n = 0; for (const c of h) n = (n * 31 + c.charCodeAt(0)) >>> 0; return `<span class="av" style="width:${size}px;height:${size}px;background:${COLORS[n % COLORS.length]}">${esc(h.replace(/[^a-z0-9]/gi,'').slice(0,2) || '?')}</span>`; };
const err = e => toast(e?.message || String(e));

const I = {
  home:'<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  chat:'<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  tasks:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  battle:'<svg viewBox="0 0 24 24"><path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/></svg>',
  more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  fest:'<svg viewBox="0 0 24 24"><path d="M12 2l2.4 6.6L21 9l-5 4.6L17.5 21 12 17.3 6.5 21 8 13.6 3 9l6.6-.4z"/></svg>',
  gift:'<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8S10.5 3 7.5 3a2.5 2.5 0 0 0 0 5M12 8s1.5-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>',
  trophy:'<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
  cup:'<svg viewBox="0 0 24 24"><path d="M6 3h12l-1 7a5 5 0 0 1-10 0zM9 21h6M12 15v6"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>',
  users:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/></svg>',
  help:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.5v.01"/></svg>',
  user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  shield:'<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  bolt:'<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  cal:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  dia:'<svg viewBox="0 0 24 24"><path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18 3-18"/></svg>',
  fire:'<svg viewBox="0 0 24 24"><path d="M12 22c4 0 7-3 7-7 0-5-5-7-4-12-3 1-6 5-6 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/></svg>',
  send:'<svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 17-3-7z"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  mega:'<svg viewBox="0 0 24 24"><path d="M3 10v4h4l6 4V6L7 10zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>',
  link:'<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  out:'<svg viewBox="0 0 24 24"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="M5 12l4 4 10-10"/></svg>',
  wait:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></svg>'
};

const S = { me: null, tiers: [], balance: 0, unread: 0, route: 'home', rt: null };

const tierOf = s => { let best = S.tiers[0]; for (const t of S.tiers) if ((s?.diamonds||0) >= t.min_diamonds && (s?.valid_days||0) >= t.min_valid_days && (s?.live_minutes||0) >= t.min_live_hours*60) best = t; return best || { name:'Bronze', rank:1, benefits:[], points_multiplier:1 }; };
const tierTag = n => `<span class="tier ${esc(n)}">${esc(n)}</span>`;
const isStaff = () => S.me && (S.me.role === 'admin' || S.me.role === 'manager');
const isAdmin = () => S.me && S.me.role === 'admin';
const dmChannel = otherId => 'dm:' + [S.me.id, otherId].sort().join(':');

let statsCache = null;
async function myStats(force) {
  if (statsCache && !force && Date.now() - statsCache.t < 60000) return statsCache.v;
  const h = S.me.tiktok_handle, cur = monthKey(0), last = monthKey(-1);
  const [m, d] = await Promise.all([
    sb.from('stats_month').select('*').eq('handle', h).in('month', [cur, last]),
    sb.from('stats_daily').select('*').eq('handle', h).gte('day', last + '-01').order('day')
  ]);
  const rows = m.data || [];
  const v = { cur: rows.find(r => r.month === cur) || null, last: rows.find(r => r.month === last) || null, daily: d.data || [] };
  statsCache = { t: Date.now(), v }; return v;
}
async function refreshPoints() {
  const { data } = await sb.from('points_balance').select('balance').eq('user_id', S.me.id).maybeSingle();
  S.balance = data?.balance || 0; $('ptsVal').textContent = fmt(S.balance);
}
async function refreshUnread() {
  const { data } = await sb.rpc('my_channels');
  S.channels = data || [];
  S.unread = S.channels.reduce((a, c) => a + (c.unread || 0), 0);
  document.querySelectorAll('[data-badge="messages"]').forEach(b => { b.textContent = S.unread > 99 ? '99+' : S.unread; b.classList.toggle('hide', !S.unread); });
}
let peopleCache = null;
async function people(force) {
  if (peopleCache && !force) return peopleCache;
  const { data } = await sb.from('profiles').select('id,tiktok_handle,display_name,role,manager_group,status,avatar_url').eq('status', 'approved').neq('role', 'supporter');
  peopleCache = Object.fromEntries((data || []).map(p => [p.id, p])); return peopleCache;
}

function sheet(html, onMount) {
  $('sheetCard').innerHTML = html; $('sheet').classList.remove('hide');
  const close = () => $('sheet').classList.add('hide');
  $('sheet').querySelector('.sheet-bg').onclick = close;
  $('sheetCard').querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  onMount && onMount($('sheetCard'), close);
  return close;
}

function wireAuth() {
  $('tIn').onclick = () => { $('tIn').classList.add('on'); $('tUp').classList.remove('on'); $('fIn').classList.remove('hide'); $('fUp').classList.add('hide'); };
  $('tUp').onclick = () => { $('tUp').classList.add('on'); $('tIn').classList.remove('on'); $('fUp').classList.remove('hide'); $('fIn').classList.add('hide'); };
  try { const r = new URLSearchParams(location.search).get('ref'); if (r) { $('upRef').value = r.toUpperCase(); $('tUp').click(); } } catch (e) {}
  $('fIn').onsubmit = async e => {
    e.preventDefault(); $('inErr').textContent = '';
    const { error } = await sb.auth.signInWithPassword({ email: $('inEmail').value.trim(), password: $('inPass').value });
    if (error) { $('inErr').textContent = error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message; return; }
    boot();
  };
  $('fUp').onsubmit = async e => {
    e.preventDefault(); $('upErr').textContent = '';
    const handle = $('upHandle').value.trim().replace(/^@/, '').toLowerCase();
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
  $('waitOut').onclick = async e => { e.preventDefault(); await sb.auth.signOut(); boot(); };
  sb.auth.onAuthStateChange(async ev => {
    if (ev === 'PASSWORD_RECOVERY') sheet(`<h3>Choose a new password</h3><label class="fld mt"><span>New password (8+ characters)</span><input id="npw" type="password" minlength="8"></label><button class="btn primary block" id="npwGo">Save password</button>`,
      (el, close) => el.querySelector('#npwGo').onclick = async () => { const pw = el.querySelector('#npw').value; if (pw.length < 8) return toast('Use 8+ characters'); const { error } = await sb.auth.updateUser({ password: pw }); error ? err(error) : (toast('Password updated'), close()); });
  });
}

async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { show('auth'); return; }
  const { data: profs, error } = await sb.rpc('my_profile'); const prof = (profs || [])[0];
  if (!prof) { show('wait'); $('waitTitle').textContent = 'Almost there'; $('waitText').textContent = error ? error.message : "We couldn't find your profile yet. Try again in a moment."; return; }
  S.me = prof;
  if (prof.status !== 'approved') {
    show('wait');
    if (prof.status === 'rejected') { $('waitTitle').textContent = 'Not approved'; $('waitText').textContent = "This account wasn't approved. If that's a mistake, message your Vizzion manager."; }
    else { $('waitTitle').textContent = "You're on the list"; $('waitText').textContent = `Thanks, @${prof.tiktok_handle}. The Vizzion team reviews every new account — you'll get in as soon as you're approved.`; }
    return;
  }
  const t = await sb.from('tiers').select('*').order('rank'); S.tiers = t.data || [];
  show('app'); buildNav(); refreshPoints(); refreshUnread(); listen();
  setInterval(refreshUnread, 45000);
  go(location.hash.slice(1) || 'home');
}

function listen() {
  if (S.rt) return;
  S.rt = sb.channel('msgs').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
    const m = payload.new;
    if (S.onMessage && S.onMessage(m)) return;
    if (m.sender_id !== S.me.id) refreshUnread();
  }).subscribe();
}

const TABS = [['home','Home',I.home],['messages','Messages',I.chat],['tasks','Tasks',I.tasks],['battles','Battles',I.battle],['more','More',I.more]];
const SIDE = [
  ['OVERVIEW', [['home','Home',I.home],['livefest','LIVE Fest',I.fest],['tasks','Tasks',I.tasks]]],
  ['TEAM', [['messages','Messages',I.chat]]],
  ['PERFORMANCE', [['board','Leaderboard',I.trophy],['tiers','Tiers',I.star]]],
  ['COMPETE', [['battles','Battles',I.battle],['tournaments','Tournaments',I.cup]]],
  ['REWARDS', [['rewards','Rewards',I.gift],['refer','Refer & Earn',I.link]]],
  ['HELP', [['support','Support',I.help],['account','Account',I.user]]]
];
const TITLES = { livefest:'LIVE Fest', tasks:'Tasks', messages:'Messages', board:'Leaderboard', tiers:'Tiers', battles:'Battles', tournaments:'Tournaments', rewards:'Rewards', refer:'Refer & Earn', support:'Support', account:'Account', admin:'Admin', more:'More', chat:'Chat', points:'Points' };
function buildNav() {
  $('tabs').innerHTML = TABS.map(([k, l, ic]) => `<button data-go="${k}">${ic}<span>${l}</span>${k === 'messages' ? '<i class="badge hide" data-badge="messages"></i>' : ''}</button>`).join('');
  const side = SIDE.map(([h, items]) => `<h5>${h}</h5>` + items.map(([k, l, ic]) => `<button data-go="${k}">${ic}<span>${l}</span>${k === 'messages' ? '<i class="badge hide" data-badge="messages"></i>' : ''}</button>`).join('')).join('');
  $('side').innerHTML = `<div class="brand"><img src="icon.png" alt=""><span>VIZZION</span></div>${side}${isStaff() ? `<h5>STAFF</h5><button data-go="admin">${I.shield}<span>${isAdmin() ? 'Admin' : 'My creators'}</span></button>` : ''}`;
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  $('ptsPill').onclick = () => go('rewards');
  $('backBtn').onclick = () => history.length > 1 ? history.back() : go('home');
  window.onhashchange = () => { const r = location.hash.slice(1) || 'home'; if (r !== S.route) go(r, true); };
}
function go(route, fromHash) {
  const [name, arg] = route.split('/');
  const fn = Vz.pages[name] ? name : 'home';
  if (fn === 'admin' && !isStaff()) return go('home');
  if (S.leave) { try { S.leave(); } catch (e) {} S.leave = null; }
  S.onMessage = null;
  S.route = route;
  if (!fromHash) { try { history.pushState(null, '', '#' + route); } catch (e) {} }
  const tabKey = ['home','messages','tasks','battles'].includes(fn) ? fn : (fn === 'chat' ? 'messages' : 'more');
  document.querySelectorAll('.tabs [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === tabKey));
  document.querySelectorAll('.side [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === fn || (fn === 'chat' && b.dataset.go === 'messages')));
  const sub = fn !== 'home';
  $('brand').classList.toggle('hide', sub); $('ptitle').classList.toggle('hide', !sub); $('backBtn').classList.toggle('hide', !sub || ['messages','tasks','battles','more'].includes(fn));
  $('ptitle').textContent = TITLES[fn] || '';
  window.scrollTo(0, 0);
  $('view').innerHTML = '<div class="empty">Loading…</div>';
  Promise.resolve(Vz.pages[fn](arg)).catch(e => { $('view').innerHTML = `<div class="card"><div class="empty">Something went wrong: ${esc(e.message || e)}</div></div>`; });
}

function start() { wireAuth(); boot(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }

return { sb, $, esc, fmt, short, hrs, etParts, today, dayStr, monthKey, monthName, ago, when, dateNice, toast, avatar, err, I, S, tierOf, tierTag, isStaff, isAdmin, dmChannel, myStats, refreshPoints, refreshUnread, people, sheet, go, start, pages: {} };
})();

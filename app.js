{
const SUPABASE_URL = 'https://gbinxmdedzpvmxftlses.supabase.co';
const SUPABASE_KEY = 'sb_publishable_RWnMQiXM7Lm6eqsRbn-ARg_NXuXhh7G';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Number(n || 0).toLocaleString('en-US');
const short = n => { n = Number(n || 0); return n >= 1e6 ? (n/1e6).toFixed(n >= 1e7 ? 0 : 2).replace(/\.?0+$/,'') + 'M' : n >= 1e4 ? Math.round(n/1e3) + 'K' : fmt(n); };
const hrs = m => { m = Math.round(m || 0); return m >= 60 ? Math.floor(m/60) + 'h ' + (m%60) + 'm' : m + 'm'; };
const etParts = (d = new Date()) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(d).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
const today = () => { const p = etParts(); return `${p.year}-${p.month}-${p.day}`; };
const monthKey = (offset = 0) => { const p = etParts(); let y = +p.year, m = +p.month + offset; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${String(m).padStart(2,'0')}`; };
const monthName = k => new Date(k + '-15T12:00:00').toLocaleString('en-US', {month:'long'});
const ago = iso => { if (!iso) return '—'; const s = (Date.now() - new Date(iso)) / 1000; return s < 90 ? 'just now' : s < 3600 ? Math.round(s/60) + 'm ago' : s < 86400 ? Math.round(s/3600) + 'h ago' : Math.round(s/86400) + 'd ago'; };
const toast = msg => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
const show = id => { for (const s of ['boot','auth','wait','app']) $(s).classList.toggle('hide', s !== id); };

let me = null, tiers = [], view = 'home', lbMode = 'today', adminTab = 'pending';

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
  tiers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>',
  admin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 11a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0M19 8l2 2 3-3"/></svg>',
  you: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
};

/* ---------- auth ---------- */
$('tIn').onclick = () => { $('tIn').classList.add('on'); $('tUp').classList.remove('on'); $('fIn').classList.remove('hide'); $('fUp').classList.add('hide'); };
$('tUp').onclick = () => { $('tUp').classList.add('on'); $('tIn').classList.remove('on'); $('fUp').classList.remove('hide'); $('fIn').classList.add('hide'); };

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
  const { error } = await sb.auth.signUp({
    email: $('upEmail').value.trim(), password: $('upPass').value,
    options: { data: { tiktok_handle: handle, display_name: $('upName').value.trim(), phone: $('upPhone').value.trim() } }
  });
  if (error) { $('upErr').textContent = /duplicate|unique|Database error/i.test(error.message) ? 'That TikTok username already has an account.' : error.message; return; }
  boot();
};

$('forgot').onclick = async e => {
  e.preventDefault();
  const email = $('inEmail').value.trim();
  if (!email) { $('inErr').textContent = 'Type your email above first.'; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  $('inErr').textContent = error ? error.message : 'Check your email for a reset link.';
};

$('waitRefresh').onclick = () => boot();
$('waitOut').onclick = async e => { e.preventDefault(); await sb.auth.signOut(); boot(); };

sb.auth.onAuthStateChange(async (event) => {
  if (event === 'PASSWORD_RECOVERY') {
    const pw = prompt('Choose a new password (8+ characters)');
    if (pw && pw.length >= 8) { const { error } = await sb.auth.updateUser({ password: pw }); toast(error ? error.message : 'Password updated'); }
  }
});

async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { show('auth'); return; }
  const { data: prof } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
  if (!prof) { show('wait'); $('waitTitle').textContent = 'Almost there'; $('waitText').textContent = "We couldn't find your profile yet. Try again in a moment."; return; }
  me = prof;
  if (me.status !== 'approved') {
    show('wait');
    if (me.status === 'rejected') { $('waitTitle').textContent = 'Not approved'; $('waitText').textContent = "This account wasn't approved. If you think that's a mistake, message your Vizzion manager."; }
    else { $('waitTitle').textContent = "You're on the list"; $('waitText').textContent = `Thanks, @${me.tiktok_handle}. The Vizzion team reviews every new account — you'll get in as soon as you're approved.`; }
    return;
  }
  const t = await sb.from('tiers').select('*').order('rank');
  tiers = t.data || [];
  show('app'); buildNav(); syncPill(); go(location.hash.slice(1) || 'home');
}

async function syncPill() {
  const { data } = await sb.from('app_meta').select('key,value');
  const m = Object.fromEntries((data || []).map(r => [r.key, r.value]));
  $('syncPill').textContent = 'Updated ' + ago(m.source_update || m.last_sync);
}

/* ---------- nav ---------- */
function buildNav() {
  const items = [['home','Home'],['board','Leaderboard'],['tiers','Tiers']];
  if (me.role === 'admin' || me.role === 'manager') items.push(['admin', me.role === 'admin' ? 'Admin' : 'My creators']);
  items.push(['you','You']);
  $('nav').innerHTML = items.map(([k, l]) => `<button data-v="${k}">${ICONS[k]}<span>${l}</span></button>`).join('');
  $('nav').querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.v));
}
function go(v) {
  if (!['home','board','tiers','admin','you'].includes(v)) v = 'home';
  if (v === 'admin' && !(me.role === 'admin' || me.role === 'manager')) v = 'home';
  view = v; try { history.replaceState(null, '', '#' + v); } catch (e) {}
  $('nav').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  window.scrollTo(0, 0);
  ({ home: renderHome, board: renderBoard, tiers: renderTiers, admin: renderAdmin, you: renderYou })[v]();
}

/* ---------- tiers ---------- */
function tierOf(s) {
  let best = tiers[0];
  for (const t of tiers) if ((s?.diamonds || 0) >= t.min_diamonds && (s?.valid_days || 0) >= t.min_valid_days && (s?.live_minutes || 0) >= t.min_live_hours * 60) best = t;
  return best || { name: 'Bronze', rank: 1, benefits: [] };
}
const tierTag = name => `<span class="tier ${esc(name)}">${esc(name)}</span>`;

async function myStats() {
  const h = me.tiktok_handle, cur = monthKey(0), last = monthKey(-1);
  const [m, d] = await Promise.all([
    sb.from('stats_month').select('*').eq('handle', h).in('month', [cur, last]),
    sb.from('stats_daily').select('*').eq('handle', h).gte('day', cur + '-01').order('day')
  ]);
  const rows = m.data || [];
  return { cur: rows.find(r => r.month === cur) || null, last: rows.find(r => r.month === last) || null, daily: d.data || [] };
}

/* ---------- home ---------- */
async function renderHome() {
  $('view').innerHTML = '<div class="empty">Loading your stats…</div>';
  const s = await myStats();
  const tier = tierOf(s.last);
  const next = tiers.find(t => t.rank === tier.rank + 1);
  const keepOrNext = next || tier;
  const c = s.cur || { diamonds: 0, live_minutes: 0, valid_days: 0 };
  const td = s.daily.find(r => r.day === today());
  const p = etParts(); const dayN = +p.day; const daysIn = new Date(+p.year, +p.month, 0).getDate();
  const pace = dayN ? Math.round(c.diamonds / dayN * daysIn) : 0;
  const reqs = [];
  if (keepOrNext.min_diamonds) reqs.push(['Diamonds', c.diamonds, keepOrNext.min_diamonds, short]);
  if (keepOrNext.min_valid_days) reqs.push(['Valid LIVE days', c.valid_days, keepOrNext.min_valid_days, v => v]);
  if (keepOrNext.min_live_hours) reqs.push(['LIVE hours', Math.floor(c.live_minutes / 60), keepOrNext.min_live_hours, v => v + 'h']);
  const byDay = Object.fromEntries(s.daily.map(r => [r.day, r.diamonds]));
  const days = Array.from({ length: daysIn }, (_, i) => `${monthKey(0)}-${String(i + 1).padStart(2, '0')}`);
  const max = Math.max(1, ...days.map(d => byDay[d] || 0));
  const hour = new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/New_York' });
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  $('view').innerHTML = `
    <div class="row" style="justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px">
      <div><div class="lbl">${greet}</div><h2 style="font-size:22px">@${esc(me.tiktok_handle)}</h2></div>
      <div class="row" style="gap:6px">${tierTag(tier.name)}${me.manager_group ? `<span class="pill">${esc(me.manager_group)}</span>` : ''}</div>
    </div>
    <div class="card hero">
      <div class="lbl" style="color:#C9D8FF">Your diamonds · ${monthName(monthKey(0))}</div>
      <div class="big">${fmt(c.diamonds)}</div>
      <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">
        <span class="pill">On pace for ${short(pace)}</span>
        <span class="pill">Day ${dayN} of ${daysIn}</span>
        <span class="pill">Today ${fmt(td?.diamonds || 0)}</span>
      </div>
      <div class="chart" aria-label="Diamonds by day">${days.map(d => `<i class="${d === today() ? 'today' : ''}" style="height:${Math.round((byDay[d] || 0) / max * 100)}%" title="${d}: ${fmt(byDay[d] || 0)}"></i>`).join('')}</div>
      <div class="row lbl" style="justify-content:space-between;font-size:11.5px;margin-top:4px"><span>${monthName(monthKey(0)).slice(0,3)} 1</span><span>${monthName(monthKey(0)).slice(0,3)} ${daysIn}</span></div>
    </div>
    <div class="grid3" style="margin-bottom:14px">
      <div class="stat"><div class="lbl">LIVE today</div><div class="num">${hrs(td?.live_minutes || 0)}</div></div>
      <div class="stat"><div class="lbl">LIVE this month</div><div class="num">${hrs(c.live_minutes)}</div></div>
      <div class="stat"><div class="lbl">Valid days</div><div class="num">${c.valid_days}</div></div>
    </div>
    <div class="card">
      <div class="row" style="justify-content:space-between"><h3 style="font-size:16px">${next ? `Road to ${esc(next.name)}` : `Keep ${esc(tier.name)}`}</h3><span class="lbl">for ${monthName(monthKey(1))}</span></div>
      <p class="lbl" style="margin:4px 0 8px">Your tier is set from last month's numbers and holds all month. Hit these by the end of ${monthName(monthKey(0))}${next ? ` to move up to ${esc(next.name)}` : ''}.</p>
      ${reqs.length ? reqs.map(([l, v, goal, f]) => `<div style="margin-top:10px"><div class="row" style="justify-content:space-between"><span>${l}</span><span class="lbl">${f(v)} / ${f(goal)}</span></div><div class="bar"><i style="width:${Math.min(100, Math.round(v / goal * 100))}%"></i></div></div>`).join('') : '<p class="lbl">Every creator starts here.</p>'}
    </div>
    <div class="card">
      <h3 style="font-size:16px;margin-bottom:6px">Your ${esc(tier.name)} benefits</h3>
      <ul style="margin:0;padding-left:18px;color:var(--mute)">${(tier.benefits || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>
    </div>`;
}

/* ---------- leaderboard ---------- */
async function renderBoard() {
  $('view').innerHTML = `<div class="seg"><button data-m="today">Today</button><button data-m="month">This month</button></div><div class="card"><div class="list" id="lb"><div class="empty">Loading…</div></div></div>`;
  $('view').querySelectorAll('.seg button').forEach(b => { b.classList.toggle('on', b.dataset.m === lbMode); b.onclick = () => { lbMode = b.dataset.m; renderBoard(); }; });
  let rows;
  if (lbMode === 'today') {
    const { data } = await sb.from('stats_daily').select('handle,diamonds,live_minutes').eq('day', today()).order('diamonds', { ascending: false }).limit(200);
    rows = data || [];
  } else {
    const { data } = await sb.from('stats_month').select('handle,diamonds,live_minutes,valid_days').eq('month', monthKey(0)).order('diamonds', { ascending: false }).limit(200);
    rows = data || [];
  }
  rows = rows.filter(r => r.diamonds > 0 || r.live_minutes > 0);
  $('lb').innerHTML = rows.length ? rows.map((r, i) => `
    <div class="it ${r.handle === me.tiktok_handle ? 'me' : ''}">
      <div class="rk r${i + 1}">${i + 1}</div>
      <div><div class="u">@${esc(r.handle)}</div><div class="sub">${hrs(r.live_minutes)} LIVE${r.valid_days != null ? ` · ${r.valid_days} valid days` : ''}</div></div>
      <div class="v">${fmt(r.diamonds)}</div>
    </div>`).join('') : `<div class="empty">No one has gone LIVE yet ${lbMode === 'today' ? 'today' : 'this month'}.</div>`;
}

/* ---------- tiers ---------- */
async function renderTiers() {
  const s = await myStats();
  const cur = tierOf(s.last);
  const req = t => [t.min_diamonds ? short(t.min_diamonds) + ' diamonds' : '', t.min_valid_days ? t.min_valid_days + ' valid days' : '', t.min_live_hours ? t.min_live_hours + ' LIVE hours' : ''].filter(Boolean).join(' · ') || 'Everyone starts here';
  $('view').innerHTML = `
    <h2 style="font-size:22px;margin-bottom:4px">Tiers</h2>
    <p class="lbl" style="margin:0 0 14px">Your tier is set from last month's numbers and holds for the whole month. You're ${tierTag(cur.name)} for ${monthName(monthKey(0))}.</p>
    <div class="card">${tiers.map(t => `
      <div class="tierrow">
        <div>${tierTag(t.name)}</div>
        <div><div style="font-weight:600">${esc(req(t))}${t.name === cur.name ? '<span class="tag yes">You</span>' : ''}</div>
          <div class="sub">Points bonus ×${Number(t.points_multiplier).toFixed(2).replace(/0$/,'')}</div>
          <ul>${(t.benefits || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>
      </div>`).join('')}</div>`;
}

/* ---------- admin / manager ---------- */
async function renderAdmin() {
  const isAdmin = me.role === 'admin';
  const tabs = isAdmin ? [['pending','Approvals'],['members','Members'],['roster','Backstage']] : [['members','My creators']];
  if (!tabs.find(t => t[0] === adminTab)) adminTab = tabs[0][0];
  $('view').innerHTML = `<div class="seg">${tabs.map(([k, l]) => `<button data-t="${k}" class="${k === adminTab ? 'on' : ''}">${l}</button>`).join('')}</div><div id="adm"><div class="empty">Loading…</div></div>`;
  $('view').querySelectorAll('.seg button').forEach(b => b.onclick = () => { adminTab = b.dataset.t; renderAdmin(); });
  if (adminTab === 'pending') return adminPending();
  if (adminTab === 'members') return adminMembers(isAdmin);
  return adminRoster();
}

async function adminPending() {
  const { data, error } = await sb.from('pending_signups').select('*').order('created_at', { ascending: false });
  if (error) { $('adm').innerHTML = `<div class="empty">${esc(error.message)}</div>`; return; }
  if (!data.length) { $('adm').innerHTML = '<div class="card"><div class="empty">No one waiting for approval.</div></div>'; return; }
  $('adm').innerHTML = `<div class="card"><div class="list">${data.map(p => `
    <div class="it" style="grid-template-columns:minmax(0,1fr) auto">
      <div><div class="u">@${esc(p.tiktok_handle)} ${p.in_backstage ? '<span class="tag yes">In Backstage</span>' : '<span class="tag no">Not in Backstage</span>'}</div>
        <div class="sub">${esc(p.display_name || '')} · ${esc(p.email || '')}${p.phone ? ' · ' + esc(p.phone) : ''}${p.backstage_group ? ' · Group: ' + esc(p.backstage_group) : ''}</div>
        <div class="sub">Signed up ${ago(p.created_at)}</div></div>
      <div class="row" style="gap:6px"><button class="btn sm ok" data-a="approved" data-id="${p.id}" data-g="${esc(p.backstage_group || '')}">Approve</button><button class="btn sm no" data-a="rejected" data-id="${p.id}">Reject</button></div>
    </div>`).join('')}</div></div>`;
  $('adm').querySelectorAll('button[data-a]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    const { error } = await sb.rpc('set_member', { p_id: b.dataset.id, p_status: b.dataset.a, p_role: null, p_group: b.dataset.g || null });
    toast(error ? error.message : b.dataset.a === 'approved' ? 'Approved' : 'Rejected'); adminPending();
  });
}

async function adminMembers(isAdmin) {
  const cur = monthKey(0);
  const [{ data: people }, { data: stats }] = await Promise.all([
    sb.from('profiles').select('*').neq('status', 'pending').order('created_at', { ascending: false }),
    sb.from('stats_month').select('handle,diamonds,live_minutes,valid_days').eq('month', cur)
  ]);
  const st = Object.fromEntries((stats || []).map(r => [r.handle, r]));
  let list = people || [];
  if (!isAdmin) list = list.filter(p => p.role === 'creator' && p.manager_group && p.manager_group === me.manager_group);
  $('adm').innerHTML = `<input class="search" id="q" placeholder="Search @username"><div class="card"><div class="list" id="ml"></div></div>`;
  const draw = () => {
    const q = $('q').value.trim().replace(/^@/, '').toLowerCase();
    const rows = list.filter(p => !q || p.tiktok_handle.includes(q));
    $('ml').innerHTML = rows.length ? rows.map(p => { const s = st[p.tiktok_handle] || {}; return `
      <div class="it" style="grid-template-columns:minmax(0,1fr) auto">
        <div><div class="u">@${esc(p.tiktok_handle)} ${p.status === 'rejected' ? '<span class="tag no">Rejected</span>' : ''}${p.role !== 'creator' ? `<span class="tag">${esc(p.role)}</span>` : ''}</div>
          <div class="sub">${fmt(s.diamonds)} diamonds · ${hrs(s.live_minutes)} · ${s.valid_days || 0} days${p.manager_group ? ' · ' + esc(p.manager_group) : ''}</div></div>
        ${isAdmin ? `<select data-id="${p.id}" class="field" style="margin:0;background:#061442;border:1px solid var(--line);border-radius:10px;padding:8px">
          ${['creator','manager','admin'].map(r => `<option ${r === p.role ? 'selected' : ''}>${r}</option>`).join('')}${p.status === 'rejected' ? '<option value="approve">approve</option>' : '<option value="remove">remove access</option>'}</select>` : ''}
      </div>`; }).join('') : '<div class="empty">No one here yet.</div>';
    $('ml').querySelectorAll('select').forEach(sel => sel.onchange = async () => {
      const v = sel.value;
      const args = v === 'remove' ? { p_status: 'rejected', p_role: null } : v === 'approve' ? { p_status: 'approved', p_role: null } : { p_status: null, p_role: v };
      const { error } = await sb.rpc('set_member', { p_id: sel.dataset.id, p_group: null, ...args });
      toast(error ? error.message : 'Saved'); adminMembers(isAdmin);
    });
  };
  $('q').oninput = draw; draw();
}

async function adminRoster() {
  const [{ data: roster }, { data: people }] = await Promise.all([
    sb.from('roster').select('*').eq('in_backstage', true).order('handle'),
    sb.from('profiles').select('tiktok_handle,status')
  ]);
  const joined = Object.fromEntries((people || []).map(p => [p.tiktok_handle, p.status]));
  const r = roster || [];
  const on = r.filter(x => joined[x.handle] === 'approved').length;
  $('adm').innerHTML = `<div class="grid3" style="margin-bottom:12px"><div class="stat"><div class="lbl">In Backstage</div><div class="num">${r.length}</div></div><div class="stat"><div class="lbl">On the app</div><div class="num">${on}</div></div><div class="stat"><div class="lbl">Not joined</div><div class="num">${r.length - on}</div></div></div>
    <div class="card"><div class="list">${r.map(x => `<div class="it" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="u">@${esc(x.handle)}</div><div class="sub">${esc(x.group_name || 'No group')}</div></div><div>${joined[x.handle] === 'approved' ? '<span class="tag yes">On app</span>' : joined[x.handle] === 'pending' ? '<span class="tag">Pending</span>' : '<span class="tag no">Not joined</span>'}</div></div>`).join('') || '<div class="empty">Backstage hasn\'t synced yet.</div>'}</div></div>`;
}

/* ---------- you ---------- */
function renderYou() {
  const ios = /iphone|ipad/i.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('view').innerHTML = `
    <div class="card"><div class="row"><img src="icon.png" alt="" style="width:52px;height:52px;border-radius:50%"><div><h3 style="font-size:18px">@${esc(me.tiktok_handle)}</h3><div class="lbl">${esc(me.display_name || '')} · ${esc(me.role)}</div></div></div>
      <div style="margin-top:14px" class="lbl">Email: ${esc(me.email || '')}${me.manager_group ? '<br>Group: ' + esc(me.manager_group) : ''}</div></div>
    ${standalone ? '' : `<div class="card"><h3 style="font-size:16px;margin-bottom:6px">Add Vizzion to your home screen</h3><p class="lbl" style="margin:0">${ios ? 'In Safari, tap the Share button, then <b>Add to Home Screen</b>.' : 'Open your browser menu and tap <b>Install app</b> or <b>Add to Home screen</b>.'} It opens full screen like an app.</p></div>`}
    <button class="btn ghost" id="out">Sign out</button>`;
  $('out').onclick = async () => { await sb.auth.signOut(); location.hash = ''; boot(); };
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
boot();
}

/* Vizzion · manager rewards ($ graduate bonuses), manager challenges, admin "view as manager" */
(() => {
const { sb, $, esc, fmt, short, hrs, ago, dateNice, toast, err, I, ico, empty, sh, S, avatar, isStaff, isAdmin, people, sheet, go, setTitle, monthKey, monthName, countHtml } = Vz;
const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
const conf = n => Vz.confetti && Vz.confetti(n);
const money = n => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: Number(n || 0) % 1 ? 2 : 0, maximumFractionDigits: 2 });
const METRICS = { recruits: ['Most recruits', 'creators recruited', 'rocket'], graduates: ['Most graduates', 'graduates', 'medal'], diamonds: ['Most team diamonds', 'team diamonds', 'dia'], hours: ['Most team LIVE hours', 'team LIVE hours', 'clock'], outreach: ['Most outreach', 'pipeline moves', 'chat'] };
const mval = (m, v) => m === 'diamonds' ? short(v) : m === 'hours' ? fmt(Math.round(v || 0)) + 'h' : fmt(v || 0);
const RSTAT = { pending: ['Waiting for approval', 'gold'], approved: ['Approved', 'blue'], paid: ['Paid', 'green'], void: ['Cancelled', ''] };

/* =====================================================================
   VIEW AS MANAGER (admin preview)
   ===================================================================== */
const rpc0 = sb.rpc.bind(sb);
sb.rpc = (fn, args) => {
  if (S.viewAs) {
    if (fn === 'team_overview') return rpc0('team_overview_for', { p_uid: S.viewAs.id });
    if (fn === 'mgr_grad_tracker') return rpc0('mgr_grad_tracker', { p_uid: S.viewAs.id });
    if (fn === 'my_popups') return Promise.resolve({ data: [], error: null });
  }
  return rpc0(fn, args);
};
function viewBar() {
  let b = $('viewAsBar');
  if (!S.viewAs) { if (b) b.remove(); document.body.classList.remove('viewing-as'); return; }
  if (!b) { b = document.createElement('div'); b.id = 'viewAsBar'; document.body.appendChild(b); }
  document.body.classList.add('viewing-as');
  b.innerHTML = `${I.eye || I.users}<span>Viewing as <b>${esc(S.viewAs.display_name || '@' + S.viewAs.tiktok_handle)}</b> (manager) · read-only preview</span><button id="viewAsExit">Exit</button>`;
  $('viewAsExit').onclick = () => exitViewAs();
}
async function enterViewAs(id) {
  const { data: m, error } = await sb.from('profiles').select('id,tiktok_handle,display_name,role,status,manager_group,manager_id,avatar_url,ref_code,bio,banner,banner_url,accent,frame,name_style,headline').eq('id', id).maybeSingle();
  if (error || !m) return toast('Could not load that manager');
  S.realMe = S.realMe || S.me; S.viewAs = m;
  S.me = { ...m, role: 'manager' };
  Vz.buildNav(); viewBar(); toast('Now viewing the app as ' + (m.display_name || '@' + m.tiktok_handle)); go('hq');
}
function exitViewAs() {
  if (!S.realMe) return;
  S.me = S.realMe; S.realMe = null; S.viewAs = null;
  Vz.buildNav(); viewBar(); toast('Back to your admin view'); go('hq');
}
ui.enterViewAs = enterViewAs; ui.exitViewAs = exitViewAs;
async function pickManager() {
  const { data } = await sb.from('profiles').select('id,display_name,tiktok_handle,avatar_url,manager_group').eq('role', 'manager').order('display_name');
  const list = data || [];
  sheet(`<h3>View the app as a manager</h3><p class="lbl">See Manager HQ, their creators, pipeline and rewards exactly how they do. Nothing you tap changes their data.</p>
    <div class="mt">${list.map(m => `<div class="li click" data-vm="${m.id}">${avatar(m.tiktok_handle, 40, m.avatar_url)}<div><div class="t">${esc(m.display_name || '@' + m.tiktok_handle)}</div><div class="s">${esc(m.manager_group || 'No group yet')}</div></div><span class="muted">${I.chev}</span></div>`).join('') || empty('users', 'No managers yet', 'Make someone a manager in Admin first.')}</div>`, (el, close) => {
    el.querySelectorAll('[data-vm]').forEach(r => r.onclick = () => { close(); enterViewAs(r.dataset.vm); });
  });
}
ui.pickManager = pickManager;
// "Preview a manager" next to "Preview a creator" on the You page
const you0 = P.you;
P.you = P.more = async (...a) => {
  await you0(...a);
  if (!isAdmin() || S.viewAs) return;
  const pc = [...document.querySelectorAll('#view .card')].find(c => /Preview a creator/.test(c.textContent));
  const card = document.createElement('div'); card.className = 'card click';
  card.innerHTML = `<div class="chead"><div><h3>Preview a manager</h3><div class="lbl">See Manager HQ, pipeline and rewards the way a manager sees them</div></div>${ico('eye' in I ? 'eye' : 'users', 'v')}</div>`;
  card.onclick = pickManager;
  if (pc) pc.after(card); else $('view').querySelector('.fade')?.appendChild(card);
};

/* =====================================================================
   DATA
   ===================================================================== */
async function loadAll(scopeAll) {
  const meId = S.me.id;
  let rq = sb.from('manager_rewards').select('*').order('created_at', { ascending: false }).limit(500);
  if (!scopeAll) rq = rq.eq('manager_id', meId);
  const [{ data: rules }, { data: rewards }, { data: tracker }, { data: chals }, ppl] = await Promise.all([
    sb.rpc('mgr_rules'), rq, sb.rpc('mgr_grad_tracker', scopeAll ? {} : { p_uid: meId }),
    sb.from('manager_challenges').select('*').neq('status', 'cancelled').order('ends_at', { ascending: false }).limit(30), people()]);
  const live = (chals || []).filter(c => c.status === 'live');
  const boards = {};
  await Promise.all(live.map(async c => { const { data } = await sb.rpc('manager_challenge_board', { p_id: c.id }); boards[c.id] = data || []; }));
  return { rules: rules || { grad_diamonds: 200000, grad_hours: 60, grad_usd: 100, grad_window_days: 90 }, rewards: rewards || [], tracker: tracker || [], chals: chals || [], live, boards, ppl };
}
const sumBy = (rs, st) => rs.filter(r => r.status === st).reduce((a, r) => a + Number(r.amount_usd || 0), 0);
const pName = (ppl, id) => ppl[id] ? (ppl[id].display_name || '@' + ppl[id].tiktok_handle) : 'Manager';

function gradRow(t, ru) {
  const dPct = Math.min(100, Math.round((t.diamonds || 0) / ru.grad_diamonds * 100)), hPct = Math.min(100, Math.round((t.minutes || 0) / 60 / ru.grad_hours * 100));
  const left = t.window_ends ? Math.ceil((new Date(t.window_ends + 'T00:00:00Z') - Date.now()) / 86400000) : null;
  return `<div class="grad ${t.graduated ? 'done' : ''}">
    <div class="row" style="gap:10px">${avatar(t.handle, 42, t.avatar_url)}<div style="flex:1;min-width:0"><div class="t">@${esc(t.handle)}</div>
      <div class="s">${t.graduated ? `Graduated · ${money(ru.grad_usd)} ${esc((RSTAT[t.reward_status] || ['', ''])[0].toLowerCase())}` : left != null ? (left > 0 ? `${left} day${left === 1 ? '' : 's'} left to graduate` : 'Window closed') : 'Joined ' + dateNice(t.first_seen)}</div></div>
      ${t.graduated ? `<span class="chip green">${I.check || '✓'} ${money(ru.grad_usd)}</span>` : `<span class="chip">${Math.min(dPct, hPct)}%</span>`}</div>
    <div class="gbars"><div><span>${short(t.diamonds)} / ${short(ru.grad_diamonds)} diamonds</span><i><b style="width:${dPct}%"></b></i></div>
      <div><span>${Math.floor((t.minutes || 0) / 60)} / ${ru.grad_hours} LIVE hours</span><i><b class="h" style="width:${hPct}%"></b></i></div></div></div>`;
}
function chalCard(c, board, ppl, full, extra = '') {
  const m = c.metric === 'diamonds' && c.only_new ? ['Most diamonds from new recruits', 'diamonds from new recruits', 'dia'] : (METRICS[c.metric] || METRICS.recruits), live = c.status === 'live', started = new Date(c.starts_at) <= new Date();
  const mineIdx = (board || []).findIndex(b => b.manager_id === S.me.id), mine = board && board[mineIdx];
  const rows = (board || []).slice(0, full ? 50 : 3);
  return `<div class="card chal ${live ? '' : 'ended'}${extra ? ' click' : ''}" ${extra}>
    <div class="row between"><div class="row" style="gap:10px">${ico(m[2], live ? 'g' : 'b')}<div><div class="cap">${live ? (started ? 'Manager challenge · live' : 'Starts ' + dateNice(c.starts_at)) : 'Ended ' + dateNice(c.ends_at)}${c.repeat_weekly ? ' · weekly' : ''}</div><h3 style="margin-top:2px">${esc(c.title)}</h3></div></div>
      ${c.prize || c.prize_usd ? `<span class="chip gold">${I.gift} ${esc(c.prize || money(c.prize_usd))}</span>` : ''}</div>
    ${c.description ? `<p class="lbl" style="margin:10px 0 0">${esc(c.description)}</p>` : ''}
    ${live ? `<div class="cap mt2">${started ? 'Ends in' : 'Starts in'}</div>${countHtml(new Date(started ? c.ends_at : c.starts_at).getTime())}` : ''}
    ${live && mine ? `<div class="tip">${I.target}<span>You're <b>#${mineIdx + 1}</b> with <b>${mval(c.metric, mine.value)}</b> ${esc(m[1])}${mineIdx > 0 ? ` · ${mval(c.metric, (board[mineIdx - 1].value || 0) - (mine.value || 0))} behind #${mineIdx}` : ' · in the lead'}</span></div>` : ''}
    ${!live && (c.winner_id || c.winner_label) ? `<div class="tip">${I.trophy}<span>Winner: <b>${esc(c.winner_id ? pName(ppl, c.winner_id) : c.winner_label)}</b> with ${mval(c.metric, c.winner_value)} ${esc(m[1])}</span></div>` : ''}
    ${live && rows.length ? `<div class="mt">${rows.map((b, i) => `<div class="li ${b.manager_id === S.me.id ? 'me' : ''}"><div class="row" style="gap:10px"><div class="rk ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</div>${avatar(b.handle || b.display_name, 36, b.avatar_url)}</div><div><div class="t">${esc(b.display_name || '@' + b.handle)}</div>${b.manager_id ? '' : '<div class="s">Not on the app yet</div>'}</div><div class="num">${mval(c.metric, b.value)}</div></div>`).join('')}</div>` : ''}
  </div>`;
}

/* =====================================================================
   REWARDS & CHALLENGES PAGE
   ===================================================================== */
let mrTab = 'overview', mrAll = false;
P.mrewards = async (arg) => {
  if (!isStaff()) return go('home');
  if (arg && ['overview', 'challenges', 'history', 'manage'].includes(arg)) mrTab = arg;
  setTitle('Rewards & challenges');
  const admin = isAdmin() && !S.viewAs;
  if (!admin && mrTab === 'manage') mrTab = 'overview';
  const D = await loadAll(admin && (mrAll || mrTab === 'manage'));
  const ru = D.rules, mine = D.rewards.filter(r => admin && (mrAll || mrTab === 'manage') ? true : r.manager_id === S.me.id);
  const paid = sumBy(mine, 'paid'), pend = sumBy(mine, 'pending'), appr = sumBy(mine, 'approved');
  const winM = 'this month';
  const tabs = [['overview', 'Overview'], ['challenges', 'Challenges' + (D.live.length ? ' ' + D.live.length : '')], ['history', 'History']].concat(admin ? [['manage', 'Manage']] : []);
  let body = '';
  if (mrTab === 'overview') {
    const trk = D.tracker.filter(t => admin && mrAll ? true : t.manager_id === S.me.id || !admin);
    body = `
    <div class="hero green mgr">
      <div class="row between"><span class="cap" style="color:#9FEBC8">${admin && mrAll ? 'All managers' : 'Your manager rewards'}</span>${ico('gift', 'gr', true)}</div>
      <div class="big" style="margin:8px 0 6px">${money(paid)}</div><div class="lbl">paid out so far</div>
      <div class="g2 mt"><div class="mini"><b>${money(pend)}</b><span>waiting for approval</span></div><div class="mini"><b>${money(appr)}</b><span>approved, paying soon</span></div></div>
    </div>
    ${admin ? `<div class="seg full mb">${[[false, 'My view'], [true, 'All managers']].map(([k, l]) => `<button data-all="${k}" class="${mrAll === k ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}
    <div class="card"><div class="chead"><div><h3>How you earn</h3><div class="lbl">Cash on top of your normal pay</div></div>${ico('coin', 'g')}</div>
      <div class="earnrow">${ico('medal', 'gr')}<div><b>${money(ru.grad_usd)} per graduate</b><span>Every creator who is brand new to Vizzion and hits <b>${short(ru.grad_diamonds)} diamonds</b> and <b>${ru.grad_hours} LIVE hours</b> in one month${ru.grad_window_days ? `, within their first ${ru.grad_window_days} days` : ''}.</span></div></div>
      <div class="earnrow">${ico('trophy', 'g')}<div><b>Win manager challenges</b><span>Weekly races like most recruits or most team diamonds. Winners get the prize shown on the challenge.</span></div></div>
      <div class="earnrow">${ico('star', 'b')}<div><b>Bonuses</b><span>Extra rewards Zach adds for big wins.</span></div></div></div>
    ${sh('Graduation tracker', trk.length ? `${trk.filter(t => !t.graduated).length} creator${trk.filter(t => !t.graduated).length === 1 ? '' : 's'} working toward it` : 'New creators show up here')}
    <div class="card tight">${trk.length ? trk.sort((a, b) => (a.graduated - b.graduated) || (b.diamonds - a.diamonds)).map(t => gradRow(t, ru)).join('') : empty('medal', 'No new creators yet', 'When a creator who has never been with Vizzion joins your team, their progress toward graduating shows here.')}</div>
    ${D.live.length ? sh('Live challenges', 'Updates every few minutes') + D.live.slice(0, 2).map(c => chalCard(c, D.boards[c.id], D.ppl, false)).join('') : ''}`;
  } else if (mrTab === 'challenges') {
    const ended = D.chals.filter(c => c.status === 'ended');
    body = (D.live.length ? D.live.map(c => chalCard(c, D.boards[c.id], D.ppl, true)).join('') : `<div class="card">${empty('trophy', 'No challenge running', admin ? 'Start one in the Manage tab.' : 'New manager challenges show up here.')}</div>`)
      + (ended.length ? sh('Past challenges', '') + ended.map(c => chalCard(c, null, D.ppl, false)).join('') : '');
  } else if (mrTab === 'history') {
    body = `<div class="card tight">${mine.map(r => `<div class="li"><div>${ico(r.kind === 'graduate' ? 'medal' : r.kind === 'challenge' ? 'trophy' : 'star', r.kind === 'graduate' ? 'gr' : r.kind === 'challenge' ? 'g' : 'b')}</div>
      <div><div class="t">${esc(r.title)}</div><div class="s">${admin && mrAll ? esc(pName(D.ppl, r.manager_id)) + ' · ' : ''}${dateNice(r.created_at)}${r.detail ? ' · ' + esc(r.detail) : ''}</div><span class="chip ${(RSTAT[r.status] || ['', ''])[1]}" style="height:20px;font-size:10.5px;margin-top:5px">${esc((RSTAT[r.status] || [r.status])[0])}</span></div>
      <div class="num">${money(r.amount_usd)}</div></div>`).join('') || empty('gift', 'No rewards yet', 'Graduate bonuses and challenge prizes show up here.')}</div>`;
  } else {
    body = await manageHtml(D);
  }
  $('view').innerHTML = `<div class="fade"><div class="seg full mb">${tabs.map(([k, l]) => `<button data-mt="${k}" class="${mrTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}</div>`;
  const v = $('view');
  v.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { mrTab = b.dataset.mt; P.mrewards(); });
  v.querySelectorAll('[data-all]').forEach(b => b.onclick = () => { mrAll = b.dataset.all === 'true'; P.mrewards(); });
  if (mrTab === 'manage') wireManage(D);
};

/* ---------- admin: approve/pay, rules, challenges, bonuses, who's new ---------- */
async function manageHtml(D) {
  const ru = D.rules, open = D.rewards.filter(r => ['pending', 'approved'].includes(r.status));
  const mgrs = Object.values(D.ppl).filter(p => p.role === 'manager');
  const { data: ros } = await sb.from('roster').select('handle,nickname,avatar_url,new_to_vizzion,first_seen,group_name').eq('in_backstage', true).order('handle').limit(1000);
  D.roster = ros || [];
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  return `
  ${sh('To approve and pay', open.length ? `${open.length} open · ${money(open.reduce((a, r) => a + Number(r.amount_usd || 0), 0))}` : 'All caught up')}
  <div class="card tight">${open.map(r => `<div class="li"><div>${avatar(D.ppl[r.manager_id]?.tiktok_handle || '', 38, D.ppl[r.manager_id]?.avatar_url)}</div>
    <div><div class="t">${esc(r.title)}</div><div class="s">${esc(pName(D.ppl, r.manager_id))} · ${dateNice(r.created_at)} · ${esc((RSTAT[r.status] || [r.status])[0])}</div>
      <div class="row" style="gap:6px;margin-top:6px">${r.status === 'pending' ? `<button class="btn xs primary" data-rs="approved" data-id="${r.id}">Approve</button>` : ''}<button class="btn xs ok" data-rs="paid" data-id="${r.id}">Mark paid</button><button class="btn xs" data-rs="void" data-id="${r.id}">Cancel</button></div></div>
    <div class="num">${money(r.amount_usd)}</div></div>`).join('') || empty('check' in I ? 'check' : 'gift', 'Nothing waiting', 'New graduate bonuses and challenge prizes land here for you to approve.')}</div>

  <div class="card"><div class="chead"><div><h3>Start a manager challenge</h3><div class="lbl">Managers see it live in Manager HQ</div></div>${ico('trophy', 'g')}</div>
    <label class="fld"><span>Title</span><input id="cT" maxlength="70" placeholder="Weekly recruiting race"></label>
    <div class="g2"><label class="fld"><span>Winner is whoever has</span><select id="cM">${Object.entries(METRICS).map(([k, m]) => `<option value="${k}">${m[0]}</option>`).join('')}</select></label>
      <label class="fld"><span>Length</span><select id="cL"><option value="7">1 week</option><option value="3">3 days</option><option value="14">2 weeks</option><option value="30">30 days</option><option value="1">1 day</option></select></label></div>
    <div class="g2"><label class="fld"><span>Starts</span><input id="cS" type="datetime-local" value="${nowLocal.toISOString().slice(0, 16)}"></label>
      <label class="fld"><span>Cash prize ($)</span><input id="cU" type="number" min="0" step="1" placeholder="100"></label></div>
    <label class="fld"><span>Prize text (optional)</span><input id="cP" maxlength="60" placeholder="$100 + bragging rights"></label>
    <label class="fld"><span>Details (optional)</span><textarea id="cD" maxlength="400" placeholder="What counts, any rules"></textarea></label>
    <label class="toggle"><input type="checkbox" id="cW" checked> Repeat every week automatically</label>
    <label class="toggle"><input type="checkbox" id="cN"> Only count creators who joined during the challenge</label>
    <button class="btn primary block" id="cGo">${I.trophy} Start challenge</button>
    ${D.live.length ? `<div class="mt">${D.live.map(c => `<div class="li"><div>${ico((METRICS[c.metric] || METRICS.recruits)[2], 'g')}</div><div><div class="t">${esc(c.title)}</div><div class="s">ends ${dateNice(c.ends_at)}${c.repeat_weekly ? ' · repeats weekly' : ''}</div></div><button class="btn xs" data-cx="${c.id}">Stop</button></div>`).join('')}</div>` : ''}</div>

  <div class="card"><div class="chead"><div><h3>Graduate bonus rules</h3><div class="lbl">Applies to creators new to Vizzion</div></div>${ico('medal', 'gr')}</div>
    <div class="g2"><label class="fld"><span>Diamonds in a month</span><input id="rD" type="number" min="1" value="${ru.grad_diamonds}"></label><label class="fld"><span>LIVE hours in that month</span><input id="rH" type="number" min="1" value="${ru.grad_hours}"></label></div>
    <div class="g2"><label class="fld"><span>Bonus ($)</span><input id="rU" type="number" min="0" value="${ru.grad_usd}"></label><label class="fld"><span>Within first ___ days (0 = any time)</span><input id="rW" type="number" min="0" value="${ru.grad_window_days}"></label></div>
    <button class="btn block" id="rGo">Save rules</button></div>

  <div class="card"><div class="chead"><div><h3>Give a bonus</h3><div class="lbl">One-off reward for a manager</div></div>${ico('star', 'b')}</div>
    <div class="g2"><label class="fld"><span>Manager</span><select id="bM">${mgrs.map(m => `<option value="${m.id}">${esc(m.display_name || '@' + m.tiktok_handle)}</option>`).join('')}</select></label><label class="fld"><span>Amount ($)</span><input id="bU" type="number" min="1" placeholder="50"></label></div>
    <label class="fld"><span>For</span><input id="bT" maxlength="80" placeholder="Best month ever for the team"></label>
    <button class="btn block" id="bGo" ${mgrs.length ? '' : 'disabled'}>Add bonus</button></div>

  <div class="card"><div class="chead"><div><h3>Add creators to tracking</h3><div class="lbl">Backstage isn't imported anymore. Creators join tracking when they sign up, when a manager marks them Joined, or here.</div></div>${ico('users', 'b')}</div>
    <label class="fld"><span>TikTok usernames (one per line or comma separated)</span><textarea id="aH" placeholder="@creator1&#10;@creator2"></textarea></label>
    <div class="g2"><label class="fld"><span>Manager group</span><select id="aG"><option value="">No group</option>${[...new Set(mgrs.map(m => m.manager_group).filter(Boolean))].map(g => `<option>${esc(g)}</option>`).join('')}</select></label>
      <label class="fld"><span>New to Vizzion?</span><select id="aN"><option value="1">Yes, first time ever</option><option value="0">No, returning</option></select></label></div>
    <button class="btn block" id="aGo">Add to tracking</button></div>

  <div class="card"><div class="chead"><div><h3>Who counts as new</h3><div class="lbl">Only creators marked new can earn their manager a graduate bonus. Everyone already here was marked returning.</div></div>${ico('help', 'v')}</div>
    <input class="inp mb" id="nQ" placeholder="Search @creator">
    <div id="nList" class="nlist">${newRows(D.roster, '')}</div></div>`;
}
function newRows(ros, q) {
  return ros.filter(r => !q || r.handle.includes(q)).slice(0, 60).map(r => `<label class="li"><div>${avatar(r.handle, 34, r.avatar_url)}</div><div><div class="t">@${esc(r.handle)}</div><div class="s">${esc(r.group_name || 'No group')} · since ${dateNice(r.first_seen)}</div></div><input type="checkbox" data-nw="${esc(r.handle)}" ${r.new_to_vizzion ? 'checked' : ''}></label>`).join('') || '<div class="lbl" style="padding:10px">No match</div>';
}
function wireManage(D) {
  const v = $('view');
  v.querySelectorAll('[data-rs]').forEach(b => b.onclick = async () => {
    const st = b.dataset.rs, upd = { status: st };
    if (st === 'approved') upd.approved_at = new Date().toISOString();
    if (st === 'paid') { upd.paid_at = new Date().toISOString(); upd.approved_at = upd.approved_at || new Date().toISOString(); }
    const { error } = await sb.from('manager_rewards').update(upd).eq('id', +b.dataset.id);
    if (error) return err(error);
    const r = D.rewards.find(x => x.id === +b.dataset.id);
    if (r && st !== 'void') await sb.from('notifications').insert({ user_id: r.manager_id, kind: 'reward', title: st === 'paid' ? '💵 ' + money(r.amount_usd) + ' paid' : '✅ Bonus approved', body: r.title, route: 'mrewards' });
    toast(st === 'paid' ? 'Marked paid' : st === 'approved' ? 'Approved' : 'Cancelled'); P.mrewards();
  });
  $('cGo').onclick = async () => {
    const title = $('cT').value.trim(); if (!title) return toast('Give the challenge a title');
    const s = $('cS').value ? new Date($('cS').value) : new Date(), days = +$('cL').value;
    const row = { title, metric: $('cM').value, starts_at: s.toISOString(), ends_at: new Date(s.getTime() + days * 86400000).toISOString(), prize_usd: +$('cU').value || 0, prize: $('cP').value.trim() || ($('cU').value ? money($('cU').value) : null), description: $('cD').value.trim() || null, repeat_weekly: $('cW').checked && days === 7, only_new: !!($('cN') && $('cN').checked), created_by: S.me.id };
    const { error } = await sb.from('manager_challenges').insert(row);
    if (error) return err(error);
    const mg = Object.values(D.ppl).filter(p => p.role === 'manager');
    if (mg.length) await sb.from('notifications').insert(mg.map(m => ({ user_id: m.id, kind: 'tournament', title: '🏁 New challenge: ' + title, body: (METRICS[row.metric] || [''])[0] + (row.prize ? ' · Prize: ' + row.prize : ''), route: 'mrewards/challenges' })));
    conf(50); toast('Challenge started'); mrTab = 'challenges'; P.mrewards();
  };
  v.querySelectorAll('[data-cx]').forEach(b => b.onclick = async () => { const { error } = await sb.from('manager_challenges').update({ status: 'cancelled' }).eq('id', +b.dataset.cx); if (error) return err(error); toast('Stopped'); P.mrewards(); });
  $('rGo').onclick = async () => { const { error } = await sb.rpc('set_mgr_rules', { p: { grad_diamonds: +$('rD').value, grad_hours: +$('rH').value, grad_usd: +$('rU').value, grad_window_days: +$('rW').value } }); if (error) return err(error); toast('Rules saved'); };
  $('bGo').onclick = async () => {
    const amt = +$('bU').value, t = $('bT').value.trim(), mid = $('bM').value; if (!amt || !t) return toast('Add an amount and what it is for');
    const { error } = await sb.from('manager_rewards').insert({ manager_id: mid, kind: 'bonus', title: t, amount_usd: amt, status: 'approved', approved_at: new Date().toISOString(), uniq: 'bonus:' + mid + ':' + Date.now() });
    if (error) return err(error);
    await sb.from('notifications').insert({ user_id: mid, kind: 'reward', title: '🎁 ' + money(amt) + ' bonus', body: t, route: 'mrewards' });
    toast('Bonus added'); P.mrewards();
  };
  $('aGo').onclick = async () => {
    const hs = $('aH').value.split(/[\s,]+/).map(x => x.trim()).filter(Boolean); if (!hs.length) return toast('Add at least one username');
    const { data, error } = await sb.rpc('roster_add', { p_handles: hs, p_group: $('aG').value || null, p_new: $('aN').value === '1' });
    if (error) return err(error); toast(`${data} creator${data === 1 ? '' : 's'} added. Tracking starts within 2 minutes.`); P.mrewards();
  };
  const nq = $('nQ'); nq.oninput = () => { $('nList').innerHTML = newRows(D.roster, nq.value.trim().toLowerCase().replace(/^@/, '')); wireNew(D); };
  wireNew(D);
}
function wireNew(D) {
  $('view').querySelectorAll('[data-nw]').forEach(cb => cb.onchange = async () => {
    const h = cb.dataset.nw, val = cb.checked;
    const { error } = await sb.from('roster').update({ new_to_vizzion: val }).eq('handle', h);
    if (error) { cb.checked = !val; return err(error); }
    const r = D.roster.find(x => x.handle === h); if (r) r.new_to_vizzion = val;
    toast('@' + h + (val ? ' counts as new to Vizzion' : ' marked returning'));
  });
}

/* =====================================================================
   MANAGER HQ: rewards + challenge cards, admin tools
   ===================================================================== */
const hq0 = P.hq;
P.hq = async (...a) => {
  await hq0(...a);
  if (!S.route.startsWith('hq')) return;
  const qa = document.querySelector('#view .qa'); if (!qa) return;
  const meId = S.me.id, admin = isAdmin() && !S.viewAs;
  const [{ data: rw }, { data: ch }, { data: trk }, { data: ru }] = await Promise.all([
    admin ? sb.from('manager_rewards').select('amount_usd,status').in('status', ['pending', 'approved']) : sb.from('manager_rewards').select('amount_usd,status,created_at').eq('manager_id', meId),
    sb.from('manager_challenges').select('*').eq('status', 'live').order('ends_at').limit(1),
    sb.rpc('mgr_grad_tracker', admin ? {} : { p_uid: meId }), sb.rpc('mgr_rules')]);
  if (!document.querySelector('#view .qa')) return;
  const rules = ru || { grad_usd: 100 };
  const c = (ch || [])[0]; let board = [];
  if (c) { const { data } = await sb.rpc('manager_challenge_board', { p_id: c.id }); board = data || []; }
  const pend = (rw || []).filter(r => r.status === 'pending').reduce((x, r) => x + Number(r.amount_usd || 0), 0);
  const appr = (rw || []).filter(r => r.status === 'approved').reduce((x, r) => x + Number(r.amount_usd || 0), 0);
  const paidM = (rw || []).filter(r => r.status === 'paid').reduce((x, r) => x + Number(r.amount_usd || 0), 0);
  const close = (trk || []).filter(t => !t.graduated).sort((a, b) => b.diamonds - a.diamonds).slice(0, 2);
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    ${admin ? `<div class="row mb" style="gap:8px"><button class="btn sm" style="flex:1" id="hqViewAs">${I.eye || I.users} View as a manager</button><button class="btn sm" style="flex:1" data-gomr="mrewards/manage">${I.gear} Manager rewards</button></div>` : ''}
    <div class="card click" data-gomr="mrewards">
      <div class="chead"><div><h3>${admin ? 'Manager payouts' : 'Your rewards'}</h3><div class="lbl">${admin ? 'Bonuses waiting on you' : money(rules.grad_usd) + ' for every new creator who graduates'}</div></div>${ico('gift', 'gr')}</div>
      <div class="g3">${admin ? `<div class="mini"><b>${money(pend)}</b><span>to approve</span></div><div class="mini"><b>${money(appr)}</b><span>to pay</span></div><div class="mini"><b>${(trk || []).filter(t => !t.graduated).length}</b><span>working toward graduating</span></div>`
        : `<div class="mini"><b>${money(paidM)}</b><span>paid</span></div><div class="mini"><b>${money(pend + appr)}</b><span>on the way</span></div><div class="mini"><b>${(trk || []).filter(t => !t.graduated).length}</b><span>could graduate</span></div>`}</div>
      ${close.length ? `<div class="mt">${close.map(t => gradRow(t, rules)).join('')}</div>` : ''}
    </div>
    ${c ? chalCard(c, board, {}, false, 'data-gomr="mrewards/challenges"') : ''}`;
  qa.after(wrap);
  wrap.querySelectorAll('[data-gomr]').forEach(b => b.onclick = e => { e.stopPropagation(); go(b.dataset.gomr); });
  const va = $('hqViewAs'); if (va) va.onclick = pickManager;
};
})();

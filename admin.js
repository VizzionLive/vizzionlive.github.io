(() => {
const { sb, $, esc, fmt, short, hrs, ago, when, dateNice, monthKey, monthName, toast, avatar, err, I, S, isAdmin, people, sheet, go } = Vz;
const P = Vz.pages;
let tab = null;

P.admin = async (arg) => {
  if (arg) tab = arg;
  const admin = isAdmin();
  const tabs = admin ? [['pending','Approvals'],['members','Members'],['managers','Managers'],['proofs','Proofs'],['rewards','Rewards'],['history','Gift history'],['support','Support'],['tasks','Tasks'],['tourn','Tournaments'],['fest','LIVE Fest'],['trip','Trip'],['badges','Badges'],['roster','Backstage']]
                     : [['members','My creators'],['proofs','Proofs'],['rewards','Rewards'],['support','Support'],['tasks','Tasks'],['tourn','Tournaments']];
  if (!tab || !tabs.find(t => t[0] === tab)) tab = tabs[0][0];
  const [pend, proofs, reds, sup] = await Promise.all([
    admin ? sb.from('profiles').select('id', { count: 'exact', head: true }).eq('status', 'pending') : { count: 0 },
    sb.from('task_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    sb.from('redemptions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    sb.from('support_requests').select('id', { count: 'exact', head: true }).eq('status', 'open')]);
  const counts = { pending: pend.count, proofs: proofs.count, rewards: reds.count, support: sup.count };
  $('view').innerHTML = `<div class="seg">${tabs.map(([k, l]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${l}${counts[k] ? ` <span class="dot" style="position:static;display:inline-grid;margin-left:6px;box-shadow:none">${counts[k]}</span>` : ''}</button>`).join('')}</div><div id="adm" class="fade"><div class="empty">Loading…</div></div>`;
  $('view').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; P.admin(); });
  return ({ pending, members, proofs: proofsTab, rewards: rewardsTab, support: supportTab, tasks: tasksTab, tourn: tournTab, fest: festTab, roster, ...(Vz.adminTabs || {}) })[tab]();
};
const A = () => $('adm');

async function pending() {
  const { data, error } = await sb.from('pending_signups').select('*').order('created_at', { ascending: false });
  if (error) return A().innerHTML = `<div class="empty">${esc(error.message)}</div>`;
  A().innerHTML = `<div class="card tight">${(data || []).map(p => `<div class="li" style="grid-template-columns:auto minmax(0,1fr)">${avatar(p.tiktok_handle)}<div>
    <div class="t">@${esc(p.tiktok_handle)} ${p.role === 'manager' ? '<span class="chip blue">Manager' + (p.manager_group ? ' · ' + esc(p.manager_group) : '') + '</span>' : p.in_backstage ? '<span class="chip green">In Backstage</span>' : '<span class="chip red">Not in Backstage</span>'}</div>
    <div class="s">${esc(p.display_name || '')} · ${esc(p.email || '')}${p.phone ? ' · ' + esc(p.phone) : ''}${p.backstage_group ? ' · Group ' + esc(p.backstage_group) : ''}${p.referred_by ? ' · Ref ' + esc(p.referred_by) : ''} · ${ago(p.created_at)}</div>
    ${p.role !== 'manager' && !p.in_backstage ? '<div class="tiny muted mt">Not found in Backstage. Choose whether they join as a creator or a manager.</div>' : ''}
    <div class="row mt" style="gap:8px">${p.role === 'manager' ? `<button class="btn ok sm" data-a="approved" data-id="${p.id}">Approve as manager</button>` : p.in_backstage ? `<button class="btn ok sm" data-a="approved" data-id="${p.id}" data-g="${esc(p.backstage_group || '')}">Approve</button>` : `<button class="btn ok sm" data-cr="${p.id}" data-h="${esc(p.tiktok_handle)}">Approve as creator</button><button class="btn ok sm" data-a="approved" data-r="manager" data-id="${p.id}">Approve as manager</button>`}<button class="btn no sm" data-a="rejected" data-id="${p.id}">Reject</button></div></div></div>`).join('') || '<div class="empty">No one waiting for approval.</div>'}</div>`;
  A().querySelectorAll('[data-a]').forEach(b => b.onclick = async () => { b.disabled = true; const { error } = await sb.rpc('set_member', { p_id: b.dataset.id, p_status: b.dataset.a, p_role: b.dataset.a === 'approved' ? (b.dataset.r || null) : null, p_group: b.dataset.g || null }); error ? err(error) : toast(b.dataset.a === 'approved' ? 'Approved' : 'Rejected'); P.admin(); });
  A().querySelectorAll('[data-cr]').forEach(b => b.onclick = async () => {
    const [{ data: rg }, { data: sp }] = await Promise.all([sb.from('roster').select('group_name').not('group_name', 'is', null).limit(3000), sb.rpc('staff_profiles')]);
    const groups = [...new Set([...(rg || []).map(r => r.group_name), ...(sp || []).filter(x => (x.role === 'manager' || x.role === 'admin') && x.status === 'approved' && x.manager_group).map(x => x.manager_group)])].filter(Boolean).sort((a, z) => a.localeCompare(z));
    sheet(`<h3>Approve @${esc(b.dataset.h)} as a creator</h3><p class="lbl mt">They weren't found in Backstage, so they'll be added to the creator list in the group you pick. Their diamonds show up once Backstage has them under this username.</p><label class="fld mt"><span>Group</span><select id="crG">${groups.map(g => `<option ${g === 'Zachary Jaloudi' ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label><button class="btn ok block" id="crGo" type="button">Approve as creator</button>`, (el, close) => el.querySelector('#crGo').onclick = async () => {
      const g = el.querySelector('#crG').value, btn = el.querySelector('#crGo'); btn.disabled = true;
      const r1 = await sb.rpc('roster_add', { p_handles: [b.dataset.h], p_group: g, p_new: true });
      if (r1.error) { btn.disabled = false; return err(r1.error); }
      const { error } = await sb.rpc('set_member', { p_id: b.dataset.cr, p_status: 'approved', p_role: 'creator', p_group: g });
      if (error) { btn.disabled = false; return err(error); }
      close(); toast('Approved as a creator in ' + g); P.admin();
    });
  });
}

async function members() {
  const admin = isAdmin();
  const [{ data: ppl }, { data: st }, { data: bal }] = await Promise.all([
    sb.rpc('staff_profiles').then(r => ({ ...r, data: (r.data || []).filter(p => p.status !== 'pending' && p.role !== 'supporter') })),
    sb.from('stats_month').select('handle,diamonds,live_minutes,valid_days').eq('month', monthKey(0)),
    sb.from('points_balance').select('*')]);
  const s = Object.fromEntries((st || []).map(r => [r.handle, r])), b = Object.fromEntries((bal || []).map(r => [r.user_id, r.balance]));
  let list = ppl || []; if (!admin) list = list.filter(p => p.role === 'creator' && p.manager_group === S.me.manager_group);
  A().innerHTML = `<input class="inp mb" id="mq" placeholder="Search @username"><div class="card tight" id="ml"></div>`;
  const draw = () => { const q = $('mq').value.trim().replace(/^@/, '').toLowerCase();
    $('ml').innerHTML = list.filter(p => !q || p.tiktok_handle.includes(q)).map(p => { const x = s[p.tiktok_handle] || {}; return `<div class="li" style="grid-template-columns:auto minmax(0,1fr) auto">${avatar(p.tiktok_handle)}<div><div class="t">@${esc(p.tiktok_handle)} ${p.role !== 'creator' ? `<span class="chip blue">${esc(p.role)}</span>` : ''}${p.status === 'rejected' ? '<span class="chip red">No access</span>' : ''}</div>
      <div class="s">${short(x.diamonds)} 💎 · ${hrs(x.live_minutes)} · ${x.valid_days || 0}d · ${fmt(b[p.id] || 0)} pts${p.manager_group ? ' · ' + esc(p.manager_group) : ''}</div></div><button class="btn sm" data-m="${p.id}">Manage</button></div>`; }).join('') || '<div class="empty">No one here yet.</div>';
    $('ml').querySelectorAll('[data-m]').forEach(btn => btn.onclick = () => manage(list.find(p => p.id === btn.dataset.m))); };
  $('mq').oninput = draw; draw();
}
function manage(p) {
  const admin = isAdmin();
  sheet(`<div class="row mb">${avatar(p.tiktok_handle, 48)}<div><h3>@${esc(p.tiktok_handle)}</h3><div class="lbl">${esc(p.display_name || '')} · ${esc(p.email || '')}</div></div></div>
    <div class="card"><h3 class="mb">Give or take points</h3><div class="g2"><input class="inp" id="mp" type="number" placeholder="e.g. 500 or -500"><input class="inp" id="mr" placeholder="Reason"></div><button class="btn gold block mt" id="mpGo">Apply</button></div>
    ${admin ? `<div class="card"><h3 class="mb">Role & group</h3><div class="g2"><select class="inp" id="mRole">${['creator','manager','admin'].map(r => `<option ${r === p.role ? 'selected' : ''}>${r}</option>`).join('')}</select><input class="inp" id="mGroup" value="${esc(p.manager_group || '')}" placeholder="Backstage group"></div><button class="btn block mt" id="mSave">Save</button>
      <button class="btn ${p.status === 'rejected' ? 'ok' : 'no'} block mt" id="mAcc">${p.status === 'rejected' ? 'Give access back' : 'Remove access'}</button></div>` : ''}
    <button class="btn block" id="mDm">${I.chat} Message</button>`, (el, close) => {
    el.querySelector('#mpGo').onclick = async () => { const n = parseInt(el.querySelector('#mp').value, 10); const r = el.querySelector('#mr').value.trim(); if (!n || !r) return toast('Add an amount and a reason'); const { error } = await sb.rpc('award_points', { p_user: p.id, p_amount: n, p_reason: r }); error ? err(error) : (toast('Points updated'), close(), members()); };
    el.querySelector('#mDm').onclick = () => { close(); go('chat/' + Vz.dmChannel(p.id)); };
    if (admin) {
      el.querySelector('#mSave').onclick = async () => { const { error } = await sb.rpc('set_member', { p_id: p.id, p_status: null, p_role: el.querySelector('#mRole').value, p_group: el.querySelector('#mGroup').value.trim() || null }); error ? err(error) : (toast('Saved'), close(), members()); };
      el.querySelector('#mAcc').onclick = async () => { const { error } = await sb.rpc('set_member', { p_id: p.id, p_status: p.status === 'rejected' ? 'approved' : 'rejected', p_role: null, p_group: null }); error ? err(error) : (toast('Updated'), close(), members()); };
    }
  });
}

async function proofsTab() {
  const ppl = await people(true);
  const [{ data: subs }, { data: tasks }] = await Promise.all([sb.from('task_submissions').select('*').order('created_at', { ascending: false }).limit(100), sb.from('tasks').select('id,title,points')]);
  const T = Object.fromEntries((tasks || []).map(t => [t.id, t]));
  const list = subs || [];
  const pendingL = list.filter(s => s.status === 'pending'), rest = list.filter(s => s.status !== 'pending').slice(0, 30);
  const row = s => { let pr = {}; try { pr = JSON.parse(s.proof); } catch (e) { pr = { note: s.proof }; }
    return `<div class="li" style="grid-template-columns:auto minmax(0,1fr)">${avatar(ppl[s.user_id]?.tiktok_handle)}<div><div class="t">@${esc(ppl[s.user_id]?.tiktok_handle || '?')} · ${esc(T[s.task_id]?.title || 'Task')}</div><div class="s">${fmt(T[s.task_id]?.points)} pts · ${ago(s.created_at)}${pr.note ? ' · ' + esc(pr.note) : ''}</div>
      <div class="row wrap mt" style="gap:8px">${pr.path ? `<button class="btn sm" data-view="${esc(pr.path)}">View screenshot</button>` : ''}${s.status === 'pending' ? `<button class="btn ok sm" data-rv="approved" data-id="${s.id}">Approve</button><button class="btn no sm" data-rv="rejected" data-id="${s.id}">Reject</button>` : `<span class="chip ${s.status === 'approved' ? 'green' : 'red'}">${s.status}</span>`}</div></div></div>`; };
  A().innerHTML = `<div class="card tight">${pendingL.map(row).join('') || '<div class="empty">No proofs waiting.</div>'}</div>${rest.length ? `<h3 class="mb mt">Recent</h3><div class="card tight">${rest.map(row).join('')}</div>` : ''}`;
  A().querySelectorAll('[data-rv]').forEach(b => b.onclick = async () => { b.disabled = true; const { error } = await sb.rpc('review_submission', { p_id: +b.dataset.id, p_status: b.dataset.rv }); error ? err(error) : toast(b.dataset.rv === 'approved' ? 'Approved — points paid' : 'Rejected'); P.admin(); });
  A().querySelectorAll('[data-view]').forEach(b => b.onclick = async () => { const { data, error } = await sb.storage.from('proofs').createSignedUrl(b.dataset.view, 300); if (error) return err(error); sheet(`<img src="${esc(data.signedUrl)}" alt="Proof" style="width:100%;border-radius:12px"><button class="btn block mt" data-close>Close</button>`); });
}

async function rewardsTab() {
  const ppl = await people(true);
  const [{ data: reds }, { data: rw }] = await Promise.all([sb.from('redemptions').select('*').order('created_at', { ascending: false }).limit(100), sb.from('rewards').select('*').order('cost')]);
  const pendingL = (reds || []).filter(r => r.status === 'pending');
  A().innerHTML = `<h3 class="mb">To send</h3><div class="card tight">${pendingL.map(r => `<div class="li" style="grid-template-columns:auto minmax(0,1fr)">${avatar(ppl[r.user_id]?.tiktok_handle)}<div><div class="t">@${esc(ppl[r.user_id]?.tiktok_handle || '?')} · ${esc(r.reward_name)}</div><div class="s">${fmt(r.cost)} pts · ${ago(r.created_at)}</div>
    <div class="row mt" style="gap:8px"><button class="btn ok sm" data-h="sent" data-id="${r.id}">Mark sent</button><button class="btn no sm" data-h="cancelled" data-id="${r.id}">Cancel & refund</button></div></div></div>`).join('') || '<div class="empty">Nothing to send.</div>'}</div>
    ${isAdmin() ? `<div class="chead mt"><h3>Rewards store</h3><button class="btn sm" id="rwNew">${I.plus} Add reward</button></div><div class="card tight">${(rw || []).map(r => `<div class="li" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(r.name)} ${r.active ? '' : '<span class="chip">Hidden</span>'}</div><div class="s">${fmt(r.cost)} pts${r.min_tier > 1 ? ' · tier ' + r.min_tier + '+' : ''}</div></div><button class="btn sm" data-ed="${r.id}">Edit</button></div>`).join('')}</div>` : ''}`;
  A().querySelectorAll('[data-h]').forEach(b => b.onclick = async () => { b.disabled = true; const { error } = await sb.rpc('handle_redemption', { p_id: +b.dataset.id, p_status: b.dataset.h, p_note: null }); error ? err(error) : toast('Updated'); P.admin(); });
  const edit = r => sheet(`<h3>${r ? 'Edit reward' : 'New reward'}</h3><label class="fld mt"><span>Name</span><input id="rn" value="${esc(r?.name || '')}"></label><div class="g2"><label class="fld"><span>Cost (points)</span><input id="rc" type="number" value="${r?.cost || ''}"></label><label class="fld"><span>Min tier (1–5)</span><input id="rt" type="number" min="1" max="5" value="${r?.min_tier || 1}"></label></div><label class="fld"><span>Description</span><input id="rd" value="${esc(r?.description || '')}"></label><label class="row mb"><input type="checkbox" id="ra" ${r?.active !== false ? 'checked' : ''}> <span>Show in store</span></label><button class="btn primary block" id="rs">Save</button>`, (el, close) => el.querySelector('#rs').onclick = async () => {
    const row = { name: el.querySelector('#rn').value.trim(), cost: +el.querySelector('#rc').value, min_tier: +el.querySelector('#rt').value || 1, description: el.querySelector('#rd').value.trim(), active: el.querySelector('#ra').checked };
    if (!row.name || !row.cost) return toast('Add a name and cost');
    const { error } = r ? await sb.from('rewards').update(row).eq('id', r.id) : await sb.from('rewards').insert({ ...row, sort: row.cost }); error ? err(error) : (toast('Saved'), close(), rewardsTab()); });
  const n = $('rwNew'); if (n) n.onclick = () => edit(null);
  A().querySelectorAll('[data-ed]').forEach(b => b.onclick = () => edit((rw || []).find(r => r.id === +b.dataset.ed)));
}

async function supportTab() {
  const ppl = await people(true);
  const { data } = await sb.from('support_requests').select('*').order('created_at', { ascending: false }).limit(100);
  const list = data || [];
  A().innerHTML = `<div class="card tight">${list.map(r => `<div class="li" style="grid-template-columns:auto minmax(0,1fr)">${avatar(ppl[r.user_id]?.tiktok_handle)}<div><div class="t">@${esc(ppl[r.user_id]?.tiktok_handle || '?')} · ${esc(r.kind)} <span class="chip ${r.status === 'open' ? 'gold' : r.status === 'answered' ? 'green' : ''}">${r.status}</span></div><div class="s" style="white-space:pre-wrap">${esc(r.body)}</div>${r.reply ? `<div class="small mt" style="color:var(--sky);white-space:pre-wrap">You: ${esc(r.reply)}</div>` : ''}
    <div class="row mt" style="gap:8px"><button class="btn sm" data-rep="${r.id}">Reply</button><button class="btn ghost sm" data-dm="${r.user_id}">${I.chat} Message</button>${r.status !== 'closed' ? `<button class="btn ghost sm" data-close2="${r.id}">Close</button>` : ''}</div></div></div>`).join('') || '<div class="empty">No requests.</div>'}</div>`;
  A().querySelectorAll('[data-rep]').forEach(b => b.onclick = () => sheet(`<h3>Reply</h3><textarea class="inp ta mt" id="rp"></textarea><button class="btn primary block mt" id="rpGo">Send reply</button>`, (el, close) => el.querySelector('#rpGo').onclick = async () => { const reply = el.querySelector('#rp').value.trim(); if (!reply) return; const { error } = await sb.from('support_requests').update({ reply, status: 'answered', replied_by: S.me.id, updated_at: new Date().toISOString() }).eq('id', +b.dataset.rep); error ? err(error) : (toast('Replied'), close(), supportTab()); }));
  A().querySelectorAll('[data-close2]').forEach(b => b.onclick = async () => { await sb.from('support_requests').update({ status: 'closed', updated_at: new Date().toISOString() }).eq('id', +b.dataset.close2); supportTab(); });
  A().querySelectorAll('[data-dm]').forEach(b => b.onclick = () => go('chat/' + Vz.dmChannel(b.dataset.dm)));
}

async function tasksTab() {
  const { data } = await sb.from('tasks').select('*').order('sort');
  A().innerHTML = `<div class="chead"><h3>Tasks</h3><button class="btn sm" id="tNew">${I.plus} New task</button></div><div class="card tight">${(data || []).map(t => `<div class="li" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(t.title)} ${t.active ? '' : '<span class="chip">Hidden</span>'} ${t.category === 'livefest' ? '<span class="chip violet">LIVE Fest</span>' : ''}</div><div class="s">${fmt(t.points)} pts · ${esc(t.description || '')}</div></div><button class="btn sm" data-te="${t.id}">Edit</button></div>`).join('') || '<div class="empty">No tasks yet.</div>'}</div>
    ${isAdmin() ? `<div class="card mt"><h3 class="mb">Pay monthly points</h3><p class="lbl" style="margin:0 0 10px">Pays consistency (90h + 22 days) and the top 25 for a finished month. Safe to press twice — nobody gets paid twice.</p><div class="row"><select class="inp" id="cm"><option value="${monthKey(-1)}">${monthName(monthKey(-1))}</option><option value="${monthKey(0)}">${monthName(monthKey(0))} (so far)</option></select><button class="btn gold" id="cmGo">Pay out</button></div></div>` : ''}`;
  const edit = t => sheet(`<h3>${t ? 'Edit task' : 'New task'}</h3><label class="fld mt"><span>Title</span><input id="tt" value="${esc(t?.title || '')}"></label><label class="fld"><span>What counts as proof</span><input id="td" value="${esc(t?.description || '')}"></label><div class="g2"><label class="fld"><span>Points</span><input id="tp" type="number" value="${t?.points ?? 100}"></label><label class="fld"><span>Section</span><select id="tc"><option value="general" ${t?.category !== 'livefest' ? 'selected' : ''}>Tasks</option><option value="livefest" ${t?.category === 'livefest' ? 'selected' : ''}>LIVE Fest</option></select></label></div><label class="row mb"><input type="checkbox" id="ta" ${t?.active !== false ? 'checked' : ''}> <span>Show to creators</span></label><button class="btn primary block" id="ts">Save</button>`, (el, close) => el.querySelector('#ts').onclick = async () => {
    const row = { title: el.querySelector('#tt').value.trim(), description: el.querySelector('#td').value.trim(), points: +el.querySelector('#tp').value || 0, category: el.querySelector('#tc').value, active: el.querySelector('#ta').checked };
    if (!row.title) return toast('Add a title');
    const { error } = t ? await sb.from('tasks').update(row).eq('id', t.id) : await sb.from('tasks').insert({ ...row, sort: 100 }); error ? err(error) : (toast('Saved'), close(), tasksTab()); });
  $('tNew').onclick = () => edit(null);
  A().querySelectorAll('[data-te]').forEach(b => b.onclick = () => edit((data || []).find(t => t.id === +b.dataset.te)));
  const cm = $('cmGo'); if (cm) cm.onclick = async () => { cm.disabled = true; const { data: n, error } = await sb.rpc('close_month', { p_month: $('cm').value }); cm.disabled = false; error ? err(error) : toast(`Paid ${n} reward${n === 1 ? '' : 's'}`); };
}

async function tournTab() {
  const { data } = await sb.from('tournaments').select('*').order('starts_on', { ascending: false });
  A().innerHTML = `<div class="chead"><h3>Tournaments</h3><button class="btn sm" id="tnNew">${I.plus} New tournament</button></div><div class="card tight">${(data || []).map(t => `<div class="li" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(t.name)} <span class="chip ${t.status === 'open' ? 'blue' : ''}">${t.status}</span></div><div class="s">${dateNice(t.starts_on)} – ${dateNice(t.ends_on)} · ${t.metric}${t.prize ? ' · ' + esc(t.prize) : ''}</div></div><div class="row" style="gap:6px"><button class="btn sm" data-tv="${t.id}">View</button><button class="btn sm" data-tne="${t.id}">Edit</button></div></div>`).join('') || '<div class="empty">No tournaments yet.</div>'}</div>`;
  const edit = t => sheet(`<h3>${t ? 'Edit tournament' : 'New tournament'}</h3><label class="fld mt"><span>Name</span><input id="nn" value="${esc(t?.name || '')}"></label><div class="g2"><label class="fld"><span>Starts</span><input id="ns" type="date" value="${t?.starts_on || Vz.today()}"></label><label class="fld"><span>Ends</span><input id="ne" type="date" value="${t?.ends_on || Vz.today()}"></label></div><div class="g2"><label class="fld"><span>Ranked by</span><select id="nm"><option value="diamonds" ${t?.metric !== 'hours' ? 'selected' : ''}>Diamonds</option><option value="hours" ${t?.metric === 'hours' ? 'selected' : ''}>LIVE hours</option></select></label><label class="fld"><span>Status</span><select id="nst"><option ${t?.status !== 'closed' ? 'selected' : ''}>open</option><option ${t?.status === 'closed' ? 'selected' : ''}>closed</option></select></label></div><label class="fld"><span>Prize</span><input id="np" value="${esc(t?.prize || '')}" placeholder="e.g. 1st: 90K coin gift"></label><label class="fld"><span>Details</span><textarea id="nd">${esc(t?.description || '')}</textarea></label><button class="btn primary block" id="nGo">Save</button>`, (el, close) => el.querySelector('#nGo').onclick = async () => {
    const row = { name: el.querySelector('#nn').value.trim(), starts_on: el.querySelector('#ns').value, ends_on: el.querySelector('#ne').value, metric: el.querySelector('#nm').value, status: el.querySelector('#nst').value, prize: el.querySelector('#np').value.trim() || null, description: el.querySelector('#nd').value.trim() || null };
    if (!row.name) return toast('Add a name');
    const { error } = t ? await sb.from('tournaments').update(row).eq('id', t.id) : await sb.from('tournaments').insert(row); error ? err(error) : (toast('Saved'), close(), tournTab()); });
  $('tnNew').onclick = () => edit(null);
  A().querySelectorAll('[data-tne]').forEach(b => b.onclick = () => edit((data || []).find(t => t.id === +b.dataset.tne)));
  A().querySelectorAll('[data-tv]').forEach(b => b.onclick = () => go('tournaments/' + b.dataset.tv));
}

async function festTab() {
  const { data } = await sb.from('content').select('data').eq('slug', 'livefest').maybeSingle(); const f = data?.data || { rounds: [], tips: [] };
  A().innerHTML = `<div class="card"><h3 class="mb">LIVE Fest page</h3>
    <label class="fld"><span>Title</span><input id="fT" value="${esc(f.title || '')}"></label>
    <label class="fld"><span>Subtitle</span><input id="fS" value="${esc(f.subtitle || '')}"></label>
    <label class="fld"><span>Where to find it in TikTok</span><input id="fW" value="${esc(f.where || '')}"></label>
    <h3 class="mb mt">Rounds</h3><div id="fR">${(f.rounds || []).map((r, i) => roundRow(r, i)).join('')}</div><button class="btn sm" id="fAdd">${I.plus} Add round</button>
    <label class="fld mt"><span>Tips (one per line)</span><textarea id="fTips">${esc((f.tips || []).join('\n'))}</textarea></label>
    <button class="btn primary block" id="fSave">Save LIVE Fest page</button></div>`;
  $('fAdd').onclick = () => $('fR').insertAdjacentHTML('beforeend', roundRow({ name: '', start: Vz.today(), end: Vz.today(), points: 0 }, Date.now()));
  $('fSave').onclick = async () => {
    const rounds = [...A().querySelectorAll('.frow')].map(r => ({ name: r.querySelector('[data-n]').value.trim(), start: r.querySelector('[data-s]').value, end: r.querySelector('[data-e]').value, points: +r.querySelector('[data-p]').value || 0 })).filter(r => r.name);
    const nd = { ...f, title: $('fT').value.trim(), subtitle: $('fS').value.trim(), where: $('fW').value.trim(), rounds, tips: $('fTips').value.split('\n').map(s => s.trim()).filter(Boolean) };
    const { error } = await sb.from('content').upsert({ slug: 'livefest', data: nd, updated_at: new Date().toISOString() }); error ? err(error) : toast('LIVE Fest page saved');
  };
}
const roundRow = r => `<div class="frow card" style="padding:10px"><div class="g2"><input class="inp" data-n value="${esc(r.name)}" placeholder="Round name"><input class="inp" data-p type="number" value="${r.points || 0}" placeholder="Points"></div><div class="g2 mt"><input class="inp" data-s type="date" value="${esc(r.start)}"><input class="inp" data-e type="date" value="${esc(r.end)}"></div></div>`;

async function roster() {
  const [{ data: r }, { data: ppl }] = await Promise.all([sb.from('roster').select('*').eq('in_backstage', true).order('handle'), sb.from('profiles').select('tiktok_handle,status')]);
  const j = Object.fromEntries((ppl || []).map(p => [p.tiktok_handle, p.status])); const on = (r || []).filter(x => j[x.handle] === 'approved').length;
  A().innerHTML = `<div class="g3 mb"><div class="tile"><div class="lbl">In Backstage</div><div class="v">${(r || []).length}</div></div><div class="tile"><div class="lbl">On the app</div><div class="v">${on}</div></div><div class="tile"><div class="lbl">Not joined</div><div class="v">${(r || []).length - on}</div></div></div>
    <div class="card tight">${(r || []).map(x => `<div class="li">${avatar(x.handle, 32)}<div><div class="t">@${esc(x.handle)}</div><div class="s">${esc(x.group_name || 'No group')}</div></div>${j[x.handle] === 'approved' ? '<span class="chip green">On app</span>' : j[x.handle] === 'pending' ? '<span class="chip gold">Pending</span>' : '<span class="chip">Not joined</span>'}</div>`).join('')}</div>`;
}
})();

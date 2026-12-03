(() => {
const { sb, $, esc, fmt, short, ago, when, toast, avatar, err, I, S, isStaff, isAdmin, dmChannel, people, refreshUnread, sheet, go } = Vz;
const P = Vz.pages;

const chanName = (ch, ppl) => {
  if (ch === 'global') return { name: 'Global chat', sub: 'Everyone at Vizzion', icon: `<span class="av" style="background:#3D7BFF">${I.users.replace('<svg','<svg style="width:18px;height:18px"')}</span>` };
  if (ch === 'announce') return { name: 'Announcements', sub: 'From the Vizzion team', icon: `<span class="av" style="background:#8B5CF6">${I.mega.replace('<svg','<svg style="width:18px;height:18px"')}</span>` };
  const ids = ch.slice(3).split(':'); const other = ppl[ids.find(i => i !== S.me.id)] || ppl[ids[0]];
  return { name: other ? (other.display_name || '@' + other.tiktok_handle) : 'Direct message', sub: other ? '@' + other.tiktok_handle + (other.role !== 'creator' ? ' · ' + other.role : '') : '', icon: avatar(other?.tiktok_handle || '?') };
};

P.messages = async () => {
  const [ppl] = await Promise.all([people(true), refreshUnread()]);
  const list = (S.channels || []).slice().sort((a, b) => (a.channel === 'announce' ? -2 : a.channel === 'global' ? -1 : 0) - (b.channel === 'announce' ? -2 : b.channel === 'global' ? -1 : 0) || String(b.last_at || '').localeCompare(String(a.last_at || '')));
  const directs = list.filter(c => c.channel.startsWith('dm:')), groups = list.filter(c => !c.channel.startsWith('dm:'));
  const row = c => { const n = chanName(c.channel, ppl); return `<div class="li" data-ch="${esc(c.channel)}">${n.icon}<div><div class="t">${esc(n.name)}</div><div class="s">${c.last_body ? esc(c.last_body.slice(0, 70)) : esc(n.sub)}</div></div><div style="text-align:right"><div class="lbl">${c.last_at ? ago(c.last_at) : ''}</div>${c.unread ? `<span class="badge" style="position:static;display:inline-grid;margin-top:4px">${c.unread}</span>` : ''}</div></div>`; };
  $('view').innerHTML = `<div class="fade">
    <div class="row between mb"><div class="seg" style="margin:0"><button class="on">All</button></div><button class="btn primary sm" id="newDm">${I.plus} New message</button></div>
    <div class="card tight chatlist">${groups.map(row).join('')}</div>
    <h3 class="mb mt">Direct</h3>
    <div class="card tight chatlist">${directs.map(row).join('') || '<div class="empty">No direct messages yet. Message your manager anytime.</div>'}</div>
  </div>`;
  $('view').querySelectorAll('[data-ch]').forEach(el => el.onclick = () => go('chat/' + el.dataset.ch));
  $('newDm').onclick = () => {
    const opts = Object.values(ppl).filter(p => p.id !== S.me.id && (isStaff() || p.role !== 'creator' || (p.manager_group && p.manager_group === S.me.manager_group)));
    const staffFirst = opts.sort((a, b) => (a.role === 'creator') - (b.role === 'creator') || a.tiktok_handle.localeCompare(b.tiktok_handle));
    sheet(`<h3>New message</h3><input class="inp mt mb" id="dmq" placeholder="Search @username"><div id="dml"></div>`, (el, close) => {
      const draw = () => { const q = el.querySelector('#dmq').value.trim().replace(/^@/, '').toLowerCase();
        el.querySelector('#dml').innerHTML = staffFirst.filter(p => !q || p.tiktok_handle.includes(q) || (p.display_name || '').toLowerCase().includes(q)).slice(0, 60).map(p => `<div class="li" data-p="${p.id}" style="cursor:pointer">${avatar(p.tiktok_handle)}<div><div class="t">${esc(p.display_name || '@' + p.tiktok_handle)}</div><div class="s">@${esc(p.tiktok_handle)} · ${esc(p.role)}</div></div><span></span></div>`).join('') || '<div class="empty">No one found.</div>';
        el.querySelectorAll('[data-p]').forEach(r => r.onclick = () => { close(); go('chat/' + dmChannel(r.dataset.p)); }); };
      el.querySelector('#dmq').oninput = draw; draw();
    });
  };
};

P.chat = async (ch) => {
  if (!ch) return go('messages');
  const ppl = await people();
  const n = chanName(ch, ppl);
  $('ptitle').textContent = n.name;
  const canPost = ch !== 'announce' || isStaff();
  $('view').innerHTML = `<div class="chat fade"><div class="msgs" id="msgs"><div class="empty">Loading…</div></div>
    ${canPost ? `<form class="composer" id="cmp"><textarea id="ctext" rows="1" placeholder="${ch === 'announce' ? 'Post an announcement…' : 'Message'}" maxlength="2000"></textarea><button class="btn primary" style="min-width:52px" aria-label="Send">${I.send}</button></form>` : '<div class="lbl" style="text-align:center;padding:10px">Only the Vizzion team posts here.</div>'}</div>`;
  const box = $('msgs'); const seen = new Set();
  const render = m => {
    if (seen.has(m.id)) return; seen.add(m.id);
    const mine = m.sender_id === S.me.id, who = ppl[m.sender_id];
    const d = document.createElement('div');
    d.className = 'msg' + (mine ? ' mine' : '') + (ch === 'announce' ? ' ann' : '');
    d.innerHTML = `${!mine && ch !== 'announce' && !ch.startsWith('dm:') ? `<div class="who">@${esc(who?.tiktok_handle || 'member')}</div>` : ''}${ch === 'announce' ? `<div class="who">${esc(who?.display_name || 'Vizzion team')}</div>` : ''}${esc(m.body)}<div class="when">${when(m.created_at)}</div>`;
    box.appendChild(d);
  };
  const { data } = await sb.from('messages').select('*').eq('channel', ch).order('created_at', { ascending: false }).limit(150);
  box.innerHTML = ''; (data || []).reverse().forEach(render);
  if (!(data || []).length) box.innerHTML = `<div class="empty">${ch === 'announce' ? 'No announcements yet.' : 'Say hi 👋'}</div>`;
  box.scrollTop = box.scrollHeight;
  sb.rpc('mark_read', { p_channel: ch }).then(() => refreshUnread());
  S.onMessage = m => { if (m.channel !== ch) return false; if (box.querySelector('.empty')) box.innerHTML = ''; render(m); box.scrollTop = box.scrollHeight; sb.rpc('mark_read', { p_channel: ch }); return true; };
  const f = $('cmp');
  if (f) {
    const ta = $('ctext');
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 700) { e.preventDefault(); f.requestSubmit(); } });
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; });
    f.onsubmit = async e => {
      e.preventDefault(); const body = ta.value.trim(); if (!body) return;
      ta.value = ''; ta.style.height = 'auto';
      const { data: id, error } = await sb.rpc('send_message', { p_channel: ch, p_body: body });
      if (error) { ta.value = body; return err(error); }
      if (box.querySelector('.empty')) box.innerHTML = '';
      render({ id, sender_id: S.me.id, body, created_at: new Date().toISOString(), channel: ch }); box.scrollTop = box.scrollHeight;
    };
  }
};

let bTab = 'open', bTier = 'All';
P.battles = async () => {
  const ppl = await people();
  const [{ data: bs }, { data: reqs }] = await Promise.all([sb.from('battles').select('*').order('created_at', { ascending: false }).limit(200), sb.from('battle_requests').select('*')]);
  const all = bs || []; const rq = reqs || [];
  const mineAll = all.filter(b => b.host_id === S.me.id || b.opponent_id === S.me.id);
  const done = mineAll.filter(b => b.status === 'done'); const wins = done.filter(b => b.winner_id === S.me.id).length;
  let streak = 0; for (const b of done) { if (b.winner_id === S.me.id) streak++; else break; }
  const won = done.filter(b => b.winner_id === S.me.id).reduce((a, b) => a + b.wager, 0) - done.filter(b => b.winner_id && b.winner_id !== S.me.id).reduce((a, b) => a + b.wager, 0);
  const H = id => ppl[id]?.tiktok_handle || 'creator';
  let list = bTab === 'open' ? all.filter(b => b.status === 'open') : bTab === 'mine' ? mineAll.filter(b => b.status !== 'done' && b.status !== 'cancelled') : done;
  if (bTab === 'open' && bTier !== 'All') list = list.filter(b => b.tier === bTier);
  const card = b => { const myReq = rq.find(r => r.battle_id === b.id && r.user_id === S.me.id); const reqCount = rq.filter(r => r.battle_id === b.id && r.status === 'pending').length; const host = b.host_id === S.me.id;
    return `<div class="card"><div class="row between"><div class="row">${avatar(H(b.host_id))}<div><div class="t" style="font-weight:700">@${esc(H(b.host_id))}${b.opponent_id ? ' <span class="muted">vs</span> @' + esc(H(b.opponent_id)) : ''}</div><div class="lbl">${b.scheduled_at ? when(b.scheduled_at) : 'Time TBC'}</div></div></div>${b.tier ? `<span class="tier ${esc(b.tier)}">${esc(b.tier)}</span>` : ''}</div>
      <div class="row wrap mt" style="gap:6px"><span class="chip">${esc(b.format)}</span><span class="chip">${esc(b.style || 'Friendly')}</span>${b.wager ? `<span class="chip gold">${fmt(b.wager)} pt wager</span>` : ''}${b.status === 'done' ? `<span class="chip ${b.winner_id === S.me.id ? 'green' : 'red'}">${b.winner_id === S.me.id ? 'Won' : 'Lost'}</span>` : b.status === 'matched' ? '<span class="chip blue">Matched</span>' : ''}</div>
      ${b.rules ? `<div class="small mt muted">${esc(b.rules)}</div>` : ''}
      <div class="row wrap mt" style="gap:8px">
        ${b.status === 'open' && !host ? (myReq ? `<button class="btn sm" data-unreq="${b.id}">Requested · cancel</button>` : `<button class="btn primary sm" data-req="${b.id}">Request to join</button>`) : ''}
        ${b.status === 'open' && host ? `<button class="btn sm" data-reqs="${b.id}">${reqCount} request${reqCount === 1 ? '' : 's'}</button><button class="btn ghost sm" data-cancel="${b.id}">Cancel</button>` : ''}
        ${b.status === 'matched' ? `<button class="btn sm" data-msg="${host ? b.opponent_id : b.host_id}">${I.chat} Message opponent</button>${isStaff() ? `<button class="btn sm" data-settle="${b.id}">Record result</button>` : ''}` : ''}
      </div></div>`; };
  $('view').innerHTML = `<div class="fade">
    <div class="g3 mb"><div class="tile"><div class="lbl">Record</div><div class="v">${wins}–${done.length - wins}</div></div><div class="tile"><div class="lbl">Win streak</div><div class="v">${streak}</div></div><div class="tile"><div class="lbl">Points won</div><div class="v" style="color:${won >= 0 ? 'var(--green)' : 'var(--red)'}">${won >= 0 ? '+' : ''}${fmt(won)}</div></div></div>
    <div class="row between wrap"><div class="seg">${[['open','Open'],['mine','Mine'],['history','History']].map(([k, l]) => `<button data-bt="${k}" class="${k === bTab ? 'on' : ''}">${l}</button>`).join('')}</div><button class="btn primary sm" id="newB" style="margin-bottom:14px">${I.plus} New battle</button></div>
    ${bTab === 'open' ? `<div class="seg">${['All', ...S.tiers.map(t => t.name)].map(t => `<button data-tf="${t}" class="${t === bTier ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}
    ${list.map(card).join('') || `<div class="card"><div class="empty">${bTab === 'open' ? 'No open battles. Post one and creators can request to join.' : 'Nothing here yet.'}</div></div>`}
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { bTab = b.dataset.bt; P.battles(); });
  v.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { bTier = b.dataset.tf; P.battles(); });
  v.querySelectorAll('[data-req]').forEach(b => b.onclick = async () => { const { error } = await sb.from('battle_requests').insert({ battle_id: +b.dataset.req, user_id: S.me.id }); error ? err(error) : (toast('Request sent'), P.battles()); });
  v.querySelectorAll('[data-unreq]').forEach(b => b.onclick = async () => { await sb.from('battle_requests').delete().eq('battle_id', +b.dataset.unreq).eq('user_id', S.me.id); P.battles(); });
  v.querySelectorAll('[data-cancel]').forEach(b => b.onclick = async () => { const { error } = await sb.from('battles').update({ status: 'cancelled' }).eq('id', +b.dataset.cancel); error ? err(error) : P.battles(); });
  v.querySelectorAll('[data-msg]').forEach(b => b.onclick = () => go('chat/' + dmChannel(b.dataset.msg)));
  v.querySelectorAll('[data-reqs]').forEach(b => b.onclick = () => { const id = +b.dataset.reqs; const rs = rq.filter(r => r.battle_id === id && r.status === 'pending');
    sheet(`<h3>Requests</h3>${rs.map(r => `<div class="li">${avatar(H(r.user_id))}<div class="t">@${esc(H(r.user_id))}</div><button class="btn ok sm" data-acc="${r.user_id}">Accept</button></div>`).join('') || '<div class="empty">No requests yet.</div>'}`, (el, close) => el.querySelectorAll('[data-acc]').forEach(x => x.onclick = async () => { const { error } = await sb.rpc('accept_battle', { p_id: id, p_user: x.dataset.acc }); if (error) return err(error); toast('Matched'); close(); P.battles(); })); });
  v.querySelectorAll('[data-settle]').forEach(b => b.onclick = () => { const bt = all.find(x => x.id === +b.dataset.settle);
    sheet(`<h3>Who won?</h3><div class="g2 mt"><button class="btn" data-w="${bt.host_id}">@${esc(H(bt.host_id))}</button><button class="btn" data-w="${bt.opponent_id}">@${esc(H(bt.opponent_id))}</button></div>`, (el, close) => el.querySelectorAll('[data-w]').forEach(x => x.onclick = async () => { const { error } = await sb.rpc('settle_battle', { p_id: bt.id, p_winner: x.dataset.w }); if (error) return err(error); toast('Result saved'); close(); P.battles(); })); });
  $('newB').onclick = () => sheet(`<h3>New battle</h3>
    <label class="fld mt"><span>Tier</span><select id="nbT"><option value="">Any</option>${S.tiers.map(t => `<option>${t.name}</option>`).join('')}</select></label>
    <div class="g2"><label class="fld"><span>Format</span><select id="nbF"><option>1v1</option><option>First to 3</option><option>First to 5</option><option>2v2</option></select></label>
    <label class="fld"><span>Style</span><select id="nbS"><option>Friendly</option><option>Competitive</option><option>No talking</option></select></label></div>
    <label class="fld"><span>When (optional)</span><input id="nbW" type="datetime-local"></label>
    <label class="fld"><span>Points wager (optional)</span><input id="nbP" type="number" min="0" step="100" value="0"></label>
    <label class="fld"><span>Notes</span><input id="nbN" placeholder="Rules, punishments, anything else"></label>
    <button class="btn primary block" id="nbGo">Post battle</button>`, (el, close) => el.querySelector('#nbGo').onclick = async () => {
      const w = el.querySelector('#nbW').value; const wager = Math.max(0, parseInt(el.querySelector('#nbP').value || '0', 10));
      if (wager > S.balance) return toast("You don't have that many points");
      const { error } = await sb.from('battles').insert({ host_id: S.me.id, tier: el.querySelector('#nbT').value || null, format: el.querySelector('#nbF').value, style: el.querySelector('#nbS').value, scheduled_at: w ? new Date(w).toISOString() : null, wager, rules: el.querySelector('#nbN').value.trim() || null });
      error ? err(error) : (toast('Battle posted'), close(), bTab = 'mine', P.battles());
    });
};
})();

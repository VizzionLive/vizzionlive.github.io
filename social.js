(() => {
const { sb, $, esc, fmt, short, ago, when, toast, err, I, ico, empty, sh, S, avatar, ringAv, isStaff, isSupporter, dmChannel, people, refreshUnread, sheet, go, setTitle, copyText } = Vz;
const P = Vz.pages;

const chanInfo = (ch, ppl) => {
  if (ch === 'global') return { name: 'Global chat', sub: 'Everyone at Vizzion', icon: `<span class="av" style="width:46px;height:46px;border-radius:16px;background:linear-gradient(135deg,#5B9BFF,#2A5BDB)">${I.users}</span>` };
  if (ch.startsWith('team:')) { const mid = ch.slice(5), mine = mid === S.me.id, m = ppl[mid], first = m ? ((s => s.charAt(0).toUpperCase() + s.slice(1))(((m.role === 'admin' && m.manager_group) || m.display_name || m.tiktok_handle || '').split(' ')[0])) : 'Manager'; return { name: mine ? 'Your team chat' : first + "'s team", sub: mine ? 'You and all your creators' : isStaff() ? 'Manager team chat' : 'Your manager and teammates', icon: `<span class="av" style="width:46px;height:46px;border-radius:16px;background:linear-gradient(135deg,#34D399,#0E8A5F)">${I.users}</span>` }; }
  if (ch.startsWith('fans:')) { const cid = ch.slice(5), mine = cid === S.me.id, cr = ppl[cid], tn = (mine || isSupporter()) && S.teamName; return { name: tn ? tn : mine ? 'Your supporters' : '@' + (cr?.tiktok_handle || 'creator') + ' fan club', sub: mine ? 'Your supporters chat' : 'Supporters chat', icon: `<span class="av" style="width:46px;height:46px;border-radius:16px;background:linear-gradient(135deg,#FF86D5,#8B5CFF)">${I.heart}</span>` }; }
  const ids = ch.slice(3).split(':'), o = ppl[ids.find(i => i !== S.me.id)] || ppl[ids[0]];
  return { name: o ? (o.display_name || '@' + o.tiktok_handle) : 'Direct message', sub: o ? '@' + o.tiktok_handle + (o.role !== 'creator' ? ' · ' + o.role : '') : '', icon: avatar(o?.tiktok_handle || '?', 46) };
};

/* ---------- messages list ---------- */
P.messages = async () => {
  const [ppl] = await Promise.all([people(true), refreshUnread()]);
  const list = (S.channels || []).slice().sort((a, b) => String(b.last_at || '').localeCompare(String(a.last_at || '')));
  const rk = c => c.channel === 'global' ? 0 : c.channel.startsWith('team:') ? 1 : 2, rooms = list.filter(c => !c.channel.startsWith('dm:')).sort((a, b) => rk(a) - rk(b)), dms = list.filter(c => c.channel.startsWith('dm:'));
  const row = c => { const n = chanInfo(c.channel, ppl); return `<div class="li click chrow" data-ch="${esc(c.channel)}" data-q="${esc((n.name + ' ' + n.sub).toLowerCase())}">${n.icon}<div><div class="t" style="${c.unread ? 'color:#fff' : ''}">${esc(n.name)}</div><div class="s" style="white-space:nowrap;${c.unread ? 'color:var(--ink2);font-weight:600' : ''}">${c.last_body ? (c.last_sender === S.me.id ? 'You: ' : '') + esc(c.last_body.slice(0, 80)) : esc(n.sub)}</div></div><div style="text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:5px"><span class="tiny dim">${c.last_at ? ago(c.last_at) : ''}</span>${c.unread ? `<span class="dot" style="position:static;box-shadow:none">${c.unread}</span>` : ''}</div></div>`; };
  $('view').innerHTML = `<div class="fade">
    <div class="row mb" style="gap:8px"><input class="inp" id="mq" placeholder="Search chats" style="flex:1"><button class="btn primary" id="newDm" aria-label="New message" style="width:48px;padding:0">${I.plus}</button></div>
    <div class="cap" style="margin:6px 6px 8px">Rooms</div>
    <div class="card tight">${rooms.map(row).join('')}</div>
    <div class="cap" style="margin:18px 6px 8px">Direct</div>
    <div class="card tight" id="dmList">${dms.map(row).join('') || empty('chat', 'No direct messages yet', 'Message your manager or another creator anytime.')}</div>
  </div>`;
  $('view').querySelectorAll('[data-ch]').forEach(el => el.onclick = () => go('chat/' + el.dataset.ch));
  $('mq').oninput = () => { const q = $('mq').value.trim().toLowerCase(); $('view').querySelectorAll('[data-q]').forEach(el => el.classList.toggle('hide', !!q && !el.dataset.q.includes(q))); };
  $('newDm').onclick = () => {
    const opts = Object.values(ppl).filter(p => p.id !== S.me.id).sort((a, b) => (a.role === 'creator') - (b.role === 'creator') || a.tiktok_handle.localeCompare(b.tiktok_handle));
    sheet(`<h3>New message</h3><input class="inp mt mb" id="dmq" placeholder="Search @username"><div id="dml"></div>`, (el, close) => {
      const draw = () => { const q = el.querySelector('#dmq').value.trim().replace(/^@/, '').toLowerCase();
        el.querySelector('#dml').innerHTML = opts.filter(p => !q || p.tiktok_handle.includes(q) || (p.display_name || '').toLowerCase().includes(q)).slice(0, 60).map(p => `<div class="li click" data-p="${p.id}">${avatar(p.tiktok_handle, 40)}<div><div class="t">${esc(p.display_name || '@' + p.tiktok_handle)}</div><div class="s">@${esc(p.tiktok_handle)}${p.role !== 'creator' ? ' · ' + esc(p.role) : ''}</div></div><span class="muted">${I.chev}</span></div>`).join('') || empty('users', '', 'No one found.');
        el.querySelectorAll('[data-p]').forEach(r => r.onclick = () => { close(); go('chat/' + dmChannel(r.dataset.p)); }); };
      el.querySelector('#dmq').oninput = draw; draw();
    });
  };
};

/* ---------- chat ---------- */
const dayLabel = iso => { const d = new Date(iso), t = new Date(); const k = x => x.toLocaleDateString('en-US', { timeZone: 'America/New_York' }); if (k(d) === k(t)) return 'Today'; if (k(d) === k(new Date(Date.now() - 86400000))) return 'Yesterday'; return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/New_York' }); };
P.chat = async (ch) => {
  if (!ch) return go('messages');
  const ppl = { ...(await people()) };
  if (ch.startsWith('fans:') && !isSupporter()) { const { data: fs } = await sb.from('profiles').select('id,tiktok_handle,display_name,avatar_url,role').eq('supporting', ch.slice(5)); (fs || []).forEach(p => { ppl[p.id] = ppl[p.id] || p; if (p.avatar_url) S.avatars[p.tiktok_handle] = p.avatar_url; }); }
  const n = chanInfo(ch, ppl); setTitle(n.name);
  const group = ch === 'global' || ch.startsWith('fans:') || ch.startsWith('team:');
  $('view').innerHTML = `<div class="chat fade"><div class="msgs" id="msgs"><div class="empty">Loading…</div></div>
    <form class="composer" id="cmp"><textarea id="ctext" rows="1" placeholder="Message" maxlength="2000" aria-label="Message"></textarea><button class="btn primary" aria-label="Send">${I.send}</button></form></div>`;
  const box = $('msgs'), seen = new Set(); let lastDay = '', lastSender = '', lastAt = 0;
  const who = id => ppl[id]?.tiktok_handle || (id === S.me.id ? S.me.tiktok_handle : ch.startsWith('fans:') ? 'supporter' : 'member');
  const render = m => {
    if (seen.has(m.id)) return; seen.add(m.id);
    const dl = dayLabel(m.created_at);
    if (dl !== lastDay) { box.insertAdjacentHTML('beforeend', `<div class="dsep">${dl}</div>`); lastDay = dl; lastSender = ''; }
    const t = new Date(m.created_at).getTime(), mine = m.sender_id === S.me.id, first = m.sender_id !== lastSender || t - lastAt > 300000;
    lastSender = m.sender_id; lastAt = t;
    if (m.kind === 'join') { box.insertAdjacentHTML('beforeend', `<div class="joinline">${avatar(who(m.sender_id), 22)}<span><b>@${esc(who(m.sender_id))}</b> ${esc(m.body || 'joined the team')}</span></div>`); lastSender = ''; return; }
    const d = document.createElement('div');
    d.className = 'mrow' + (mine ? ' mine' : '') + (first ? ' first' : '');
    d.innerHTML = `${mine ? '' : first ? avatar(who(m.sender_id), 28) : '<span class="avsp"></span>'}<div class="msg${m.kind === 'ping' ? ' ping' : ''}">${!mine && first && group ? `<div class="who">@${esc(who(m.sender_id))}</div>` : ''}${m.kind === 'ping' ? `<div class="who" style="color:#FF93DC">${I.live.replace('<svg', '<svg style="width:13px;height:13px;vertical-align:-2px"')} LIVE alert</div>` : ''}${esc(m.body)}<div class="when">${new Date(m.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })}</div></div>`;
    box.appendChild(d);
  };
  const { data } = await sb.from('messages').select('*').eq('channel', ch).order('created_at', { ascending: false }).limit(200);
  box.innerHTML = ''; (data || []).reverse().forEach(render);
  if (!(data || []).length) box.innerHTML = empty('chat', 'Start the conversation', group ? 'Say hi to everyone.' : 'Send the first message.');
  box.scrollTop = box.scrollHeight;
  sb.rpc('mark_read', { p_channel: ch }).then(() => refreshUnread());
  S.onMessage = m => { if (m.channel !== ch) return false; if (box.querySelector('.empty')) box.innerHTML = ''; render(m); box.scrollTop = box.scrollHeight; sb.rpc('mark_read', { p_channel: ch }); return true; };
  const f = $('cmp'), ta = $('ctext');
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 700) { e.preventDefault(); f.requestSubmit(); } });
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; });
  f.onsubmit = async e => {
    e.preventDefault(); const body = ta.value.trim(); if (!body) return;
    ta.value = ''; ta.style.height = 'auto';
    const { data: id, error } = await sb.rpc('send_message', { p_channel: ch, p_body: body });
    if (error) { ta.value = body; return err(error); }
    if (box.querySelector('.empty')) box.innerHTML = '';
    render({ id, sender_id: S.me.id, body, created_at: new Date().toISOString(), channel: ch, kind: 'text' }); box.scrollTop = box.scrollHeight;
  };
};
P.fanchat = () => P.chat('fans:' + (isSupporter() ? S.me.supporting : S.me.id));

/* ---------- supporters (creator) ---------- */
let supTab = 'overview';
const etDayStart = () => { const p = Vz.etParts(); return new Date(`${p.year}-${p.month}-${p.day}T00:00:00-05:00`).toISOString(); };
P.supporters = async () => {
  const ch = 'fans:' + S.me.id, weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const [{ data: sups }, { data: pings }, { count: msgs }] = await Promise.all([
    sb.from('profiles').select('id,tiktok_handle,display_name,created_at,avatar_url').eq('supporting', S.me.id).order('created_at', { ascending: false }),
    sb.from('messages').select('*').eq('channel', ch).eq('kind', 'ping').order('created_at', { ascending: false }).limit(20),
    sb.from('messages').select('id', { count: 'exact', head: true }).eq('channel', ch).gte('created_at', weekAgo)]);
  const [{ data: fset }, { data: myB }, ppl] = await Promise.all([sb.from('fan_settings').select('*').eq('creator_id', S.me.id).maybeSingle(), sb.from('battles').select('*').or(`host_id.eq.${S.me.id},opponent_id.eq.${S.me.id}`).in('status', ['open', 'matched']).order('scheduled_at', { ascending: true, nullsFirst: false }), people()]);
  const list = sups || [], newWeek = list.filter(s => s.created_at >= weekAgo).length;
  const today0 = etDayStart(), pingsToday = (pings || []).filter(p => p.created_at >= today0).length, left = Math.max(0, 3 - pingsToday);
  list.forEach(p => { if (p.avatar_url) S.avatars[p.tiktok_handle] = p.avatar_url; });
  const code = S.me.ref_code || '', link = location.origin + location.pathname + '?gifter=' + encodeURIComponent(code);
  const tabs = `<div class="seg full mb">${[['overview', 'Overview'], ['list', 'Fans · ' + list.length], ['pings', 'Alerts'], ['battles', 'Battles'], ['settings', 'Settings']].map(([k, l]) => `<button data-st="${k}" class="${k === supTab ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (supTab === 'overview') body = `
    <div class="hero violet">
      <div class="cap" style="color:#FF93DC">Your supporters link</div>
      <div style="font:700 30px var(--hd);letter-spacing:.04em;margin:6px 0 12px">${esc(code)}</div>
      <div class="linkbox"><code>${esc(link.replace(/^https?:\/\//, ''))}</code></div>
      <div class="g2 mt"><button class="btn fest sm" id="cpL">${I.copy} Copy link</button><button class="btn sm" id="shL">${I.share} Share</button></div>
    </div>
    <div class="card"><div class="steps">
      <div><b>1</b><span>Put the link in your bio, or show the QR code on screen during a LIVE.</span></div>
      <div><b>2</b><span>Fans sign up in a minute with their TikTok @.</span></div>
      <div><b>3</b><span>They land in your fan chat and get your LIVE alerts.</span></div>
    </div>
    <div class="qr mt2"><div class="box" id="qrBox"></div><div><h3 style="font-size:16px">Scan to join</h3><p class="lbl" style="margin:4px 0 10px">Hold this up to the camera on your LIVE, or save it for a pinned post.</p><button class="btn sm" id="qrDl">${I.qr} Save QR code</button></div></div></div>
    <div class="g2 mb">
      <div class="tile">${ico('heart', 'p')}<div class="lbl">Supporters</div><div class="v">${fmt(list.length)}</div></div>
      <div class="tile">${ico('rocket', 'v')}<div class="lbl">New this week</div><div class="v">${fmt(newWeek)}</div></div>
      <div class="tile">${ico('chat', 'b')}<div class="lbl">${S.teamName ? 'Team chat' : 'Fan chat'} this week</div><div class="v">${fmt(msgs || 0)}</div></div>
      <div class="tile">${ico('live', 'o')}<div class="lbl">LIVE alerts left today</div><div class="v">${left}</div></div>
    </div>
    <button class="btn block" data-go2="fanchat">${I.chat} Open ${S.teamName ? esc(S.teamName) + ' chat' : 'fan chat'}</button>`;
  else if (supTab === 'list') body = `<div class="card tight">${list.map(p => `<div class="li">${avatar(p.tiktok_handle, 42)}<div><div class="t">@${esc(p.tiktok_handle)}</div><div class="s">${esc(p.display_name || '')} · joined ${ago(p.created_at)}</div></div><a class="btn xs" href="https://www.tiktok.com/@${encodeURIComponent(p.tiktok_handle)}" target="_blank" rel="noopener">TikTok ${I.ext}</a></div>`).join('') || empty('heart', 'No supporters yet', 'Share your link to get your first one.')}</div>`;
  else if (supTab === 'battles') body = `<div class="card"><div class="chead"><div><h3>Battles your fans can see</h3><div class="lbl">Your upcoming battles show on your supporters' home so they can show up and back you</div></div>${ico('battle', 'o')}</div>
      ${(myB || []).map(b => { const opp = b.host_id === S.me.id ? b.opponent_id : b.host_id; const o = opp && ppl[opp]; return `<div class="li li2"><div><div class="t">${o ? 'vs @' + esc(o.tiktok_handle) : 'Open battle · looking for an opponent'}</div><div class="s">${b.scheduled_at ? when(b.scheduled_at) : 'Time TBC'} · ${esc(b.format)}${b.wager ? ' · ' + fmt(b.wager) + ' pt wager' : ''}</div></div><span class="chip ${b.status === 'matched' ? 'blue' : ''}">${b.status === 'matched' ? 'Matched' : 'Open'}</span></div>`; }).join('') || empty('battle', 'No battles lined up', 'Post a battle and it shows up here for your fans.')}
      <button class="btn block mt" data-go2="battles">${I.battle} Go to Battles</button></div>`;
  else if (supTab === 'settings') body = `<div class="card"><div class="chead"><div><h3>Supporter team settings</h3><div class="lbl">What your supporters see on their home</div></div>${ico('gear', 'v')}</div>
      <label class="fld"><span>Team name</span><input id="fsT" maxlength="40" placeholder="Jaz's Phoenix Army" value="${esc(fset?.team_name || '')}"><small>Your supporters see this instead of "fan club", and your chat is named after it.</small></label>
      <label class="fld"><span>Welcome message</span><textarea id="fsW" maxlength="500" placeholder="Thanks for joining my fan club! I go LIVE most nights around 9 PM ET.">${esc(fset?.welcome || '')}</textarea></label>
      <label class="fld"><span>Pinned note</span><input id="fsP" maxlength="200" placeholder="Battle with @someone this Friday at 10 PM" value="${esc(fset?.pinned || '')}"></label>
      <button class="btn primary block" id="fsSave">Save</button></div>`;
  else body = `<div class="card">
      <div class="chead"><div><h3>Send a LIVE alert</h3><div class="lbl">Every supporter gets a notification · ${left} of 3 left today · resets at midnight</div></div>${ico('live', 'p')}</div>
      <label class="fld"><span>Message (optional)</span><input id="pgT" maxlength="140" placeholder="I'm LIVE now. Come hang out!"></label>
      <button class="btn fest block" id="pgGo" ${left ? '' : 'disabled'}>${I.send} Send to ${fmt(list.length)} supporter${list.length === 1 ? '' : 's'}</button>
    </div>
    <div class="card tight">${(pings || []).map(p => `<div class="li li2"><div><div class="t">${esc(p.body)}</div><div class="s">${when(p.created_at)}</div></div><span class="chip violet">Sent</span></div>`).join('') || empty('live', '', 'Alerts you send show up here.')}</div>`;
  $('view').innerHTML = `<div class="fade">${tabs}${body}</div>`;
  const v = $('view');
  v.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { supTab = b.dataset.st; P.supporters(); });
  v.querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
  const cp = $('cpL'); if (cp) cp.onclick = () => copyText(link, 'Link copied');
  const shr = $('shL'); if (shr) shr.onclick = async () => { if (navigator.share) { try { await navigator.share({ title: 'Join my supporters', text: 'Join ' + (S.teamName || 'my fan club') + ' on Vizzion and get my LIVE alerts', url: link }); } catch (e) {} } else copyText(link, 'Link copied'); };
  const qb = $('qrBox');
  if (qb) { if (window.QRCode) new window.QRCode(qb, { text: link, width: 264, height: 264, colorDark: '#0B1022', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M }); else qb.innerHTML = '<div class="lbl" style="width:132px;color:#333">QR unavailable</div>'; }
  const qd = $('qrDl'); if (qd) qd.onclick = () => { const c = qb.querySelector('canvas'), im = qb.querySelector('img'); const url = c ? c.toDataURL('image/png') : im?.src; if (!url) return toast('QR not ready yet'); const a = document.createElement('a'); a.href = url; a.download = 'vizzion-supporters-qr.png'; document.body.appendChild(a); a.click(); a.remove(); };
  const fs2 = $('fsSave'); if (fs2) fs2.onclick = async () => { const { error } = await sb.from('fan_settings').upsert({ creator_id: S.me.id, team_name: $('fsT').value.trim() || null, welcome: $('fsW').value.trim() || null, pinned: $('fsP').value.trim() || null, updated_at: new Date().toISOString() }); if (error) return err(error); toast('Saved. Your supporters see it now.'); await Vz.loadTeamName(); Vz.buildNav(); };
  const pg = $('pgGo'); if (pg) pg.onclick = async () => { pg.disabled = true; const { data, error } = await sb.rpc('send_ping', { p_body: $('pgT').value.trim() }); if (error) { pg.disabled = false; return err(error); } toast(`Sent to ${data} supporter${data === 1 ? '' : 's'}`); P.supporters(); };
};

/* ---------- fan home (supporter) ---------- */
P.fan = async () => {
  if (!isSupporter()) return P.supporters();
  const ppl = await people(); const cr = ppl[S.me.supporting];
  const ch = 'fans:' + S.me.supporting;
  const [{ data: fset }, { data: fb }] = await Promise.all([sb.from('fan_settings').select('*').eq('creator_id', S.me.supporting).maybeSingle(), sb.from('battles').select('*').in('status', ['open', 'matched']).order('scheduled_at', { ascending: true, nullsFirst: false }).limit(5)]);
  const [{ data: pings }, { data: recent }] = await Promise.all([
    sb.from('messages').select('*').eq('channel', ch).eq('kind', 'ping').order('created_at', { ascending: false }).limit(5),
    sb.from('messages').select('*').eq('channel', ch).order('created_at', { ascending: false }).limit(3)]);
  if (!cr) { $('view').innerHTML = `<div class="card">${empty('heart', 'Creator not found', 'The creator you joined is no longer on Vizzion.')}</div>`; return; }
  const h = cr.tiktok_handle;
  $('view').innerHTML = `<div class="fade">
    <div class="hero violet" style="text-align:center">
      <div style="display:flex;justify-content:center;margin-bottom:12px">${ringAv(h, 88, 'pink')}</div>
      <div class="cap" style="color:#FF93DC">You support</div>
      <h2 style="font-size:26px;margin-top:4px">@${esc(h)}</h2>
      ${cr.display_name ? `<div class="lbl">${esc(cr.display_name)}</div>` : ''}
      ${cr.bio ? `<p class="small" style="color:var(--ink2);margin:10px 0 0">${esc(cr.bio)}</p>` : ''}
      <a class="btn fest block mt2" href="https://www.tiktok.com/@${encodeURIComponent(h)}/live" target="_blank" rel="noopener">${I.live} Watch on TikTok</a>
    </div>
    ${fset?.pinned ? `<div class="annbar" style="cursor:default;border-color:rgba(255,111,207,.4);background:linear-gradient(90deg,rgba(255,111,207,.16),rgba(255,111,207,.03))">${ico('pin', 'p')}<div style="min-width:0"><div class="cap" style="color:#FF93DC">Pinned</div><div class="t" style="white-space:normal">${esc(fset.pinned)}</div></div></div>` : ''}
    ${fset?.welcome ? `<div class="card"><div class="row" style="gap:10px;align-items:flex-start">${avatar(h, 36)}<div><div class="small" style="font-weight:700">@${esc(h)}</div><p class="small" style="margin:4px 0 0;white-space:pre-wrap;color:var(--ink2)">${esc(fset.welcome)}</p></div></div></div>` : ''}
    ${(fb || []).length ? `<div class="card"><div class="chead"><h3>Upcoming battles</h3>${ico('battle', 'o')}</div>${fb.map(b => `<div class="li li2"><div><div class="t">${b.status === 'matched' ? 'Battle is on' : 'Looking for an opponent'}</div><div class="s">${b.scheduled_at ? when(b.scheduled_at) : 'Time TBC'} · ${esc(b.format)}</div></div><span class="chip ${b.status === 'matched' ? 'blue' : ''}">${b.status === 'matched' ? 'Matched' : 'Open'}</span></div>`).join('')}<p class="lbl" style="margin:8px 0 0">Show up and back @${esc(h)} when it starts.</p></div>` : ''}
    <div class="card"><div class="chead"><h3>LIVE alerts</h3>${ico('live', 'p')}</div>
      ${(pings || []).map(p => `<div class="li li2"><div><div class="t">${esc(p.body)}</div><div class="s">${when(p.created_at)}</div></div><span class="chip violet">${ago(p.created_at)}</span></div>`).join('') || empty('live', 'No alerts yet', "You'll get a notification here when @" + h + ' goes LIVE.')}
    </div>
    <div class="card"><div class="chead"><h3>${S.teamName ? esc(S.teamName) + ' chat' : 'Fan chat'}</h3><button class="link" data-go2="fanchat">Open ${I.chev}</button></div>
      ${(recent || []).reverse().map(m => `<div class="li li2"><div><div class="t" style="font-weight:600">${esc(m.body)}</div><div class="s">${ago(m.created_at)}</div></div></div>`).join('') || empty('chat', '', 'Be the first to say hi.')}
      <button class="btn primary block mt" data-go2="fanchat">${I.chat} Chat with the club</button>
    </div>
  </div>`;
  $('view').querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
};
})();

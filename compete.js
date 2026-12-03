(() => {
const { sb, $, esc, fmt, short, hrs, hh, today, monthKey, dateNice, when, ago, toast, err, countHtml, etMidnight, I, ico, empty, sh, S, avatar, ringAv, tierOf, tierTag, isStaff, dmChannel, people, sheet, go, setTitle } = Vz;
const P = Vz.pages;

/* ---------- battles ---------- */
let bTab = 'open', bTier = 'All';
P.battles = async () => {
  const ppl = await people();
  const [{ data: bs }, { data: reqs }] = await Promise.all([sb.from('battles').select('*').order('created_at', { ascending: false }).limit(300), sb.from('battle_requests').select('*')]);
  const all = bs || [], rq = reqs || [];
  const mine = all.filter(b => b.host_id === S.me.id || b.opponent_id === S.me.id);
  const done = mine.filter(b => b.status === 'done'), wins = done.filter(b => b.winner_id === S.me.id).length;
  let streak = 0; for (const b of done) { if (b.winner_id === S.me.id) streak++; else break; }
  const won = done.reduce((a, b) => a + (b.winner_id === S.me.id ? b.wager : b.winner_id ? -b.wager : 0), 0);
  const H = id => ppl[id]?.tiktok_handle || 'creator';
  const active = mine.filter(b => b.status === 'open' || b.status === 'matched');
  let list = bTab === 'open' ? all.filter(b => b.status === 'open' && b.host_id !== S.me.id) : bTab === 'mine' ? active : done;
  if (bTab === 'open' && bTier !== 'All') list = list.filter(b => !b.tier || b.tier === bTier);
  const card = b => {
    const myReq = rq.find(r => r.battle_id === b.id && r.user_id === S.me.id), reqN = rq.filter(r => r.battle_id === b.id && r.status === 'pending').length, host = b.host_id === S.me.id;
    const res = b.status === 'done' ? (b.winner_id === S.me.id ? '<span class="chip green">Won</span>' : '<span class="chip red">Lost</span>') : b.status === 'matched' ? '<span class="chip blue">Matched</span>' : '<span class="chip">Open</span>';
    return `<div class="card">
      <div class="row between"><div class="row" style="gap:-6px">${avatar(H(b.host_id), 42)}${b.opponent_id ? `<span class="dim" style="font:700 12px var(--hd);margin:0 6px">VS</span>${avatar(H(b.opponent_id), 42)}` : ''}</div>${res}</div>
      <div class="mt" style="font-weight:700;font-size:15.5px">@${esc(H(b.host_id))}${b.opponent_id ? ` <span class="dim">vs</span> @${esc(H(b.opponent_id))}` : ''}</div>
      <div class="lbl">${b.scheduled_at ? when(b.scheduled_at) : 'Time TBC'}${b.status === 'open' && !host ? ' · 1 spot left' : ''}</div>
      <div class="row wrap mt" style="gap:6px">${b.tier ? tierTag(b.tier, true) : ''}<span class="chip">${esc(b.format)}</span><span class="chip">${esc(b.style || 'Friendly')}</span>${b.wager ? `<span class="chip gold"><i class="coin sm"></i>${fmt(b.wager)} wager</span>` : ''}</div>
      ${b.rules ? `<div class="small muted mt">${esc(b.rules)}</div>` : ''}
      <div class="row wrap mt" style="gap:8px">
        ${b.status === 'open' && !host ? (myReq ? `<button class="btn sm" data-unreq="${b.id}">Requested · cancel</button>` : `<button class="btn primary sm" data-req="${b.id}">Request to join</button>`) : ''}
        ${b.status === 'open' && host ? `<button class="btn primary sm" data-reqs="${b.id}">${reqN} request${reqN === 1 ? '' : 's'}</button><button class="btn ghost sm" data-cancel="${b.id}">Cancel</button>` : ''}
        ${b.status === 'matched' ? `<button class="btn sm" data-msg="${host ? b.opponent_id : b.host_id}">${I.chat} Message</button>${isStaff() ? `<button class="btn sm" data-settle="${b.id}">Record result</button>` : ''}` : ''}
      </div></div>`;
  };
  $('view').innerHTML = `<div class="fade">
    <button class="btn primary block mb" id="newB">${I.plus} New battle</button>
    <div class="g2 mb">
      <div class="tile"><div class="lbl" style="margin-top:0">Record</div><div class="v">${wins}–${done.length - wins}</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Win rate</div><div class="v">${done.length ? Math.round(wins / done.length * 100) : 0}%</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Win streak</div><div class="v">${streak}</div></div>
      <div class="tile"><div class="lbl" style="margin-top:0">Points</div><div class="v ${won >= 0 ? 'up' : 'down'}">${won >= 0 ? '+' : ''}${fmt(won)}</div></div>
    </div>
    <div class="seg full mb">${[['open', 'Open to join'], ['mine', 'Yours' + (active.length ? ' · ' + active.length : '')], ['history', 'History']].map(([k, l]) => `<button data-bt="${k}" class="${k === bTab ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${bTab === 'open' ? `<div class="chips mb">${['All', ...S.tiers.map(t => t.name)].map(t => `<button data-tf="${t}" class="${t === bTier ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}
    ${list.map(card).join('') || `<div class="card">${empty('battle', bTab === 'open' ? 'No open battles' : bTab === 'mine' ? 'Nothing lined up' : 'No battles yet', bTab === 'open' ? 'Post one and creators can request to join.' : bTab === 'mine' ? 'Post a battle or join one from Open to join.' : 'Finished battles show up here.')}</div>`}
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { bTab = b.dataset.bt; P.battles(); });
  v.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { bTier = b.dataset.tf; P.battles(); });
  v.querySelectorAll('[data-req]').forEach(b => b.onclick = async () => { const { error } = await sb.from('battle_requests').insert({ battle_id: +b.dataset.req, user_id: S.me.id }); error ? err(error) : (toast('Request sent'), P.battles()); });
  v.querySelectorAll('[data-unreq]').forEach(b => b.onclick = async () => { await sb.from('battle_requests').delete().eq('battle_id', +b.dataset.unreq).eq('user_id', S.me.id); P.battles(); });
  v.querySelectorAll('[data-cancel]').forEach(b => b.onclick = async () => { const { error } = await sb.from('battles').update({ status: 'cancelled' }).eq('id', +b.dataset.cancel); error ? err(error) : P.battles(); });
  v.querySelectorAll('[data-msg]').forEach(b => b.onclick = () => go('chat/' + dmChannel(b.dataset.msg)));
  v.querySelectorAll('[data-reqs]').forEach(b => b.onclick = () => { const id = +b.dataset.reqs, rs = rq.filter(r => r.battle_id === id && r.status === 'pending');
    sheet(`<h3>Requests</h3><p class="lbl">Pick who you want to battle.</p>${rs.map(r => `<div class="li">${avatar(H(r.user_id), 40)}<div class="t">@${esc(H(r.user_id))}</div><button class="btn ok sm" data-acc="${r.user_id}">Accept</button></div>`).join('') || empty('users', '', 'No requests yet.')}`, (el, close) => el.querySelectorAll('[data-acc]').forEach(x => x.onclick = async () => { const { error } = await sb.rpc('accept_battle', { p_id: id, p_user: x.dataset.acc }); if (error) return err(error); close(); toast("You're matched"); P.battles(); })); });
  v.querySelectorAll('[data-settle]').forEach(b => b.onclick = () => { const bt = all.find(x => x.id === +b.dataset.settle);
    sheet(`<h3>Who won?</h3><div class="g2 mt"><button class="btn" data-w="${bt.host_id}">@${esc(H(bt.host_id))}</button><button class="btn" data-w="${bt.opponent_id}">@${esc(H(bt.opponent_id))}</button></div>`, (el, close) => el.querySelectorAll('[data-w]').forEach(x => x.onclick = async () => { const { error } = await sb.rpc('settle_battle', { p_id: bt.id, p_winner: x.dataset.w }); if (error) return err(error); close(); toast('Result saved'); P.battles(); })); });
  $('newB').onclick = () => sheet(`<h3>New battle</h3><p class="lbl">Creators in your range can request to join.</p>
    <label class="fld mt"><span>Who can join</span><select id="nbT"><option value="">Any tier</option>${S.tiers.map(t => `<option>${t.name}</option>`).join('')}</select></label>
    <div class="g2"><label class="fld"><span>Format</span><select id="nbF"><option>1v1</option><option>First to 3</option><option>First to 5</option><option>2v2</option></select></label>
    <label class="fld"><span>Style</span><select id="nbS"><option>Friendly</option><option>Competitive</option><option>No talking</option></select></label></div>
    <label class="fld"><span>When (optional)</span><input id="nbW" type="datetime-local"></label>
    <label class="fld"><span>Points wager (optional)</span><input id="nbP" type="number" min="0" step="100" value="0"><small>You have ${fmt(S.balance)} points</small></label>
    <label class="fld"><span>Notes</span><input id="nbN" placeholder="Rules, punishments, anything else"></label>
    <button class="btn primary block" id="nbGo">Post battle</button>`, (el, close) => el.querySelector('#nbGo').onclick = async () => {
      const w = el.querySelector('#nbW').value, wager = Math.max(0, parseInt(el.querySelector('#nbP').value || '0', 10));
      if (wager > S.balance) return toast("You don't have that many points");
      const { error } = await sb.from('battles').insert({ host_id: S.me.id, tier: el.querySelector('#nbT').value || null, format: el.querySelector('#nbF').value, style: el.querySelector('#nbS').value, scheduled_at: w ? new Date(w).toISOString() : null, wager, rules: el.querySelector('#nbN').value.trim() || null });
      if (error) return err(error);
      close(); toast('Battle posted'); bTab = 'mine'; P.battles();
    });
};

/* ---------- tournaments ---------- */
const division = t => { const r = t.max_diamonds ? short(t.min_diamonds) + '–' + short(t.max_diamonds) : t.min_diamonds ? short(t.min_diamonds) + '+' : 'Open to all'; return (t.division ? t.division + ' · ' : '') + r; };
const tState = t => { const td = today(); if (t.status === 'closed' || t.ends_on < td) return 'ended'; if (t.starts_on > td) return 'soon'; return 'live'; };
P.tournaments = async (id) => {
  if (id) return detail(+id);
  const ppl = await people();
  const [{ data: ts }, { data: mine }] = await Promise.all([sb.from('tournaments').select('*').order('starts_on', { ascending: false }), sb.from('tournament_entries').select('tournament_id').eq('user_id', S.me.id)]);
  const joined = new Set((mine || []).map(x => x.tournament_id));
  const cur = (ts || []).filter(t => tState(t) !== 'ended').sort((a, b) => a.starts_on.localeCompare(b.starts_on)), past = (ts || []).filter(t => tState(t) === 'ended');
  const card = t => { const st = tState(t), inn = joined.has(t.id), closed = t.signup_closes && new Date(t.signup_closes) < new Date(); return `<div class="card" data-t="${t.id}" style="cursor:pointer">
    <div class="row between"><span class="chip ${st === 'live' ? 'green' : 'blue'}">${st === 'live' ? 'Live now' : closed ? 'Sign-ups closed' : 'Sign-ups open'}</span>${inn ? '<span class="chip green">' + I.check + " You're in</span>" : ''}</div>
    <h3 style="font-size:19px;margin-top:12px">${esc(t.name)}</h3>
    <div class="lbl">${dateNice(t.starts_on)} → ${dateNice(t.ends_on)}${t.signup_closes ? ' · closes ' + when(t.signup_closes) : ''}</div>
    <div class="row wrap mt" style="gap:6px"><span class="chip violet">${esc(division(t))}</span><span class="chip">Ranked by ${t.metric === 'hours' ? 'LIVE hours' : 'diamonds'}</span></div>
    <div class="cap mt2">${st === 'live' ? 'Ends in' : 'Starts in'}</div>${countHtml(etMidnight(st === 'live' ? t.ends_on : t.starts_on).getTime() + (st === 'live' ? 86400000 : 0))}
    <div class="row between mt">${t.prize ? `<span class="chip gold">${I.trophy} ${esc(t.prize)}</span>` : '<span></span>'}${!inn && !closed ? `<button class="btn primary sm" data-join="${t.id}">Join</button>` : `<span class="link">View ${I.chev}</span>`}</div>
  </div>`; };
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="row between"><div><div class="cap" style="color:#B3C5EE">Vizzion tournaments</div><div class="big" style="font-size:34px;margin-top:6px">${cur.filter(t => joined.has(t.id)).length} <span class="lbl" style="font:500 14px Inter">you're in</span></div><div class="lbl">${cur.filter(t => !joined.has(t.id)).length} open to join</div></div>${ico('cup', 'g', true)}</div></div>
    ${cur.map(card).join('') || `<div class="card">${empty('cup', 'Nothing on right now', 'New tournaments show up here, and you get a notification.')}</div>`}
    ${past.length ? sh('Past tournaments', past.length + ' finished') + `<div class="card tight">${past.map(t => `<div class="li li2 click" data-t="${t.id}"><div><div class="t">${esc(t.name)}</div><div class="s">${dateNice(t.starts_on)} → ${dateNice(t.ends_on)}${t.champion_id && ppl[t.champion_id] ? ' · 🏆 @' + esc(ppl[t.champion_id].tiktok_handle) : ''}</div></div><span class="muted">${I.chev}</span></div>`).join('')}</div>` : ''}
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-join]').forEach(b => b.onclick = async e => { e.stopPropagation(); const { error } = await sb.rpc('join_tournament', { p_id: +b.dataset.join }); error ? err(error) : (toast("You're in. Good luck!"), P.tournaments()); });
  v.querySelectorAll('[data-t]').forEach(el => el.onclick = () => go('tournaments/' + el.dataset.t));
};
async function detail(id) {
  const [{ data: t }, { data: board }, { data: me }] = await Promise.all([sb.from('tournaments').select('*').eq('id', id).maybeSingle(), sb.rpc('tournament_board', { p_id: id }), sb.from('tournament_entries').select('*').eq('tournament_id', id).eq('user_id', S.me.id)]);
  if (!t) { $('view').innerHTML = `<div class="card">${empty('cup', 'Not found', 'This tournament may have been removed.')}</div>`; return; }
  setTitle(t.name);
  const st = tState(t), inn = (me || []).length > 0, closed = t.signup_closes && new Date(t.signup_closes) < new Date();
  const v2 = r => t.metric === 'hours' ? hh(r.score) : fmt(r.score), rows = board || [], top = rows.slice(0, 3);
  $('view').innerHTML = `<div class="fade">
    <div class="hero violet">
      <div class="row between"><span class="tag">${st === 'live' ? 'LIVE NOW' : st === 'soon' ? 'COMING UP' : 'FINISHED'}</span><span class="lbl">${dateNice(t.starts_on)} → ${dateNice(t.ends_on)}</span></div>
      <h2 style="font-size:25px;margin-top:12px">${esc(t.name)}</h2>
      <div class="row wrap mt" style="gap:6px"><span class="chip violet">${esc(division(t))}</span><span class="chip">${t.metric === 'hours' ? 'LIVE hours' : 'Diamonds'}</span>${t.prize ? `<span class="chip gold">${I.trophy} ${esc(t.prize)}</span>` : ''}</div>
      ${st !== 'ended' ? `<div class="cap mt2" style="color:#CDBDF5">${st === 'live' ? 'Ends in' : 'Starts in'}</div>${countHtml(etMidnight(st === 'live' ? t.ends_on : t.starts_on).getTime() + (st === 'live' ? 86400000 : 0))}` : ''}
      ${t.join_points || t.champion_points ? `<div class="g2 mt"><div style="background:rgba(255,255,255,.06);border-radius:16px;padding:12px"><div class="lbl">For playing</div><div class="ptsTag" style="font-size:17px"><i class="coin sm"></i>${fmt(t.join_points)}</div></div><div style="background:rgba(255,255,255,.06);border-radius:16px;padding:12px"><div class="lbl">Champion</div><div class="ptsTag" style="font-size:17px"><i class="coin sm"></i>${fmt(t.champion_points)}</div></div></div>` : ''}
      ${st !== 'ended' ? (inn ? (st === 'soon' ? '<button class="btn block mt" id="tLeave">Leave tournament</button>' : '<div class="chip green mt">' + I.check + " You're in</div>") : closed ? '<div class="chip mt">Sign-ups are closed</div>' : '<button class="btn fest block mt" id="tJoin">Join tournament</button>') : ''}
    </div>
    ${t.description || t.rules ? `<div class="card">${t.description ? `<h3 class="mb">About</h3><p class="small" style="white-space:pre-wrap;color:var(--ink2);margin:0">${esc(t.description)}</p>` : ''}${t.rules ? `<h3 class="mt2 mb">Rules</h3><p class="small" style="white-space:pre-wrap;color:var(--ink2);margin:0">${esc(t.rules)}</p>` : ''}</div>` : ''}
    ${sh('Standings', rows.length + ' playing')}
    ${top.length ? `<div class="podium">${top.map((r, i) => `<div class="pod p${i + 1}">${i === 0 ? `<span class="crown">${I.crown}</span>` : ''}${ringAv(r.handle, i ? 44 : 56, i === 0 ? 'gold' : '')}<div class="h">@${esc(r.handle)}</div><div class="n">${v2(r)}</div><div class="lbl">#${i + 1}</div></div>`).join('')}</div>` : ''}
    <div class="card tight">${rows.slice(3).map((r, i) => `<div class="li ${r.user_id === S.me.id ? 'me' : ''}"><div class="row" style="gap:10px"><div class="rk">${i + 4}</div>${avatar(r.handle, 36)}</div><div class="t">@${esc(r.handle)}</div><div class="num">${v2(r)}</div></div>`).join('') || (top.length ? '' : empty('users', 'No one yet', 'Be the first to join.'))}</div>
    ${isStaff() && t.status === 'open' ? `<button class="btn gold block mt" id="tCrown">${I.crown} Crown champion and pay points</button>` : ''}
  </div>`;
  const j = $('tJoin'), l = $('tLeave'), c = $('tCrown');
  if (j) j.onclick = async () => { const { error } = await sb.rpc('join_tournament', { p_id: id }); error ? err(error) : (toast("You're in. Good luck!"), detail(id)); };
  if (l) l.onclick = async () => { const { error } = await sb.from('tournament_entries').delete().eq('tournament_id', id).eq('user_id', S.me.id); error ? err(error) : detail(id); };
  if (c) c.onclick = () => sheet(`<h3>Crown the champion?</h3><p class="lbl">This closes the tournament, pays ${fmt(t.join_points)} points to everyone who played and ${fmt(t.champion_points)} to #1, and tells the whole team.</p><div class="g2 mt"><button class="btn" data-close>Not yet</button><button class="btn gold" id="cGo">Crown</button></div>`, (el, close) => el.querySelector('#cGo').onclick = async () => { const { data, error } = await sb.rpc('crown_tournament', { p_id: id }); close(); error ? err(error) : (toast(data ? '@' + data + ' is champion' : 'Closed'), detail(id)); });
}
})();

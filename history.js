(function () {
  /* Vizzion: Gift history (owners). Every reward request, gallery prize, gallery claim, ranking claim, task proof and tournament win. */
  const { sb, $, esc, fmt, I, S, avatar, people, toast, err, isAdmin } = Vz;
  const T = Vz.adminTabs = Vz.adminTabs || {};
  const A = () => $('adm');
  let filt = 'all', qtxt = '', cache = null;
  const KINDS = [['all', 'All'], ['reward', 'Reward requests'], ['prize', 'Gallery prizes'], ['claim', 'Gallery claims'], ['rank', 'Ranking claims'], ['task', 'Tasks'], ['tourn', 'Tournaments'], ['points', 'Points']];
  const KLBL = { reward: 'Reward request', prize: 'Gallery prize', claim: 'Gallery claim', rank: 'Ranking claim', task: 'Task', tourn: 'Tournament win', points: 'Points awarded' };
  const ST = { pending: ['live', 'Waiting'], open: ['live', 'Waiting'], sent: ['ok', 'Sent'], approved: ['ok', 'Approved'], paid: ['ok', 'Paid'], done: ['ok', 'Done'], cancelled: ['no', 'Cancelled'], rejected: ['no', 'Rejected'], void: ['no', 'Void'], won: ['ok', 'Won'] };
  const nice = iso => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  const mon = iso => new Date(iso).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/New_York' });
  const day = d => new Date(String(d).length <= 10 ? d + 'T12:00:00' : d).toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' });

  function css() {
    if ($('ghCss')) return;
    const s = document.createElement('style'); s.id = 'ghCss';
    s.textContent = `
.gh-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.gh-tiles div{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:12px;text-align:center}
.gh-tiles b{display:block;font:700 22px 'Space Grotesk',Inter,sans-serif}
.gh-tiles span{color:var(--ink2);font:600 12px Inter,sans-serif}
.gh-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;margin:10px 0}
.gh-chips button{flex:none;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--ink2);border-radius:999px;padding:7px 12px;font:700 12px Inter,sans-serif;cursor:pointer}
.gh-chips button.on{background:var(--blue,#3D8BFF);border-color:transparent;color:#fff}
.gh-m{margin:16px 4px 6px;color:var(--ink2);font:800 11px Inter,sans-serif;letter-spacing:.8px;text-transform:uppercase}
.gh-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:11px 0;border-top:1px solid rgba(255,255,255,.07)}
.gh-row:first-child{border-top:0}
.gh-row .t{font:700 14px Inter,sans-serif}.gh-row .t a{color:inherit;text-decoration:none;cursor:pointer}
.gh-row .s{color:var(--ink2);font:500 12px Inter,sans-serif;margin-top:2px}
.gh-pill{border-radius:999px;padding:5px 10px;font:700 12px Inter,sans-serif;background:rgba(255,255,255,.07);color:var(--ink2);white-space:nowrap}
.gh-pill.ok{background:rgba(74,222,155,.14);color:#7FF0BD}.gh-pill.live{background:rgba(255,184,77,.14);color:#FFCF85}.gh-pill.no{background:rgba(255,90,122,.12);color:#FF9AAF}
`;
    document.head.appendChild(s);
  }

  async function load() {
    const ppl = await people(true);
    const h = id => (ppl[id] && ppl[id].tiktok_handle) || '';
    const safe = p => p.then(r => (r && !r.error ? r.data || [] : [])).catch(() => []);
    const [reds, extra, ranks, subs, tasks, tours] = await Promise.all([
      safe(sb.from('redemptions').select('*').order('created_at', { ascending: false }).limit(3000)),
      sb.rpc('gift_history_extra').then(r => (r && !r.error ? r.data || {} : {})).catch(() => ({})),
      safe(sb.from('rank_claims').select('*').order('created_at', { ascending: false }).limit(3000)),
      safe(sb.from('task_submissions').select('*').order('created_at', { ascending: false }).limit(3000)),
      safe(sb.from('tasks').select('*')),
      safe(sb.from('tournaments').select('*').not('champion_id', 'is', null))]);
    const tk = Object.fromEntries(tasks.map(t => [t.id, t]));
    const wins = extra.winners || [], claims = extra.claims || [], pts = extra.points || [];
    const L = [];
    for (const r of reds) L.push({ k: 'reward', at: r.created_at, who: h(r.user_id), what: r.reward_name || 'Reward', sub: fmt(r.cost || 0) + ' points' + (r.handled_at ? ' · handled ' + nice(r.handled_at) : '') + (r.note ? ' · ' + r.note : ''), st: r.status, id: r.id });
    for (const r of wins) L.push({ k: 'prize', at: r.won_at, who: String(r.handle || ''), what: r.prize || 'Gallery prize', sub: (String(r.kind || '').toLowerCase().includes('reset') ? 'Gift Gallery Reset Series' : String(r.kind || '') + ' League gallery race') + ' · week ending ' + day(r.week_end) + (r.auto ? '' : ' · set by hand'), st: 'won' });
    for (const r of claims) L.push({ k: 'claim', at: r.claimed_at, who: String(r.handle || h(r.user_id)), what: (r.league ? r.league + ' League ' : '') + 'gallery finished', sub: 'Week ending ' + day(r.week_end) + (r.reviewed_at ? ' · reviewed ' + nice(r.reviewed_at) : ''), st: r.status });
    for (const r of ranks) L.push({ k: 'rank', at: r.created_at, who: h(r.user_id), what: '#' + r.place + ' on the TikTok daily ranking', sub: day(r.day) + (r.points ? ' · ' + fmt(r.points) + ' points' : ''), st: r.status });
    for (const r of subs) { const t = tk[r.task_id] || {}; L.push({ k: 'task', at: r.created_at, who: h(r.user_id), what: t.title || t.name || 'Task', sub: (t.points ? fmt(t.points) + ' points' : 'Task proof') + (r.reviewed_at ? ' · reviewed ' + nice(r.reviewed_at) : ''), st: r.status }); }
    for (const t of tours) L.push({ k: 'tourn', at: (t.ends_on || t.created_at) + (String(t.ends_on || '').length <= 10 ? 'T23:00:00Z' : ''), who: h(t.champion_id), what: 'Won ' + t.name, sub: t.prize ? 'Prize: ' + t.prize : 'Tournament', st: 'won' });
    for (const r of pts) L.push({ k: 'points', at: r.at, who: String(r.handle || ''), what: r.reason || 'Points', sub: '', st: 'points', amt: r.amount || 0 });
    L.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return L;
  }

  T.history = async function history(fresh) {
    css();
    if (!cache || fresh) cache = await load();
    const L = cache;
    const q = qtxt.trim().replace(/^@+/, '').toLowerCase();
    const list = L.filter(x => (filt === 'all' ? x.k !== 'points' : x.k === filt) && (!q || x.who.toLowerCase().includes(q)));
    const reqs = L.filter(x => ['reward', 'claim', 'rank', 'task'].includes(x.k));
    const waiting = reqs.filter(x => x.st === 'pending' || x.st === 'open').length;
    const given = L.filter(x => x.st === 'sent' || x.st === 'paid' || x.st === 'won' || (x.k !== 'task' && x.st === 'approved')).length;
    const rowHtml = x => {
      const st = x.k === 'points' ? ['ok', '+' + fmt(x.amt) + ' pts'] : ST[String(x.st || '').toLowerCase()] || ['', x.st || ''];
      const act = x.k === 'reward' && x.st === 'pending' ? `<div class="row mt" style="gap:6px"><button class="btn ok xs" data-gh="sent" data-id="${x.id}" type="button">Mark sent</button><button class="btn no xs" data-gh="cancelled" data-id="${x.id}" type="button">Cancel & refund</button></div>` : '';
      return `<div class="gh-row">${avatar(x.who || '?', 38)}<div><div class="t"><a data-who="${esc(x.who)}">@${esc(x.who || '?')}</a> · ${esc(x.what)}</div><div class="s">${KLBL[x.k]} · ${nice(x.at)}${x.sub ? ' · ' + esc(x.sub) : ''}</div>${act}</div><span class="gh-pill ${st[0]}">${esc(st[1])}</span></div>`;
    };
    const groups = [];
    for (const x of list) { const m = mon(x.at); if (!groups.length || groups[groups.length - 1][0] !== m) groups.push([m, []]); groups[groups.length - 1][1].push(x); }
    const rows = groups.map(([m, xs]) => `<div class="gh-m">${esc(m)}</div><div class="card tight">${xs.map(rowHtml).join('')}</div>`).join('');
    A().innerHTML = `<div class="gh-tiles"><div><b>${fmt(reqs.length)}</b><span>Requests</span></div><div><b>${fmt(waiting)}</b><span>Waiting</span></div><div><b>${fmt(given)}</b><span>Gifts given</span></div></div>
      <label class="fld" style="margin:0"><input id="ghQ" placeholder="Search a creator, like @username" value="${esc(qtxt)}" autocapitalize="off" autocorrect="off"></label>
      <div class="gh-chips">${KINDS.map(([k, l]) => `<button data-f="${k}" class="${k === filt ? 'on' : ''}" type="button">${l}</button>`).join('')}</div>
      ${list.length ? rows : `<div class="card"><div class="empty">${q ? 'Nothing for @' + esc(q) + ' yet.' : 'Nothing here yet.'}</div></div>`}`;
    const v = A();
    v.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filt = b.dataset.f; T.history(); });
    v.querySelectorAll('[data-who]').forEach(a => a.onclick = () => { qtxt = a.dataset.who; T.history(); });
    const inp = $('ghQ'); let tmr = null;
    if (inp) inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(() => { qtxt = inp.value; const pos = inp.selectionStart; T.history().then(() => { const n = $('ghQ'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }); }, 250); };
    v.querySelectorAll('[data-gh]').forEach(b => b.onclick = async () => { b.disabled = true; const { error } = await sb.rpc('handle_redemption', { p_id: +b.dataset.id, p_status: b.dataset.gh, p_note: null }); error ? err(error) : toast(b.dataset.gh === 'sent' ? 'Marked sent' : 'Cancelled and refunded'); T.history(true); });
  };
})();

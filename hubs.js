(function () {
  /* Vizzion: simple menu. Groups of pages behind one menu item, moving creators between managers, and a calmer home page. */
  const { sb, $, esc, I, S, avatar, people, sheet, toast, err, go, isAdmin, isStaff, empty } = Vz;
  const P = Vz.pages;

  const HUBS = {
    compete: { sub: 'Battles, tournaments and prizes', items: [
      ['battles', 'Battles', 'battle', '1v1 battles with other creators'],
      ['tournaments', 'Tournaments', 'cup', 'Brackets and series'],
      ['tulum', 'Road to Tulum', 'rocket', 'Qualify for the April trip'],
      ['gallery', 'Gift Gallery', 'gift', 'Weekly gift goals and prizes'],
      ['livefest', 'LIVE Fest', 'fest', 'Rounds with big point prizes'],
      ['rankings', 'Daily Rankings', 'crown', 'Top US creators each day']] },
    mystats: { sub: 'How your LIVEs are going', items: [
      ['performance', 'Performance', 'chart', 'Diamonds, hours and valid days'],
      ['goals', 'Goals', 'target', "This month's levels"],
      ['recaps', 'LIVE Recaps', 'live', 'How each LIVE went']] },
    rewardhub: { sub: 'Points, badges and perks', items: [
      ['rewards', 'Rewards', 'gift', 'Turn your points into coin gifts'],
      ['achievements', 'Achievements', 'medal', "Badges you've earned"],
      ['tiers', 'Tiers', 'star', 'Your tier and what it unlocks'],
      ['refer', 'Bring a friend', 'link', 'Get paid when your friends join']] },
    fans: { sub: 'The people who support you', items: [
      ['supporters', 'Supporters', 'heart', 'Your fan club'],
      ['gifters', 'Top Gifters', 'crown', 'Who sends you the most']] },
    learnhub: { sub: 'Get better at LIVE', items: [
      ['learn', 'Training', 'book', 'Short lessons'],
      ['room', 'Training room', 'users', 'Live trainings with the team'],
      ['guides', 'LIVE Guides', 'book', 'Tips for better LIVEs'],
      ['coach', 'Vizzion Coach', 'bolt', 'Ask anything about your LIVEs']] }
  };
  const toolItems = () => [
    ...(isAdmin() ? [['@transfer', 'Transfer creators', 'users', 'Move creators to another manager']] : []),
    ['alerts', 'Creator alerts', 'bolt', 'Who needs a check-in'],
    ['notinapp', 'Not in the app', 'user', "Creators who haven't joined yet"],
    ['goals', 'Creator goals', 'target', "Everyone's monthly levels"],
    ['focus', 'Rank-up & focus', 'target', 'Who is close to ranking up'],
    ['incremental', 'Incremental', 'chart', 'Agency progress this month'],
    ['mrewards', 'Rewards & challenges', 'gift', 'Manager rewards'],
    ['recruits', 'Recruiting goal', 'rocket', 'New creators this month'],
    ['scout', 'Scout', 'target', 'Find new creators'],
    ['pipeline', 'Pipeline', 'link', 'People you are talking to'],
    ['learn', 'Training', 'book', 'Lessons for your creators'],
    ['room', 'Training room', 'users', 'Live trainings'],
    ...(isAdmin() ? [['flags', 'Owner flags', 'shield', 'Things to look at'], ['coins', 'Creator coins', 'coin', 'Points creators can redeem']] : [])
  ];

  function hub(sub, items) {
    const v = $('view');
    const list = items.filter(([k]) => k.startsWith('@') || P[k]);
    v.innerHTML = `<div class="fade hub"><p class="hub-sub">${esc(sub)}</p><div class="hub-list">${list.map(([k, l, ic, d]) => `<button class="hub-it" data-hgo="${k}"><span class="hub-ic">${I[ic] || I.star}</span><span class="hub-tx"><b>${esc(l)}</b><small>${esc(d)}</small></span><span class="hub-go">${I.chev}</span></button>`).join('')}</div></div>`;
    v.querySelectorAll('[data-hgo]').forEach(b => b.onclick = () => b.dataset.hgo === '@transfer' ? pickCreators() : go(b.dataset.hgo));
  }
  Object.entries(HUBS).forEach(([k, h]) => { P[k] = () => hub(h.sub, h.items); });
  P.tools = () => isStaff() ? hub('Everything for running your creators', toolItems()) : go('home');

  /* ---------- moving creators between managers (owners only) ---------- */
  async function groups() {
    const [ppl, ro] = await Promise.all([people(), sb.from('roster').select('handle,group_name,in_backstage')]);
    const rows = (ro.data || []).filter(r => r.in_backstage !== false);
    const g = new Map();
    Object.values(ppl).filter(m => (m.role === 'manager' || m.role === 'admin') && m.manager_group).forEach(m => { if (!g.has(m.manager_group) || m.role === 'manager') g.set(m.manager_group, { group: m.manager_group, mgr: m, n: 0 }); });
    rows.forEach(r => { if (!r.group_name) return; if (!g.has(r.group_name)) g.set(r.group_name, { group: r.group_name, mgr: null, n: 0 }); g.get(r.group_name).n++; });
    return { list: [...g.values()].sort((a, b) => b.n - a.n || a.group.localeCompare(b.group)), rows };
  }
  async function transferSheet(handles, done) {
    if (!isAdmin()) return toast('Only owners can move creators');
    const { list } = await groups();
    const who = handles.length === 1 ? '@' + handles[0] : handles.length + ' creators';
    let pick = null;
    sheet(`<h3>Move ${esc(who)} to…</h3><p class="lbl" style="margin:4px 0 12px">Pick their new manager. This moves them in the app. Backstage stays the same, so change it there too if you want both to match.</p>
      <div class="tr-list">${list.map(x => `<button class="tr-g" data-g="${esc(x.group)}">${x.mgr ? avatar(x.mgr.tiktok_handle, 36) : `<span class="hub-ic sm">${I.users}</span>`}<span class="hub-tx"><b>${esc(x.mgr ? (x.mgr.display_name || '@' + x.mgr.tiktok_handle) : x.group)}</b><small>${esc(x.group)} · ${x.n} creator${x.n === 1 ? '' : 's'}</small></span><i class="tr-dot"></i></button>`).join('') || empty('users', '', 'No managers yet.')}</div>
      <button class="btn primary block mt" id="trGo" disabled>Pick a manager</button><button class="btn block mt" data-close>Cancel</button>`, (el, close) => {
      const btn = el.querySelector('#trGo');
      el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { pick = b.dataset.g; el.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); btn.disabled = false; btn.textContent = `Move ${who} to ${b.querySelector('b').textContent}`; });
      btn.onclick = async () => {
        if (!pick) return; btn.disabled = true; btn.textContent = 'Moving…';
        let ok = 0; const bad = [];
        for (const h of handles) { const { error } = await sb.rpc('transfer_creator', { p_handle: h, p_group: pick }); error ? bad.push('@' + h + ': ' + error.message) : ok++; }
        close();
        if (bad.length) err({ message: bad.join('\n') });
        if (ok) toast(`Moved ${ok === 1 && handles.length === 1 ? '@' + handles[0] : ok + ' creator' + (ok === 1 ? '' : 's')} to ${pick}`);
        try { await people(true); } catch (e) {}
        done && done();
      };
    });
  }
  async function pickCreators() {
    const { rows } = await groups();
    const all = rows.slice().sort((a, b) => (a.group_name || '').localeCompare(b.group_name || '') || a.handle.localeCompare(b.handle));
    const sel = new Set();
    const rowHtml = r => `<label class="tr-c" data-h="${esc(r.handle)}"><input type="checkbox" value="${esc(r.handle)}">${avatar(r.handle, 34)}<span class="hub-tx"><b>@${esc(r.handle)}</b><small>${esc(r.group_name || 'No manager')}</small></span></label>`;
    sheet(`<h3>Transfer creators</h3><p class="lbl" style="margin:4px 0 10px">Tick the creators to move, then pick their new manager.</p>
      <input class="inp" id="trQ" placeholder="Search @username or manager" autocomplete="off">
      <div class="tr-list tall mt" id="trRows">${all.map(rowHtml).join('') || empty('users', '', 'No creators found.')}</div>
      <button class="btn primary block mt" id="trNext" disabled>Pick creators</button>`, (el) => {
      const next = el.querySelector('#trNext');
      const upd = () => { next.disabled = !sel.size; next.textContent = sel.size ? `Next · ${sel.size} selected` : 'Pick creators'; };
      el.querySelectorAll('.tr-c input').forEach(c => c.onchange = () => { c.checked ? sel.add(c.value) : sel.delete(c.value); c.closest('.tr-c').classList.toggle('on', c.checked); upd(); });
      el.querySelector('#trQ').oninput = e => { const q = e.target.value.trim().toLowerCase().replace(/^@/, ''); el.querySelectorAll('.tr-c').forEach(x => { x.style.display = !q || x.textContent.toLowerCase().includes(q) ? '' : 'none'; }); };
      next.onclick = () => transferSheet([...sel], () => { if (String(S.route).startsWith('tools')) P.tools(); });
    });
  }
  Vz.ui = Vz.ui || {};
  Vz.ui.transferSheet = transferSheet;
  Vz.ui.pickCreators = pickCreators;

  /* ---------- calmer home: drop the blocks that repeat other pages ---------- */
  const _home = P.home;
  if (_home) P.home = async (...a) => {
    await _home(...a);
    const tidy = () => { const v = $('view'); if (!v) return; v.querySelectorAll('#homeGoal, [data-go4="coach"]').forEach(x => x.remove()); };
    tidy(); setTimeout(tidy, 600); setTimeout(tidy, 2000);
  };
})();

/* ---------- styles for the simple menu, transfers, the owners' month view and the holiday look ---------- */
(function () {
  if (document.getElementById('hubsCss')) return;
  const st = document.createElement('style'); st.id = 'hubsCss';
  st.textContent = `
/* ---------- simple menu (Dec 2026) ---------- */
.side .side-scroll{padding-top:4px}
.side h5{margin:18px 14px 8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.side .nav{gap:14px;padding:12px 14px;margin:2px 0;border-radius:14px;font-size:15px;font-weight:600;color:var(--ink2)}
.side .nav svg{width:20px;height:20px;opacity:.85}
.side .nav.on svg{opacity:1}
.side-sep{border:0;height:1px;background:var(--line);margin:12px 14px}
.card{margin-bottom:14px}
.hero{margin-bottom:14px}

/* menu groups (Compete, My stats, Rewards, Fans, Learn, Manager tools) */
.hub-sub{color:var(--mute);font-size:14px;margin:2px 4px 14px}
.hub-list{display:flex;flex-direction:column;gap:10px}
.hub-it{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px;border-radius:20px;border:1px solid var(--line);background:linear-gradient(180deg,rgba(17,24,48,.55),rgba(12,17,32,.9));color:var(--ink);transition:border-color .15s,transform .1s}
.hub-it:hover{border-color:var(--line2)}
.hub-it:active{transform:scale(.99)}
.hub-ic{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:rgba(61,139,255,.13);color:var(--blue2)}
.hub-ic.sm{width:36px;height:36px;border-radius:12px}
.hub-ic svg{width:22px;height:22px}
.hub-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.hub-tx b{font-size:15.5px;font-weight:700}
.hub-tx small{font-size:13px;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hub-go{color:var(--dim)}
.hub-go svg{width:18px;height:18px}

/* transfer creators */
.tr-list{display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow-y:auto;margin:0 -4px;padding:0 4px}
.tr-list.tall{max-height:52vh}
.tr-g,.tr-c{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 12px;border-radius:16px;border:1px solid var(--line);background:var(--s1);color:var(--ink);cursor:pointer}
.tr-g.on,.tr-c.on{border-color:var(--blue);background:rgba(61,139,255,.12)}
.tr-c input{width:18px;height:18px;accent-color:var(--blue);flex:none}
.tr-dot{flex:none;width:18px;height:18px;border-radius:50%;border:2px solid var(--line3)}
.tr-g.on .tr-dot{border-color:var(--blue);background:radial-gradient(circle,var(--blue) 45%,transparent 50%)}

/* owners' 7-7 PM month view */
.od-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;margin-top:12px}
.od-t{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:10px 11px;border-radius:14px;border:1px solid var(--line);background:var(--s1);color:var(--ink);text-align:left}
.od-t span{font-size:11.5px;color:var(--mute);font-weight:600}
.od-t b{font:800 15px var(--hd)}
.od-t.on{border-color:var(--blue);background:rgba(61,139,255,.16)}
.od-t.best b{color:#F5C451}
.od-t.live span::after{content:" · live";color:#FF5C8A}
.od-t.zero b{color:var(--dim)}
.od-mon{display:flex;align-items:center;justify-content:space-between;gap:8px}

/* ---------- holiday look ---------- */
#season{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden}
#season i{position:absolute;top:-12px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.7);animation:snowfall linear infinite}
@keyframes snowfall{0%{transform:translate3d(0,-10px,0)}100%{transform:translate3d(var(--dx,0),105vh,0)}}
.nye #season i{background:#FFE29A;box-shadow:0 0 8px 1px rgba(255,214,120,.9);animation:twinkle ease-in-out infinite}
@keyframes twinkle{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:.9;transform:scale(1)}}
.season-chip{margin:0 8px 10px;padding:8px 12px;border-radius:12px;font-size:13px;font-weight:650;text-align:center}
.xmas .season-chip{background:linear-gradient(90deg,rgba(220,38,60,.18),rgba(34,160,90,.18));border:1px solid rgba(255,120,130,.28);color:#FFE3E6}
.nye .season-chip{background:linear-gradient(90deg,rgba(245,196,81,.2),rgba(245,196,81,.06));border:1px solid rgba(245,196,81,.4);color:#FFE7A8}
.xmas header.top::after,.nye header.top::after{content:"";position:absolute;left:0;right:0;bottom:2px;height:8px;pointer-events:none;background-size:34px 8px;background-repeat:repeat-x;animation:lights 2.4s steps(2) infinite}
.xmas header.top::after{background-image:radial-gradient(circle at 5px 4px,#FF4D5E 2.4px,transparent 3px),radial-gradient(circle at 16px 4px,#3DDC84 2.4px,transparent 3px),radial-gradient(circle at 27px 4px,#FFD15C 2.4px,transparent 3px)}
.nye header.top::after{background-image:radial-gradient(circle at 5px 4px,#FFD15C 2.2px,transparent 3px),radial-gradient(circle at 16px 4px,#F2F4FF 2.2px,transparent 3px),radial-gradient(circle at 27px 4px,#FFB547 2.2px,transparent 3px)}
@keyframes lights{50%{filter:brightness(1.7) saturate(1.3);opacity:.75}}
.xmas .side{background:linear-gradient(180deg,#121A1A 0%,#0B1022 34%,#070A14)}
.xmas .side .nav.on{background:rgba(220,38,60,.16)}
.xmas .side .nav.on svg{color:#FF7A86}
.nye .side{background:linear-gradient(180deg,#17140C 0%,#0B1022 34%,#070A14)}
.nye .side .nav.on{background:rgba(245,196,81,.15)}
.nye .side .nav.on svg{color:#F5C451}
body.xmas::before{background:radial-gradient(closest-side,rgba(220,38,60,.16),rgba(34,160,90,.06),rgba(0,0,0,0))}
body.nye::before{background:radial-gradient(closest-side,rgba(245,196,81,.18),rgba(245,196,81,0))}
.xmas .tabs button.on svg{color:#FF7A86}
.nye .tabs button.on svg{color:#F5C451}
@media(prefers-reduced-motion:reduce){#season i,.xmas header.top::after,.nye header.top::after{animation:none}#season{display:none}}
#odDay{scroll-margin-top:84px}
`;
  document.head.appendChild(st);
})();

(function () {
  /* Vizzion: holiday look. Christmas until the end of Dec 29 (ET), New Year's from Dec 30 to Jan 4, then back to normal. */
  const etNow = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute }; };
  const which = () => { const t = etNow(); if (t.m === 12 && t.d <= 29) return 'xmas'; if ((t.m === 12 && t.d >= 30) || (t.m === 1 && t.d <= 4)) return 'nye'; return ''; };
  const quiet = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function layer(kind) {
    let el = document.getElementById('season');
    if (!kind) { el && el.remove(); return; }
    if (el && el.dataset.k === kind) return;
    el && el.remove();
    el = document.createElement('div'); el.id = 'season'; el.dataset.k = kind; el.setAttribute('aria-hidden', 'true');
    const n = quiet() ? 0 : (innerWidth < 700 ? 26 : 44);
    let h = '';
    for (let i = 0; i < n; i++) {
      const x = Math.random() * 100, s = kind === 'xmas' ? 2 + Math.random() * 3.5 : 1.5 + Math.random() * 2.5, dur = kind === 'xmas' ? 9 + Math.random() * 12 : 2.5 + Math.random() * 4, dl = -Math.random() * 20, o = .35 + Math.random() * .5, y = Math.random() * 100;
      h += kind === 'xmas'
        ? `<i style="left:${x.toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;opacity:${o.toFixed(2)};animation-duration:${dur.toFixed(1)}s;animation-delay:${dl.toFixed(1)}s;--dx:${(Math.random() * 60 - 30).toFixed(0)}px"></i>`
        : `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;animation-duration:${dur.toFixed(1)}s;animation-delay:${dl.toFixed(1)}s"></i>`;
    }
    el.innerHTML = h;
    document.body.insertBefore(el, document.body.firstChild);
  }

  function chipText(kind) {
    const t = etNow();
    if (kind === 'xmas') return t.d === 24 ? '🎄 Merry Christmas Eve' : t.d === 25 ? '🎄 Merry Christmas' : '🎄 Happy holidays';
    if (kind === 'nye') {
      if (t.m === 12) {
        if (t.d === 31) { const left = (23 - t.h) * 60 + (60 - t.min); return left <= 60 ? `🥂 ${t.y + 1} in ${left}m` : `🥂 ${t.y + 1} in ${Math.floor(left / 60)}h ${left % 60}m`; }
        return `✨ ${t.y + 1} is almost here`;
      }
      return `🥂 Happy New Year ${t.y}`;
    }
    return '';
  }
  function chip(kind) {
    const head = document.querySelector('.side .side-head');
    let c = document.getElementById('seasonChip');
    if (!kind || !head) { c && c.remove(); return; }
    if (!c) { c = document.createElement('div'); c.id = 'seasonChip'; c.className = 'season-chip'; head.insertAdjacentElement('afterend', c); }
    c.textContent = chipText(kind);
  }

  function apply() {
    const k = which();
    document.body.classList.toggle('xmas', k === 'xmas');
    document.body.classList.toggle('nye', k === 'nye');
    layer(k); chip(k);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
  setInterval(apply, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') apply(); });
  Vz.ui = Vz.ui || {}; Vz.ui.season = which;
})();

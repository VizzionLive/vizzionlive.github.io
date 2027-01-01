/* Vizzion: Game plan. The month at a glance for the two owners: pace, this week's list, creators to push, recruiting and the calendar.
   Everything personal (names, goals, notes, dates) comes from the database and only loads for owners. */
(function () {
  const { sb, $, esc, fmt, short, I, empty, sh, S, avatar, isAdmin, sheet, go, setTitle, toast, err, copyText, dmChannel } = Vz;
  const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
  const RATES = [[70, 2], [80, 3], [90, 5], [95, 7], [100, 8], [110, 10], [120, 12], [130, 14]];
  const MGR_MIN = 8;
  let D = null, tab = 'today', busy = false;

  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const mName = m => new Date(m + '-15T12:00:00').toLocaleDateString('en-US', { month: 'long' });
  const dShort = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const cash = n => n >= 1e4 ? '$' + Math.round(n / 1e3) + 'K' : '$' + (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  const bar = (v, g, c) => `<div class="gp-bar"><i class="${c || ''}" style="width:${Math.max(0, Math.min(100, g ? v / g * 100 : 0)).toFixed(1)}%"></i></div>`;
  const hey = x => { const n = String(x.nick || '').replace(/[^A-Za-z .'-]/g, ' ').trim().split(/\s+/)[0] || ''; return n.length >= 3 && n.length <= 12 && n.toLowerCase() !== String(x.handle).toLowerCase() && !/^(the|its|official)$/i.test(n) ? 'hey ' + n[0].toUpperCase() + n.slice(1) + '!' : 'hey!'; };
  const quiet = x => x.last_day ? Math.round((new Date(D.today) - new Date(x.last_day)) / 864e5) : null;
  const lastLive = x => { if (x.live) return 'LIVE now'; const q = quiet(x); return q == null ? 'No LIVEs yet' : q <= 0 ? 'LIVE today' : q === 1 ? 'LIVE yesterday' : 'Last LIVE ' + q + ' days ago'; };
  const ownerShort = id => { const p = String((D.owners || {})[id] || 'you').replace(/^Zachary/, 'Zach').split(/\s+/); return p[0] + (p[1] ? ' ' + p[1][0] : ''); };
  const by = h => D.creators.find(c => c.handle === h);

  /* ---------- the math ---------- */
  function calc() {
    const [y, m] = D.month.split('-').map(Number), doc = D.doc || {};
    const frac = Math.max(0.0005, Math.min(1, (Date.now() - Date.UTC(y, m - 1, 1)) / (D.days * 864e5)));
    const goal = Number(doc.goal) || Number(D.last_total) || 1, total = Number(D.total) || 0, left = D.days * (1 - frac);
    const lt = Number(D.last_total) || 0, gr = lt >= 1e9 ? 1.02 : lt >= 8e8 ? 1.03 : lt >= 5e8 ? 1.04 : lt >= 3e8 ? 1.05 : lt >= 1e8 ? 1.07 : lt >= 35e6 ? 1.1 : lt >= 15e6 ? 1.15 : lt >= 8e6 ? 1.2 : lt >= 64e5 ? 1.21 : lt >= 48e5 ? 1.22 : lt >= 32e5 ? 1.27 : lt >= 16e5 ? 1.3 : 1.32;
    const base = lt / (D.ldays || 30) * D.days * gr, real = Number(D.bench) || 0;
    const lo = real || base, hi = real || base * 1.1;
    const early = frac * D.days < 3, wk = Number(D.w7) / 7;
    const rate = early ? wk : total / (frac * D.days), proj = early ? total + wk * left : total / frac;
    const tiers = RATES.map(([p, r]) => ({ p, r, lo: lo * p / 100, hi: hi * p / 100 }));
    return { frac, goal, total, left, need: left > 0.02 ? Math.max(0, goal - total) / left : 0, should: goal * frac, real, tiers, early, rate, proj, land: tiers.filter(t => proj >= t.hi).pop() || null, landLo: tiers.filter(t => proj >= t.lo).pop() || null };
  }
  const battlePct = () => { const n = D.creators.reduce((a, c) => a + Number(c.ln), 0), b = D.creators.reduce((a, c) => a + Number(c.lb), 0); return { n, b, pct: n ? Math.round(b / n * 100) : 0 }; };
  const newbies = () => D.creators.filter(c => c.dayn != null && c.dayn <= 21).sort((a, b) => a.dayn - b.dayn);
  const checks = () => (D.doc && D.doc.checks) || {};
  const autoDone = it => {
    const a = String(it.auto || ''); if (!a) return false; const [k, v] = a.split(':');
    if (k === 'total') return Number(D.total) >= Number(v);
    if (k === 'signed') return D.signed >= (v === 'goal' ? Number(D.doc.recruit) || 50 : Number(v));
    if (k === 'bench') return !!Number(D.bench);
    if (k === 'battle') { const b = battlePct(); return b.n >= 20 && b.pct >= Number(v); }
    if (k === 'calls') { const c = D.doc.calls || []; return c.length > 0 && c.every(h => checks()['call_' + h]); }
    if (k === 'newlive') { const n = newbies().filter(c => c.isnew && c.dayn > 2); return n.length > 0 && n.every(c => Number(c.lived) > 0); }
    return false;
  };
  const isDone = it => !!checks()[it.k] || autoDone(it);
  const progress = it => { const [k, v] = String(it.auto || '').split(':'); if (k === 'total') return [Number(D.total), Number(v), short(D.total) + ' of ' + short(v)]; if (k === 'signed') { const g = v === 'goal' ? Number(D.doc.recruit) || 50 : Number(v); return [D.signed, g, D.signed + ' of ' + g]; } if (k === 'battle') { const b = battlePct(); return [b.pct, Number(v), b.pct + '% of ' + v + '%, last 7 days']; } if (k === 'calls') { const c = D.doc.calls || [], n = c.filter(h => checks()['call_' + h]).length; return [n, c.length, n + ' of ' + c.length + ' called']; } return null; };
  const weekNow = () => { const w = (D.doc && D.doc.weeks) || []; return Math.max(0, w.findIndex(x => D.day >= x.from && D.day <= x.to)); };
  function weekItems() {
    const w = (D.doc && D.doc.weeks) || [], i = weekNow(), cur = w[i]; if (!cur) return { cur: null, items: [], old: [], done: 0 };
    const old = w.slice(0, i).flatMap(x => x.items).filter(x => !isDone(x) && !/sync$|cp$|top[js]?$/.test(x.k));
    return { cur, items: cur.items, old, done: cur.items.filter(isDone).length };
  }

  /* ---------- saving ---------- */
  async function put(path, val) { if (busy) return false; busy = true; const { data, error } = await sb.rpc('owner_plan_set', { p_month: D.month, p_path: path, p_value: val }); busy = false; if (error) { err(error); return false; } D.doc = data; return true; }
  const redraw = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
  const WHO = { B: 'Both', ZJ: 'Zach J', ZS: 'Zach S' };
  const whoOf = it => ((D.doc.who || {})[it.k]) || it.w || 'B';

  /* ---------- a ready text, copy and send ---------- */
  function text(x, msg, sub) {
    if (ui._growth && ui._growth.textSheet) return ui._growth.textSheet(x, msg, sub);
    copyText(msg, 'Copied');
  }
  const TX = {
    call: x => `${hey(x)} hope you had a good new year. you were doing so well in november and I want to get you back there this month. can you hop on a quick call today or tomorrow?`,
    push: x => `${hey(x)} checking in on your month. I think you can do a lot more than last month. when are you on next? I'll line up a battle for you`,
    fresh: x => Number(x.lived) ? `${hey(x)} how are your first LIVEs going? tell me when you're on next and I'll get you a battle` : `${hey(x)} welcome to Vizzion. what time are you going LIVE today? tell me and I'll come in and help you get your first battle`
  };

  /* ---------- tab 1: this week ---------- */
  function itemHtml(it, old) {
    const c = checks()[it.k], done = isDone(it), p = progress(it), who = whoOf(it);
    const sub = done && c ? 'Done by ' + esc(ownerShort(c.by)) + ' · ' + Vz.ago(c.at) : done ? 'Done' : esc(it.s || '');
    const link = it.tab ? { creators: 'Open creators', recruiting: 'Open recruiting', calendar: 'Open calendar' }[it.tab] : it.go ? 'Open daily plan' : it.act === 'bench' ? 'Enter the target' : '';
    return `<div class="gp-it ${done ? 'on' : ''}"><button class="gp-c" type="button" data-chk="${esc(it.k)}" aria-pressed="${done}" aria-label="${done ? 'Undo' : 'Done'}: ${esc(it.t)}">${I.check}</button>
      <div class="gp-b"><div class="row between" style="gap:10px;align-items:flex-start"><div class="gp-t">${esc(it.t)}</div><button class="gm-who w${who}" type="button" data-who="${esc(it.k)}" aria-label="Who: ${WHO[who]}. Tap to change">${WHO[who]}</button></div>${sub ? `<div class="lbl" style="margin:2px 0 0">${sub}</div>` : ''}
      ${p && !done ? `<div class="gp-cnt">${bar(p[0], p[1])}<b style="font-size:12.5px">${p[2]}</b></div>` : ''}
      ${link && !done ? `<button class="gp-more" type="button" data-lk="${it.tab ? 'tab:' + it.tab : it.go ? 'go:' + it.go : 'bench'}">${link} ${I.chev}</button>` : ''}</div></div>`;
  }
  function chart(c) {
    const need = c.goal / D.days, mx = Math.max(need * 1.25, ...D.daily.map(x => Number(x.d)));
    return `<div class="card"><div class="row between"><b>Each day</b><span class="lbl">Line is ${short(need)} a day</span></div><div class="gm-ch" role="img" aria-label="Diamonds each day this month">${Array.from({ length: D.days }, (_, i) => { const k = D.month + '-' + String(i + 1).padStart(2, '0'), x = D.daily.find(z => String(z.day).slice(0, 10) === k), v = x ? Number(x.d) : 0; return `<i class="${i + 1 > D.day ? 'f' : v >= need ? 'g' : i + 1 === D.day ? 'n' : ''}" style="height:${i + 1 > D.day ? 3 : Math.max(3, v / mx * 100).toFixed(1)}%" title="${dShort(k)}: ${fmt(v)}"></i>`; }).join('')}<u style="bottom:${(need / mx * 100).toFixed(1)}%"></u></div><div class="row between lbl" style="margin-top:6px"><span>1</span><span>${Math.round(D.days / 2)}</span><span>${D.days}</span></div></div>`;
  }
  function week7() {
    const a = Number(D.w7), b = Number(D.w7p), ch = b ? (a - b) / b * 100 : 0;
    const mv = D.creators.map(x => ({ ...x, df: Number(x.d7) - Number(x.p7) })).filter(x => Math.abs(x.df) >= 15000), up = mv.filter(x => x.df > 0).sort((p, q) => q.df - p.df).slice(0, 3), dn = mv.filter(x => x.df < 0).sort((p, q) => p.df - q.df).slice(0, 3), bp = battlePct();
    const row = (x, c) => `<button class="gm-mv" type="button" data-cr="${esc(x.handle)}">${avatar(x.handle, 28)}<em>@${esc(x.handle)}</em><b class="${c}">${x.df > 0 ? '+' : '−'}${short(Math.abs(x.df))}</b></button>`;
    return `<div class="card"><div class="row between"><b>Last 7 days</b><span class="chip ${ch >= 0 ? 'green' : 'red'}">${ch >= 0 ? '+' : '−'}${Math.abs(Math.round(ch))}%</span></div><div class="lbl" style="margin-top:4px">${short(a)} diamonds, ${short(a / 7)} a day. The 7 days before did ${short(b)}.</div>
      <div class="gm-two">${up.length ? `<div><div class="cap">Going up</div>${up.map(x => row(x, 'u')).join('')}</div>` : ''}${dn.length ? `<div><div class="cap">Going down</div>${dn.map(x => row(x, 'd')).join('')}</div>` : ''}</div>
      <div class="gp-num" style="border-top:1px solid var(--line);margin-top:12px;padding:12px 0 0"><div class="row between"><span>LIVEs with a battle</span><b>${bp.pct}% <em>/ 90%</em></b></div>${bar(bp.pct, 90)}<small>${bp.n - bp.b} of ${bp.n} LIVEs had none</small></div></div>`;
  }
  function tiersCard(c) {
    return `<div class="card"><div class="row between"><b>Bonus tiers</b><button class="btn xs" type="button" data-lk="bench">${c.real ? 'Edit target' : 'Enter real target'}</button></div>
      <div class="lbl" style="margin-top:4px">${c.real ? 'From Backstage\'s target of ' + short(c.real) + '.' : 'Estimates until Backstage posts this month\'s target.'}</div>
      <div class="gm-ti">${c.tiers.slice().reverse().map(t => { const hit = c.total >= t.hi, on = !hit && c.proj >= t.hi, mb = !hit && !on && c.proj >= t.lo; return `<div class="${hit ? 'h' : ''}"><b>${t.r}%</b><span>${c.real ? short(t.lo) : short(t.lo) + ' to ' + short(t.hi)}<small>pays about ${c.real ? cash(t.lo * t.r / 1e4) : cash(t.lo * t.r / 1e4) + ' to ' + cash(t.hi * t.r / 1e4)}</small></span><em class="chip ${hit ? 'green' : on ? 'blue' : mb ? 'gold' : ''}">${hit ? 'Hit' : on ? 'On pace' : mb ? 'Maybe' : short(t.hi - c.total) + ' to go'}</em></div>`; }).join('')}</div></div>`;
  }
  function tToday(c) {
    const w = weekItems(), cps = D.doc.cps || [], up = events().filter(e => e.d >= D.today).slice(0, 3);
    return `${w.cur ? `${sh('This week: ' + esc(w.cur.t), esc(w.cur.s || ''), `<span class="lbl" style="white-space:nowrap">${w.done} of ${w.items.length}</span>`)}<div class="card gp-card">${w.items.map(x => itemHtml(x)).join('')}</div>` : ''}
      ${w.old.length ? `${sh('Left over from before', '')}<div class="card gp-card">${w.old.map(x => itemHtml(x, 1)).join('')}</div>` : ''}
      ${up.length ? `${sh('Coming up', '', '<button class="btn xs" type="button" data-lk="tab:calendar">Calendar</button>')}<div class="card gp-card">${up.map(evRow).join('')}</div>` : ''}
      ${sh('How it\'s going', '')}
      <div class="gm-cp">${cps.map(([d, v]) => { const ok = c.total >= v, past = D.day > d; return `<div class="card ${ok ? 'ok' : past ? 'no' : ''}"><div class="lbl">By ${new Date(D.month + '-' + String(d).padStart(2, '0') + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div><b>${short(v)}</b><small>${ok ? 'Hit' : past ? 'Missed' : short(v - c.total) + ' to go'}</small></div>`; }).join('')}</div>
      ${chart(c)}${week7()}${tiersCard(c)}`;
  }

  /* ---------- tab 2: creators ---------- */
  const goalOf = h => Number((D.doc.goals || {})[h]) || 0;
  function crRow(x, c) {
    const g = goalOf(x.handle), want = g * c.frac, pace = g ? Number(x.cur) / Math.max(want, 1) : 0, st = !g ? '' : Number(x.cur) >= g ? ['Hit', 'green'] : c.early && pace < 1 ? ['', ''] : pace >= 1 ? ['On pace', 'green'] : pace >= 0.7 ? ['Close', 'gold'] : ['Behind', 'red'];
    return `<div class="gm-cr"><button class="gm-ca" type="button" data-cr="${esc(x.handle)}">${avatar(x.handle, 40)}<span class="hub-tx"><b>${esc(x.nick)}</b><small class="${quiet(x) > 2 && !x.live ? 'gp-w' : ''}">${lastLive(x)}${x.mgr ? ' · ' + esc(x.mgr) : ''}</small></span></button>${st && st[0] ? `<em class="chip ${st[1]}">${st[0]}</em>` : ''}
      <div class="gm-cb">${bar(Number(x.cur), g, st && st[1] === 'red' ? 'r' : '')}<button type="button" data-goal="${esc(x.handle)}" aria-label="Change goal">${short(x.cur)} <em>/ ${g ? short(g) : 'set goal'}</em></button></div></div>`;
  }
  function tCreators(c) {
    const top = (D.doc.top || []).map(by).filter(Boolean), goals = Object.keys(D.doc.goals || {}), mid = goals.filter(h => !(D.doc.top || []).includes(h)).map(by).filter(Boolean);
    const behind = x => { const g = goalOf(x.handle); return g ? Number(x.cur) / (g * c.frac) : 9; };
    mid.sort((a, b) => c.early ? goalOf(b.handle) - goalOf(a.handle) : behind(a) - behind(b));
    const sum = l => l.reduce((a, x) => a + Number(x.cur), 0), gs = l => l.reduce((a, x) => a + goalOf(x.handle), 0);
    const calls = (D.doc.calls || []).map(by).filter(Boolean), notes = D.doc.notes || {};
    const slip = D.creators.filter(x => !(D.doc.calls || []).includes(x.handle) && Number(x.p7) >= 40000 && Number(x.d7) < Number(x.p7) * 0.5).sort((a, b) => (b.p7 - b.d7) - (a.p7 - a.d7)).slice(0, 8);
    return `${sh('Your top ' + top.length, short(sum(top)) + ' of ' + short(gs(top)) + '. They carry the month.')}
      <div class="card gp-card">${top.map(x => crRow(x, c) + `<button class="gm-note" type="button" data-note="${esc(x.handle)}">${notes[x.handle] ? `<b>${esc(notes[x.handle])}</b>` : `${I.cal} Add LIVE times and battles this week`}</button>`).join('')}</div>
      ${calls.length ? `${sh('Win them back', 'They dropped the most from ' + mName(prevM(2)) + ' to ' + mName(prevM(1)))}<div class="card gp-card">${calls.map(x => { const k = 'call_' + x.handle, d = !!checks()[k]; return `<div class="gp-it ${d ? 'on' : ''}"><button class="gp-c" type="button" data-chk="${esc(k)}" aria-pressed="${d}" aria-label="Called ${esc(x.handle)}">${I.check}</button><div class="gp-b"><div class="row between" style="gap:10px"><div style="min-width:0"><div class="gp-t">@${esc(x.handle)}</div><div class="lbl">${short(x.prev)} → ${short(x.last)} · ${d && checks()[k].at ? 'called ' + Vz.ago(checks()[k].at) + ' · ' : ''}${Number(x.cur) ? short(x.cur) + ' this month' : lastLive(x)}</div></div><button class="gp-txt" type="button" data-tx="call:${esc(x.handle)}" style="border:0">Text</button></div></div></div>`; }).join('')}</div>` : ''}
      ${slip.length ? `${sh('Slowing down now', 'Made less than half of what they did the week before')}<div class="card gp-card">${slip.map(x => `<div class="gp-p"><button class="gm-ca" type="button" data-cr="${esc(x.handle)}">${avatar(x.handle, 36)}<span class="hub-tx"><b>${esc(x.nick)}</b><small>${short(x.p7)} → ${short(x.d7)} · ${lastLive(x)}</small></span></button><button class="gp-txt" type="button" data-tx="push:${esc(x.handle)}" style="border:0">Text</button></div>`).join('')}</div>` : ''}
      ${sh('Next ' + mid.length, short(sum(mid)) + ' of ' + short(gs(mid)) + (c.early ? '' : '. Furthest behind first.'))}<div class="card gp-card">${mid.map(x => crRow(x, c)).join('')}</div>
      <p class="lbl" style="margin:10px 4px 0">Only you two can see these goals. Tap one to change it.</p>`;
  }
  const prevM = n => { const [y, m] = D.month.split('-').map(Number), d = new Date(y, m - 1 - n, 15); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };

  /* ---------- tab 3: recruiting ---------- */
  function tRec(c) {
    const goal = Number(D.doc.recruit) || 50, mgN = Math.min(goal, Number(D.doc.mgr_need) || Math.round(goal * 0.6)), ms = D.managers.filter(m => m.admin || m.creators || m.signed), us = ms.filter(m => m.admin), mg = ms.filter(m => !m.admin).sort((a, b) => b.signed - a.signed || b.creators - a.creators);
    const su = us.reduce((a, m) => a + m.signed, 0), smg = mg.reduce((a, m) => a + m.signed, 0), left = Math.max(1, Math.ceil(c.left)), toGo = Math.max(0, goal - D.signed), nb = newbies();
    const row = (m, g) => `<div class="gp-num"><div class="row between"><span>${esc(m.name.replace(/^./, x => x.toUpperCase()))}</span><b>${m.signed} ${g ? `<em>/ ${g}</em>` : ''}</b></div>${g ? bar(m.signed, g, m.signed >= g ? 'gr' : '') : ''}${m.signed ? `<small>${m.lived} of ${m.signed} went LIVE already</small>` : ''}</div>`;
    return `<div class="card"><div class="row between"><div><div class="cap">New creators</div><div class="gm-big">${D.signed}<em> / ${goal}</em></div></div><div style="text-align:right"><div class="lbl">${toGo ? toGo + ' to go' : 'Goal hit'}</div>${toGo ? `<b>${(toGo / left).toFixed(1)} a day</b>` : ''}</div></div>${bar(D.signed, goal)}
        <div class="g2 mt"><div class="gm-sp"><b>${su} <em>/ ${goal - mgN}</em></b><span>You two</span></div><div class="gm-sp"><b>${smg} <em>/ ${mgN}</em></b><span>Managers</span></div></div></div>
      <div class="g2 mb"><button class="btn primary" type="button" data-lk="go:leads">Open leads</button><button class="btn" type="button" data-copy="mgr">Manager message</button></div>
      ${sh('New and need a hand', 'First 3 weeks. Get them LIVE and into a battle fast.')}<div class="card gp-card">${nb.slice(0, 20).map(x => `<div class="gp-p"><button class="gm-ca" type="button" data-cr="${esc(x.handle)}">${avatar(x.handle, 36)}<span class="hub-tx"><b>${esc(x.nick)}</b><small class="${Number(x.lived) ? '' : 'gp-w'}">Day ${x.dayn} · ${Number(x.lived) ? 'LIVE ' + plural(Number(x.lived), 'day') : 'Not LIVE yet'}${x.mgr ? ' · ' + esc(x.mgr) : ''}</small></span></button><button class="gp-txt" type="button" data-tx="fresh:${esc(x.handle)}" style="border:0">Text</button></div>`).join('') || empty('users', '', 'Nobody new in the last 3 weeks.')}</div>
      ${sh('Managers', MGR_MIN + ' each is the minimum')}<div class="card">${mg.map(m => row(m, MGR_MIN)).join('')}</div>
      ${sh('You two', '')}<div class="card">${us.map(m => row(m)).join('')}</div>`;
  }
  function mgrMsg(c) {
    const goal = Number(D.doc.recruit) || 50, need = Number(D.doc.mgr_need) || Math.round(goal * 0.6), mn = mName(D.month);
    return `hey everyone, here's the plan for ${mn.toLowerCase()}\n\nwe need ${goal} new creators this month and ${need} of them have to come from you guys. the minimum is still ${MGR_MIN} each, 2 a week. try to get most of them in the first two weeks so they have time to count\n\nalso every live needs a battle. our creators make way more in the lives where they battle, so set it up before they go on\n\nevery new creator should go live within 2 days of joining. if someone goes quiet for 3 days text them right away\n\ntell me who you're talking to right now and who you need help with`;
  }

  /* ---------- tab 4: calendar ---------- */
  const events = () => Object.entries((D.doc && D.doc.events) || {}).filter(([, e]) => e && e.d && e.t).map(([id, e]) => ({ id, ...e })).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (b.big || 0) - (a.big || 0));
  const evRow = e => { const d = new Date(e.d + 'T12:00:00'), past = e.d < D.today; return `<button class="gm-ev ${e.big ? 'b' : ''} ${past ? 'p' : ''} ${e.d === D.today ? 'n' : ''}" type="button" data-ev="${esc(e.id)}"><span><small>${d.toLocaleDateString('en-US', { weekday: 'short' })}</small><b>${d.getDate()}</b></span><span class="hub-tx"><b>${esc(e.t)}</b>${e.s ? `<small>${esc(e.s)}</small>` : ''}</span>${I.chev}</button>`; };
  function tCal() {
    const ev = events(), nx = ev.filter(e => e.d >= D.today), old = ev.filter(e => e.d < D.today);
    return `<button class="btn primary block mb" type="button" data-ev="new">${I.plus} Add something</button><div class="card gp-card">${nx.map(evRow).join('') || empty('cal', '', 'Nothing coming up.')}</div>${old.length ? `${sh('Already happened', '')}<div class="card gp-card">${old.reverse().map(evRow).join('')}</div>` : ''}<p class="lbl" style="margin:10px 4px 0">Tap anything to move it or change it. Creators and managers don't see this.</p>`;
  }
  function evSheet(id) {
    const isNew = id === 'new', e = isNew ? { d: D.today, t: '', s: '' } : events().find(x => x.id === id); if (!e) return;
    sheet(`<h3>${isNew ? 'Add to the calendar' : 'Change this'}</h3><label class="fld mt"><span>What</span><input id="gmT" maxlength="80" value="${esc(e.t)}"></label><label class="fld"><span>Day</span><input id="gmD" type="date" min="${D.month}-01" max="${D.month}-${D.days}" value="${esc(e.d)}"></label><label class="fld"><span>Time or details</span><input id="gmS" maxlength="140" value="${esc(e.s || '')}"></label><button class="btn primary block" id="gmY">Save</button>${isNew ? '' : '<button class="btn block mt" id="gmX">Take it off</button>'}`, (el, close) => {
      el.querySelector('#gmY').onclick = async () => { const t = el.querySelector('#gmT').value.trim(), d = el.querySelector('#gmD').value, s = el.querySelector('#gmS').value.trim(); if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('Add a name and a day'); const k = isNew ? 'e' + Date.now().toString(36) : id; if (await put(['events', k], { d, t, s, ...(e.big ? { big: 1 } : {}) })) { close(); toast('Saved'); redraw(); } };
      const x = el.querySelector('#gmX'); if (x) x.onclick = async () => { if (await put(['events', id], null)) { close(); toast('Taken off'); redraw(); } };
    });
  }

  /* ---------- small sheets ---------- */
  const parseN = s => { const m = String(s).replace(/[, ]/g, '').match(/^([\d.]+)([kKmM]?)$/); return m ? Math.round(Number(m[1]) * (/k/i.test(m[2]) ? 1e3 : /m/i.test(m[2]) ? 1e6 : 1)) : NaN; };
  function ask(title, sub, val, save, ph) { sheet(`<h3>${title}</h3><p class="lbl mt">${sub}</p><input class="inp mt" id="gmV" value="${esc(val)}" placeholder="${esc(ph || '')}" autocomplete="off"><button class="btn primary block mt" id="gmY">Save</button>`, (el, close) => { el.querySelector('#gmY').onclick = async () => { if (await save(el.querySelector('#gmV').value.trim())) { close(); toast('Saved'); redraw(); } }; }); }
  const benchSheet = () => ask('January\'s real target'.replace('January', mName(D.month)), 'In Backstage: Revenue, Incentives, Incremental revenue incentive, Rules. It\'s the number next to Diamond benchmark. This also updates the managers\' Incremental page.', D.bench ? short(D.bench) : '', async v => { const n = parseN(v); if (!(n >= 1e5 && n <= 1e10)) { toast('Type it like 29.4M'); return false; } const { error } = await sb.rpc('incremental_set', { p: { benchmark: n, levels: RATES.map(([p], i) => ({ label: 'Level ' + (i + 1), rate: p })) } }); if (error) { err(error); return false; } D.bench = n; return true; }, '29.4M');

  /* ---------- page ---------- */
  function draw() {
    const c = calc(), doc = D.doc || {}, mn = mName(D.month);
    if (!doc.weeks) { $('view').innerHTML = `<div class="card">${empty('target', mn + ' isn\'t set up yet', 'This makes a new goal from last month\'s total, fresh creator goals and a clean list.')}<button class="btn primary block mt" id="gmStart">Start ${mn}</button></div>`; $('gmStart').onclick = async () => { const { error } = await sb.rpc('owner_plan_start'); if (error) return err(error); P.month(); }; return; }
    const df = c.total - c.should, near = Math.abs(df) < c.goal * 0.008;
    const land = c.land ? c.land.r + '%' : c.landLo ? c.landLo.r + '%' : 'under 2%';
    $('view').innerHTML = `<div class="fade gp gm">
      <div class="hero"><div class="row between"><div class="cap" style="color:#9CC3FF">${mn} · day ${D.day} of ${D.days}</div><button class="btn xs ghost" type="button" data-lk="goal">Goal ${short(c.goal)}</button></div>
        <div class="gm-big" style="margin-top:6px">${short(c.total)}<em> / ${short(c.goal)}</em></div>
        <div class="gm-tr"><i style="width:${Math.min(100, c.total / c.goal * 100).toFixed(1)}%"></i><u style="left:${(c.frac * 100).toFixed(1)}%"></u></div>
        <p class="lbl" style="margin:10px 0 0">${c.total >= c.goal ? 'Goal hit. Everything from here is extra.' : near ? 'Right on pace.' : df > 0 ? `<b style="color:#8FF0C4">${short(df)} ahead</b> of where you need to be right now.` : `<b style="color:#FFB0B9">${short(-df)} behind</b> where you need to be right now.`}</p>
        <div class="g3 gm-st"><div><b>${short(c.need)}</b><span>needed a day</span></div><div><b>${short(c.rate)}</b><span>${c.early ? 'a day, last 7 days' : 'a day so far'}</span></div><div><b>${land}</b><span>tier at this pace</span></div></div></div>
      <div class="chips mb gm-tabs" role="tablist">${[['today', 'This week'], ['creators', 'Creators'], ['recruiting', 'Recruiting'], ['calendar', 'Calendar']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
      ${tab === 'creators' ? tCreators(c) : tab === 'recruiting' ? tRec(c) : tab === 'calendar' ? tCal() : tToday(c)}</div>`;
    wire(c);
  }
  function wire(c) {
    const v = $('view'), all = (D.doc.weeks || []).flatMap(w => w.items), on = (s, f) => v.querySelectorAll(s).forEach(x => x.onclick = () => f(x));
    on('[data-tab]', x => { tab = x.dataset.tab; draw(); window.scrollTo(0, 0); });
    on('[data-chk]', async x => { const k = x.dataset.chk, it = all.find(i => i.k === k); if (it && !checks()[k] && autoDone(it)) return toast('This one ticks itself'); if (await put(['checks', k], checks()[k] ? null : true)) { redraw(); const w = weekItems(); if (checks()[k] && w.items.length && w.done === w.items.length && Vz.confetti) Vz.confetti(80); } });
    on('[data-who]', async x => { const it = all.find(i => i.k === x.dataset.who), o = ['B', 'ZJ', 'ZS'], n = o[(o.indexOf(whoOf(it)) + 1) % 3]; if (await put(['who', it.k], n)) redraw(); });
    on('[data-lk]', x => { const [a, b] = x.dataset.lk.split(':'); if (a === 'tab') { tab = b; draw(); window.scrollTo(0, 0); } else if (a === 'go') go(b); else if (a === 'bench') benchSheet(); else if (a === 'goal') ask(mName(D.month) + ' goal', 'Total diamonds for the whole agency.', short(c.goal), async s => { const n = parseN(s); if (!(n >= 1e5 && n <= 1e10)) { toast('Type it like 40M'); return false; } return put(['goal'], n); }, '40M'); });
    on('[data-cr]', x => go('creator/' + x.dataset.cr));
    on('[data-ev]', x => evSheet(x.dataset.ev));
    on('[data-goal]', x => { const h = x.dataset.goal, g = goalOf(h); ask('Goal for @' + esc(h), 'This month. Last month they did ' + short(by(h).last) + '.', g ? short(g) : '', async s => { const n = parseN(s); if (!(n >= 1000 && n <= 1e9)) { toast('Type it like 1.5M or 300K'); return false; } return put(['goals', h], n); }, '1.5M'); });
    on('[data-note]', x => { const h = x.dataset.note; ask('@' + esc(h), 'When they\'re LIVE this week and who they\'re battling. You both see this.', (D.doc.notes || {})[h] || '', s => put(['notes', h], s ? s.slice(0, 300) : null), 'Tue 9 PM vs @name, Thu 10 PM'); });
    on('[data-tx]', x => { const [k, h] = x.dataset.tx.split(':'), p = by(h); if (p) text(p, TX[k](p), lastLive(p)); });
    on('[data-copy]', () => sheet(`<h3>Message for your managers</h3><label class="fld mt"><span>Edit it if you want</span><textarea id="gmM" rows="13">${esc(mgrMsg(c))}</textarea></label><button class="btn primary block" id="gmY">Copy</button>`, el => { el.querySelector('#gmY').onclick = () => copyText(el.querySelector('#gmM').value, 'Copied. Paste it in your manager chat.'); }));
  }
  async function load() { const { data, error } = await sb.rpc('owner_plan_get'); if (error) throw error; D = data; return data; }
  P.month = async () => {
    if (!isAdmin()) return go('home');
    setTitle('Game plan');
    try { await load(); } catch (e) { return err(e); }
    if (!D || !String(S.route).startsWith('month')) return;
    draw();
  };
  document.addEventListener('visibilitychange', async () => { if (document.hidden || !D || !String(S.route).startsWith('month') || document.querySelector('#sheet:not(.hide)')) return; try { await load(); if (String(S.route).startsWith('month')) redraw(); } catch (e) {} });

  const _home = P.home;
  if (_home) P.home = async (...a) => {
    await _home(...a);
    try {
      if (S.route !== 'home' || !isAdmin() || S.preview) return;
      await load(); if (!D || S.route !== 'home' || document.getElementById('gmHome')) return;
      const c = D.doc && D.doc.weeks ? calc() : null, w = c ? weekItems() : null, df = c ? c.total - c.should : 0, v = $('view').firstElementChild || $('view');
      const el = document.createElement('button'); el.id = 'gmHome'; el.type = 'button'; el.className = 'hub-it mb gp-home';
      el.innerHTML = `<span class="hub-ic">${I.target}</span><span class="hub-tx"><b>${mName(D.month)} game plan</b><small>${c ? `${short(c.total)} of ${short(c.goal)} · ${df >= 0 ? short(df) + ' ahead' : short(-df) + ' behind'} · ${w.items.length - w.done} left this week` : 'Tap to set up the month'}</small></span><span class="hub-go">${I.chev}</span>`;
      el.onclick = () => go('month'); v.prepend(el);
    } catch (e) { console.warn(e); }
  };
  ui._month = { calc, set: d => { D = d; }, draw, tab: t => { tab = t; } };

  const st = document.createElement('style'); st.id = 'monthCss';
  st.textContent = `
.gm-big{font:800 38px/1.05 var(--hd);letter-spacing:-.02em}.gm-big em{font-style:normal;font-size:20px;color:var(--mute);letter-spacing:0}
.gm-tr{position:relative;height:12px;border-radius:9px;background:rgba(125,180,255,.16);margin-top:14px}.gm-tr i{display:block;height:100%;border-radius:9px;background:var(--grad);min-width:12px}.gm-tr u{position:absolute;top:-4px;bottom:-4px;width:2px;background:#fff;border-radius:2px}
.gm-st{margin-top:16px;padding-top:14px;border-top:1px solid rgba(125,180,255,.18)}.gm-st b{display:block;font:800 20px var(--hd)}.gm-st span{font-size:12px;color:#B3C5EE}
.gm-tabs{position:sticky;top:0;z-index:5}.gm .gm-tabs{display:grid;grid-template-columns:repeat(4,auto);gap:6px;overflow:visible}.gm-tabs button{min-height:42px;padding:8px 4px;font-size:13.5px;backdrop-filter:blur(10px);background:rgba(13,20,40,.86)}.gm-tabs button.on{background:#17305f}
.gm-who{flex:none;border:1px solid var(--line2);background:transparent;color:var(--mute);border-radius:999px;font-size:12px;font-weight:700;padding:5px 10px;position:relative}.gm-who::after{content:"";position:absolute;inset:-9px -4px}.gm-who.wZJ{color:#A9CCFF;border-color:rgba(61,139,255,.45)}.gm-who.wZS{color:var(--gold2);border-color:rgba(245,196,81,.4)}
.gp-it.on .gm-who{opacity:.5}
.gm-cp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}.gm-cp .card{margin:0;padding:12px 14px}.gm-cp b{display:block;font:800 20px var(--hd);margin:2px 0}.gm-cp small{font-size:12px;color:var(--mute)}.gm-cp .ok small{color:var(--green)}.gm-cp .no small{color:var(--red)}
.gm-ch{position:relative;display:flex;align-items:flex-end;gap:2px;height:120px;margin-top:14px}.gm-ch i{flex:1;border-radius:3px 3px 0 0;background:rgba(125,180,255,.45)}.gm-ch i.n{background:var(--blue)}.gm-ch i.g{background:var(--green)}.gm-ch i.f{background:rgba(125,180,255,.14)}.gm-ch u{position:absolute;left:0;right:0;border-top:2px dashed rgba(255,255,255,.45)}
.gm-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin-top:14px}.gm-mv{display:flex;align-items:center;gap:8px;width:100%;background:none;border:0;color:var(--ink);padding:7px 0;text-align:left;font-size:13.5px}.gm-mv em{font-style:normal;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gm-mv b.u{color:var(--green)}.gm-mv b.d{color:#FFB0B9}
.gm-ti{margin-top:8px}.gm-ti>div{display:grid;grid-template-columns:46px 1fr auto;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}.gm-ti>div:first-child{border-top:0}.gm-ti b{font:800 17px var(--hd)}.gm-ti span{font-size:14px;font-weight:600}.gm-ti small{display:block;color:var(--mute);font-weight:500;font-size:12.5px}.gm-ti em{font-style:normal}
.gm-cr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 10px;align-items:center;padding:14px 0;border-top:1px solid var(--line)}.gm-cr:first-child{border-top:0}.gm-cr>em{font-style:normal}
.gm-ca{display:flex;align-items:center;gap:12px;min-width:0;flex:1;background:none;border:0;color:var(--ink);text-align:left;padding:0}.gm-ca .gp-w{color:var(--gold)}
.gm-cb{grid-column:1/-1;display:flex;align-items:center;gap:12px}.gm-cb button{background:none;border:0;color:var(--ink);font:700 14px var(--hd);padding:6px 0;white-space:nowrap}.gm-cb em{font-style:normal;color:var(--mute);font-weight:600}
.gm .gp-bar i.r{background:#FF8A97}.gm .gp-bar i.gr{background:var(--green)}
.gm-note{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:var(--s2);border:1px dashed var(--line2);border-radius:12px;color:var(--mute);padding:11px 13px;font-size:13.5px;margin-bottom:14px}.gm-note b{color:var(--ink);font-weight:600;white-space:pre-wrap}.gm-note svg{width:17px;height:17px;flex:none}
.gm-sp{background:var(--s2);border:1px solid var(--line);border-radius:14px;padding:11px 13px}.gm-sp b{display:block;font:800 19px var(--hd)}.gm-sp em{font-style:normal;color:var(--mute);font-size:13px}.gm-sp span{font-size:12.5px;color:var(--mute)}
.gm-ev{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);color:var(--ink);padding:12px 0}.gm-ev:first-child{border-top:0}.gm-ev>span:first-child{flex:none;width:44px;text-align:center;background:var(--s2);border:1px solid var(--line);border-radius:12px;padding:5px 0}.gm-ev>span:first-child small{display:block;font-size:11px;color:var(--mute)}.gm-ev>span:first-child b{font:800 17px var(--hd)}.gm-ev .hub-tx small{white-space:normal}.gm-ev .hub-tx b{white-space:normal}.gm-ev>svg{width:16px;height:16px;color:var(--mute);flex:none}.gm-ev.b>span:first-child{background:rgba(245,196,81,.12);border-color:rgba(245,196,81,.4)}.gm-ev.n>span:first-child{background:rgba(61,139,255,.2);border-color:var(--blue)}.gm-ev.p{opacity:.55}
`;
  document.head.appendChild(st);
})();

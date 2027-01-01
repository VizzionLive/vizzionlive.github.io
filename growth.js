/* Vizzion: Daily plan (owners' and managers' checklist built from live data), Leads (shared DM list that counts itself) and the First 14 days card for new creators.
   Managers and creators only see their parts once an owner switches them on from the Daily plan page. */
(function () {
  const { sb, $, esc, fmt, short, I, ico, empty, sh, S, avatar, isAdmin, isStaff, sheet, go, setTitle, toast, err, copyText, dmChannel } = Vz;
  const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
  const GOAL = () => isAdmin() ? 50 : 10;
  const AGENCY_GOAL = { diamonds: 40e6, c200: 36, recruits: 50, first: 60, battle: 90 };
  let D = null;

  const nameOf = x => { const n = String(x.nick || '').replace(/[^A-Za-z .'-]/g, ' ').trim().split(/\s+/)[0] || ''; return n.length >= 2 && n.length <= 12 && n.toLowerCase() !== String(x.handle).toLowerCase() && !/^(the|its|official)$/i.test(n) ? n[0].toUpperCase() + n.slice(1) : ''; };
  const hey = x => { const n = nameOf(x); return n ? 'hey ' + n + '!' : 'hey!'; };
  const hr12 = h => h == null ? '' : ((h % 12) || 12) + (h < 12 ? ' AM' : ' PM');
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  /* ---------- ready-to-send texts ---------- */
  const TXT = {
    save: x => `${hey(x)} haven't seen you LIVE in ${x.quiet ? plural(x.quiet, 'day') : 'a bit'}, everything good? when are you on next? I'll set you up with a battle`,
    starter: x => {
      if (!x.lived && x.dayn <= 2) return `${hey(x)} welcome to Vizzion. what time are you going LIVE today? tell me and I'll come in and help you get your first battle`;
      if (!x.lived) return `${hey(x)} saw you haven't gone LIVE yet. anything stopping you? hop on a 10 min call with me and I'll get you set up`;
      if (!x.bjoin) return `${hey(x)} saw you went LIVE, nice. next one let's get you in a battle, that's where most of the gifts happen. when are you on next?`;
      if (x.lived < Math.ceil(x.dayn * 0.55)) return `${hey(x)} you've been LIVE ${plural(x.lived, 'day')} so far. can you get on tonight? I'll line up a battle for you`;
      return `${hey(x)} ${plural(x.lived, 'day')} LIVE already, you're doing great. want me to line up a battle for you tonight?`;
    },
    nobattle: x => `${hey(x)} quick thing, your last ${plural(x.s14, 'LIVE')} had no battles. creators here make way more in the LIVEs where they battle. want me to set one up for your next one?`,
    close: x => x.hours < 60 ? `${hey(x)} you're at ${x.hours} hours this month, only ${Math.max(0.5, Math.round((60 - x.hours) * 2) / 2)} more to hit 60. can you get on tonight?` : `${hey(x)} you're ${short(200000 - x.md)} diamonds away from 200K this month. let's get you a couple battles and finish it`,
    pair: (a, b) => `${hey(a)} want to battle @${b.handle} tonight${a.hr != null ? ' around ' + hr12(a.hr) + ' ET' : ''}? you two are around the same level so it'll be a good one`
  };
  function textSheet(x, text, sub) {
    sheet(`<div class="row" style="gap:12px">${avatar(x.handle, 44)}<div style="min-width:0;flex:1"><h3>@${esc(x.handle)}</h3><div class="lbl">${esc(sub || '')}</div></div></div>
      <label class="fld mt"><span>Message (edit it if you want)</span><textarea id="gpT" rows="5">${esc(text)}</textarea></label>
      <button class="btn primary block" id="gpC">Copy message</button>
      <div class="g2 mt">${x.uid ? `<button class="btn sm" id="gpM">${I.chat} Open app chat</button>` : `<a class="btn sm" href="https://www.tiktok.com/@${encodeURIComponent(x.handle)}" target="_blank" rel="noopener">${I.ext} TikTok</a>`}<button class="btn sm" id="gpP">Profile</button></div>`, (el, close) => {
      el.querySelector('#gpC').onclick = () => copyNow(el.querySelector('#gpT').value, 'Copied. Paste it wherever you text them.');
      const m = el.querySelector('#gpM'); if (m) m.onclick = () => { copyNow(el.querySelector('#gpT').value, 'Copied. Paste it in the chat.'); close(); go('chat/' + dmChannel(x.uid)); };
      el.querySelector('#gpP').onclick = () => { close(); go('creator/' + x.handle); };
    });
  }
  function copyNow(t, msg) {
    let ok = false;
    try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length); ok = document.execCommand('copy'); ta.remove(); } catch (e) {}
    if (ok) { toast(msg || 'Copied'); try { navigator.clipboard && navigator.clipboard.writeText(t).catch(() => {}); } catch (e) {} } else copyText(t, msg || 'Copied');
  }

  /* ---------- tonight's battle pairs: same level, similar hours, no rematch this week ---------- */
  function makePairs(pool, used) {
    const played = new Set(); (used || []).forEach(p => { const [a, b] = p.split('|'); played.add(a + '|' + b); played.add(b + '|' + a); });
    const left = (pool || []).slice(), out = [];
    while (left.length > 1 && out.length < 8) {
      const a = left.shift(); let best = -1, bs = 1e9;
      left.forEach((b, i) => {
        if (played.has(a.handle + '|' + b.handle)) return;
        const ratio = Math.max(a.lvl, 1) / Math.max(b.lvl, 1); if (ratio > 4) return;
        let dh = Math.abs((a.hr == null ? 22 : a.hr) - (b.hr == null ? 22 : b.hr)); dh = Math.min(dh, 24 - dh); if (dh > 4) return;
        const s = Math.log(ratio) * 2 + dh * 0.5; if (s < bs) { bs = s; best = i; }
      });
      if (best >= 0) out.push([a, left.splice(best, 1)[0]]);
    }
    return out;
  }

  const WEEK = {
    1: ['Check every manager\'s recruits', 'Text anyone sitting at zero this week and ask what\'s in their way'],
    2: ['Do 3 one-on-one LIVE reviews', 'Pick 3 creators, watch their last LIVE together, give each one thing to fix'],
    3: ['4 PM manager call, 5 PM training', 'Galleries have to be filled tonight to count for the prizes'],
    4: ['Film 5 videos for the week', 'Do them in one go so you only post for the next 5 days'],
    5: ['Run a Friday battle night', 'Friday is your slowest day. Get 6 or more creators battling from 9 PM'],
    6: ['Look at your last 7 days of DMs', 'Which message got replies? Keep that one and change the other'],
    7: ['Gallery Reset Series at 11:30 PM', 'Then plan the week: tournament, content, who needs help']
  };
  const MWEEK = {
    1: ['Pick your 2 recruits for the week', 'You need 2 a week to hit 8 a month'], 2: ['Watch one creator\'s full LIVE', 'Send them one thing they did well and one thing to fix'],
    3: ['Be on the 4 PM call, bring creators to 5 PM training', 'Galleries have to be filled tonight to count'], 4: ['Tell every creator about this week\'s events', 'Tournament, gallery and training'],
    5: ['Get 2 of your creators battling tonight', 'Friday is the slowest day, so it\'s easy to stand out'], 6: ['Follow up with everyone who said maybe', 'Most sign-ups come from the second message'], 7: ['Get your creators signed up for the Gallery Reset Series', 'It starts 11:30 PM']
  };

  function build(d) {
    const own = d.admin, t = d.today || {}, n = d.num || {}, L = d.leads || {};
    const day = new Date(d.day + 'T12:00:00'), left = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate() - day.getDate();
    const pairs = makePairs(d.pool, d.pairs);
    const wk = (own ? WEEK : MWEEK)[d.dow];
    const blocks = [];
    const wake = [];
    (d.events || []).forEach((e, i) => wake.push({ k: 'ev' + i, t: 'Today: ' + e.t, s: 'Make sure everyone in it knows the time and has their LIVE event up', go: 'tournaments', hot: true }));
    if (own) wake.push({ k: 'numbers', t: 'Look at last night\'s numbers', s: 'Who went up, who went down, who didn\'t go LIVE', go: 'board' });
    if (own && d.pending) wake.push({ k: 'signups', t: 'Approve ' + plural(d.pending, 'sign-up'), s: 'Nobody should wait a day to get in', go: 'admin' });
    if ((d.save || []).length) wake.push({ k: 'save', t: 'Text ' + plural(d.save.length, 'good creator') + ' who went quiet', s: 'No LIVE in 3 days or more. This is the fastest money to save.', list: d.save, fn: 'save', lab: x => `${short(x.d30)} in 30 days · quiet ${plural(x.quiet, 'day')}`, hot: true });
    blocks.push(['When you wake up', '15 min', wake]);
    blocks.push(['Recruit', '1 hour', [
      { k: 'dms', t: `Send ${GOAL()} DMs`, s: 'New people only', count: 'dms', goal: GOAL(), auto: (t.dms || 0) >= GOAL() },
      { k: 'replies', t: 'Answer everyone who wrote back', s: (L.talk ? plural(L.talk, 'person') .replace('persons', 'people') + ' in a conversation' : 'Reply the same day, get them on a call') + (L.follow ? ' · ' + L.follow + ' to follow up' : ''), go: 'leads' },
      ...(own ? [{ k: 'calls', t: 'Get 2 people on a call', s: 'Calls turn into sign-ups, chats don\'t', count: 'calls', goal: 2, auto: (t.calls || 0) >= 2 }] : [])]]);
    const cr = [];
    if ((d.starters || []).length) cr.push({ k: 'starters', t: 'Check on ' + plural(d.starters.length, 'new creator'), s: 'First 14 days. The ones who go LIVE 5 days in week one are the ones who stick.', list: d.starters, fn: 'starter', lab: x => `Day ${x.dayn} · LIVE ${plural(x.lived, 'day')} · ${plural(x.bjoin, 'battle')} · ${x.hours}h`, warn: x => !x.lived || !x.bjoin });
    if ((d.close || []).length) cr.push({ k: 'close', t: 'Push ' + plural(d.close.length, 'creator') + ' to 60 hours or 200K', s: left ? plural(left, 'day') + ' left this month' : 'Last day of the month', list: d.close, fn: 'close', lab: x => `${short(x.md)} diamonds · ${x.hours}h this month`, warn: x => x.hours >= 50 && x.hours < 60 });
    if (wk) cr.push({ k: 'wk' + d.dow, t: wk[0], s: wk[1], tag: day.toLocaleDateString('en-US', { weekday: 'long' }) });
    blocks.push(['Your creators', '30 min', cr]);
    const pr = [];
    if (pairs.length) pr.push({ k: 'battles', t: 'Set up tonight\'s battles', s: plural(pairs.length, 'match') .replace('matchs', 'matches') + ' picked by level and the time they usually go LIVE', pairs });
    if ((d.nobattle || []).length) pr.push({ k: 'nobattle', t: 'Get ' + plural(d.nobattle.length, 'creator') + ' into a battle', s: 'They go LIVE but never battle', list: d.nobattle, fn: 'nobattle', lab: x => `${plural(x.s14, 'LIVE')} in 2 weeks, 0 battles` });
    pr.push({ k: 'pullup', t: own ? 'Drop into 3 LIVEs' : 'Drop into 2 of your creators\' LIVEs', s: (d.live || []).length ? 'LIVE now: ' + d.live.slice(0, 4).map(x => '@' + x.handle).join(', ') : 'Say hi, send a rose, tell them one good thing after', go: 'team' });
    blocks.push(['Prime time', '9 PM to 1 AM', pr]);
    if (own) blocks.push(['Before bed', '10 min', [{ k: 'post', t: 'Post 1 video on @vizzionlive', s: 'Every video is a recruiting DM you didn\'t have to send' }, { k: 'sync', t: '5 minutes with Zach', s: 'What got done, what\'s first tomorrow' }]]);
    const items = blocks.flatMap(b => b[2]);
    items.forEach(i => { i.done = (d.checks || []).includes(i.k) || (i.auto && !(d.unchecks || []).includes(i.k)); });
    return { blocks: blocks.filter(b => b[2].length), items, done: items.filter(i => i.done).length, total: items.length };
  }

  const bar = (v, goal) => `<div class="gp-bar"><i style="width:${Math.min(100, goal ? v / goal * 100 : 0).toFixed(1)}%"></i></div>`;
  function numbers(d) {
    const n = d.num || {}, rows = [];
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    if (d.admin) { const pace = n.frac > 0.02 ? n.mtd / n.frac : n.mtd; rows.push(['Diamonds, on pace for', short(pace), short(AGENCY_GOAL.diamonds), pace, AGENCY_GOAL.diamonds, 'This month so far: ' + fmt(n.mtd || 0)]); }
    rows.push(['Creators over 200K this month', n.c200, d.admin ? AGENCY_GOAL.c200 : 5, n.c200, d.admin ? AGENCY_GOAL.c200 : 5, 'These are the ones that carry the month']);
    rows.push(['New creators this month', n.recruits, d.admin ? AGENCY_GOAL.recruits : 8, n.recruits, d.admin ? AGENCY_GOAL.recruits : 8, d.admin ? '2 a day gets you there' : '8 a month is the minimum']);
    rows.push(['New creators LIVE 5+ days in week one', pct(n.fw_ok, n.fw_n) + '%', AGENCY_GOAL.first + '%', pct(n.fw_ok, n.fw_n), AGENCY_GOAL.first, n.fw_n ? `${n.fw_ok} of ${n.fw_n} so far` : 'Nobody to count yet']);
    rows.push(['LIVEs with a battle in them', pct(n.ls_b, n.ls_n) + '%', AGENCY_GOAL.battle + '%', pct(n.ls_b, n.ls_n), AGENCY_GOAL.battle, n.ls_n ? `${fmt(n.ls_n - n.ls_b)} LIVEs in the last 2 weeks had none` : 'No LIVEs yet']);
    return `<div class="card">${rows.map(r => `<div class="gp-num"><div class="row between"><span>${r[0]}</span><b>${r[1]} <em>/ ${r[2]}</em></b></div>${bar(r[3], r[4])}<small>${r[5]}</small></div>`).join('')}</div>`;
  }

  function personRow(x, it, i) { return `<button class="gp-p" type="button" data-x="${i}">${avatar(x.handle, 36)}<span class="hub-tx"><b>${esc(x.nick || x.handle)}</b><small class="${it.warn && it.warn(x) ? 'gp-w' : ''}">${esc(it.lab(x))}${D.admin && x.mgr ? ' · ' + esc(x.mgr) : ''}</small></span><span class="gp-txt">Text</span></button>`; }
  function itemHtml(it) {
    const t = D.today || {};
    return `<div class="gp-it ${it.done ? 'on' : ''} ${it.hot && !it.done ? 'hot' : ''}" data-k="${it.k}">
      <button class="gp-c" type="button" data-chk="${it.k}" aria-pressed="${!!it.done}" aria-label="${it.done ? 'Undo' : 'Done'}: ${esc(it.t)}">${I.check}</button>
      <div class="gp-b"><div class="gp-t">${it.tag ? `<span class="chip" style="height:20px;font-size:11px;margin-right:6px">${esc(it.tag)}</span>` : ''}${esc(it.t)}</div><div class="lbl" style="margin:2px 0 0">${esc(it.s || '')}</div>
      ${it.count ? `<div class="gp-cnt">${bar(t[it.count] || 0, it.goal)}<b data-n="${it.count}">${t[it.count] || 0}/${it.goal}</b></div><div class="row" style="gap:8px;margin-top:8px">${it.count === 'dms' ? `<button class="btn sm primary" type="button" data-go8="leads">Open leads</button><button class="btn sm" type="button" data-bump="dms:10">+10</button><button class="btn sm" type="button" data-bump="dms:-10" aria-label="Take 10 off">−10</button>` : `<button class="btn sm" type="button" data-bump="calls:1">+1 call</button><button class="btn sm" type="button" data-bump="calls:-1" aria-label="Take 1 off">−1</button>`}</div>` : ''}
      ${it.list || it.pairs ? `<button class="gp-more" type="button" data-open="${it.k}">Show ${(it.list || it.pairs).length} ${I.chev}</button><div class="gp-l hide" id="gpl-${it.k}"></div>` : ''}
      ${it.go ? `<button class="gp-more" type="button" data-go8="${it.go}">Open ${I.chev}</button>` : ''}</div></div>`;
  }

  function streakOf(d) { const h = d.hist || {}; let s = 0; for (let i = 0; i < 14; i++) { const x = new Date(d.day + 'T12:00:00'); x.setDate(x.getDate() - i); const k = x.toISOString().slice(0, 10); if ((h[k] || 0) >= 5) s++; else if (i > 0) break; } return s; }

  async function load() { const { data, error } = await sb.rpc('growth_plan'); if (error) throw error; D = data; return data; }

  P.plan = async () => {
    if (!isStaff()) return go('home');
    setTitle('Daily plan');
    let d; try { d = await load(); } catch (e) { return err(e); }
    if (!String(S.route).startsWith('plan')) return;
    if (!d || d.off) { $('view').innerHTML = `<div class="card">${empty('tasks', 'Coming soon', 'Your daily plan isn\'t switched on yet.')}</div>`; return; }
    draw();
  };
  function draw() {
    const d = D, b = build(d), st = streakOf(d), pc = b.total ? Math.round(b.done / b.total * 100) : 0;
    const dt = new Date(d.day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    $('view').innerHTML = `<div class="fade gp">
      <div class="hero gp-h"><div class="gp-ring" style="--p:${pc}"><b>${b.done}</b><span>of ${b.total}</span></div><div style="min-width:0"><div class="cap" style="color:#9CC3FF">${dt}</div><h2 style="font-size:22px;margin-top:4px">${b.done >= b.total ? 'All done. Good day.' : b.done ? plural(b.total - b.done, 'thing') + ' left' : 'Today\'s plan'}</h2><p class="lbl" style="margin:4px 0 0">${st > 1 ? st + ' days in a row' : 'Resets at 8 AM ET'}</p></div></div>
      ${b.blocks.map(x => `<div class="sh"><div><h3>${x[0]}</h3></div><span class="lbl">${x[1]}</span></div><div class="card gp-card">${x[2].map(itemHtml).join('')}</div>`).join('')}
      ${sh(d.admin ? 'The 5 numbers to grow' : 'Your numbers', d.admin ? 'Get these to the goal and the money follows' : '')}${numbers(d)}
      ${d.admin ? team(d) : ''}
    </div>`;
    wire(b);
  }
  function team(d) {
    const c = d.cfg || {}, sw = (k, t, s, pv) => `<div class="gp-sw"><div class="hub-tx"><b>${t}</b><small style="white-space:normal">${s}</small>${pv ? `<button class="gp-more" type="button" data-pv="${pv}">See it first ${I.chev}</button>` : ''}</div><button class="gp-tg ${c[k] ? 'on' : ''}" type="button" role="switch" aria-checked="${!!c[k]}" data-set="${k}" aria-label="${t}"><i></i></button></div>`;
    return `${sh('Switches', 'Nobody else sees these until you turn them on')}<div class="card">
      ${sw('managers', 'Managers get a daily plan and leads', 'Each manager sees a shorter checklist for their own creators, and gets their own girls to DM. No money shown.', 'mgr')}
      ${sw('starters', 'First 14 days for new creators', 'A checklist on a new creator\'s Home that ticks itself off as they go LIVE and battle.', 'start')}
      ${sw('push', 'Noon reminder for Zach', 'One notification a day at noon with what\'s waiting.', '')}</div>
      ${sh('Who\'s doing the work', 'Last 7 days')}<div class="card">${(d.people || []).map(p => `<div class="gp-ppl"><b>${esc(p.name)}</b><span>${p.recruits} new this month</span><span>${fmt(p.dms7)} DMs</span><span>${p.days7}/7 days</span></div>`).join('')}</div>`;
  }
  function wire(b) {
    const v = $('view'), find = k => b.items.find(i => i.k === k);
    v.querySelectorAll('[data-go8]').forEach(x => x.onclick = () => go(x.dataset.go8));
    v.querySelectorAll('[data-chk]').forEach(x => x.onclick = async () => {
      const it = find(x.dataset.chk), on = !it.done; const { error } = await sb.rpc('growth_check', { p_item: it.k, p_done: on }); if (error) return err(error);
      D.checks = (D.checks || []).filter(k => k !== it.k); D.unchecks = (D.unchecks || []).filter(k => k !== it.k); (on ? D.checks : D.unchecks).push(it.k);
      const y = window.scrollY; draw(); window.scrollTo(0, y);
      if (on && build(D).done === build(D).total && Vz.confetti) Vz.confetti(80);
    });
    v.querySelectorAll('[data-bump]').forEach(x => x.onclick = async () => { const [k, n] = x.dataset.bump.split(':'); x.disabled = true; const { data, error } = await sb.rpc('growth_bump', { p_kind: k, p_n: +n }); if (error) { x.disabled = false; return err(error); } D.today = data; const y = window.scrollY; draw(); window.scrollTo(0, y); });
    v.querySelectorAll('[data-open]').forEach(x => x.onclick = () => {
      const it = find(x.dataset.open), box = $('gpl-' + it.k), show = box.classList.contains('hide'); box.classList.toggle('hide', !show); x.classList.toggle('up', show);
      if (!show || box.dataset.r) return; box.dataset.r = 1;
      if (it.pairs) {
        box.innerHTML = it.pairs.map(([p, q], i) => `<div class="gp-vs"><button type="button" data-a="${i}">${avatar(p.handle, 34)}<b>@${esc(p.handle)}</b><small>${short(p.lvl)} · ${hr12(p.hr)}</small></button><i>VS</i><button type="button" data-b="${i}">${avatar(q.handle, 34)}<b>@${esc(q.handle)}</b><small>${short(q.lvl)} · ${hr12(q.hr)}</small></button></div>`).join('') + '<p class="lbl" style="margin:8px 0 0">Tap a creator to get the text for them. Numbers are their last 30 days and the time they usually start.</p>';
        box.querySelectorAll('[data-a]').forEach(y => y.onclick = () => { const [p, q] = it.pairs[+y.dataset.a]; textSheet(p, TXT.pair(p, q), 'Battle vs @' + q.handle); });
        box.querySelectorAll('[data-b]').forEach(y => y.onclick = () => { const [p, q] = it.pairs[+y.dataset.b]; textSheet(q, TXT.pair(q, p), 'Battle vs @' + p.handle); });
      } else {
        box.innerHTML = it.list.map((p, i) => personRow(p, it, i)).join('');
        box.querySelectorAll('[data-x]').forEach(y => y.onclick = () => { const p = it.list[+y.dataset.x]; textSheet(p, TXT[it.fn](p), it.lab(p)); });
      }
    });
    v.querySelectorAll('[data-set]').forEach(x => x.onclick = async () => {
      const k = x.dataset.set, on = !(D.cfg || {})[k];
      const run = async () => { const { data, error } = await sb.rpc('growth_set', { p_key: k, p_on: on }); if (error) return err(error); D.cfg = data; const y = window.scrollY; draw(); window.scrollTo(0, y); toast(on ? 'On' : 'Off'); };
      if (!on || k === 'push') return run();
      sheet(`<h3>Turn this on?</h3><p class="lbl mt">${k === 'managers' ? 'Every manager will see Daily plan and Leads in their menu. They don\'t get a notification, so tell them on the next call.' : 'Creators in their first 14 days will see the checklist at the top of Home. They don\'t get a notification.'}</p><button class="btn primary block mt" id="gpY">Turn on</button>`, (el, close) => { el.querySelector('#gpY').onclick = () => { close(); run(); }; });
    });
    v.querySelectorAll('[data-pv]').forEach(x => x.onclick = async () => {
      if (x.dataset.pv === 'mgr') return sheet(`<h3>What a manager sees</h3><p class="lbl mt">Same page as this one, only for their own creators:</p><ul class="gp-ul"><li>Send 10 DMs (they get their own girls, never the same ones as you)</li><li>Answer replies and follow up after 3 days</li><li>Check on their creators in the first 14 days</li><li>Text good creators who went quiet</li><li>Set up battles between their creators</li><li>Drop into 2 LIVEs</li><li>One thing for that day of the week</li></ul><p class="lbl">They don't see diamonds for the whole agency, money, or anyone else's creators. You see who's doing it under "Who's doing the work".</p>`);
      const s = (D.starters || [])[0]; if (!s) return toast('No creators in their first 14 days right now');
      const pick = D.starters.find(q => q.lived > 1) || s; const { data, error } = await sb.rpc('my_start_plan', { p_handle: pick.handle }); if (error) return err(error);
      sheet(`<h3>What @${esc(pick.handle)} would see</h3><div class="mt">${data ? startCard(data) : ''}</div>`);
    });
  }

  /* ---------- first 14 days (creator's Home) ---------- */
  function startCard(p) {
    const steps = [['Go LIVE for the first time', p.lived, 1, 'At least 25 minutes. It doesn\'t have to be perfect.'], ['Do your first battle', p.battles, 1, 'Message your manager and they\'ll find you someone.'], ['Be LIVE on 3 different days', p.lived, 3, 'Same time each day helps people find you again.'], ['Do one LIVE of 2 hours', p.longest, 120, 'Longer LIVEs get pushed to more people.', v => Math.floor(v / 60) + 'h ' + (v % 60) + 'm'], ['Get to 10 battles', p.battles, 10, 'Ask every time you\'re on.'], ['Be LIVE on 7 different days', p.lived, 7, 'You\'re building a habit now.'], ['Reach 20 LIVE hours', p.hours, 20, 'You\'ll have regulars by now.', v => v + 'h']];
    const done = steps.filter(s => s[1] >= s[2]).length, next = steps.findIndex(s => s[1] < s[2]);
    return `<div class="card gp-st"><div class="row between"><div><div class="cap">Your first 14 days</div><h3 style="margin-top:4px">Day ${Math.min(14, p.dayn)} of 14</h3></div><b class="gp-sn">${done}/${steps.length}</b></div>${bar(done, steps.length)}
      ${steps.map((s, i) => { const ok = s[1] >= s[2]; return `<div class="gp-s ${ok ? 'on' : i === next ? 'nx' : ''}"><span>${ok ? I.check : i + 1}</span><div><b>${s[0]}</b>${i === next ? `<small>${s[3]}</small>` : ''}</div>${!ok && s[2] > 1 ? `<em>${s[4] ? s[4](s[1]) : s[1] + '/' + s[2]}</em>` : ''}</div>`; }).join('')}
      <p class="lbl" style="margin:12px 0 0">Go further: 100K diamonds and 40 LIVE hours in these 14 days gets you the Rising Star reward, 5,000 points.</p></div>`;
  }
  const _home = P.home;
  if (_home) P.home = async (...a) => {
    await _home(...a);
    try {
      if (S.route !== 'home') return;
      if (isAdmin() || (isStaff() && S.planOn)) {
        const d = await load(); if (!d || d.off || S.route !== 'home') return; const b = build(d), v = $('view').firstElementChild || $('view');
        if (document.getElementById('gpHome')) return;
        const el = document.createElement('button'); el.id = 'gpHome'; el.type = 'button'; el.className = 'hub-it mb gp-home'; el.innerHTML = `<span class="hub-ic">${I.tasks}</span><span class="hub-tx"><b>Daily plan</b><small>${b.done} of ${b.total} done${(d.save || []).length ? ' · ' + plural(d.save.length, 'good creator') + ' went quiet' : ''}</small></span><span class="hub-go">${I.chev}</span>`; el.onclick = () => go('plan'); v.prepend(el);
      } else if (S.me && S.me.role === 'creator' && !S.preview) {
        const { data } = await sb.rpc('my_start_plan'); if (!data || S.route !== 'home' || document.getElementById('gpStart')) return;
        const el = document.createElement('div'); el.id = 'gpStart'; el.innerHTML = startCard(data); const v = $('view').firstElementChild || $('view'); v.prepend(el);
      }
    } catch (e) { console.warn(e); }
  };

  /* ---------- Leads: a DM list that counts itself ---------- */
  let tab = 'todo', B = null;
  const MSG = 'vz_lead_msg', FMSG = 'vz_lead_fmsg';
  const defMsg = () => isAdmin() ? 'hey! came across your page and had to reach out. I run a TikTok LIVE agency and think you\'d do really well streaming. we help new creators get set up and start earning, have you ever thought about trying it?' : 'hey! came across your page and had to reach out. I\'m with Vizzion, a TikTok LIVE agency, and think you\'d do really well streaming. we help new creators get set up and start earning, have you ever thought about trying it?';
  const DEF_F = 'hey! just checking you saw this. no pressure at all, happy to jump on a quick call and show you how it works if you\'re curious';
  const ls = (k, d) => { try { const x = localStorage.getItem(k); return x && x.trim() ? x : d; } catch (e) { return d; } };
  const withName = (m, r) => { const n = /^[A-Za-z]{2,12}$/.test((r.name || '').split(/\s+/)[0] || '') ? (r.name || '').split(/\s+/)[0] : ''; return n ? m.replace(/^hey\b!?/i, 'hey ' + n[0].toUpperCase() + n.slice(1).toLowerCase() + '!') : m; };
  P.leads = async () => {
    if (!isStaff()) return go('home');
    setTitle('Leads');
    const { data, error } = await sb.rpc('leads_board'); if (error) return err(error);
    if (!String(S.route).startsWith('leads')) return;
    B = data; if (!B || B.off) { $('view').innerHTML = `<div class="card">${empty('link', 'Coming soon', 'Leads aren\'t switched on yet.')}</div>`; return; }
    drawLeads();
  };
  function drawLeads() {
    const w = B.week || {}, t = B.today || {}, rate = w.dms ? Math.round(w.replies / w.dms * 100) : 0;
    const tabs = [['todo', 'To DM', B.todo.length], ['follow', 'Follow up', B.follow.length], ['talk', 'Talking', B.talk.length], ['sent', 'Sent', B.sent.length]]; if (isAdmin()) tabs.push(['team', 'Team', '']);
    const row = r => { const u = encodeURIComponent(r.handle), isF = tab === 'follow';
      const btns = tab === 'todo' || isF ? `<a class="btn sm" href="https://www.instagram.com/${u}/" target="_blank" rel="noopener">Look</a><a class="btn sm primary" href="https://ig.me/m/${u}" target="_blank" rel="noopener" data-dm="${r.id}">${isF ? 'Follow up' : 'DM'}</a>${isF ? `<button class="btn sm" type="button" data-m="${r.id}:replied">Replied</button>` : ''}<button class="btn sm" type="button" data-m="${r.id}:bad" aria-label="Not a fit">✕</button>`
        : tab === 'talk' ? `<a class="btn sm" href="https://ig.me/m/${u}" target="_blank" rel="noopener">Chat</a>${r.status === 'call' ? '' : `<button class="btn sm" type="button" data-m="${r.id}:call">Call set</button>`}<button class="btn sm primary" type="button" data-m="${r.id}:joined">Joined</button><button class="btn sm" type="button" data-m="${r.id}:no">No</button>`
        : `<button class="btn sm primary" type="button" data-m="${r.id}:replied">Replied</button><button class="btn sm" type="button" data-m="${r.id}:no">No</button><button class="btn sm" type="button" data-m="${r.id}:unsend">Undo</button>`;
      return `<div class="gp-lead" data-id="${r.id}"><div class="hub-tx"><b>@${esc(r.handle)}</b><small>${esc([r.name, r.info, tab === 'talk' ? (r.status === 'call' ? 'Call set' : 'Replied') : '', tab !== 'todo' && r.sent_at ? 'sent ' + Vz.ago(r.sent_at) : ''].filter(Boolean).join(' · '))}</small></div><div class="gp-lb">${btns}</div></div>`; };
    const list = tab === 'team' ? [] : B[tab];
    $('view').innerHTML = `<div class="fade gp">
      <div class="hero gp-h2"><div class="g3"><div><div class="v">${t.dms || 0}</div><div class="lbl">DMs today</div></div><div><div class="v">${rate}%</div><div class="lbl">reply rate, 7 days</div></div><div><div class="v">${w.signed || 0}</div><div class="lbl">joined, 7 days</div></div></div></div>
      <div class="chips mb">${tabs.map(([k, l, n]) => `<button type="button" data-t="${k}" class="${tab === k ? 'on' : ''}">${l}${n !== '' ? ' · ' + n : ''}</button>`).join('')}</div>
      ${tab === 'team' ? `<div class="card">${(B.team || []).map(p => `<div class="gp-ppl"><b>${esc(p.name)}</b><span>${fmt(p.dms)} DMs</span><span>${p.replies} replies</span><span>${p.signed} joined</span></div>`).join('')}</div>` : `
      ${tab === 'todo' || tab === 'follow' ? `<div class="card"><label class="fld" style="margin:0"><span>${tab === 'follow' ? 'Follow-up message' : 'Your message'}</span><textarea id="ldM" rows="4">${esc(tab === 'follow' ? ls(FMSG, DEF_F) : ls(MSG, defMsg()))}</textarea></label><p class="lbl" style="margin:8px 0 0">Tap Look first and make sure she's 18 or older. Tap DM to copy the message and open her chat, then paste and send. It counts for you.</p></div>` : ''}
      ${list.length ? `<div class="card gp-card">${list.map(row).join('')}</div>` : `<div class="card">${empty('link', { todo: 'No one to DM yet', follow: 'No follow-ups due', talk: 'No conversations yet', sent: 'Nothing sent yet' }[tab], { todo: 'Tap below to get your next girls.', follow: 'Anyone who doesn\'t answer shows up here after 3 days.', talk: 'When someone replies, tap Replied and she moves here.', sent: 'Everyone you DM shows up here.' }[tab])}</div>`}
      ${tab === 'todo' ? `<button class="btn primary block" type="button" id="ldN" ${B.left ? '' : 'disabled'}>${B.left ? 'Get ' + Math.min(isAdmin() ? 25 : 10, B.left) + ' more' : 'No more leads right now'}</button><p class="lbl" style="text-align:center;margin:10px 0 0">${fmt(B.left)} left in your list</p>` : ''}`}
    </div>`;
    const v = $('view'), re = () => P.leads();
    v.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; drawLeads(); });
    const m = $('ldM'); if (m) m.oninput = () => { try { localStorage.setItem(tab === 'follow' ? FMSG : MSG, m.value); } catch (e) {} };
    const n = $('ldN'); if (n) n.onclick = async () => { n.disabled = true; const { error } = await sb.rpc('leads_next', { p_n: isAdmin() ? 25 : 10 }); if (error) { n.disabled = false; return err(error); } re(); };
    v.querySelectorAll('[data-dm]').forEach(a => a.addEventListener('click', () => {
      const r = B[tab].find(x => String(x.id) === a.dataset.dm); if (!r) return; copyNow(withName(m ? m.value : defMsg(), r), 'Message copied. Paste and send.');
      sb.rpc('leads_mark', { p_id: r.id, p_action: tab === 'follow' ? 'followed' : 'sent' }).then(({ error }) => { if (error) return err(error); const el = v.querySelector(`[data-id="${r.id}"]`); if (el) el.classList.add('gone'); setTimeout(re, 900); });
    }));
    v.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => { const [id, act] = b.dataset.m.split(':'); b.disabled = true; const { error } = await sb.rpc('leads_mark', { p_id: +id, p_action: act }); if (error) { b.disabled = false; return err(error); } if (act === 'joined' && Vz.confetti) Vz.confetti(90); toast({ replied: 'Moved to Talking', call: 'Call set', joined: 'Nice. Add her in Backstage too.', no: 'Removed', bad: 'Removed for everyone', unsend: 'Back in To DM' }[act] || 'Saved'); re(); });
  }

  /* managers: show the menu items only once the owners switched it on */
  ui.growthBoot = async () => { if (isStaff() && !isAdmin()) { try { const { data } = await sb.rpc('growth_on'); if (data) { S.planOn = true; Vz.buildNav(); } } catch (e) {} } };
  Object.assign(ui, { _growth: { makePairs, build, TXT, startCard, textSheet } });

  const st = document.createElement('style'); st.id = 'growthCss';
  st.textContent = `
.gp-h{display:flex;align-items:center;gap:18px}
.gp-ring{flex:none;width:84px;height:84px;border-radius:50%;display:grid;place-content:center;text-align:center;background:radial-gradient(closest-side,#0b1430 78%,transparent 80%),conic-gradient(var(--blue) calc(var(--p)*1%),rgba(125,180,255,.16) 0)}
.gp-ring b{font:800 26px/1 var(--hd)}.gp-ring span{font-size:11.5px;color:var(--mute)}
.gp-card{padding:4px 16px}
.gp-it{display:flex;gap:14px;padding:16px 0;border-top:1px solid var(--line)}.gp-it:first-child{border-top:0}
.gp-c{flex:none;width:30px;height:30px;border-radius:10px;border:2px solid var(--line3);background:transparent;color:transparent;display:grid;place-items:center;margin-top:1px;position:relative}
.gp-c::after{content:"";position:absolute;inset:-9px}
.gp-c svg{width:18px;height:18px}
.gp-it.hot .gp-c{border-color:var(--gold)}
.gp-it.on .gp-c{background:var(--green);border-color:var(--green);color:#04130b}
.gp-it.on .gp-t{color:var(--mute);text-decoration:line-through;text-decoration-color:rgba(142,155,184,.5)}
.gp-b{flex:1;min-width:0}.gp-t{font-weight:700;font-size:15.5px;line-height:1.35}
.gp-more{display:inline-flex;align-items:center;gap:4px;background:none;border:0;color:var(--blue2);font-weight:650;font-size:14px;padding:8px 0 0}
.gp-more svg{width:15px;height:15px;transition:transform .15s}.gp-more.up svg{transform:rotate(90deg)}
.gp-l{margin-top:8px}
.gp-p{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:10px 0;color:var(--ink)}
.gp-p small.gp-w{color:var(--gold)}
.gp-txt{flex:none;font-weight:700;font-size:13px;color:var(--blue2);padding:7px 12px;border-radius:999px;background:rgba(61,139,255,.14)}
.gp-bar{height:7px;border-radius:9px;background:rgba(125,180,255,.13);overflow:hidden;flex:1}.gp-bar i{display:block;height:100%;border-radius:9px;background:var(--grad)}
.gp-cnt{display:flex;align-items:center;gap:12px;margin-top:10px}.gp-cnt b{font:700 14px var(--hd)}
.gp-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:10px 0;border-top:1px solid var(--line)}
.gp-vs i{font:800 12px var(--hd);color:var(--gold);font-style:normal}
.gp-vs button{display:grid;justify-items:center;gap:3px;background:var(--s2);border:1px solid var(--line);border-radius:14px;padding:10px 6px;color:var(--ink);min-width:0}
.gp-vs b{font-size:13px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gp-vs small{font-size:11.5px;color:var(--mute)}
.gp-num{padding:12px 0;border-top:1px solid var(--line)}.gp-num:first-child{border-top:0;padding-top:2px}.gp-num .row{gap:12px}.gp-num span{font-size:14.5px;font-weight:600}.gp-num b{font:700 16px var(--hd);white-space:nowrap}.gp-num em{font-style:normal;color:var(--mute);font-size:13px}.gp-num .gp-bar{margin:8px 0 6px}.gp-num small{color:var(--mute);font-size:12.5px}
.gp-sw{display:flex;gap:14px;align-items:flex-start;padding:14px 0;border-top:1px solid var(--line)}.gp-sw:first-child{border-top:0;padding-top:2px}
.gp-tg{flex:none;width:52px;height:31px;border-radius:99px;border:0;background:var(--s4);position:relative;transition:background .15s}.gp-tg i{position:absolute;top:3px;left:3px;width:25px;height:25px;border-radius:50%;background:#fff;transition:left .15s}.gp-tg.on{background:var(--green)}.gp-tg.on i{left:24px}
.gp-ppl{display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:8px;align-items:center;padding:11px 0;border-top:1px solid var(--line);font-size:12.5px;color:var(--mute)}.gp-ppl:first-child{border-top:0}.gp-ppl b{font-size:14px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gp-ul{margin:12px 0;padding-left:20px;display:grid;gap:8px;font-size:14.5px}
.gp-h2 .v{font:800 26px var(--hd)}.gp-h2 .g3{text-align:center}
.gp-lead{padding:14px 0;border-top:1px solid var(--line);transition:opacity .3s}.gp-lead:first-child{border-top:0}.gp-lead.gone{opacity:.25}
.gp-lb{display:flex;gap:8px;margin-top:10px}.gp-lb .btn{flex:1;min-width:0}.gp-lb button[aria-label]{flex:0 0 46px}
.gp-sn{font:800 22px var(--hd);color:var(--blue2)}
.gp-st .gp-bar{margin:12px 0 6px}
.gp-s{display:flex;gap:12px;align-items:center;padding:10px 0;color:var(--mute)}.gp-s>span{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;border:2px solid var(--line3);font:700 12.5px var(--hd)}.gp-s>div{flex:1}.gp-s b{display:block;font-size:14.5px;font-weight:650}.gp-s small{display:block;font-size:13px;color:var(--ink2);margin-top:2px}.gp-s em{font-style:normal;font-size:13px;font-weight:700}
.gp-s.on>span{background:var(--green);border-color:var(--green);color:#04130b}.gp-s.on svg{width:16px;height:16px}.gp-s.nx{color:var(--ink)}.gp-s.nx>span{border-color:var(--blue);color:var(--blue2)}
.gp-home{border-color:rgba(61,139,255,.4)}
@media(max-width:400px){.gp-ppl{grid-template-columns:1.4fr 1fr .8fr .8fr}}
`;
  document.head.appendChild(st);
})();

(function () {
  const { sb, $, esc, fmt, short, I, ico, empty, sh, S, avatar, isStaff, isAdmin, isSupporter, sheet, go, setTitle, toast, err, monthName, ago } = Vz;
  const P = Vz.pages;
  const ACT = [[1, 8, 20], [2, 12, 35], [3, 15, 50], [4, 18, 70], [5, 22, 90]];
  const LADDER = [10e3, 25e3, 50e3, 100e3, 200e3, 300e3, 500e3, 750e3, 1e6, 1.5e6, 2e6, 3e6, 5e6, 8e6, 12e6, 20e6, 30e6];
  const nextOf = (arr, v) => arr.find(x => x > v) || Math.ceil(((v || 0) * 1.25) / 1000) * 1000;
  const pct = (v, t) => t > 0 ? Math.max(0, Math.min(100, Math.round(v / t * 100))) : 0;
  const bar = (v, t) => `<div class="prog"><i style="width:${pct(v, t)}%"></i></div>`;
  const celebrate = n => { try { if (typeof window.conf === 'function') window.conf(n); } catch (e) {} };
  const skel = () => (Vz.skel ? Vz.skel() : '<div class="card">Loading…</div>');

  /* ===================== GOALS ===================== */
  function goalRow(icon, color, title, sub, v, t, f) {
    const done = t > 0 && v >= t;
    return `<div class="goal ${done ? 'done' : ''}"><div class="row" style="gap:12px">${ico(icon, color)}<div style="flex:1;min-width:0"><div class="t">${esc(title)}</div><div class="s">${sub}</div></div>${done ? `<span class="chip green">${I.check} Done</span>` : `<span class="chip">${pct(v, t)}%</span>`}</div>${bar(v, t)}<div class="tiny dim">${f(v)} / ${f(t)}</div></div>`;
  }
  function build(g) {
    const dIn = g.days_in_month || 30, day = g.day || 1, left = Math.max(1, dIn - day + 1);
    const T = g.target || {};
    const dTarget = Number(T.diamonds) || nextOf(LADDER, g.diamonds);
    const need = Math.max(0, dTarget - g.diamonds), perDay = Math.ceil(need / left);
    const pace = day ? Math.round(g.diamonds / day * dIn) : 0;
    const hrsNow = Math.floor((g.minutes || 0) / 60);
    const act = ACT.find(a => a[1] > g.valid_days) || ACT[ACT.length - 1];
    const actH = ACT.find(a => a[2] > hrsNow) || ACT[ACT.length - 1];
    const daysT = Number(T.days) || act[1], hoursT = Number(T.hours) || actH[2];
    const winsT = nextOf([3, 5, 10, 25, 50, 100, 200], g.wins_month);
    const bestT = g.best_live > g.best_live_month ? g.best_live : nextOf(LADDER, g.best_live);
    const streakT = nextOf([3, 7, 14, 21, 30, 60, 90], g.streak);
    const rows = [
      goalRow('dia', 'b', T.diamonds ? 'Your diamond goal' : 'Next diamond milestone', `${short(need)} to go · about ${short(perDay)} a day`, g.diamonds, dTarget, short),
    ];
    if (g.last_diamonds > 0) { const beat = Math.ceil(g.last_diamonds * 1.1 / 1000) * 1000; rows.push(goalRow('chart', 'gr', 'Beat last month by 10%', `Last month: ${short(g.last_diamonds)} · on pace for ${short(pace)}`, g.diamonds, beat, short)); }
    rows.push(goalRow('calendar' in I ? 'calendar' : 'live', 'v', 'LIVE days', `Days with a real LIVE this month${T.days ? '' : ' · activeness level ' + act[0]}`, g.valid_days, daysT, v => fmt(v)));
    rows.push(goalRow('clock', 'o', 'LIVE hours', T.hours ? 'Hours this month' : `Hours this month · activeness level ${actH[0]}`, hrsNow, hoursT, v => fmt(v) + 'h'));
    rows.push(goalRow('battle', 'r', 'Battle wins', `${fmt(g.battles_month)} battles this month · ${fmt(g.wins_total)} wins all time`, g.wins_month, winsT, v => fmt(v)));
    rows.push(goalRow('trophy', 'g', g.best_live > g.best_live_month ? 'Beat your best LIVE' : 'New best LIVE', `Best this month: ${short(g.best_live_month)} · all time: ${short(g.best_live)}`, g.best_live_month, bestT, short));
    rows.push(goalRow('bolt', 't', 'LIVE streak', `Days in a row · your best: ${fmt(g.best_streak)}`, g.streak, streakT, v => fmt(v) + (v === 1 ? ' day' : ' days')));
    return { dTarget, need, perDay, pace, left, rows };
  }
  async function closeBadges() {
    try {
      const [{ data: badges }, { data: awards }, { data: prog }] = await Promise.all([sb.from('badges').select('*').eq('active', true), sb.from('badge_awards').select('code').eq('user_id', S.me.id), sb.rpc('badge_progress')]);
      const got = new Set((awards || []).map(a => a.code)), pv = Object.fromEntries((prog || []).map(p => [p.b_code, Number(p.b_value)]));
      return (badges || []).filter(b => !got.has(b.code)).map(b => ({ b, v: pv[b.code] || 0, p: pct(pv[b.code] || 0, Number(b.threshold)) })).sort((a, b) => b.p - a.p).slice(0, 3);
    } catch (e) { return []; }
  }
  P.goals = async (arg) => {
    setTitle('Goals');
    if (isSupporter()) return go('home');
    const handle = arg ? String(arg).toLowerCase().replace(/^@/, '') : null;
    if (!handle && isStaff()) return goalsPicker();
    $('view').innerHTML = skel();
    const { data: g, error } = await sb.rpc('creator_goals', handle ? { p_handle: handle } : {});
    if (error) return $('view').innerHTML = `<div class="card">${empty('target', 'Could not load goals', error.message)}</div>`;
    if (!g || !g.handle) return $('view').innerHTML = `<div class="card">${empty('target', 'No TikTok account yet', 'Add your TikTok username to your profile to see your goals.')}</div>`;
    const own = !handle || handle === String(S.me.tiktok_handle || '').toLowerCase();
    const m = build(g), T = g.target || {};
    const ring = pct(g.diamonds, m.dTarget);
    const nb = own ? await closeBadges() : [];
    $('view').innerHTML = `<div class="fade">
      ${own ? '' : `<div class="card tight"><div class="li" style="grid-template-columns:auto minmax(0,1fr) auto">${avatar(g.handle, 40)}<div><div class="t">@${esc(g.handle)}</div><div class="s">Goals for ${esc(monthName(g.month))}</div></div><button class="btn xs" data-gc="${esc(g.handle)}">Creator</button></div></div>`}
      <div class="hero"><div class="row" style="gap:16px"><div class="ring lg" style="--p:${ring};--c:#8DBEFF"><b>${ring}%</b></div><div style="min-width:0">
        <div class="cap" style="color:#B3C5EE">${T.diamonds ? 'Goal from ' + esc(T.set_by || 'Vizzion') : 'Next milestone'} · ${esc(monthName(g.month))}</div>
        <div class="big" style="font-size:34px;margin-top:4px">${short(m.dTarget)}</div>
        <div class="lbl">${m.need > 0 ? `${short(m.need)} diamonds to go · about ${short(m.perDay)} a day for ${m.left} day${m.left === 1 ? '' : 's'}` : 'Done. Time to aim higher.'}</div></div></div>
        ${T.note ? `<div class="tip mt">${I.target}<span>${esc(T.note)}</span></div>` : ''}
        ${g.best_rank_month ? `<div class="chips mt"><span class="chip gold">${I.crown || ''} Best daily ranking this month: #${g.best_rank_month}</span></div>` : ''}
      </div>
      ${sh('This month', 'Your targets reset on the 1st')}
      <div class="card goals">${m.rows.join('')}</div>
      ${g.can_set ? `<button class="btn block primary" id="gSet">${I.target} ${T.diamonds || T.hours || T.days ? 'Change' : 'Set'} this month's goal for @${esc(g.handle)}</button>` : ''}
      ${own ? `${sh('Your own goal', 'Shows on your profile')}
      <div class="card"><div class="li" style="grid-template-columns:auto minmax(0,1fr) auto">${ico('star', 'g')}<div><div class="t">${g.goal_text ? esc(g.goal_text) : 'No goal set yet'}</div><div class="s">${g.goal_text ? 'Keep going.' : 'Write what you are working toward, like "1M this month".'}</div></div><button class="btn xs" id="gEdit">${g.goal_text ? 'Edit' : 'Add'}</button></div></div>` : ''}
      ${own && nb.length ? `${sh('Badges you are closest to')}<div class="card">${nb.map(x => `<div class="goal"><div class="row" style="gap:12px">${ico('medal', 'v')}<div style="flex:1;min-width:0"><div class="t">${esc(x.b.name)}</div><div class="s">${esc(x.b.description || '')}</div></div><span class="chip">${x.p}%</span></div>${bar(x.v, Number(x.b.threshold))}</div>`).join('')}<button class="btn block mt" id="gBadges">${I.medal || ''} See all badges</button></div>` : ''}
      ${own ? `<div class="card"><div class="li" style="grid-template-columns:auto minmax(0,1fr) auto">${ico('book', 't')}<div><div class="t">Want tips to hit these?</div><div class="s">Short lessons on LIVEs, battles and gifts</div></div><button class="btn xs" id="gLearn">Training</button></div></div>` : ''}
    </div>`;
    const v = $('view');
    v.querySelectorAll('[data-gc]').forEach(b => b.onclick = () => go('creator/' + b.dataset.gc));
    if ($('gEdit')) $('gEdit').onclick = () => go('editprofile');
    if ($('gBadges')) $('gBadges').onclick = () => go('achievements');
    if ($('gLearn')) $('gLearn').onclick = () => go('learn');
    if ($('gSet')) $('gSet').onclick = () => sheet(`<h3>Goal for @${esc(g.handle)}</h3><p class="lbl">For ${esc(monthName(g.month))}. Leave a box empty to use the automatic goal. They get a notification.</p>
      <label class="fld"><span>Diamonds</span><input id="tD" type="number" inputmode="numeric" min="0" step="1000" value="${T.diamonds || ''}" placeholder="${m.dTarget}"></label>
      <label class="fld"><span>LIVE hours</span><input id="tH" type="number" inputmode="numeric" min="0" value="${T.hours || ''}" placeholder="${(ACT.find(a => a[2] > Math.floor(g.minutes / 60)) || ACT[4])[2]}"></label>
      <label class="fld"><span>LIVE days</span><input id="tY" type="number" inputmode="numeric" min="0" max="31" value="${T.days || ''}" placeholder="${(ACT.find(a => a[1] > g.valid_days) || ACT[4])[1]}"></label>
      <label class="fld"><span>Note for them (optional)</span><input id="tN" maxlength="140" value="${esc(T.note || '')}" placeholder="Push for 2 extra days a week"></label>
      <button class="btn primary block mt" id="tGo">Save goal</button><button class="btn block mt" data-close>Cancel</button>`, (el, close) => {
      el.querySelector('#tGo').onclick = async () => {
        const { error } = await sb.rpc('set_creator_target', { p_handle: g.handle, p_diamonds: +el.querySelector('#tD').value || 0, p_hours: +el.querySelector('#tH').value || 0, p_days: +el.querySelector('#tY').value || 0, p_note: el.querySelector('#tN').value.trim() });
        if (error) return err(error); close(); toast('Goal saved'); P.goals(g.handle);
      };
    });
  };
  async function goalsPicker() {
    $('view').innerHTML = skel();
    const { data } = await sb.from('roster').select('handle,nickname,avatar_url,group_name').eq('in_backstage', true).order('handle');
    const list = data || [];
    $('view').innerHTML = `<div class="fade"><div class="hero"><div class="cap" style="color:#B3C5EE">Creator goals</div><h2 style="font-size:22px;margin-top:6px">Pick a creator</h2><div class="lbl">See their goals or set one for this month</div></div>
      <input class="inp" id="gq" placeholder="Search creators" style="margin-bottom:10px"><div class="card tight" id="gl"></div></div>`;
    const draw = q => { $('gl').innerHTML = list.filter(r => !q || r.handle.includes(q) || String(r.nickname || '').toLowerCase().includes(q)).map(r => `<div class="li click" data-h="${esc(r.handle)}">${avatar(r.handle, 36, r.avatar_url)}<div><div class="t">@${esc(r.handle)}</div><div class="s">${esc(r.group_name || 'No group')}</div></div><span class="muted">${I.chev}</span></div>`).join('') || empty('users', '', 'No creators found'); $('gl').querySelectorAll('[data-h]').forEach(b => b.onclick = () => go('goals/' + b.dataset.h)); };
    draw(''); $('gq').oninput = e => draw(e.target.value.trim().toLowerCase());
  }
  // home: "next goal" card under the top card
  const _home = P.home;
  if (_home) P.home = async (...a) => {
    await _home(...a);
    try {
      if (isSupporter() || !S.me.tiktok_handle || S.route !== 'home') return;
      const { data: g } = await sb.rpc('creator_goals', {});
      if (!g || !g.handle || S.route !== 'home') return;
      const m = build(g), host = document.querySelector('#view .hero');
      if (!host || document.getElementById('homeGoal')) return;
      host.insertAdjacentHTML('afterend', `<div class="card click" id="homeGoal"><div class="row between"><div class="row" style="gap:12px">${ico('target', 'b')}<div><div class="cap">Next goal</div><div class="t" style="font-weight:700">${short(m.dTarget)} diamonds this month</div></div></div><span class="chip">${pct(g.diamonds, m.dTarget)}%</span></div>${bar(g.diamonds, m.dTarget)}<div class="tiny dim">${m.need > 0 ? `${short(m.need)} to go · about ${short(m.perDay)} a day` : 'Hit it. Open Goals for your next one.'}</div></div>`);
      document.getElementById('homeGoal').onclick = () => go('goals');
    } catch (e) {}
  };
  // creator page (staff): Goals and Training buttons
  const _creator = P.creator;
  if (_creator) P.creator = async (h, ...a) => {
    await _creator(h, ...a);
    try {
      const handle = String(h || '').toLowerCase(); const host = document.querySelector('#view .fade') || $('view');
      if (!handle || document.getElementById('crGoals')) return;
      host.insertAdjacentHTML('afterbegin', `<div class="row" id="crGoals" style="gap:8px;margin-bottom:12px"><button class="btn sm" style="flex:1" data-cg="goals/${esc(handle)}">${I.target || ''} Goals</button><button class="btn sm" style="flex:1" data-cg="recaps/${esc(handle)}">${I.live || ''} Recaps</button></div>`);
      host.querySelectorAll('[data-cg]').forEach(b => b.onclick = () => go(b.dataset.cg));
    } catch (e) {}
  };

  /* ===================== TRAINING ===================== */
  const ICONS = ['book', 'live', 'battle', 'gift', 'rocket', 'star', 'chart', 'heart', 'crown', 'bolt', 'target', 'users'];
  const COLORS = ['b', 'r', 'o', 'g', 'gr', 'v', 't', 'p'];
  async function loadCourses() {
    const [cs, ls, pr] = await Promise.all([
      sb.from('courses').select('*').order('sort').order('id'),
      sb.from('course_lessons').select('id,course_id,title,minutes,sort,video_url').order('sort').order('id'),
      sb.from('lesson_progress').select('lesson_id').eq('user_id', S.me.id)]);
    if (cs.error) throw cs.error;
    const done = new Set((pr.data || []).map(p => p.lesson_id));
    return (cs.data || []).map(c => { const lessons = (ls.data || []).filter(l => l.course_id === c.id); return { ...c, lessons, nDone: lessons.filter(l => done.has(l.id)).length, done }; });
  }
  function bodyHtml(t) {
    const out = []; let ul = null;
    for (const raw of String(t || '').split('\n')) {
      const line = raw.trim();
      if (/^#{1,3}\s+/.test(line)) { if (ul) { out.push(`<ul class="lesson-list">${ul.join('')}</ul>`); ul = null; } out.push(`<h4>${esc(line.replace(/^#{1,3}\s+/, ''))}</h4>`); continue; }
      if (/^[-•]\s+/.test(line)) { if (!ul) { ul = []; } ul.push(`<li>${I.check}<span>${esc(line.replace(/^[-•]\s+/, ''))}</span></li>`); continue; }
      if (ul) { out.push(`<ul class="lesson-list">${ul.join('')}</ul>`); ul = null; }
      if (line) out.push(`<p>${esc(line)}</p>`);
    }
    if (ul) out.push(`<ul class="lesson-list">${ul.join('')}</ul>`);
    return out.join('');
  }
  function videoHtml(u) {
    if (!u) return '';
    const y = String(u).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (/\.(mp4|webm|mov)(\?|#|$)/i.test(String(u))) return `<div class="vwrap9"><video src="${esc(u)}" controls playsinline preload="metadata"></video></div>`;
    if (y) return `<div class="vwrap"><iframe src="https://www.youtube.com/embed/${y[1]}" title="Lesson video" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
    return `<a class="btn block mt" href="${esc(u)}" target="_blank" rel="noopener">${I.live || ''} Watch the video ${I.ext || ''}</a>`;
  }
  function courseForm(c, onSave) {
    c = c || {};
    sheet(`<h3>${c.id ? 'Edit course' : 'New course'}</h3>
      <label class="fld"><span>Title</span><input id="kT" maxlength="80" value="${esc(c.title || '')}"></label>
      <label class="fld"><span>Short description</span><input id="kS" maxlength="160" value="${esc(c.summary || '')}"></label>
      <label class="fld"><span>Who it's for</span><select id="kA" class="inp">${[['creators', 'Creators'], ['managers', 'Creator managers'], ['all', 'Everyone']].map(([v, l]) => `<option value="${v}" ${c.audience === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld"><span>Icon</span><select id="kI" class="inp">${ICONS.map(v => `<option ${c.icon === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="fld"><span>Color</span><select id="kC" class="inp">${COLORS.map(v => `<option ${c.color === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="fld"><span>Order (lower shows first)</span><input id="kO" type="number" value="${c.sort ?? 0}"></label>
      <label class="toggle"><input type="checkbox" id="kP" ${c.published === false ? '' : 'checked'}> Visible in the app</label>
      <button class="btn primary block mt" id="kGo">Save</button><button class="btn block mt" data-close>Cancel</button>`, (el, close) => {
      el.querySelector('#kGo').onclick = async () => {
        const row = { title: el.querySelector('#kT').value.trim(), summary: el.querySelector('#kS').value.trim() || null, audience: el.querySelector('#kA').value, icon: el.querySelector('#kI').value, color: el.querySelector('#kC').value, sort: +el.querySelector('#kO').value || 0, published: el.querySelector('#kP').checked };
        if (!row.title) return toast('Add a title');
        const q = c.id ? sb.from('courses').update(row).eq('id', c.id) : sb.from('courses').insert({ ...row, created_by: S.me.id }).select('id').single();
        const { data, error } = await q; if (error) return err(error); close(); toast('Saved'); onSave(c.id || (data && data.id));
      };
    });
  }
  function lessonForm(courseId, l, onSave) {
    l = l || {};
    sheet(`<h3>${l.id ? 'Edit lesson' : 'New lesson'}</h3>
      <label class="fld"><span>Title</span><input id="lT" maxlength="100" value="${esc(l.title || '')}"></label>
      <label class="fld"><span>Minutes to read or watch</span><input id="lM" type="number" min="1" value="${l.minutes || ''}"></label>
      <label class="fld"><span>Video link (YouTube or any link, optional)</span><input id="lV" value="${esc(l.video_url || '')}" placeholder="https://youtube.com/watch?v=…"></label>
      <label class="fld"><span>Lesson text. Start a line with "- " for a bullet point.</span><textarea id="lB" rows="10">${esc(l.body || '')}</textarea></label>
      <label class="fld"><span>Order in the course</span><input id="lO" type="number" value="${l.sort ?? ''}"></label>
      <button class="btn primary block mt" id="lGo">Save lesson</button><button class="btn block mt" data-close>Cancel</button>`, (el, close) => {
      el.querySelector('#lGo').onclick = async () => {
        const row = { course_id: courseId, title: el.querySelector('#lT').value.trim(), minutes: +el.querySelector('#lM').value || null, video_url: el.querySelector('#lV').value.trim() || null, body: el.querySelector('#lB').value, sort: +el.querySelector('#lO').value || 0 };
        if (!row.title) return toast('Add a title');
        const { error } = l.id ? await sb.from('course_lessons').update(row).eq('id', l.id) : await sb.from('course_lessons').insert(row);
        if (error) return err(error); close(); toast('Lesson saved'); onSave();
      };
    });
  }
  const audLabel = a => a === 'managers' ? 'For creator managers' : a === 'all' ? 'For everyone' : 'For creators';
  P.learn = async (arg) => {
    setTitle('Training');
    const [cid, lid] = String(arg || '').split('/').map(x => +x || 0);
    $('view').innerHTML = skel();
    let cs; try { cs = await loadCourses(); } catch (e) { return $('view').innerHTML = `<div class="card">${empty('book', 'Could not load training', e.message || '')}</div>`; }
    const admin = isAdmin() && !S.viewAs;
    if (cid && lid) return lessonView(cs, cid, lid, admin);
    if (cid) return courseView(cs, cid, admin);
    const total = cs.reduce((a, c) => a + c.lessons.length, 0), done = cs.reduce((a, c) => a + c.nDone, 0);
    const groups = [['creators', cs.filter(c => c.audience !== 'managers')], ['managers', cs.filter(c => c.audience === 'managers')]].filter(g => g[1].length);
    $('view').innerHTML = `<div class="fade">
      <div class="hero"><div class="row" style="gap:16px"><div class="ring lg" style="--p:${pct(done, total)};--c:#45D9D3"><b>${pct(done, total)}%</b></div><div><div class="cap" style="color:#B3C5EE">Vizzion training</div><div class="big" style="font-size:30px;margin-top:4px">${done}/${total}</div><div class="lbl">lessons done</div></div></div></div>
      ${admin ? `<button class="btn block primary" id="kNew">${I.plus || '+'} New course</button>` : ''}
      ${groups.map(([k, list]) => `${sh(k === 'managers' ? 'For creator managers' : 'For creators')}<div class="card tight">${list.map(c => `<div class="li click" data-c="${c.id}" style="grid-template-columns:auto minmax(0,1fr) auto">${ico(c.icon || 'book', c.color || 'b', true)}<div><div class="t">${esc(c.title)}${c.published ? '' : ' <span class="chip">Hidden</span>'}</div><div class="s">${esc(c.summary || '')}</div>${bar(c.nDone, c.lessons.length)}<div class="tiny dim">${c.nDone}/${c.lessons.length} lessons${c.lessons.length && c.nDone === c.lessons.length ? ' · complete' : ''}</div></div><span class="muted">${I.chev}</span></div>`).join('')}</div>`).join('') || `<div class="card">${empty('book', 'No courses yet', admin ? 'Add the first one.' : 'Check back soon.')}</div>`}
      <div class="card"><div class="li" style="grid-template-columns:auto minmax(0,1fr) auto">${ico('book', 't')}<div><div class="t">LIVE Guides</div><div class="s">The quick Vizzion playbook</div></div><button class="btn xs" id="kGuides">Open</button></div></div>
    </div>`;
    const v = $('view');
    v.querySelectorAll('[data-c]').forEach(b => b.onclick = () => go('learn/' + b.dataset.c));
    $('kGuides').onclick = () => go('guides');
    if ($('kNew')) $('kNew').onclick = () => courseForm(null, id => go('learn/' + (id || '')));
  };
  function courseView(cs, cid, admin) {
    const c = cs.find(x => x.id === cid);
    if (!c) return $('view').innerHTML = `<div class="card">${empty('book', 'Course not found', '')}</div>`;
    setTitle(c.title);
    const nextL = c.lessons.find(l => !c.done.has(l.id)) || c.lessons[0];
    $('view').innerHTML = `<div class="fade">
      <div class="hero"><div class="row" style="gap:14px">${ico(c.icon || 'book', c.color || 'b', true)}<div><div class="cap" style="color:#B3C5EE">${audLabel(c.audience)}</div><h2 style="font-size:22px;margin-top:4px">${esc(c.title)}</h2><div class="lbl">${esc(c.summary || '')}</div></div></div>${bar(c.nDone, c.lessons.length)}<div class="tiny" style="color:#B3C5EE">${c.nDone}/${c.lessons.length} lessons · ${c.lessons.reduce((a, l) => a + (l.minutes || 0), 0)} min</div></div>
      ${nextL ? `<button class="btn block primary" data-l="${nextL.id}">${c.nDone ? (c.nDone === c.lessons.length ? 'Review the course' : 'Continue') : 'Start the course'}</button>` : ''}
      <div class="card tight">${c.lessons.map((l, i) => `<div class="li click" data-l="${l.id}"><div class="rk ${c.done.has(l.id) ? 'r1' : ''}">${c.done.has(l.id) ? (I.check || '✓') : i + 1}</div><div><div class="t">${esc(l.title)}</div><div class="s">${l.minutes ? l.minutes + ' min' : ''}${l.video_url ? ' · video' : ''}</div></div><span class="muted">${I.chev}</span></div>`).join('') || empty('book', '', 'No lessons yet.')}</div>
      ${admin ? `<div class="row" style="gap:8px"><button class="btn sm" style="flex:1" id="kEdit">Edit course</button><button class="btn sm" style="flex:1" id="kAdd">Add lesson</button></div>` : ''}
      <button class="btn block" id="kBack">All courses</button>
    </div>`;
    const v = $('view');
    v.querySelectorAll('[data-l]').forEach(b => b.onclick = () => go('learn/' + c.id + '/' + b.dataset.l));
    $('kBack').onclick = () => go('learn');
    if ($('kEdit')) $('kEdit').onclick = () => courseForm(c, () => P.learn(String(c.id)));
    if ($('kAdd')) $('kAdd').onclick = () => lessonForm(c.id, { sort: c.lessons.length + 1 }, () => P.learn(String(c.id)));
  }
  async function lessonView(cs, cid, lid, admin) {
    const c = cs.find(x => x.id === cid); const idx = c ? c.lessons.findIndex(l => l.id === lid) : -1;
    if (!c || idx < 0) return $('view').innerHTML = `<div class="card">${empty('book', 'Lesson not found', '')}</div>`;
    const { data: l, error } = await sb.from('course_lessons').select('*').eq('id', lid).single();
    if (error) return $('view').innerHTML = `<div class="card">${empty('book', 'Could not load the lesson', error.message)}</div>`;
    setTitle(c.title);
    const isDone = c.done.has(lid), next = c.lessons[idx + 1];
    $('view').innerHTML = `<div class="fade">
      <div class="card lesson"><div class="cap">Lesson ${idx + 1} of ${c.lessons.length}${l.minutes ? ' · ' + l.minutes + ' min' : ''}</div><h2 style="font-size:22px;margin:6px 0 10px">${esc(l.title)}</h2>
        ${videoHtml(l.video_url)}<div class="lesson-body">${bodyHtml(l.body)}</div></div>
      ${isDone ? `<div class="tip">${I.check}<span>You finished this lesson.</span></div>` : `<button class="btn block primary" id="kDone">${I.check} Mark as done</button>`}
      <div class="row" style="gap:8px">${idx > 0 ? `<button class="btn sm" style="flex:1" data-l="${c.lessons[idx - 1].id}">Back</button>` : ''}${next ? `<button class="btn sm" style="flex:1" data-l="${next.id}">Next lesson</button>` : `<button class="btn sm" style="flex:1" id="kCourse">Back to course</button>`}</div>
      ${admin ? `<button class="btn block" id="kEditL">Edit lesson</button>` : ''}
    </div>`;
    const v = $('view');
    v.querySelectorAll('[data-l]').forEach(b => b.onclick = () => go('learn/' + c.id + '/' + b.dataset.l));
    if ($('kCourse')) $('kCourse').onclick = () => go('learn/' + c.id);
    if ($('kEditL')) $('kEditL').onclick = () => lessonForm(c.id, l, () => P.learn(c.id + '/' + l.id));
    if ($('kDone')) $('kDone').onclick = async () => {
      const { error } = await sb.from('lesson_progress').insert({ lesson_id: lid, user_id: S.me.id });
      if (error && !/duplicate/i.test(error.message)) return err(error);
      c.done.add(lid);
      const all = c.lessons.every(x => c.done.has(x.id));
      if (all) { celebrate(60); toast('Course complete: ' + c.title); } else toast('Lesson done');
      go(next ? 'learn/' + c.id + '/' + next.id : 'learn/' + c.id);
    };
  }
})();
(function () {
  const { sb, isAdmin, sheet } = Vz; const P = Vz.pages;
  const _hq = P.hq;
  if (_hq) P.hq = async (...a) => {
    await _hq(...a);
    try {
      if (!isAdmin()) return;
      const { data } = await sb.rpc('sync_status');
      const row = document.querySelector('#view .hero .row.wrap');
      if (!data || !row || document.getElementById('bsChip')) return;
      const mins = data.bs_at ? Math.round((Date.now() - new Date(data.bs_at).getTime()) / 60000) : null;
      const ok = mins != null && mins <= 15;
      const ageTxt = mins == null ? '' : mins < 1 ? 'just now' : mins < 90 ? mins + 'm ago' : Math.round(mins / 60) + 'h ago';
      row.insertAdjacentHTML('beforeend', `<span class="chip ${ok ? 'green' : 'red'} click" id="bsChip">${ok ? 'Backstage synced ' + ageTxt : mins == null ? 'Backstage not synced' : 'Backstage sync paused · ' + ageTxt}</span>`);
      document.getElementById('bsChip').onclick = () => sheet(`<h3>Backstage sync</h3><p class="lbl">New creators, groups and join dates come straight from Backstage every few minutes. It runs in the Backstage tab of the Claude desktop app on Zach's computer, so it pauses if that app is closed or Backstage logs out.</p><p class="lbl">Last sync: ${mins == null ? 'never' : ageTxt}${data.bs_total ? ' · ' + data.bs_total + ' creators in Backstage' : ''}.</p><button class="btn block mt" data-close>Close</button>`);
    } catch (e) {}
  };
})();

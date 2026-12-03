(() => {
const { sb, $, esc, fmt, short, hrs, etParts, today, monthKey, monthName, ago, when, dateNice, toast, avatar, err, I, S, tierOf, tierTag, isStaff, myStats, refreshPoints, sheet, go } = Vz;
const P = Vz.pages;

let festCache = null;
async function fest() { if (festCache) return festCache; const { data } = await sb.from('content').select('data').eq('slug', 'livefest').maybeSingle(); festCache = data?.data || null; return festCache; }
function festState(f) {
  const t = today(); const rounds = (f?.rounds || []).filter(r => !/sign-up|warm-up|regional|global/i.test(r.name) || true);
  const live = rounds.find(r => r.start <= t && r.end >= t && /round/i.test(r.name));
  const next = rounds.filter(r => r.start > t).sort((a, b) => a.start.localeCompare(b.start))[0];
  return { live, next };
}
function countdown(toDate) {
  const target = new Date(toDate + 'T00:00:00-05:00').getTime(); let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60);
  return `<div class="count"><div><b>${d}</b><span>days</span></div><div><b>${h}</b><span>hours</span></div><div><b>${m}</b><span>min</span></div></div>`;
}
function streak(daily) {
  const set = new Set(daily.filter(d => d.live_minutes >= 25 || d.diamonds > 0).map(d => d.day)); let n = 0; const d = new Date();
  for (let i = 0; i < 60; i++) { const k = Vz.dayStr(new Date(d.getTime() - i * 86400000)); if (set.has(k)) n++; else if (i > 0) break; }
  return n;
}

P.home = async () => {
  const [s, f, rw, ann, lb] = await Promise.all([myStats(true), fest(), sb.from('rewards').select('*').eq('active', true).order('cost'), sb.from('messages').select('body,created_at,sender_id').eq('channel', 'announce').order('created_at', { ascending: false }).limit(1), sb.from('stats_daily').select('handle,diamonds,live_minutes').eq('day', today()).order('diamonds', { ascending: false }).limit(3)]);
  await refreshPoints();
  const tier = tierOf(s.last), next = S.tiers.find(t => t.rank === tier.rank + 1), goal = next || tier;
  const c = s.cur || { diamonds: 0, live_minutes: 0, valid_days: 0 }, L = s.last || { diamonds: 0 };
  const p = etParts(), dayN = +p.day, daysIn = new Date(+p.year, +p.month, 0).getDate();
  const pace = dayN ? Math.round(c.diamonds / dayN * daysIn) : 0;
  const lastPaceAtDay = L.diamonds ? L.diamonds / new Date(+p.year, +p.month - 1, 0).getDate() * dayN : 0;
  const vs = lastPaceAtDay ? Math.round((c.diamonds / lastPaceAtDay - 1) * 100) : null;
  const cm = monthKey(0); const byDay = Object.fromEntries(s.daily.filter(d => d.day.startsWith(cm)).map(d => [d.day, d.diamonds]));
  const days = Array.from({ length: daysIn }, (_, i) => `${cm}-${String(i + 1).padStart(2, '0')}`);
  const max = Math.max(1, ...days.map(d => byDay[d] || 0));
  const td = s.daily.find(d => d.day === today()) || { diamonds: 0, live_minutes: 0 };
  const st = streak(s.daily);
  const greet = +p.hour < 12 ? 'Good morning' : +p.hour < 18 ? 'Good afternoon' : 'Good evening';
  const rewards = rw.data || []; const nextRw = rewards.find(r => r.cost > S.balance) || rewards[rewards.length - 1];
  const fs = festState(f);
  const reqs = []; if (goal.min_diamonds) reqs.push(['Diamonds', c.diamonds, goal.min_diamonds, short]); if (goal.min_valid_days) reqs.push(['Valid days', c.valid_days, goal.min_valid_days, v => v]); if (goal.min_live_hours) reqs.push(['LIVE hours', Math.floor(c.live_minutes / 60), goal.min_live_hours, v => v + 'h']);
  const a = ann.data?.[0];

  $('view').innerHTML = `<div class="fade">
    <div class="row hello between wrap">
      <div class="row">${avatar(S.me.tiktok_handle, 46)}<div><div class="lbl">${greet}</div><h2>@${esc(S.me.tiktok_handle)}</h2></div></div>
    </div>
    <div class="row wrap mb" style="gap:6px">${tierTag(tier.name)}<span class="chip ${st ? 'gold' : ''}">${I.fire.replace('<svg','<svg style="width:14px;height:14px"')} ${st} day streak</span>${S.me.manager_group ? `<span class="chip">${esc(S.me.manager_group)}</span>` : ''}</div>

    <div class="hero">
      <div class="row between"><span class="lbl" style="color:#C9D6FF">Your diamonds · ${monthName(cm)}</span>${vs != null ? `<span class="delta ${vs >= 0 ? 'up' : 'down'}">${vs >= 0 ? '▲' : '▼'} ${Math.abs(vs)}% vs ${monthName(monthKey(-1), 'short')}</span>` : ''}</div>
      <div class="big">${fmt(c.diamonds)}</div>
      <div class="row wrap" style="gap:6px"><span class="chip blue">On pace for ${short(pace)}</span><span class="chip">Day ${dayN} of ${daysIn}</span><span class="chip">≈ $${fmt(Math.round(c.diamonds * 0.005))}</span></div>
      <div class="bars">${days.map(d => `<i class="${d === today() ? 'now' : byDay[d] ? 'has' : ''}" style="height:${Math.max(3, Math.round((byDay[d] || 0) / max * 100))}%"></i>`).join('')}</div>
      <div class="axis"><span>${monthName(cm, 'short')} 1</span><span>Today</span><span>${monthName(cm, 'short')} ${daysIn}</span></div>
    </div>

    <div class="g2 mb">
      <div class="tile"><div class="ico b">${I.dia}</div><div class="lbl">Today</div><div class="v">${fmt(td.diamonds)}</div></div>
      <div class="tile"><div class="ico v">${I.clock}</div><div class="lbl">LIVE today</div><div class="v">${hrs(td.live_minutes)}</div></div>
      <div class="tile"><div class="ico gr">${I.cal}</div><div class="lbl">Valid days</div><div class="v">${c.valid_days}</div></div>
      <div class="tile"><div class="ico o">${I.bolt}</div><div class="lbl">LIVE this month</div><div class="v">${hrs(c.live_minutes)}</div></div>
    </div>

    ${f ? `<div class="fest" data-go2="livefest" style="cursor:pointer">
      <div class="row between"><span class="tag">LIVE FEST</span><span class="lbl">${fs.live ? esc(fs.live.name) + ' is live' : fs.next ? 'Up next: ' + esc(fs.next.name) : 'Season wrap-up'}</span></div>
      <h3 style="font-size:19px;margin-top:10px">${esc(f.title)}</h3>
      <div class="lbl">${esc(f.subtitle || '')}</div>
      ${fs.next ? countdown(fs.next.start) : ''}
    </div>` : ''}

    <div class="card">
      <div class="chead"><h3>Vizzion Points</h3><button class="link" data-go2="rewards">Rewards ›</button></div>
      <div class="row">
        <div class="ring" style="--p:${nextRw ? Math.min(100, Math.round(S.balance / nextRw.cost * 100)) : 0}"><b>${nextRw ? Math.min(100, Math.round(S.balance / nextRw.cost * 100)) : 0}%</b></div>
        <div><div style="font:800 24px Space Grotesk,sans-serif">${fmt(S.balance)} <span class="lbl" style="font:500 13px Inter">points</span></div>
        <div class="lbl">${nextRw ? (S.balance >= nextRw.cost ? `You can unlock the ${esc(nextRw.name)}` : `${fmt(nextRw.cost - S.balance)} more for the ${esc(nextRw.name)}`) : ''}</div></div>
      </div>
      <button class="btn sm mt" data-go2="tasks">${I.tasks} Earn more</button>
    </div>

    <div class="card">
      <div class="chead"><h3>${next ? 'Road to ' + esc(next.name) : 'Keep ' + esc(tier.name)}</h3><span class="lbl">for ${monthName(monthKey(1))}</span></div>
      ${reqs.length ? reqs.map(([l, v, g, f2]) => `<div class="mt"><div class="row between"><span class="small">${l}</span><span class="lbl">${f2(v)} / ${f2(g)}</span></div><div class="prog"><i style="width:${Math.min(100, Math.round(v / g * 100))}%"></i></div></div>`).join('') : '<p class="lbl">Every creator starts here.</p>'}
      <p class="lbl mt">Your tier is set from last month and holds all month.</p>
    </div>

    ${(lb.data || []).length ? `<div class="card"><div class="chead"><h3>Today's leaderboard</h3><button class="link" data-go2="board">See all ›</button></div>${lb.data.map((r, i) => `<div class="li ${r.handle === S.me.tiktok_handle ? 'me' : ''}"><div class="rk r${i + 1}">${i + 1}</div><div class="row">${avatar(r.handle, 36)}<div><div class="t">@${esc(r.handle)}</div><div class="s">${hrs(r.live_minutes)} LIVE</div></div></div><div class="num">${short(r.diamonds)}</div></div>`).join('')}</div>` : ''}
    ${a ? `<div class="card" data-go2="chat/announce" style="cursor:pointer"><div class="chead"><h3>${I.mega.replace('<svg','<svg style="width:18px;height:18px;vertical-align:-3px;margin-right:6px"')}Latest announcement</h3><span class="lbl">${ago(a.created_at)}</span></div><div class="small" style="white-space:pre-wrap">${esc(a.body.slice(0, 220))}${a.body.length > 220 ? '…' : ''}</div></div>` : ''}
  </div>`;
  $('view').querySelectorAll('[data-go2]').forEach(el => el.onclick = () => go(el.dataset.go2));
};

P.livefest = async () => {
  const f = await fest();
  if (!f) { $('view').innerHTML = '<div class="card"><div class="empty">LIVE Fest info is coming soon.</div></div>'; return; }
  const [{ data: tasks }, { data: subs }, s] = await Promise.all([
    sb.from('tasks').select('*').eq('active', true).eq('category', 'livefest').order('sort'),
    sb.from('task_submissions').select('*').eq('user_id', S.me.id), myStats()]);
  const sub = Object.fromEntries((subs || []).map(x => [x.task_id, x]));
  const t = today(); const fs = festState(f);
  const done = (tasks || []).filter(x => sub[x.id]?.status === 'approved').length;
  const totalPts = (f.rounds || []).reduce((a, r) => a + (r.points || 0), 0);
  const trip = f.trip;
  $('view').innerHTML = `<div class="fade">
    <div class="fest">
      <span class="tag">LIVE FEST</span>
      <h2 style="font-size:22px;margin-top:10px">${esc(f.title)}</h2>
      <div class="lbl">${esc(f.subtitle || '')}</div>
      ${fs.next ? `<div class="lbl mt">${esc(fs.next.name)} starts ${dateNice(fs.next.start)}</div>${countdown(fs.next.start)}` : fs.live ? `<div class="chip green mt">${esc(fs.live.name)} is live now</div>` : ''}
      <div class="row between mt"><span class="small">Vizzion points available</span><b style="font-family:Space Grotesk">${fmt(totalPts)}</b></div>
    </div>
    <div class="card">
      <h3 class="mb">Schedule</h3>
      <div class="timeline">${(f.rounds || []).map(r => { const st = r.end < t ? 'done' : (r.start <= t ? 'now' : ''); return `<div class="tl ${st}"><div class="row between"><b>${esc(r.name)}</b>${r.points ? `<span class="ptsTag">+${fmt(r.points)} pts</span>` : ''}</div><div class="lbl">${dateNice(r.start)} – ${dateNice(r.end)}${st === 'now' ? ' · live now' : st === 'done' ? ' · done' : ''}</div></div>`; }).join('')}</div>
    </div>
    <div class="card">
      <div class="chead"><h3>Fest tasks</h3><span class="chip ${done === (tasks || []).length && done ? 'green' : ''}">${done} / ${(tasks || []).length} done</span></div>
      <p class="lbl" style="margin:0 0 4px">One screenshot per task with the full count showing. Approved tasks pay points straight to your balance.</p>
      ${(tasks || []).map(x => taskRow(x, sub[x.id])).join('') || '<div class="empty">No Fest tasks yet.</div>'}
    </div>
    ${trip ? `<div class="card">
      <div class="chead"><h3>${esc(trip.name)}</h3><span class="chip violet">${trip.seats} seats</span></div>
      <p class="lbl" style="margin:0 0 8px">Hit a monthly diamond milestone to add to your season score. Only your highest milestone each month counts.</p>
      ${(trip.milestones || []).map(m => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><span>${short(m.diamonds)} diamonds in a month</span><span class="ptsTag">+${short(m.score)}</span></div>`).join('')}
      <div class="mt"><div class="row between"><span class="small">This month</span><span class="lbl">${short(s.cur?.diamonds || 0)} / ${short(trip.milestones?.[0]?.diamonds || 0)}</span></div><div class="prog fest"><i style="width:${Math.min(100, Math.round((s.cur?.diamonds || 0) / (trip.milestones?.[0]?.diamonds || 1) * 100))}%"></i></div></div>
    </div>` : ''}
    <div class="card">
      <h3 class="mb">Where to find it in TikTok</h3>
      <div class="chip blue" style="white-space:normal">${esc(f.where || '')}</div>
      <h3 class="mt mb">Tips</h3>
      ${(f.tips || []).map(x => `<div class="row" style="align-items:flex-start;padding:6px 0">${I.check.replace('<svg','<svg style="color:var(--green);margin-top:2px"')}<span class="small">${esc(x)}</span></div>`).join('')}
    </div>
  </div>`;
  wireTasks(tasks || [], sub);
};

function taskRow(x, s) {
  const st = s?.status; const cls = st === 'approved' ? 'done' : st === 'pending' ? 'wait' : '';
  return `<div class="task"><div class="check ${cls}">${st === 'approved' ? I.check.replace('<svg','<svg style="width:16px;height:16px"') : st === 'pending' ? I.wait.replace('<svg','<svg style="width:16px;height:16px"') : ''}</div>
    <div><div style="font-weight:600">${esc(x.title)}</div><div class="lbl">${esc(x.description || '')}</div>
      ${st === 'pending' ? '<div class="chip gold mt">Waiting for review</div>' : st === 'rejected' ? '<div class="chip red mt">Not approved — send a new screenshot</div>' : ''}
      ${st !== 'approved' && st !== 'pending' ? `<button class="btn sm mt" data-proof="${x.id}">Upload proof</button>` : ''}</div>
    <div class="ptsTag">+${fmt(x.points)}</div></div>`;
}
function wireTasks(tasks, sub) {
  document.querySelectorAll('[data-proof]').forEach(b => b.onclick = () => {
    const t = tasks.find(x => String(x.id) === b.dataset.proof);
    sheet(`<h3>${esc(t.title)}</h3><p class="lbl">${esc(t.description || '')}</p>
      <label class="fld mt"><span>Screenshot</span><input type="file" id="pf" accept="image/*"></label>
      <label class="fld"><span>Note (optional)</span><input id="pn" placeholder="Anything your manager should know"></label>
      <button class="btn primary block" id="pgo">Send for review</button>`, (el, close) => {
      el.querySelector('#pgo').onclick = async () => {
        const file = el.querySelector('#pf').files[0]; const note = el.querySelector('#pn').value.trim();
        if (!file && !note) return toast('Add a screenshot');
        el.querySelector('#pgo').disabled = true;
        let proof = note;
        if (file) {
          const path = `${S.me.id}/${t.id}-${Date.now()}.${(file.name.split('.').pop() || 'png').toLowerCase()}`;
          const up = await sb.storage.from('proofs').upload(path, file, { upsert: true });
          if (up.error) { el.querySelector('#pgo').disabled = false; return err(up.error); }
          proof = JSON.stringify({ path, note });
        }
        const existing = sub[t.id];
        const r = existing ? await sb.from('task_submissions').update({ proof, status: 'pending' }).eq('id', existing.id) : await sb.from('task_submissions').insert({ task_id: t.id, user_id: S.me.id, proof });
        if (r.error) { el.querySelector('#pgo').disabled = false; return err(r.error); }
        toast('Sent — your manager will review it'); close(); go(S.route);
      };
    });
  });
}
P.tasks = async () => {
  const [{ data: tasks }, { data: subs }, s] = await Promise.all([
    sb.from('tasks').select('*').eq('active', true).order('sort'), sb.from('task_submissions').select('*').eq('user_id', S.me.id), myStats()]);
  const sub = Object.fromEntries((subs || []).map(x => [x.task_id, x]));
  const c = s.cur || { live_minutes: 0, valid_days: 0 };
  const tier = tierOf(s.last), mult = Number(tier.points_multiplier || 1);
  const open = (tasks || []).filter(x => sub[x.id]?.status !== 'approved').length;
  const earned = (tasks || []).filter(x => sub[x.id]?.status === 'approved').reduce((a, x) => a + x.points, 0);
  $('view').innerHTML = `<div class="fade">
    <div class="g3 mb">
      <div class="tile"><div class="lbl">Open</div><div class="v">${open}</div></div>
      <div class="tile"><div class="lbl">Points earned</div><div class="v" style="color:var(--gold2)">${fmt(earned)}</div></div>
      <div class="tile"><div class="lbl">Tier bonus</div><div class="v">×${mult.toFixed(2).replace(/0$/,'')}</div></div>
    </div>
    <div class="card">
      <div class="chead"><h3>Always on</h3><span class="chip green">Paid automatically</span></div>
      <div class="task"><div class="ico b" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center">${I.cal}</div>
        <div><div style="font-weight:600">Consistency</div><div class="lbl">90 LIVE hours and 22 valid days this month · paid on the 1st</div>
          <div class="mt"><div class="row between"><span class="small">LIVE hours</span><span class="lbl">${Math.floor(c.live_minutes / 60)}h / 90h</span></div><div class="prog"><i style="width:${Math.min(100, Math.round(c.live_minutes / 54))}%"></i></div></div>
          <div class="mt"><div class="row between"><span class="small">Valid days</span><span class="lbl">${c.valid_days} / 22</span></div><div class="prog"><i style="width:${Math.min(100, Math.round(c.valid_days / 22 * 100))}%"></i></div></div></div>
        <div class="ptsTag">+${fmt(Math.round(500 * mult))}</div></div>
      <div class="task"><div class="ico g" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center">${I.trophy}</div>
        <div><div style="font-weight:600">Monthly leaderboard</div><div class="lbl">Top 25 Vizzion creators by diamonds · 1st: 5,000 · 2–3: 3,000 · 4–10: 1,500 · 11–25: 750</div><button class="link mt" data-go2="board">See where you rank ›</button></div>
        <div class="ptsTag">up to +5,000</div></div>
    </div>
    <div class="card"><div class="chead"><h3>Tasks from your team</h3></div>${(tasks || []).map(x => taskRow(x, sub[x.id])).join('') || '<div class="empty">No tasks right now.</div>'}</div>
  </div>`;
  wireTasks(tasks || [], sub);
  $('view').querySelectorAll('[data-go2]').forEach(el => el.onclick = () => go(el.dataset.go2));
};

let lbMode = 'today', lbMetric = 'd';
P.board = async () => {
  const q = lbMode === 'today' ? sb.from('stats_daily').select('handle,diamonds,live_minutes').eq('day', today()) : sb.from('stats_month').select('handle,diamonds,live_minutes,valid_days').eq('month', monthKey(lbMode === 'last' ? -1 : 0));
  const { data } = await q.limit(500);
  const key = lbMetric === 'd' ? 'diamonds' : 'live_minutes';
  const rows = (data || []).filter(r => r.diamonds > 0 || r.live_minutes > 0).sort((a, b) => b[key] - a[key]);
  const val = r => lbMetric === 'd' ? fmt(r.diamonds) : hrs(r.live_minutes);
  const meIdx = rows.findIndex(r => r.handle === S.me.tiktok_handle);
  const top = rows.slice(0, 3);
  $('view').innerHTML = `<div class="fade">
    <div class="row wrap between"><div class="seg">${[['today','Today'],['month','This month'],['last','Last month']].map(([k, l]) => `<button data-m="${k}" class="${k === lbMode ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="seg">${[['d','Diamonds'],['h','Hours']].map(([k, l]) => `<button data-k="${k}" class="${k === lbMetric ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${meIdx >= 0 ? `<div class="card row between"><div class="row">${avatar(S.me.tiktok_handle)}<div><div class="lbl">Your place</div><b style="font-family:Space Grotesk;font-size:18px">#${meIdx + 1} of ${rows.length}</b></div></div><div class="num">${val(rows[meIdx])}</div></div>` : ''}
    ${top.length ? `<div class="podium">${top.map((r, i) => `<div class="pod p${i + 1}">${avatar(r.handle, i ? 40 : 50)}<div class="h">@${esc(r.handle)}</div><div class="n">${lbMetric === 'd' ? short(r.diamonds) : hrs(r.live_minutes)}</div><div class="lbl">#${i + 1}</div></div>`).join('')}</div>` : ''}
    <div class="card tight">${rows.slice(3).map((r, i) => `<div class="li ${r.handle === S.me.tiktok_handle ? 'me' : ''}"><div class="rk">${i + 4}</div><div class="row">${avatar(r.handle, 32)}<div><div class="t">@${esc(r.handle)}</div><div class="s">${lbMetric === 'd' ? hrs(r.live_minutes) + ' LIVE' : fmt(r.diamonds) + ' diamonds'}${r.valid_days != null ? ' · ' + r.valid_days + ' days' : ''}</div></div></div><div class="num">${val(r)}</div></div>`).join('') || (top.length ? '' : `<div class="empty">No one has gone LIVE ${lbMode === 'today' ? 'today' : 'yet'}.</div>`)}</div>
  </div>`;
  $('view').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { lbMode = b.dataset.m; P.board(); });
  $('view').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { lbMetric = b.dataset.k; P.board(); });
};

P.tiers = async () => {
  const s = await myStats(); const cur = tierOf(s.last);
  const req = t => [t.min_diamonds ? short(t.min_diamonds) + ' diamonds' : '', t.min_valid_days ? t.min_valid_days + ' valid days' : '', t.min_live_hours ? t.min_live_hours + ' LIVE hours' : ''].filter(Boolean).join(' · ') || 'Everyone starts here';
  $('view').innerHTML = `<div class="fade">
    <div class="card"><div class="row between"><div><div class="lbl">You're this month</div><div class="mt">${tierTag(cur.name)}</div></div><div class="lbl" style="text-align:right">Set from ${monthName(monthKey(-1))}<br>Holds all ${monthName(monthKey(0))}</div></div></div>
    ${S.tiers.map(t => `<div class="card" style="${t.name === cur.name ? 'border-color:var(--blue)' : ''}">
      <div class="row between">${tierTag(t.name)}${t.name === cur.name ? '<span class="chip blue">You</span>' : t.rank === cur.rank + 1 ? '<span class="chip">Next up</span>' : ''}</div>
      <div style="font-weight:600;margin-top:10px">${esc(req(t))}</div>
      <div class="lbl">Points bonus ×${Number(t.points_multiplier).toFixed(2).replace(/0$/,'')}</div>
      <div class="mt">${(t.benefits || []).map(b => `<div class="row small" style="padding:3px 0">${I.check.replace('<svg','<svg style="width:16px;height:16px;color:var(--green)"')}${esc(b)}</div>`).join('')}</div>
    </div>`).join('')}
  </div>`;
};

P.rewards = async () => {
  await refreshPoints();
  const [{ data: rw }, { data: led }, { data: red }] = await Promise.all([
    sb.from('rewards').select('*').eq('active', true).order('cost'),
    sb.from('points_ledger').select('*').eq('user_id', S.me.id).order('created_at', { ascending: false }).limit(30),
    sb.from('redemptions').select('*').eq('user_id', S.me.id).order('created_at', { ascending: false }).limit(10)]);
  const rewards = rw || []; const next = rewards.find(r => r.cost > S.balance);
  $('view').innerHTML = `<div class="fade">
    <div class="hero" style="border-color:#4A3D17;background:radial-gradient(90% 120% at 100% 0%,rgba(244,192,78,.35),rgba(244,192,78,0) 60%),#141007">
      <div class="lbl" style="color:#E9D6A6">Spendable balance</div>
      <div class="big" style="color:var(--gold2)">${fmt(S.balance)}</div>
      <div class="lbl" style="color:#E9D6A6">${next ? `Next up: ${esc(next.name)} · ${fmt(next.cost - S.balance)} to go` : 'You can unlock every reward'}</div>
      ${next ? `<div class="prog gold mt"><i style="width:${Math.min(100, Math.round(S.balance / next.cost * 100))}%"></i></div>` : ''}
    </div>
    <h3 class="mb">Unlock gifts</h3>
    <div class="rwgrid">${rewards.map(r => { const can = S.balance >= r.cost; return `<div class="rw ${can ? 'can' : ''}"><div class="gift">${I.gift.replace('<svg','<svg style="width:24px;height:24px;color:var(--gold)"')}</div>
      <div><div style="font-weight:700">${esc(r.name)}</div><div class="lbl">${esc(r.description || '')}</div><div class="ptsTag mt">${fmt(r.cost)} pts</div></div>
      ${can ? `<button class="btn gold sm" data-rd="${r.id}">Unlock</button>` : `<span class="lbl" style="text-align:right">Need<br>${short(r.cost - S.balance)}</span>`}</div>`; }).join('') || '<div class="card"><div class="empty">Rewards are coming soon.</div></div>'}</div>
    ${(red || []).length ? `<div class="card"><h3 class="mb">Your rewards</h3>${red.map(r => `<div class="li" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(r.reward_name)}</div><div class="s">${when(r.created_at)}${r.note ? ' · ' + esc(r.note) : ''}</div></div><span class="chip ${r.status === 'sent' ? 'green' : r.status === 'cancelled' ? 'red' : 'gold'}">${r.status === 'pending' ? 'On the way' : r.status === 'sent' ? 'Sent' : 'Refunded'}</span></div>`).join('')}</div>` : ''}
    <div class="card"><div class="chead"><h3>How to earn</h3><button class="link" data-go2="tasks">Tasks ›</button></div>
      ${[['Consistency','90 LIVE hours + 22 valid days in a month','500+'],['Monthly top 25','Finish in the top 25 by diamonds','up to 5,000'],['Tasks','Complete tasks from your manager','varies'],['LIVE Fest','Advance through Fest rounds','up to 15,200'],['Battles','Win a wager battle','the wager']].map(([a, b, c]) => `<div class="li" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${a}</div><div class="s">${b}</div></div><span class="ptsTag">${c}</span></div>`).join('')}</div>
    <div class="card"><h3 class="mb">History</h3>${(led || []).map(l => `<div class="li" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(l.reason)}</div><div class="s">${when(l.created_at)}</div></div><span class="num" style="color:${l.amount >= 0 ? 'var(--green)' : 'var(--red)'}">${l.amount >= 0 ? '+' : ''}${fmt(l.amount)}</span></div>`).join('') || '<div class="empty">No points yet. Finish a task to earn your first.</div>'}</div>
  </div>`;
  $('view').querySelectorAll('[data-go2]').forEach(el => el.onclick = () => go(el.dataset.go2));
  $('view').querySelectorAll('[data-rd]').forEach(b => b.onclick = () => {
    const r = rewards.find(x => String(x.id) === b.dataset.rd);
    sheet(`<h3>Unlock ${esc(r.name)}?</h3><p class="lbl">${fmt(r.cost)} points will come out of your balance. Your manager will send it during your next LIVE.</p><div class="g2 mt"><button class="btn" data-close>Cancel</button><button class="btn gold" id="rgo">Unlock</button></div>`, (el, close) => {
      el.querySelector('#rgo').onclick = async () => { el.querySelector('#rgo').disabled = true; const { error } = await sb.rpc('redeem', { p_reward: r.id }); if (error) { el.querySelector('#rgo').disabled = false; return err(error); } toast('Unlocked — your manager has been told'); close(); P.rewards(); };
    });
  });
};
P.points = P.rewards;

P.tournaments = async (id) => {
  if (id) return tournament(+id);
  const [{ data: ts }, { data: mine }] = await Promise.all([sb.from('tournaments').select('*').order('starts_on', { ascending: false }), sb.from('tournament_entries').select('tournament_id').eq('user_id', S.me.id)]);
  const joined = new Set((mine || []).map(x => x.tournament_id)); const t = today();
  const live = (ts || []).filter(x => x.status === 'open' && x.ends_on >= t), past = (ts || []).filter(x => !(x.status === 'open' && x.ends_on >= t));
  const card = x => `<div class="card" data-t="${x.id}" style="cursor:pointer"><div class="row between"><h3>${esc(x.name)}</h3>${joined.has(x.id) ? '<span class="chip green">Joined</span>' : x.starts_on > t ? '<span class="chip">Upcoming</span>' : x.ends_on >= t ? '<span class="chip blue">Live</span>' : '<span class="chip">Ended</span>'}</div><div class="lbl">${dateNice(x.starts_on)} – ${dateNice(x.ends_on)} · ranked by ${x.metric === 'hours' ? 'LIVE hours' : 'diamonds'}</div>${x.prize ? `<div class="chip gold mt">${I.trophy.replace('<svg','<svg style="width:14px;height:14px"')} ${esc(x.prize)}</div>` : ''}</div>`;
  $('view').innerHTML = `<div class="fade">
    <div class="g2 mb"><div class="tile"><div class="lbl">You're in</div><div class="v">${live.filter(x => joined.has(x.id)).length}</div></div><div class="tile"><div class="lbl">Open to join</div><div class="v">${live.filter(x => !joined.has(x.id)).length}</div></div></div>
    ${live.map(card).join('') || `<div class="card"><div class="empty">${I.cup.replace('<svg','<svg style="width:34px;height:34px;display:block;margin:0 auto 8px"')}Nothing on right now. New tournaments show up here.</div></div>`}
    ${past.length ? `<h3 class="mb mt">Past tournaments</h3>${past.map(card).join('')}` : ''}
  </div>`;
  $('view').querySelectorAll('[data-t]').forEach(el => el.onclick = () => go('tournaments/' + el.dataset.t));
};
async function tournament(id) {
  const [{ data: x }, { data: board }, { data: me }] = await Promise.all([sb.from('tournaments').select('*').eq('id', id).maybeSingle(), sb.rpc('tournament_board', { p_id: id }), sb.from('tournament_entries').select('*').eq('tournament_id', id).eq('user_id', S.me.id)]);
  if (!x) { $('view').innerHTML = '<div class="card"><div class="empty">Tournament not found.</div></div>'; return; }
  const joined = (me || []).length > 0, open = x.status === 'open' && x.ends_on >= today();
  const v = r => x.metric === 'hours' ? hrs(r.score) : fmt(r.score);
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="lbl" style="color:#C9D6FF">${dateNice(x.starts_on)} – ${dateNice(x.ends_on)}</div><h2 style="font-size:22px;margin-top:6px">${esc(x.name)}</h2>
      ${x.prize ? `<div class="chip gold mt">${esc(x.prize)}</div>` : ''}<p class="small" style="white-space:pre-wrap;color:#D5DEF5">${esc(x.description || '')}</p>
      ${open ? (joined ? '<button class="btn block mt" id="tleave">Leave tournament</button>' : '<button class="btn primary block mt" id="tjoin">Join tournament</button>') : '<div class="chip mt">This tournament has ended</div>'}</div>
    <div class="card tight"><div class="chead" style="margin:10px 0 0"><h3>Standings</h3><span class="lbl">by ${x.metric === 'hours' ? 'LIVE hours' : 'diamonds'}</span></div>
      ${(board || []).map((r, i) => `<div class="li ${r.user_id === S.me.id ? 'me' : ''}"><div class="rk r${i + 1}">${i + 1}</div><div class="row">${avatar(r.handle, 32)}<div class="t">@${esc(r.handle)}</div></div><div class="num">${v(r)}</div></div>`).join('') || '<div class="empty">No one has joined yet.</div>'}</div>
  </div>`;
  const j = $('tjoin'), l = $('tleave');
  if (j) j.onclick = async () => { const { error } = await sb.from('tournament_entries').insert({ tournament_id: id, user_id: S.me.id }); error ? err(error) : (toast("You're in"), tournament(id)); };
  if (l) l.onclick = async () => { const { error } = await sb.from('tournament_entries').delete().eq('tournament_id', id).eq('user_id', S.me.id); error ? err(error) : tournament(id); };
}

P.refer = async () => {
  const s = await myStats(); const tier = tierOf(s.last);
  const pay = { Bronze: 25, Silver: 25, Gold: 50, Platinum: 75, Elite: 100 }[tier.name] || 25;
  const { data: refs } = await sb.from('profiles').select('tiktok_handle,status,created_at').eq('referred_by', S.me.ref_code || '___');
  const link = `${location.origin}${location.pathname}?ref=${encodeURIComponent(S.me.ref_code || '')}`;
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="lbl" style="color:#C9D6FF">Your referral payout · ${esc(tier.name)}</div><div class="big">$${pay}</div><div class="lbl" style="color:#C9D6FF">per creator you bring in</div>
      <div class="card mt" style="background:rgba(0,0,0,.3)"><div class="lbl">Your code</div><div class="row between"><b style="font:800 20px Space Grotesk,sans-serif;letter-spacing:.06em">${esc(S.me.ref_code || '—')}</b><button class="btn sm" id="cp">Copy link</button></div></div></div>
    <div class="g2 mb"><div class="tile"><div class="lbl">Referred</div><div class="v">${(refs || []).length}</div></div><div class="tile"><div class="lbl">Approved</div><div class="v">${(refs || []).filter(r => r.status === 'approved').length}</div></div></div>
    <div class="card"><h3 class="mb">How you're paid</h3>
      <div class="g2 mb">${[['Silver',25],['Gold',50],['Platinum',75],['Elite',100]].map(([n, v]) => `<div class="tile"><div class="mb">${tierTag(n)}</div><div class="v">$${v}</div></div>`).join('')}</div>
      <div class="li" style="grid-template-columns:auto minmax(0,1fr)"><span class="chip">1</span><span class="small">Half after their first month with Vizzion.</span></div>
      <div class="li" style="grid-template-columns:auto minmax(0,1fr)"><span class="chip">2</span><span class="small">The other half after month two, once they hit 20 LIVE hours that month.</span></div>
      <div class="li" style="grid-template-columns:auto minmax(0,1fr)"><span class="chip gold">+$500</span><span class="small">They're verified or 200K+ followers and earn 500K diamonds in a month within their first 3 months.</span></div>
    </div>
    <div class="card"><h3 class="mb">Your referrals</h3>${(refs || []).map(r => `<div class="li" style="grid-template-columns:auto minmax(0,1fr) auto">${avatar(r.tiktok_handle, 32)}<div><div class="t">@${esc(r.tiktok_handle)}</div><div class="s">Signed up ${ago(r.created_at)}</div></div><span class="chip ${r.status === 'approved' ? 'green' : 'gold'}">${r.status === 'approved' ? 'Joined' : 'Pending'}</span></div>`).join('') || '<div class="empty">Share your link — people who sign up with it show up here.</div>'}</div>
  </div>`;
  $('cp').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch (e) { sheet(`<h3>Your link</h3><input class="inp mt" value="${esc(link)}" readonly>`); } };
};

const KINDS = [['general','General support','Payouts, tiers, the app — anything.',I.chat,'b'],['ban','Ban appeal','Banned or restricted? Send your appeal.',I.shield,'p'],['traffic','Traffic support','Ask the team to back an upcoming LIVE.',I.bolt,'o'],['battle','Battle dispute','Report a battle result that looks wrong.',I.battle,'v'],['invoice','Send an invoice','Billing Vizzion for work or events.',I.cal,'gr']];
P.support = async () => {
  const [{ data: reqs }, ppl] = await Promise.all([sb.from('support_requests').select('*').eq('user_id', S.me.id).order('created_at', { ascending: false }), Vz.people()]);
  const mgr = Object.values(ppl).find(p => p.role === 'manager' && p.manager_group && p.manager_group === S.me.manager_group) || Object.values(ppl).find(p => p.role === 'admin');
  $('view').innerHTML = `<div class="fade">
    ${mgr ? `<div class="hero row between"><div class="row">${avatar(mgr.tiktok_handle, 46)}<div><div class="lbl" style="color:#C9D6FF">Your ${mgr.role === 'manager' ? 'manager' : 'team'}</div><b style="font-family:Space Grotesk;font-size:17px">${esc(mgr.display_name || '@' + mgr.tiktok_handle)}</b></div></div><button class="btn primary sm" id="dmMgr">${I.chat} Message</button></div>` : ''}
    <h3 class="mb">Raise a request</h3>
    <div class="g2 mb">${KINDS.map(([k, t, d, ic, c]) => `<button class="tile" data-k="${k}" style="text-align:left;cursor:pointer;color:var(--ink)"><div class="ico ${c}">${ic}</div><div style="font-weight:700">${t}</div><div class="lbl">${d}</div></button>`).join('')}</div>
    <div class="card"><h3 class="mb">Your requests</h3>${(reqs || []).map(r => `<div class="li" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc((KINDS.find(k => k[0] === r.kind) || [, r.kind])[1])}</div><div class="s" style="white-space:pre-wrap">${esc(r.body.slice(0, 160))}</div>${r.reply ? `<div class="small mt" style="white-space:pre-wrap;color:var(--sky)">Reply: ${esc(r.reply)}</div>` : ''}</div><span class="chip ${r.status === 'answered' ? 'green' : r.status === 'closed' ? '' : 'gold'}">${r.status}</span></div>`).join('') || '<div class="empty">Requests you send show up here with their status.</div>'}</div>
    <div class="card"><h3 class="mb">Vizzion rules</h3>${[['Your TikTok bio','No Cash App, Venmo or Linktree links.'],['Viewer wishes','Nothing humiliating, demeaning or dangerous.'],['On LIVE','Keep language and actions clean.'],['Before you battle','Talk to chat for 15–20 minutes and build 5–10K taps first.']].map(([a, b]) => `<div class="li" style="grid-template-columns:minmax(0,1fr)"><div><div class="t">${a}</div><div class="s">${b}</div></div></div>`).join('')}</div>
  </div>`;
  const dm = $('dmMgr'); if (dm) dm.onclick = () => go('chat/' + Vz.dmChannel(mgr.id));
  $('view').querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = KINDS.find(x => x[0] === b.dataset.k);
    sheet(`<h3>${k[1]}</h3><p class="lbl">${k[2]}</p><label class="fld mt"><span>Details</span><textarea id="sb" placeholder="Tell us what's going on"></textarea></label><button class="btn primary block" id="sgo">Send</button>`, (el, close) => {
      el.querySelector('#sgo').onclick = async () => { const body = el.querySelector('#sb').value.trim(); if (!body) return toast('Add some details'); const { error } = await sb.from('support_requests').insert({ user_id: S.me.id, kind: k[0], body }); error ? err(error) : (toast('Sent to your team'), close(), P.support()); };
    });
  });
};

P.account = async () => {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone; const ios = /iphone|ipad/i.test(navigator.userAgent);
  $('view').innerHTML = `<div class="fade">
    <div class="card row">${avatar(S.me.tiktok_handle, 56)}<div><h3 style="font-size:19px">@${esc(S.me.tiktok_handle)}</h3><div class="lbl">${esc(S.me.display_name || '')} · ${esc(S.me.role)}${S.me.manager_group ? ' · ' + esc(S.me.manager_group) : ''}</div></div></div>
    <div class="card"><h3 class="mb">Your details</h3>
      <label class="fld"><span>Name</span><input id="aName" value="${esc(S.me.display_name || '')}"></label>
      <label class="fld"><span>Phone</span><input id="aPhone" value="${esc(S.me.phone || '')}"></label>
      <label class="fld"><span>About you</span><input id="aBio" value="${esc(S.me.bio || '')}" placeholder="Your niche, schedule, battle style"></label>
      <div class="lbl mb">Email: ${esc(S.me.email || '')}</div>
      <button class="btn primary" id="aSave">Save</button></div>
    ${standalone ? '' : `<div class="card"><h3 class="mb">Add Vizzion to your home screen</h3><p class="lbl" style="margin:0">${ios ? 'In Safari, tap Share, then <b>Add to Home Screen</b>.' : 'Open your browser menu and tap <b>Install app</b>.'} It opens full screen like an app.</p></div>`}
    <button class="btn block" id="aOut">${I.out} Sign out</button>
  </div>`;
  $('aSave').onclick = async () => { const upd = { display_name: $('aName').value.trim(), phone: $('aPhone').value.trim(), bio: $('aBio').value.trim() }; const { error } = await sb.from('profiles').update(upd).eq('id', S.me.id); if (error) return err(error); Object.assign(S.me, upd); toast('Saved'); };
  $('aOut').onclick = async () => { await sb.auth.signOut(); location.hash = ''; location.reload(); };
};
P.more = async () => {
  const items = [['livefest','LIVE Fest',I.fest,'p'],['rewards','Rewards',I.gift,'g'],['board','Leaderboard',I.trophy,'b'],['tournaments','Tournaments',I.cup,'v'],['tiers','Tiers',I.star,'o'],['refer','Refer & Earn',I.link,'gr'],['support','Support',I.help,'b'],['account','Account',I.user,'v']];
  if (isStaff()) items.unshift(['admin', Vz.isAdmin() ? 'Admin' : 'My creators', I.shield, 'gr']);
  $('view').innerHTML = `<div class="fade"><div class="card row">${avatar(S.me.tiktok_handle, 48)}<div><b style="font-family:Space Grotesk;font-size:17px">@${esc(S.me.tiktok_handle)}</b><div class="lbl">${fmt(S.balance)} points</div></div></div>
    <div class="menu">${items.map(([k, l, ic, c]) => `<button data-go2="${k}"><span class="ico ${c}">${ic}</span>${l}</button>`).join('')}</div></div>`;
  $('view').querySelectorAll('[data-go2]').forEach(el => el.onclick = () => go(el.dataset.go2));
};
})();

(() => {
const { sb, $, esc, fmt, short, hrs, hh, usd, today, monthKey, monthName, daysIn, dayOfMonth, I, ico, empty, sh, S, avatar, ringAv, tierOf, tierTag, myStats, go } = Vz;
const P = Vz.pages;
const ui = Vz.ui = Vz.ui || {};
const pctDelta = (a, b) => b ? Math.round((a / b - 1) * 100) : null;
const deltaTag = (d, label) => d == null ? '<span class="tiny dim">No data last month</span>' : `<span class="tiny ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)}% ${label}</span>`;

/* ---------- performance ---------- */
P.performance = async () => {
  const s = await myStats(true);
  const cm = monthKey(0), dN = dayOfMonth(), dIn = daysIn(cm);
  const c = s.cur || { diamonds: 0, live_minutes: 0, valid_days: 0 }, L = s.last || { diamonds: 0, live_minutes: 0, valid_days: 0 };
  const byM = Object.fromEntries(s.months.map(r => [r.month, r]));
  const keys = [-5, -4, -3, -2, -1, 0].map(monthKey);
  const pace = dN ? Math.round(c.diamonds / dN * dIn) : 0;
  const vals = keys.map(k => (byM[k] || {}).diamonds || 0);
  const max = Math.max(1, ...vals, pace);
  const lastAt = L.diamonds / daysIn(monthKey(-1)) * dN;
  const perH = m => m.live_minutes ? Math.round(m.diamonds / (m.live_minutes / 60)) : 0;
  const perD = m => m.valid_days ? Math.round(m.diamonds / m.valid_days) : 0;
  const lastHAt = L.live_minutes / daysIn(monthKey(-1)) * dN, lastDAt = L.valid_days / daysIn(monthKey(-1)) * dN;
  const wd = [0, 0, 0, 0, 0, 0, 0], wn = [0, 0, 0, 0, 0, 0, 0];
  s.daily.forEach(d => { const k = new Date(d.day + 'T12:00:00Z').getUTCDay(); wd[k] += d.diamonds; wn[k]++; });
  const avg = wd.map((v, i) => wn[i] ? v / wn[i] : 0), amax = Math.max(...avg), enough = s.daily.length >= 7;
  const order = [1, 2, 3, 4, 5, 6, 0], names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const best = enough ? avg.indexOf(amax) : -1;
  $('view').innerHTML = `<div class="fade">
    <div class="hero">
      <div class="row between"><span class="cap" style="color:#B3C5EE">Diamonds by month</span><span class="chip">${monthName(cm, 'short')} · day ${dN} of ${dIn}</span></div>
      <div class="mbars">${keys.map((k, i) => { const v = vals[i], cur = k === cm, proj = cur ? Math.max(0, pace - v) : 0; return `<div class="mbar ${cur ? 'cur' : ''}"><div class="v">${v || proj ? short(v) : '–'}</div><div class="col" style="height:${Math.max(4, Math.round((v + proj) / max * 100))}%">${proj ? `<i class="proj" style="height:${proj / (v + proj) * 100}%"></i>` : ''}<i style="height:${v + proj ? v / (v + proj) * 100 : 100}%;${v ? '' : 'opacity:.25'}"></i></div><div class="m">${monthName(k, 'short')}</div></div>`; }).join('')}</div>
      <div class="row between mt2"><div><div class="big" style="font-size:34px">${fmt(c.diamonds)}</div><div class="lbl">≈ ${usd(c.diamonds)} this month so far</div></div><div style="text-align:right"><div class="chip blue">Projected ${short(pace)}</div><div class="mt" style="margin-top:6px">${deltaTag(pctDelta(c.diamonds, lastAt), 'vs ' + monthName(monthKey(-1), 'short') + ' pace')}</div></div></div>
    </div>
    <div class="g2 mb">
      <div class="tile">${ico('dia', 'b')}<div class="lbl">Diamonds per LIVE hour</div><div class="v">${short(perH(c))}</div><div class="sub">${deltaTag(pctDelta(perH(c), perH(L)), 'vs ' + monthName(monthKey(-1), 'short'))}</div></div>
      <div class="tile">${ico('cal', 'v')}<div class="lbl">Per valid day</div><div class="v">${short(perD(c))}</div><div class="sub">${deltaTag(pctDelta(perD(c), perD(L)), 'vs ' + monthName(monthKey(-1), 'short'))}</div></div>
      <div class="tile">${ico('clock', 'o')}<div class="lbl">LIVE hours</div><div class="v">${hh(c.live_minutes)}</div><div class="sub">${deltaTag(pctDelta(c.live_minutes, lastHAt), 'vs pace')}</div></div>
      <div class="tile">${ico('bolt', 'gr')}<div class="lbl">Valid days</div><div class="v">${c.valid_days}</div><div class="sub">${deltaTag(pctDelta(c.valid_days, lastDAt), 'vs pace')}</div></div>
    </div>
    <div class="card">
      <div class="chead"><div><h3>Best days to go LIVE</h3><div class="lbl">Average diamonds by weekday · last 2 months</div></div>${ico('fire', 'o')}</div>
      ${enough ? `<div class="annbar" style="cursor:default;border-color:rgba(245,196,81,.35);background:linear-gradient(90deg,rgba(245,196,81,.14),rgba(245,196,81,.03))">${ico('trophy', 'g')}<div><div class="cap" style="color:var(--gold2)">Your best day</div><div class="t">${names[best]} · ${short(Math.round(amax))} on average</div></div></div>
      <div class="heat">${order.map(i => { const r = amax ? avg[i] / amax : 0; return `<div class="${r >= .99 ? 'l3' : r >= .6 ? 'l2' : r > 0 ? 'l1' : ''}">${names[i]}<br><span style="font-weight:600;font-size:10.5px;opacity:.85">${avg[i] ? short(Math.round(avg[i])) : '–'}</span></div>`; }).join('')}</div>` : empty('chart', 'Building your pattern', 'This fills in after a week of daily data from Backstage.')}
    </div>
    ${ui.goalsCard(c, { title: 'Activeness this month' })}
    <div class="card"><div class="chead"><div><h3>Month by month</h3><div class="lbl">Your last six months, newest first</div></div></div>
      <div class="scrollx"><table class="tbl"><thead><tr><th>Month</th><th>Diamonds</th><th>Days</th><th>Hours</th><th>Per hour</th></tr></thead><tbody>
      ${s.months.slice(0, 6).map(m => `<tr class="${m.month === cm ? 'cur' : ''}"><td>${monthName(m.month, 'short')} ${m.month.slice(0, 4)}${m.month === cm ? ' · so far' : ''}</td><td>${fmt(m.diamonds)}</td><td>${m.valid_days}</td><td>${hh(m.live_minutes)}</td><td>${short(perH(m))}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No months yet</td></tr>'}
      </tbody></table></div></div>
  </div>`;
};

/* ---------- leaderboard ---------- */
let lbMode = 'month', lbMetric = 'd', lbTier = 'All', lbAll = false;
P.board = async () => {
  const tierMonth = monthKey(lbMode === 'last' ? -2 : -1);
  const q = lbMode === 'today' ? sb.from('stats_daily').select('handle,diamonds,live_minutes').eq('day', today()) : sb.from('stats_month').select('handle,diamonds,live_minutes,valid_days').eq('month', monthKey(lbMode === 'last' ? -1 : 0));
  const [{ data }, { data: tm }] = await Promise.all([q.limit(1000), sb.from('stats_month').select('handle,diamonds,live_minutes,valid_days').eq('month', tierMonth).limit(1000)]);
  const tierBy = Object.fromEntries((tm || []).map(r => [r.handle, tierOf(r).name]));
  const key = lbMetric === 'd' ? 'diamonds' : 'live_minutes';
  let rows = (data || []).filter(r => r.diamonds > 0 || r.live_minutes > 0).map(r => ({ ...r, tier: tierBy[r.handle] || 'Bronze' })).sort((a, b) => b[key] - a[key]);
  rows.forEach((r, i) => r.rk = i + 1);
  if (lbTier !== 'All') rows = rows.filter(r => r.tier === lbTier);
  const val = r => lbMetric === 'd' ? short(r.diamonds) : hh(r.live_minutes);
  const me = rows.find(r => r.handle === (S.preview || S.me.tiktok_handle));
  const top = rows.slice(0, 3), rest = rows.slice(3, lbAll ? rows.length : 50);
  $('view').innerHTML = `<div class="fade">
    <div class="row between wrap mb" style="gap:8px"><div class="seg">${[['today', 'Today'], ['month', 'This month'], ['last', 'Last month']].map(([k, l]) => `<button data-m="${k}" class="${k === lbMode ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="seg">${[['d', 'Diamonds'], ['h', 'Hours']].map(([k, l]) => `<button data-k="${k}" class="${k === lbMetric ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="chips mb">${['All', ...S.tiers.map(t => t.name)].map(t => `<button data-t="${t}" class="${t === lbTier ? 'on' : ''}">${t}</button>`).join('')}</div>
    ${me ? `<div class="card row between" style="border-color:rgba(61,139,255,.4)"><div class="row" style="gap:12px">${ringAv((S.preview || S.me.tiktok_handle), 42)}<div><div class="lbl">Your place</div><div style="font:700 20px var(--hd)">#${me.rk} <span class="lbl" style="font:500 13px Inter">of ${(data || []).filter(r => r.diamonds > 0 || r.live_minutes > 0).length}</span></div></div></div><div class="num" style="font-size:18px">${val(me)}</div></div>` : ''}
    ${top.length ? `<div class="podium">${top.map((r, i) => `<div class="pod p${i + 1}">${i === 0 ? `<span class="crown">${Vz.I.crown}</span>` : ''}${ringAv(r.handle, i ? 44 : 56, i === 0 ? 'gold' : '')}<div class="h">@${esc(r.handle)}</div><div style="margin:4px 0">${tierTag(r.tier, true)}</div><div class="n">${val(r)}</div><div class="lbl">#${r.rk}</div></div>`).join('')}</div>` : ''}
    <div class="card tight">${rest.map(r => `<div class="li ${r.handle === (S.preview || S.me.tiktok_handle) ? 'me' : ''}"><div class="row" style="gap:10px"><div class="rk">${r.rk}</div>${avatar(r.handle, 38)}</div><div><div class="t">@${esc(r.handle)}</div><div class="s">${tierTag(r.tier, true)} <span style="margin-left:6px">${lbMetric === 'd' ? hh(r.live_minutes) + ' LIVE' : short(r.diamonds) + ' diamonds'}</span></div></div><div class="num">${val(r)}</div></div>`).join('') || (top.length ? '' : empty('trophy', 'No one yet', lbMode === 'today' ? 'Nobody has gone LIVE today.' : 'No stats for this period.'))}</div>
    ${!lbAll && rows.length > 50 ? `<button class="btn block" id="lbMore">Show all ${rows.length} creators</button>` : ''}
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { lbMode = b.dataset.m; P.board(); });
  v.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { lbMetric = b.dataset.k; P.board(); });
  v.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { lbTier = b.dataset.t; P.board(); });
  const m = $('lbMore'); if (m) m.onclick = () => { lbAll = true; P.board(); };
};

/* ---------- tiers ---------- */
P.tiers = async () => {
  const s = await myStats(); const cur = tierOf(s.last), c = s.cur || { diamonds: 0, valid_days: 0, live_minutes: 0 }; const pdN = Math.max(1, dayOfMonth()), pdIn = daysIn(monthKey(0)), proj = { diamonds: Math.round(c.diamonds / pdN * pdIn), valid_days: Math.min(pdIn, Math.round(c.valid_days / pdN * pdIn)), live_minutes: Math.round(c.live_minutes / pdN * pdIn) }, nextM = tierOf(proj);
  const req = t => [t.min_diamonds ? short(t.min_diamonds) + ' diamonds' : '', t.min_valid_days ? t.min_valid_days + ' valid days' : '', t.min_live_hours ? t.min_live_hours + ' LIVE hours' : ''].filter(Boolean).join(' + ') || 'Everyone starts here';
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="row between"><div><div class="cap" style="color:#B3C5EE">Your tier this month</div><div class="mt">${tierTag(cur.name)}</div></div>${ico('star', 'g', true)}</div>
      <div class="row between mt2"><div><div class="lbl">On track for ${monthName(monthKey(1))} at your current pace</div><div class="mt" style="margin-top:6px">${tierTag(nextM.name)}</div></div><div class="lbl" style="text-align:right">Points bonus<br><b style="color:var(--ink);font:700 18px var(--hd)">×${Number(cur.points_multiplier).toFixed(2).replace(/0$/, '')}</b></div></div>
      <p class="lbl" style="margin:14px 0 0">Your tier is set from last month's results and holds for the whole month.</p></div>
    ${S.tiers.map(t => { const isCur = t.name === cur.name, gD = t.min_diamonds ? Math.min(100, c.diamonds / t.min_diamonds * 100) : 100, gV = t.min_valid_days ? Math.min(100, c.valid_days / t.min_valid_days * 100) : 100; return `<div class="card" style="${isCur ? 'border-color:rgba(61,139,255,.5)' : ''}">
      <div class="row between">${tierTag(t.name)}${isCur ? '<span class="chip blue">You</span>' : t.rank === cur.rank + 1 ? '<span class="chip">Next up</span>' : ''}</div>
      <div style="font-weight:650;margin-top:12px">${esc(req(t))}</div><div class="lbl">Points bonus ×${Number(t.points_multiplier).toFixed(2).replace(/0$/, '')}</div>
      ${t.rank > 1 ? `<div class="mt">${t.min_diamonds ? `<div class="row between tiny"><span>Diamonds this month</span><span class="dim">${short(c.diamonds)} / ${short(t.min_diamonds)}</span></div><div class="prog"><i style="width:${gD}%"></i></div>` : ''}${t.min_valid_days ? `<div class="row between tiny"><span>Valid days</span><span class="dim">${c.valid_days} / ${t.min_valid_days}</span></div><div class="prog"><i style="width:${gV}%"></i></div>` : ''}</div>` : ''}
      <div class="mt">${(t.benefits || []).map(b => `<div class="row small" style="padding:4px 0;gap:8px;color:var(--ink2)"><span style="color:var(--green)">${I.check}</span>${esc(b)}</div>`).join('')}</div>
    </div>`; }).join('')}
  </div>`;
};
})();

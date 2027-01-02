(() => {
const { sb, $, esc, fmt, short, hrs, hh, usd, today, monthKey, monthName, daysIn, dayOfMonth, ago, dateNice, toast, err, greet, countHtml, etMidnight, I, ico, empty, sh, S, avatar, ringAv, tierOf, tierTag, isStaff, myStats, refreshPoints, people, sheet, go, LEVELS, levelOf } = Vz;
const P = Vz.pages;
const ui = Vz.ui = Vz.ui || {};

/* ---------- shared data ---------- */
const cache = {};
async function content(slug) { if (cache[slug] && Date.now() - cache[slug].t < 120000) return cache[slug].v; const { data } = await sb.from('content').select('data').eq('slug', slug).maybeSingle(); cache[slug] = { t: Date.now(), v: data?.data || null }; return cache[slug].v; }
ui.content = content;
ui.clearContent = slug => { delete cache[slug]; };
function festState(f) {
  const t = today(), rounds = f?.rounds || [];
  const live = rounds.filter(r => r.start <= t && r.end >= t).sort((a, b) => b.start.localeCompare(a.start))[0];
  const next = rounds.filter(r => r.start > t).sort((a, b) => a.start.localeCompare(b.start))[0];
  const lastEnd = rounds.reduce((m, r) => r.end > m ? r.end : m, '');
  return { live, next, over: !!lastEnd && lastEnd < t };
}
ui.festState = festState;
const daysLeft = () => daysIn(monthKey(0)) - dayOfMonth() + 1;

/* ---------- shared cards ---------- */
ui.goalsCard = (cur, opts = {}) => {
  const mins = cur?.live_minutes || 0, days = cur?.valid_days || 0, lvl = levelOf(mins, days);
  const nxt = LEVELS.find(x => x.l === lvl + 1), got = LEVELS.find(x => x.l === lvl);
  const nm = monthName(monthKey(0)), nextM = monthName(monthKey(1), 'short');
  return `<div class="card">
    <div class="chead"><div><h3>${opts.title || 'Your ' + nm + ' goals'}</h3><div class="lbl">${daysLeft()} days left · resets ${nextM} 1</div></div>${ico('target', 'gr')}</div>
    <div class="row between"><div><div class="big" style="font-size:30px">${got ? fmt(got.p) : 0}</div><div class="lbl">points earned so far · paid when the month closes</div></div>${lvl ? `<span class="chip green">Level ${lvl}</span>` : '<span class="chip">Not started</span>'}</div>
    ${nxt ? `<div class="mt"><div class="row between small"><span>LIVE hours</span><span class="lbl">${hh(mins)} / ${nxt.h}h</span></div><div class="prog green"><i style="width:${Math.min(100, mins / (nxt.h * 60) * 100)}%"></i></div></div>
    <div class="mt"><div class="row between small"><span>Valid days</span><span class="lbl">${days} / ${nxt.d}</span></div><div class="prog green"><i style="width:${Math.min(100, days / nxt.d * 100)}%"></i></div></div>
    <div class="lbl mt">Next: Level ${nxt.l} pays ${fmt(nxt.p)} points</div>` : '<div class="chip green mt">Top level reached this month</div>'}
    <div class="levels">${LEVELS.map(x => `<div class="${x.l <= lvl ? 'hit' : x.l === lvl + 1 ? 'next' : ''}"><b>L${x.l}</b><span>${x.h}h<br>${x.d} days</span><em>${fmt(x.p)}</em></div>`).join('')}</div>
  </div>`;
};
ui.tripCard = (trip, months) => {
  if (!trip || !trip.active) return '';
  const ms = (trip.milestones || []).slice().sort((a, b) => a.diamonds - b.diamonds);
  const best = d => ms.filter(m => d >= m.diamonds).pop();
  const byM = Object.fromEntries((months || []).map(r => [r.month, r.diamonds]));
  const score = (trip.months || []).reduce((a, m) => a + (best(byM[m] || 0)?.score || 0), 0);
  const cm = monthKey(0), cd = byM[cm] || 0, nextMs = ms.find(m => cd < m.diamonds);
  const left = Math.max(0, Math.ceil((etMidnight(trip.ends_on).getTime() - Date.now()) / 86400000));
  return `<div class="hero violet">
    <div class="row between"><span class="tag">${esc(trip.name || 'Vizzion Trip')}</span><span class="lbl">${left} days left</span></div>
    <div class="row between mt"><div><div class="big" style="font-size:34px">${fmt(score)}</div><div class="lbl">of ${fmt(trip.goal)} season score</div></div>${ico('rocket', 'p', true)}</div>
    <div class="prog fest lg"><i style="width:${Math.min(100, score / (trip.goal || 1) * 100)}%"></i></div>
    <div class="row wrap mt" style="gap:6px">${(trip.months || []).map(m => { const b = best(byM[m] || 0); return `<span class="chip ${m === cm ? 'violet' : b ? 'green' : ''}">${monthName(m, 'short')}${m === cm ? ' · now' : ''} · ${short(byM[m] || 0)}${b ? ' · +' + short(b.score) : ''}</span>`; }).join('')}</div>
    ${nextMs ? `<div class="mt"><div class="row between small"><span>${monthName(cm)}</span><span class="lbl">${short(cd)} / ${short(nextMs.diamonds)} → +${short(nextMs.score)}</span></div><div class="prog fest"><i style="width:${Math.min(100, cd / nextMs.diamonds * 100)}%"></i></div></div>` : ''}
    <div class="pay">${ms.map(m => `<div class="${cd >= m.diamonds ? 'hit' : ''}"><span>${short(m.diamonds)} in a month</span><b>+${short(m.score)}</b></div>`).join('')}</div>
    <p class="lbl" style="margin:12px 0 0">${trip.seats ? esc(trip.seats) + ' seats. ' : ''}${esc(trip.note || '')} Only your highest milestone counts each month.</p>
  </div>`;
};

/* ---------- home ---------- */
P.home = async () => {
  const [s, f, ann, led, lb, trip, rw] = await Promise.all([
    myStats(true), content('livefest'),
    sb.from('announcements').select('*').or('expires_at.is.null,expires_at.gt.' + new Date().toISOString()).order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(1),
    sb.from('points_ledger').select('amount,reason,created_at').eq('user_id', S.me.id).gt('amount', 0).order('created_at', { ascending: false }).limit(2),
    sb.from('stats_daily').select('handle,diamonds,live_minutes').eq('day', today()).order('diamonds', { ascending: false }).limit(3),
    content('trip'), sb.from('rewards').select('*').eq('active', true).order('cost'), refreshPoints()]);
  const tier = tierOf(s.last), next = S.tiers.find(t => t.rank === tier.rank + 1);
  const c = s.cur || { diamonds: 0, live_minutes: 0, valid_days: 0 }, L = s.last || { diamonds: 0 };
  const cm = monthKey(0), dN = dayOfMonth(), dIn = daysIn(cm);
  const pace = dN ? Math.round(c.diamonds / dN * dIn) : 0;
  const lastAt = L.diamonds ? L.diamonds / daysIn(monthKey(-1)) * dN : 0;
  const vs = lastAt ? Math.round((c.diamonds / lastAt - 1) * 100) : null;
  const byDay = Object.fromEntries(s.daily.filter(d => d.day.startsWith(cm)).map(d => [d.day, d.diamonds]));
  const days = Array.from({ length: dIn }, (_, i) => `${cm}-${String(i + 1).padStart(2, '0')}`);
  const max = Math.max(1, ...days.map(d => byDay[d] || 0));
  const td = s.daily.find(d => d.day === today()) || { diamonds: 0, live_minutes: 0 };
  const set = new Set(s.daily.filter(d => d.live_minutes >= 25 || d.diamonds > 0).map(d => d.day)); let streak = 0;
  for (let i = 0; i < 62; i++) { const k = Vz.dayStr(new Date(Date.now() - i * 86400000)); if (set.has(k)) streak++; else if (i > 0) break; }
  const rewards = rw.data || [], nextRw = rewards.find(r => r.cost > S.balance) || rewards[rewards.length - 1];
  const pct = nextRw ? Math.min(100, Math.round(S.balance / nextRw.cost * 100)) : 0;
  const fs = festState(f), a = (ann.data || [])[0];
  const showAnn = a && (a.pinned || Date.now() - new Date(a.created_at) < 7 * 86400000);
  let tierRow = '';
  if (next) {
    const g = next.min_diamonds ? ['diamonds', c.diamonds, next.min_diamonds, short] : next.min_live_hours ? ['LIVE hours', Math.floor(c.live_minutes / 60), next.min_live_hours, v => v + 'h'] : ['valid days', c.valid_days, next.min_valid_days, v => v];
    const done = g[1] >= g[2];
    tierRow = `<div class="mt" style="padding-top:14px;border-top:1px solid rgba(255,255,255,.08)"><div class="row between small"><span>${tierTag(next.name, true)} <span class="lbl" style="margin-left:6px">at ${g[3](g[2])} ${g[0]}${next.min_valid_days && g[0] !== 'valid days' ? ' + ' + next.min_valid_days + ' days' : ''}</span></span><span class="lbl">${done ? 'On track for ' + monthName(monthKey(1), 'short') : g[3](g[2] - g[1]) + ' to go'}</span></div><div class="prog"><i style="width:${Math.min(100, g[1] / g[2] * 100)}%"></i></div></div>`;
  }
  $('view').innerHTML = `<div class="fade">
    <div class="row between" style="margin:2px 2px 14px">
      <div class="row" style="gap:12px">${ringAv(S.preview || S.me.tiktok_handle, 52)}<div><div class="lbl">${greet()}</div><h2 style="font-size:24px">@${esc(S.preview || S.me.tiktok_handle)}</h2></div></div>
    </div>
    ${ui.tierStrip ? ui.tierStrip(s) : ''}
    <div class="row wrap mb" style="gap:6px">${S.preview ? '<span class="chip violet">Preview</span>' : ''}<span class="chip ${streak ? 'gold' : ''}">${I.fire} ${streak} day streak</span>${S.me.manager_group ? `<span class="chip">${I.users} ${esc(S.me.manager_group)}</span>` : ''}</div>
    ${ui.managerCard ? ui.managerCard(await people()) : ''}
    ${showAnn ? `<div class="annbar" data-go2="announcements">${ico('mega', 'b')}<div style="flex:1;min-width:0"><div class="cap" style="color:#A9CCFF">${a.pinned ? 'Pinned' : 'New'} · ${ago(a.created_at)}</div><div class="t">${esc(a.title)}</div></div><span class="muted">${I.chev}</span></div>` : ''}
    ${ui.tripCard(trip, s.months)}
    <div class="hero">
      <div class="row between"><span class="cap" style="color:#B3C5EE">Your diamonds · ${monthName(cm)}</span>${vs != null ? `<span class="delta ${vs >= 0 ? 'up' : 'down'}">${vs >= 0 ? '▲' : '▼'} ${Math.abs(vs)}% vs ${monthName(monthKey(-1), 'short')}</span>` : ''}</div>
      <div class="big" style="margin:8px 0 10px">${fmt(c.diamonds)}</div>
      <div class="row wrap" style="gap:6px"><span class="chip blue">On pace for ${short(pace)}</span><span class="chip">Day ${dN} of ${dIn}</span><span class="chip">≈ ${usd(c.diamonds)}</span></div>
      <div class="bars">${days.map(d => `<i class="${d === today() ? 'now' : byDay[d] ? 'has' : ''}" style="height:${Math.max(4, Math.round((byDay[d] || 0) / max * 100))}%"></i>`).join('')}</div>
      <div class="axis"><span>${monthName(cm, 'short')} 1</span><span>Today · ${monthName(cm, 'short')} ${dN}</span><span>${monthName(cm, 'short')} ${dIn}</span></div>
      ${tierRow}
    </div>
    <div class="g2 mb">
      <div class="tile">${ico('dia', 'b')}<div class="lbl">Today</div><div class="v">${fmt(td.diamonds)}</div></div>
      <div class="tile">${ico('clock', 'v')}<div class="lbl">LIVE today</div><div class="v">${hrs(td.live_minutes)}</div></div>
      <div class="tile">${ico('cal', 'gr')}<div class="lbl">Valid days</div><div class="v">${c.valid_days}</div></div>
      <div class="tile">${ico('bolt', 'o')}<div class="lbl">LIVE this month</div><div class="v">${hh(c.live_minutes)}</div></div>
    </div>
    ${f && !fs.over ? `<div class="fest" data-go2="livefest">
      <div class="row between"><span class="tag">LIVE FEST</span><span class="lbl">${fs.next ? 'Up next: ' + esc(fs.next.name) : fs.live ? esc(fs.live.name) + ' is on' : ''}</span></div>
      <h3 style="font-size:20px;margin-top:12px">${esc(f.title)}</h3><div class="lbl">${esc(f.subtitle || '')}</div>
      ${fs.next ? countHtml(etMidnight(fs.next.start)) : ''}
      <div class="row between mt"><span class="small" style="color:#CDBDF5">Open LIVE Fest</span><span style="color:#CDBDF5">${I.chev}</span></div>
    </div>` : ''}
    <div class="card">
      <div class="chead"><h3>Vizzion Points</h3><button class="link" data-go2="rewards">How to earn ${I.chev}</button></div>
      <div class="row" style="gap:16px"><div class="ring" style="--p:${pct}"><b class="goldc">${pct}%</b></div>
        <div><div class="row" style="gap:8px"><i class="coin"></i><span style="font:700 26px var(--hd)">${fmt(S.balance)}</span></div><div class="lbl">${nextRw ? (S.balance >= nextRw.cost ? 'You can unlock the ' + esc(nextRw.name) : fmt(nextRw.cost - S.balance) + ' more for the ' + esc(nextRw.name)) : 'points to spend'}</div></div></div>
      ${(led.data || []).length ? `<div class="cap mt2" style="margin-bottom:4px">Where they came from</div>${led.data.map(l => `<div class="li li2"><div><div class="t">${esc(l.reason)}</div><div class="s">${ago(l.created_at)}</div></div><span class="ptsTag">+${fmt(l.amount)}</span></div>`).join('')}` : ''}
      <div class="g2 mt"><button class="btn gold sm" data-go2="rewards">${I.gift} Rewards</button><button class="btn sm" data-go2="tasks">${I.tasks} Earn more</button></div>
    </div>
    ${ui.goalsCard(c)}
    ${(lb.data || []).length ? `<div class="card"><div class="chead"><h3>Today's leaderboard</h3><button class="link" data-go2="board">See all ${I.chev}</button></div>${lb.data.map((r, i) => `<div class="li ${r.handle === S.me.tiktok_handle ? 'me' : ''}"><div class="row" style="gap:10px"><div class="rk r${i + 1}">${i + 1}</div>${avatar(r.handle, 38)}</div><div><div class="t">@${esc(r.handle)}</div><div class="s">${hrs(r.live_minutes)} LIVE</div></div><div class="num">${short(r.diamonds)}</div></div>`).join('')}</div>` : ''}
  </div>`;
  $('view').querySelectorAll('[data-go2]').forEach(el => el.onclick = () => go(el.dataset.go2));
  if (ui.wireManagerCard) ui.wireManagerCard($('view'), await people());
};

/* ---------- announcements ---------- */
const ROUTES = [['', 'No button'], ['livefest', 'LIVE Fest'], ['tasks', 'Tasks'], ['rewards', 'Rewards'], ['tournaments', 'Tournaments'], ['battles', 'Battles'], ['board', 'Leaderboard'], ['performance', 'Performance'], ['achievements', 'Achievements'], ['supporters', 'Supporters'], ['guides', 'LIVE Guides'], ['support', 'Support']];
const CO_OWNERS = { 'e29c0631-a2c0-4156-a534-6d8a84eee310': 1, '382c8789-1ee5-4321-9bae-05a45bb88c5f': 1 };
Vz.ui = Vz.ui || {}; Vz.ui.coOwners = CO_OWNERS;
/* how many announcements this person hasn't opened yet, shown on the News tab */
const annKey = () => 'vz-ann-seen-' + S.me.id;
const annBadge = n => document.querySelectorAll('[data-badge="ann"]').forEach(b => { b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hide', !n); });
Vz.ui.annCount = async () => {
  if (!S.me || !document.querySelector('[data-badge="ann"]')) return;
  const { data } = await sb.from('announcements').select('id,created_at').or('expires_at.is.null,expires_at.gt.' + new Date().toISOString()).order('created_at', { ascending: false }).limit(20);
  let seen = 0; try { seen = +localStorage.getItem(annKey()) || 0; } catch (e) {}
  annBadge((data || []).filter(a => a.id > seen && Date.now() - new Date(a.created_at) < 14 * 86400000).length);
};
const ANN_TONE = { blue: ['#3D8BFF', '#14244F'], gold: ['#F5C451', '#3B2A0A'], pink: ['#FF5FC8', '#3F0E30'], green: ['#34D399', '#08301F'], violet: ['#A98BFF', '#241459'], red: ['#FF5A7A', '#3F0B18'] };
function annCss() {
  if ($('annCss')) return;
  const c = document.createElement('style'); c.id = 'annCss';
  c.textContent = `
.anx{--c1:#3D8BFF;--c2:#14244F;position:relative}
.anx-top{overflow:hidden;border-radius:28px;padding:22px 20px 20px;margin-bottom:22px;border:1px solid color-mix(in srgb,var(--c1) 42%,transparent);background:radial-gradient(120% 90% at 100% 0%,color-mix(in srgb,var(--c1) 30%,transparent),transparent 62%),linear-gradient(165deg,var(--c2),#0B1226 72%);box-shadow:0 18px 50px -22px var(--c1)}
.anx-by{display:flex;align-items:center;gap:10px;min-width:0}
.anx-by>img,.anx-by .av{width:34px;height:34px;border-radius:50%;flex:none;object-fit:cover}
.anx-by b{display:block;font-size:13.5px;font-weight:700}
.anx-by span{font-size:12px;color:var(--dim)}
.anx-tag{margin-left:auto;flex:none;font:800 10.5px var(--hd);letter-spacing:.1em;text-transform:uppercase;padding:6px 10px;border-radius:99px;background:color-mix(in srgb,var(--c1) 22%,transparent);color:color-mix(in srgb,var(--c1) 60%,#fff)}
.anx-top h2{font:750 25px/1.16 var(--hd);margin:18px 0 8px;text-wrap:balance}
.anx-top p,.anx-row p{margin:0;white-space:pre-wrap;color:var(--ink2);line-height:1.55;font-size:15px}
.anx-top .btn.primary{margin-top:16px}
.anx-sec{font:800 11.5px var(--hd);letter-spacing:.14em;text-transform:uppercase;color:var(--dim);margin:0 4px 10px}
.anx-row{display:block;width:100%;text-align:left;border:1px solid var(--line);border-radius:22px;padding:14px;margin-bottom:10px;background:rgba(17,24,48,.62);color:var(--ink);cursor:pointer}
.anx-row .hd{display:flex;gap:12px;align-items:center}
.anx-ic{width:46px;height:46px;border-radius:15px;flex:none;display:grid;place-items:center;font-size:22px;line-height:1;color:#fff;background:linear-gradient(140deg,color-mix(in srgb,var(--c1) 46%,transparent),color-mix(in srgb,var(--c1) 14%,transparent))}
.anx-ic svg{width:22px;height:22px}
.anx-row .tx{flex:1;min-width:0}
.anx-row h3{margin:0;font-size:15.5px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.anx-row .mt2{margin-top:3px;font-size:12px;color:var(--dim)}
.anx-new{display:inline-block;margin-right:7px;padding:2px 7px;border-radius:99px;background:var(--blue);color:#fff;font-weight:800;font-size:10.5px}
.anx-row .ch{flex:none;color:var(--dim);transition:transform .2s}
.anx-row .ch svg{width:18px;height:18px}
.anx-row .more{display:none;padding:14px 2px 2px}
.anx-row.open .more{display:block}.anx-row.open .ch{transform:rotate(90deg)}.anx-row.open h3{-webkit-line-clamp:unset}
.anx-row.past{opacity:.78}
.anx-adm{display:flex;gap:8px;margin-top:14px}`;
  document.head.appendChild(c);
}
const annIcon = t => { const m = String(t || '').match(/(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u); return m ? `<span>${m[0]}</span>` : I.mega; };
P.announcements = async () => {
  annCss();
  const [{ data }, ppl] = await Promise.all([sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(100), people()]);
  const all = data || [], now = Date.now();
  let seen = 0; try { seen = +localStorage.getItem(annKey()) || 0; } catch (e) {}
  const ended = a => a.expires_at && new Date(a.expires_at) <= now;
  const list = all.filter(a => !ended(a)).sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) || new Date(y.created_at) - new Date(x.created_at)), past = all.filter(ended);
  const sty = a => { const t = ANN_TONE[a.tone] || ANN_TONE.blue; return `--c1:${t[0]};--c2:${t[1]}`; };
  const name = a => { const by = ppl[a.created_by]; return by ? esc(by.display_name || '@' + by.tiktok_handle) + (CO_OWNERS[by.id] ? ' <em class="coown" style="font-style:normal">Co-owner</em>' : '') : 'Vizzion team'; };
  const pic = a => { const by = ppl[a.created_by]; return by ? avatar(by.tiktok_handle, 34) : '<img src="icon.png" alt="">'; };
  const grp = a => a.audience !== 'all' ? ' · ' + esc(a.audience.replace('group:', '')) + ' only' : '';
  const cta = a => a.cta_route && !ended(a) ? `<button class="btn primary block mt" data-go2="${esc(a.cta_route)}">${esc(a.cta_label || 'Open')} ${I.chev}</button>` : '';
  const adm = a => isStaff() ? `<div class="anx-adm">${ended(a) ? '' : `<button class="btn xs" data-pin="${a.id}" data-v="${a.pinned ? 0 : 1}">${a.pinned ? 'Unpin' : 'Pin to top'}</button>`}<button class="btn xs no" data-del="${a.id}">Delete</button></div>` : '';
  const row = a => `<div class="anx anx-row ${ended(a) ? 'past' : ''}" role="button" tabindex="0" aria-expanded="false" style="${sty(a)}">
      <div class="hd"><div class="anx-ic">${annIcon(a.title)}</div><div class="tx"><h3>${esc(a.title)}</h3><div class="mt2">${a.id > seen && !ended(a) ? '<span class="anx-new">New</span>' : ''}${dateNice(a.created_at)}${ended(a) ? ' · Ended' : ''}${grp(a)}</div></div><span class="ch">${I.chev}</span></div>
      <div class="more"><p>${esc(a.body)}</p>${cta(a)}${adm(a)}</div></div>`;
  const top = list[0], rest = list.slice(1).concat(past);
  $('view').innerHTML = `<div class="fade">
    ${isStaff() ? `<button class="btn primary block mb" id="annNew">${I.plus} New announcement</button>` : ''}
    ${top ? `<article class="anx anx-top" style="${sty(top)}">
      <div class="anx-by">${pic(top)}<div style="min-width:0"><b>${name(top)}</b><span>${ago(top.created_at)}${grp(top)}</span></div><span class="anx-tag">${top.pinned ? 'Pinned' : 'Latest'}</span></div>
      <h2>${esc(top.title)}</h2><p>${esc(top.body)}</p>${cta(top)}${adm(top)}</article>` : `<div class="card">${empty('mega', 'No announcements yet', 'News from the Vizzion team shows up here.')}</div>`}
    ${rest.length ? `<div class="anx-sec">Earlier</div>${rest.map(row).join('')}` : ''}
  </div>`;
  const v = $('view');
  v.querySelectorAll('.anx-row').forEach(r => { const flip = () => r.setAttribute('aria-expanded', String(r.classList.toggle('open'))); r.onclick = e => { if (!e.target.closest('button')) flip(); }; r.onkeydown = e => { if (e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(); } }; });
  v.querySelectorAll('[data-go2]').forEach(el => el.onclick = () => go(el.dataset.go2));
  v.querySelectorAll('[data-pin]').forEach(b => b.onclick = async () => { const { error } = await sb.from('announcements').update({ pinned: b.dataset.v === '1' }).eq('id', +b.dataset.pin); error ? err(error) : P.announcements(); });
  v.querySelectorAll('[data-del]').forEach(b => b.onclick = () => sheet(`<h3>Delete this announcement?</h3><p class="lbl">It disappears for everyone. This can't be undone.</p><div class="g2 mt"><button class="btn" data-close>Keep it</button><button class="btn no" id="dGo">Delete</button></div>`, (el, close) => el.querySelector('#dGo').onclick = async () => { const { error } = await sb.from('announcements').delete().eq('id', +b.dataset.del); close(); error ? err(error) : (toast('Deleted'), P.announcements()); }));
  const n = $('annNew'); if (n) n.onclick = () => compose(ppl);
  try { localStorage.setItem(annKey(), Math.max(seen, ...all.map(a => +a.id))); } catch (e) {}
  annBadge(0);
};
function compose(ppl) {
  const groups = [...new Set(Object.values(ppl).map(p => p.manager_group).filter(Boolean))].sort();
  sheet(`<h3>New announcement</h3><p class="lbl">Everyone it goes to gets a notification.</p>
    <label class="fld mt"><span>Title</span><input id="aT" maxlength="90" placeholder="Round 3 starts Thursday"></label>
    <label class="fld"><span>Message</span><textarea id="aB" maxlength="2000" placeholder="What do creators need to know?"></textarea></label>
    <div class="g2"><label class="fld"><span>Send to</span><select id="aA"><option value="all">Everyone</option>${groups.map(g => `<option value="group:${esc(g)}">${esc(g)}</option>`).join('')}</select></label>
    <label class="fld"><span>Button</span><select id="aR">${ROUTES.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label></div>
    <label class="fld"><span>Button text (optional)</span><input id="aL" maxlength="30" placeholder="Open LIVE Fest"></label>
    <label class="toggle"><input type="checkbox" id="aPop" checked> Pop up on everyone's screen</label>
    <div id="aToneRow"><div class="lbl" style="margin:2px 0 8px">Pop-up color</div><div class="tonepick">${[['blue', '#3D8BFF'], ['gold', '#F5C451'], ['pink', '#FF5FC8'], ['green', '#34D399'], ['violet', '#A98BFF'], ['red', '#FF5A7A']].map(([k, c], i) => `<button type="button" data-tone="${k}" class="${i ? '' : 'on'}" style="background:${c}" aria-label="${k}"></button>`).join('')}</div></div>
    <label class="toggle"><input type="checkbox" id="aP"> Pin to the top of Home</label>
    <button class="btn primary block" id="aGo">${I.send} Post announcement</button>`, (el, close) => {
    let tone = 'blue';
    el.querySelectorAll('[data-tone]').forEach(b => b.onclick = () => { tone = b.dataset.tone; el.querySelectorAll('[data-tone]').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelector('#aPop').onchange = e => el.querySelector('#aToneRow').style.display = e.target.checked ? '' : 'none';
    el.querySelector('#aGo').onclick = async () => {
      const title = el.querySelector('#aT').value.trim(), body = el.querySelector('#aB').value.trim();
      if (!title || !body) return toast('Add a title and a message');
      const route = el.querySelector('#aR').value;
      el.querySelector('#aGo').disabled = true;
      const { error } = await sb.from('announcements').insert({ title, body, audience: el.querySelector('#aA').value, cta_route: route || null, cta_label: route ? (el.querySelector('#aL').value.trim() || (ROUTES.find(r => r[0] === route) || [])[1]) : null, pinned: el.querySelector('#aP').checked, popup: el.querySelector('#aPop').checked, tone, created_by: S.me.id });
      if (error) { el.querySelector('#aGo').disabled = false; return err(error); }
      close(); toast(el.querySelector('#aPop').checked ? 'Posted. It pops up on everyone\'s screen.' : 'Posted. Everyone got a notification.'); P.announcements();
    };
  });
}

/* ---------- LIVE Fest ---------- */
P.livefest = async () => {
  const f = await content('livefest');
  if (!f) { $('view').innerHTML = `<div class="card">${empty('fest', 'LIVE Fest info is coming', 'Check back soon.')}</div>`; return; }
  const [{ data: tasks }, { data: subs }, s] = await Promise.all([
    sb.from('tasks').select('*').eq('active', true).eq('category', 'livefest').order('sort'),
    sb.from('task_submissions').select('*').eq('user_id', S.me.id), myStats()]);
  const sub = Object.fromEntries((subs || []).map(x => [x.task_id, x]));
  const t = today(), fs = festState(f);
  const done = (tasks || []).filter(x => sub[x.id]?.status === 'approved').length;
  const totalPts = (f.rounds || []).reduce((a, r) => a + (r.points || 0), 0);
  const earned = (tasks || []).filter(x => sub[x.id]?.status === 'approved').reduce((a, x) => a + x.points, 0);
  $('view').innerHTML = `<div class="fade">
    <div class="fest" style="cursor:default">
      <span class="tag">LIVE FEST</span>
      <h2 style="font-size:25px;margin-top:12px;line-height:1.15">${esc(f.title)}</h2>
      <div class="lbl" style="margin-top:4px">${esc(f.subtitle || '')}</div>
      ${fs.next ? `<div class="cap mt2" style="color:#CDBDF5">${esc(fs.next.name)} starts ${dateNice(fs.next.start)}</div>${countHtml(etMidnight(fs.next.start))}` : fs.live ? `<div class="chip green mt">${esc(fs.live.name)} is live now</div>` : fs.over ? '<div class="chip mt">This season is over</div>' : ''}
      <div class="g2 mt"><div style="background:rgba(255,255,255,.06);border-radius:16px;padding:12px"><div class="lbl">Points up for grabs</div><div class="ptsTag" style="font-size:18px;margin-top:2px"><i class="coin sm"></i>${fmt(totalPts)}</div></div><div style="background:rgba(255,255,255,.06);border-radius:16px;padding:12px"><div class="lbl">You've earned</div><div class="ptsTag" style="font-size:18px;margin-top:2px"><i class="coin sm"></i>${fmt(earned)}</div></div></div>
      ${f.link ? `<a class="btn fest block mt" href="${esc(f.link)}" target="_blank" rel="noopener">Open LIVE Fest in TikTok ${I.ext}</a>` : ''}
    </div>
    <div class="card">
      <div class="chead"><h3>Schedule</h3><span class="lbl">${(f.rounds || []).length} stages</span></div>
      <div class="timeline">${(f.rounds || []).slice().sort((a, b) => a.start.localeCompare(b.start)).map(r => { const st = r.end < t ? 'done' : r.start <= t ? 'now' : fs.next && r.name === fs.next.name ? 'next' : ''; return `<div class="tl ${st}"><div class="row between"><b style="font-size:15px">${esc(r.name)}</b>${r.points ? `<span class="ptsTag">+${fmt(r.points)}</span>` : ''}</div><div class="lbl">${dateNice(r.start)} – ${dateNice(r.end)}${st === 'now' ? ' · <b style="color:#FF93DC">live now</b>' : st === 'done' ? ' · done' : st === 'next' ? ' · <b style="color:#C3ADFF">up next</b>' : ''}</div></div>`; }).join('')}</div>
    </div>
    <div class="card">
      <div class="chead"><h3>Fest tasks</h3><span class="chip ${done && done === (tasks || []).length ? 'green' : ''}">${done} / ${(tasks || []).length} done</span></div>
      <p class="lbl" style="margin:-4px 0 6px">Send one screenshot per task with the full count showing. Approved tasks pay straight into your points.</p>
      ${(tasks || []).map(x => ui.taskRow(x, sub[x.id])).join('') || empty('tasks', '', 'No Fest tasks yet.')}
    </div>
    <div class="card">
      <h3 class="mb">Where to find it in TikTok</h3>
      <div class="row wrap" style="gap:6px">${String(f.where || '').split('›').map((p, i, a) => `<span class="chip ${i === a.length - 1 ? 'violet' : ''}">${esc(p.trim())}</span>${i < a.length - 1 ? '<span class="dim">›</span>' : ''}`).join('')}</div>
      ${(f.tips || []).length ? `<h3 class="mt2 mb">Tips</h3>${f.tips.map(x => `<div class="row" style="align-items:flex-start;padding:6px 0;gap:10px"><span style="color:var(--green)">${I.check}</span><span class="small" style="color:var(--ink2)">${esc(x)}</span></div>`).join('')}` : ''}
    </div>
  </div>`;
  ui.wireTasks(tasks || [], sub);
};
})();

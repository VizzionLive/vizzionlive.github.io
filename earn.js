(() => {
const { sb, $, esc, fmt, short, hrs, hh, today, monthKey, monthName, daysIn, dayOfMonth, ago, when, toast, err, I, ico, empty, sh, S, avatar, tierOf, tierTag, myStats, refreshPoints, sheet, go, LEVELS, levelOf, claimBadges } = Vz;
const P = Vz.pages;
const ui = Vz.ui = Vz.ui || {};

/* ---------- gift artwork (original) ---------- */
const PAL = [[5000, '#8AF2EC', '#1FB3AC', '#0B5652'], [10000, '#9CC6FF', '#3D7BFF', '#183A94'], [30000, '#FFA8E2', '#E0479F', '#741A53'], [45000, '#FFCBA0', '#F07A35', '#7E3410'], [90000, '#FFEBAE', '#F2B33D', '#7E550B']];
const palette = cost => { let best = null; for (const p of PAL) if (cost >= p[0] * 0.8) best = p; return best || ['', '#D9C9FF', '#8B5CFF', '#3A1C86']; };
let gid = 0;
function giftArt(cost, label) {
  const [, hi, mid, lo] = palette(cost), id = 'ga' + (++gid);
  const spark = (x, y, s, o) => `<path d="M${x} ${y - 4 * s}l${1.3 * s} ${2.7 * s} ${2.7 * s} ${1.3 * s}-${2.7 * s} ${1.3 * s}-${1.3 * s} ${2.7 * s}-${1.3 * s}-${2.7 * s}-${2.7 * s}-${1.3 * s} ${2.7 * s}-${1.3 * s}z" fill="#fff" opacity="${o}"/>`;
  return `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(label)} coin gift"><defs>
    <radialGradient id="${id}g" cx="50%" cy="44%" r="60%"><stop offset="0" stop-color="${mid}" stop-opacity=".6"/><stop offset=".55" stop-color="${lo}" stop-opacity=".28"/><stop offset="1" stop-color="#070A14" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="${hi}"/></linearGradient>
  </defs>
  <rect width="200" height="200" fill="#0A0F1E"/><rect width="200" height="200" fill="url(#${id}g)"/>
  <g opacity=".14" stroke="${hi}" stroke-width="10" stroke-linecap="round"><path d="M100 18v22M100 24"/><path d="M38 44l14 14M162 44l-14 14"/></g>
  <ellipse cx="100" cy="153" rx="60" ry="8" fill="#000" opacity=".5"/>
  <path d="M50 88h100v52a8 8 0 0 1-8 8H58a8 8 0 0 1-8-8z" fill="url(#${id}b)"/>
  <path d="M100 88h50v52a8 8 0 0 1-8 8h-42z" fill="#000" opacity=".18"/>
  <rect x="50" y="110" width="100" height="10" fill="url(#${id}r)" opacity=".9"/>
  <rect x="42" y="66" width="116" height="25" rx="7" fill="url(#${id}l)"/>
  <rect x="46" y="68" width="108" height="6" rx="3" fill="#fff" opacity=".28"/>
  <rect x="91" y="66" width="18" height="82" fill="url(#${id}r)"/>
  <rect x="91" y="66" width="5" height="82" fill="#fff" opacity=".45"/>
  <path d="M100 66c-7-19-35-24-37-9-2 12 22 13 37 9z" fill="url(#${id}r)"/>
  <path d="M100 66c7-19 35-24 37-9 2 12-22 13-37 9z" fill="url(#${id}r)"/>
  <path d="M100 66c-6-10-22-14-25-7" fill="none" stroke="${lo}" stroke-opacity=".35" stroke-width="2"/>
  <circle cx="100" cy="65" r="7.5" fill="${hi}" stroke="#fff" stroke-width="2.5"/>
  ${spark(40, 40, 1.6, .75)}${spark(162, 34, 1.2, .6)}${spark(170, 104, 1, .5)}${spark(28, 112, .8, .45)}
  <circle cx="148" cy="60" r="1.6" fill="#fff" opacity=".7"/><circle cx="56" cy="30" r="1.3" fill="#fff" opacity=".5"/>
  <text x="100" y="179" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-weight="700" font-size="25" fill="#fff" letter-spacing="-.5">${esc(label)}</text>
  <text x="100" y="193" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="8" fill="${hi}" letter-spacing="2.4">COIN GIFT</text>
</svg>`;
}
ui.giftArt = giftArt;
const giftLabel = r => { const m = String(r.name || '').replace(/,/g, '').match(/\d+/); return short(m ? +m[0] : r.cost); };

/* ---------- medal artwork ---------- */
const MC = { blue: ['#9CC6FF', '#2A5BDB'], violet: ['#D9C9FF', '#6B3DF0'], gold: ['#FFE29A', '#C98E18'], pink: ['#FFA8E2', '#C2389B'], green: ['#8FF0C4', '#1FAF78'], orange: ['#FFCBA0', '#D9622B'] };
function medal(color, icon) {
  const [hi, lo] = MC[color] || MC.blue, id = 'md' + (++gid), inner = (I[icon] || I.star).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient></defs>
    <path d="M24 4h12l6 22H30zM56 4H44l-6 22h12z" fill="${lo}" opacity=".85"/>
    <circle cx="40" cy="48" r="27" fill="url(#${id})"/><circle cx="40" cy="48" r="21" fill="#0B1022" opacity=".55"/><circle cx="40" cy="48" r="21" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>
    <g transform="translate(28 36)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g>
    <path d="M22 34a22 22 0 0 1 14-10" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/></svg>`;
}

/* ---------- tasks (shared) ---------- */
ui.taskRow = (x, s) => {
  const st = s?.status, cls = st === 'approved' ? 'done' : st === 'pending' ? 'wait' : '';
  return `<div class="task"><div class="check ${cls}">${st === 'approved' ? I.check : st === 'pending' ? I.wait : ''}</div>
    <div><div style="font-weight:650">${esc(x.title)}</div><div class="lbl">${esc(x.description || '')}</div>
      ${st === 'pending' ? '<span class="chip gold mt">Waiting for your manager</span>' : st === 'rejected' ? '<span class="chip red mt">Not approved · send a new screenshot</span>' : st === 'approved' ? '<span class="chip green mt">Approved · paid</span>' : ''}
      ${st !== 'approved' && st !== 'pending' ? `<button class="btn sm mt" data-proof="${x.id}">${I.camera} Upload screenshot</button>` : ''}</div>
    <div class="ptsTag">+${fmt(x.points)}</div></div>`;
};
ui.wireTasks = (tasks, sub) => {
  document.querySelectorAll('[data-proof]').forEach(b => b.onclick = () => {
    const t = tasks.find(x => String(x.id) === b.dataset.proof);
    sheet(`<h3>${esc(t.title)}</h3><p class="lbl">${esc(t.description || '')}</p>
      <label class="fld mt"><span>Screenshot</span><input type="file" id="pf" accept="image/*"></label>
      <label class="fld"><span>Note (optional)</span><input id="pn" placeholder="Anything your manager should know"></label>
      <button class="btn primary block" id="pgo">Send for review</button>`, (el, close) => {
      el.querySelector('#pgo').onclick = async () => {
        const file = el.querySelector('#pf').files[0], note = el.querySelector('#pn').value.trim();
        if (!file && !note) return toast('Add a screenshot');
        const btn = el.querySelector('#pgo'); btn.disabled = true; btn.textContent = 'Sending…';
        let proof = note;
        if (file) {
          const path = `${S.me.id}/${t.id}-${Date.now()}.${(file.name.split('.').pop() || 'png').toLowerCase()}`;
          const up = await sb.storage.from('proofs').upload(path, file, { upsert: true });
          if (up.error) { btn.disabled = false; btn.textContent = 'Send for review'; return err(up.error); }
          proof = JSON.stringify({ path, note });
        }
        const ex = sub[t.id];
        const r = ex ? await sb.from('task_submissions').update({ proof, status: 'pending' }).eq('id', ex.id) : await sb.from('task_submissions').insert({ task_id: t.id, user_id: S.me.id, proof });
        if (r.error) { btn.disabled = false; btn.textContent = 'Send for review'; return err(r.error); }
        toast('Sent. Your manager will review it.'); close(); go(S.route, true);
      };
    });
  });
};

/* ---------- rewards ---------- */
const earnCard = (icon, c, title, text, val, cadence, table, extra = '') => `<div class="card earn"><div class="earn-h">${ico(icon, c, true)}<div><h4>${title}</h4><p>${text}</p></div><div class="earn-v"><b>${val}</b><span>${cadence}</span></div></div>${table ? `<div class="pay">${table}</div>` : ''}${extra}</div>`;
const cells = rows => rows.map(([a, b, hit]) => `<div class="${hit ? 'hit' : ''}"><span>${a}</span><b>${b}</b></div>`).join('');
P.rewards = async () => {
  await refreshPoints();
  const [{ data: rw }, { data: red }, s, trip] = await Promise.all([
    sb.from('rewards').select('*').eq('active', true).order('cost'),
    sb.from('redemptions').select('*').eq('user_id', S.me.id).order('created_at', { ascending: false }).limit(20),
    myStats(), ui.content('trip')]);
  const rewards = rw || [], next = rewards.find(r => r.cost > S.balance), tier = tierOf(s.last);
  const myRank = (await sb.rpc('my_tier_rank')).data || 1;
  $('view').innerHTML = `<div class="fade">
    ${ui.tripCard(trip, s.months)}
    <div class="hero gold">
      <div class="cap" style="color:#E9D6A6">Spendable</div>
      <div class="row" style="gap:10px;margin:8px 0 4px"><i class="coin" style="width:30px;height:30px"></i><span class="big" style="color:var(--gold2)">${fmt(S.balance)}</span><span class="lbl" style="align-self:flex-end;margin-bottom:6px">points</span></div>
      ${next ? `<div class="row between small mt" style="color:#E9D6A6"><span>Next up: ${esc(next.name)}</span><span><b style="color:#FFF3D6">${fmt(next.cost - S.balance)}</b> to go</span></div><div class="prog gold lg"><i style="width:${Math.min(100, S.balance / next.cost * 100)}%"></i></div>` : rewards.length ? '<div class="chip gold mt">You can unlock every gift</div>' : ''}
      <div class="g2 mt"><button class="btn sm" id="hist">${I.clock} History</button><button class="btn sm" id="earnMore">${I.bolt} Earn more</button></div>
    </div>
    ${sh('Unlock gifts', 'Sent to you during your next LIVE')}
    <div class="gifts">${rewards.map(r => { const can = S.balance >= r.cost, tierOk = myRank >= (r.min_tier || 1); return `<div class="gift ${can && tierOk ? 'can' : 'locked'}"><div class="art">${giftArt(r.cost, giftLabel(r))}</div><div class="nm">${esc(r.name)}</div><div class="ct"><i class="coin sm"></i>${fmt(r.cost)}</div>${!tierOk ? `<div class="need">${I.lock.replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} Needs ${esc((S.tiers.find(t => t.rank === r.min_tier) || {}).name || 'a higher tier')}</div>` : can ? `<button class="btn gold sm" data-rd="${r.id}">Unlock</button>` : `<div class="need">Need ${fmt(r.cost - S.balance)} more</div>`}</div>`; }).join('') || `<div class="card" style="grid-column:1/-1">${empty('gift', 'Gifts are coming', 'Check back soon.')}</div>`}</div>
    <div id="earn">${sh('How to earn points', 'Paid straight into your balance')}</div>
    <div class="cap" style="margin:0 6px 10px">Biggest payouts</div>
    ${earnCard('crown', 'g', 'Daily Rankings', "Finish in the top 99 of TikTok's US Daily Ranking. We track the board and pay you automatically when it resets.", 'Up to 90,000', 'per day', cells([['Podium 1–3', '90,000'], ['4–10', '45,000'], ['11–20', '30,000'], ['21–50', '10,000'], ['51–99', '5,000']]), '<button class="btn gold sm mt" data-go2="rankings">See the live board</button>')}
    <div class="cap" style="margin:0 6px 10px">Paid automatically</div>
    ${earnCard('cal', 'gr', 'Consistency', 'Go LIVE for 90 hours across 22 valid days in a month.', '500+', 'monthly', cells(S.tiers.map(t => [t.name, fmt(Math.round(500 * Number(t.points_multiplier || 1))), t.name === tier.name])))}
    ${earnCard('trophy', 'g', 'Monthly leaderboard', 'Finish in the top 25 Vizzion creators by diamonds for the month.', 'Up to 5,000', 'monthly', cells([['1st', '5,000'], ['2nd–3rd', '3,000'], ['4th–10th', '1,500'], ['11th–25th', '750']]))}
    ${earnCard('target', 'gr', 'Monthly goals', 'Reach a LIVE level each month. Your highest level pays when the month closes.', 'Up to 1,500', 'monthly', cells(LEVELS.map(x => ['L' + x.l + ' · ' + x.h + 'h / ' + x.d + 'd', fmt(x.p), levelOf(s.cur?.live_minutes || 0, s.cur?.valid_days || 0) >= x.l])))}
    ${earnCard('rocket', 'p', 'Rising Star', 'Earn 100K diamonds and go LIVE for 40 hours in your first 14 days with Vizzion.', '5,000', 'one-time')}
    ${earnCard('cake', 'p', 'Birthday', 'Points on your birthday, based on your diamonds in the 30 days before it. Add your birthday in Account.', 'Up to 45,000', 'yearly', cells([['1M+', '15,000'], ['2M+', '30,000'], ['3M+', '35,000'], ['4M+', '45,000']]), S.me.birthday ? '' : '<button class="btn sm mt" data-go2="account">Add your birthday</button>')}
    ${earnCard('medal', 'v', 'Leagues', 'Reach B League, then A League on TikTok. We check while you\'re LIVE.', 'Up to 3,000', 'one-time each', cells([['B League', '1,000'], ['A League', '2,000']]))}
    ${earnCard('gift', 'p', 'A League Gift Gallery', 'Light every gift in your A League gallery in one week.', '3,000', 'one-time')}
    ${earnCard('medal', 'v', 'Badges', 'Unlock badges for your milestones. Points are shown on each one.', 'Up to 5,000', 'per badge', '', '<button class="btn sm mt" data-go2="achievements">See your badges</button>')}
    <div class="cap" style="margin:18px 6px 10px">Points shown on each one</div>
    ${earnCard('tasks', 'gr', 'Tasks', 'Goals and proof tasks from your manager.', 'Varies', 'per task', '', '<button class="btn sm mt" data-go2="tasks">Open Tasks</button>')}
    ${earnCard('fest', 'p', 'LIVE Fest', 'Points as you move through the Fest rounds.', 'Varies', 'per round', '', '<button class="btn sm mt" data-go2="livefest">Open LIVE Fest</button>')}
    ${earnCard('cup', 'g', 'Tournaments', 'Bonus points for playing, and more for the champion.', 'Varies', 'per event', '', '<button class="btn sm mt" data-go2="tournaments">See tournaments</button>')}
    ${earnCard('battle', 'o', 'Battle wagers', 'Put points on a battle. Win and you take the wager. Lose and you pay it.', 'The wager', 'per battle', '', '<button class="btn sm mt" data-go2="battles">Open Battles</button>')}
    ${sh('Your redemptions', '')}
    <div class="card tight">${(red || []).map(r => `<div class="li li2"><div><div class="t">${esc(r.reward_name)}</div><div class="s">${when(r.created_at)}${r.note ? ' · ' + esc(r.note) : ''}</div></div><span class="chip ${r.status === 'sent' ? 'green' : r.status === 'cancelled' ? 'red' : 'gold'}">${r.status === 'pending' ? 'On the way' : r.status === 'sent' ? 'Sent' : 'Refunded'}</span></div>`).join('') || empty('gift', '', 'Nothing redeemed yet.')}</div>
  </div>`;
  const v = $('view');
  v.querySelectorAll('[data-go2]').forEach(el => el.onclick = () => go(el.dataset.go2));
  $('earnMore').onclick = () => $('earn').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('hist').onclick = history;
  v.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => {
    const r = rewards.find(x => String(x.id) === b.dataset.rd);
    sheet(`<div style="max-width:220px;margin:0 auto 12px;border-radius:22px;overflow:hidden">${giftArt(r.cost, giftLabel(r))}</div><h3 style="text-align:center">Unlock the ${esc(r.name)}?</h3><p class="lbl" style="text-align:center">${fmt(r.cost)} points come out of your balance. Your manager sends it during your next LIVE.</p><div class="g2 mt"><button class="btn" data-close>Not now</button><button class="btn gold" id="rgo">Unlock</button></div>`, (el, close) => {
      el.querySelector('#rgo').onclick = async () => { el.querySelector('#rgo').disabled = true; const { error } = await sb.rpc('redeem', { p_reward: r.id }); if (error) { el.querySelector('#rgo').disabled = false; return err(error); } close(); toast('Unlocked. Your manager has been told.'); P.rewards(); };
    });
  });
};
P.points = P.rewards;
async function history() {
  const { data } = await sb.from('points_ledger').select('*').eq('user_id', S.me.id).order('created_at', { ascending: false }).limit(100);
  sheet(`<div class="row between mb"><h3>Points history</h3><span class="chip gold"><i class="coin sm"></i>${fmt(S.balance)}</span></div>${(data || []).map(l => `<div class="li li2"><div><div class="t">${esc(l.reason)}</div><div class="s">${when(l.created_at)}</div></div><span class="num ${l.amount >= 0 ? 'up' : 'down'}">${l.amount >= 0 ? '+' : ''}${fmt(l.amount)}</span></div>`).join('') || empty('coin', 'No points yet', 'Finish a task to earn your first.')}`);
}

/* ---------- tasks ---------- */
P.tasks = async () => {
  const cm = monthKey(0);
  const [{ data: tasks }, { data: subs }, s, { data: month }, { data: led }] = await Promise.all([
    sb.from('tasks').select('*').eq('active', true).order('sort'), sb.from('task_submissions').select('*').eq('user_id', S.me.id), myStats(),
    sb.from('stats_month').select('handle,diamonds').eq('month', cm).gt('diamonds', 0).order('diamonds', { ascending: false }).limit(500),
    sb.from('points_ledger').select('amount').eq('user_id', S.me.id).gt('amount', 0).gte('created_at', cm + '-01T05:00:00Z')]);
  const sub = Object.fromEntries((subs || []).map(x => [x.task_id, x]));
  const c = s.cur || { live_minutes: 0, valid_days: 0, diamonds: 0 }, tier = tierOf(s.last), mult = Number(tier.points_multiplier || 1);
  const general = (tasks || []).filter(x => x.category !== 'livefest'), fest = (tasks || []).filter(x => x.category === 'livefest');
  const open = (tasks || []).filter(x => !['approved', 'pending'].includes(sub[x.id]?.status));
  const grab = open.reduce((a, x) => a + x.points, 0), earned = (led || []).reduce((a, x) => a + x.amount, 0);
  const rank = (month || []).findIndex(r => r.handle === (S.preview || S.me.tiktok_handle)) + 1, total = (month || []).length;
  const left = daysIn(cm) - dayOfMonth() + 1;
  // Rising Star counts from the day they joined Vizzion in Backstage, not from when they made their app account
  const bj = S.preview ? null : (await sb.rpc('my_backstage_joined')).data;
  const joined = bj ? new Date(bj) : null, dSince = joined ? Math.floor((Date.now() - joined) / 86400000) : 99;
  let rising = '';
  if (dSince < 14 && S.me.role === 'creator' && !S.preview) {
    const start = Vz.dayStr(joined), win = s.daily.filter(d => d.day >= start);
    const dia = win.reduce((a, d) => a + d.diamonds, 0), mins = win.reduce((a, d) => a + d.live_minutes, 0);
    rising = `<div class="task"><span class="ico p">${I.rocket}</span><div><div style="font-weight:650">Rising Star</div><div class="lbl">100K diamonds + 40 LIVE hours in your first 14 days · ${14 - dSince} days left</div>
      <div class="mt"><div class="row between small"><span>Diamonds</span><span class="lbl">${short(dia)} / 100K</span></div><div class="prog fest"><i style="width:${Math.min(100, dia / 1000)}%"></i></div></div>
      <div class="mt"><div class="row between small"><span>LIVE hours</span><span class="lbl">${hh(mins)} / 40h</span></div><div class="prog fest"><i style="width:${Math.min(100, mins / 24)}%"></i></div></div></div><div class="ptsTag">+5,000</div></div>`;
  }
  $('view').innerHTML = `<div class="fade">
    <div class="g3 mb"><div class="tile"><div class="lbl" style="margin-top:0">Active</div><div class="v">${open.length}</div></div><div class="tile"><div class="lbl" style="margin-top:0">Up for grabs</div><div class="v goldc">${short(grab)}</div></div><div class="tile"><div class="lbl" style="margin-top:0">Earned in ${monthName(cm, 'short')}</div><div class="v">${short(earned)}</div></div></div>
    <div class="card">
      <div class="chead"><h3>Always on</h3><span class="chip green">Paid automatically</span></div>
      <div class="task"><span class="ico gr">${I.cal}</span><div><div style="font-weight:650">Consistency</div><div class="lbl">90 LIVE hours and 22 valid days · ${left} days left in ${monthName(cm)} · paid on the 1st</div>
        <div class="mt"><div class="row between small"><span>LIVE hours</span><span class="lbl">${hh(c.live_minutes)} / 90h</span></div><div class="prog"><i style="width:${Math.min(100, c.live_minutes / 54)}%"></i></div></div>
        <div class="mt"><div class="row between small"><span>Valid days</span><span class="lbl">${c.valid_days} / 22</span></div><div class="prog"><i style="width:${Math.min(100, c.valid_days / 22 * 100)}%"></i></div></div></div>
        <div style="text-align:right"><div class="ptsTag">+${fmt(Math.round(500 * mult))}</div>${mult > 1 ? `<div class="tiny dim">×${mult} ${esc(tier.name)} bonus</div>` : ''}</div></div>
      <div class="task"><span class="ico g">${I.trophy}</span><div><div style="font-weight:650">Monthly leaderboard</div><div class="lbl">Top 25 by diamonds · ranks lock when ${monthName(cm)} ends</div>
        <div class="row mt" style="gap:10px"><span class="big" style="font-size:26px">${rank ? '#' + rank : '–'}</span><span class="lbl">${rank ? 'of ' + total + ' this month' : 'Go LIVE to get on the board'}${rank && rank <= 25 ? ' · <b class="up">in the money</b>' : ''}</span></div>
        <div class="pay">${cells([['1st', '5,000', rank === 1], ['2–3', '3,000', rank >= 2 && rank <= 3], ['4–10', '1,500', rank >= 4 && rank <= 10], ['11–25', '750', rank >= 11 && rank <= 25]])}</div></div><div class="ptsTag">up to +5K</div></div>
      <div class="task" data-go2="rankings" style="cursor:pointer"><span class="ico g">${I.crown}</span><div><div style="font-weight:650">Daily Rankings</div><div class="lbl">Finish in the top 99 of TikTok's US Daily Ranking · paid once a day</div><div class="pay">${cells([['1–3', '+90K'], ['4–10', '+45K'], ['11–20', '+30K'], ['21–50', '+10K'], ['51–99', '+5K']])}</div><button class="link mt">See today's board ${I.chev}</button></div><div class="ptsTag">up to +90K</div></div>
      ${rising}
    </div>
    ${ui.goalsCard(c)}
    ${fest.length ? `<div class="fest" data-go2="livefest"><div class="row between"><span class="tag">LIVE FEST</span><span class="lbl">${fest.filter(x => sub[x.id]?.status === 'approved').length} / ${fest.length} done</span></div><div class="row between mt"><div><h3 style="font-size:17px">Fest tasks</h3><div class="lbl">Screenshot tasks that pay as you go</div></div><span style="color:#CDBDF5">${I.chev}</span></div></div>` : ''}
    <div class="card"><div class="chead"><h3>From your team</h3><span class="lbl">${general.length} tasks</span></div>${general.map(x => ui.taskRow(x, sub[x.id])).join('') || empty('tasks', 'No tasks right now', 'New goals from your manager show up here.')}</div>
  </div>`;
  ui.wireTasks(tasks || [], sub);
  $('view').querySelectorAll('[data-go2]').forEach(el => el.onclick = () => go(el.dataset.go2));
};

/* ---------- achievements ---------- */
P.achievements = async () => {
  const fresh = await claimBadges();
  const [{ data: badges }, { data: awards }, { data: prog }] = await Promise.all([
    sb.from('badges').select('*').eq('active', true).order('sort'), sb.from('badge_awards').select('*').eq('user_id', S.me.id), sb.rpc('badge_progress')]);
  const got = Object.fromEntries((awards || []).map(a => [a.code, a])), pv = Object.fromEntries((prog || []).map(p => [p.b_code, Number(p.b_value)]));
  const list = badges || [], n = list.filter(b => got[b.code]).length, pts = list.filter(b => got[b.code]).reduce((a, b) => a + b.points, 0);
  const val = (b, v) => b.kind === 'month_diamonds' ? short(v) : b.kind === 'month_hours' ? Math.floor(v) + 'h' : b.kind === 'tier' ? ((S.tiers.find(t => t.rank === v) || {}).name || v) : fmt(v);
  const sorted = list.slice().sort((a, b) => (got[b.code] ? 1 : 0) - (got[a.code] ? 1 : 0) || a.sort - b.sort);
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="row" style="gap:16px"><div class="ring lg" style="--p:${list.length ? n / list.length * 100 : 0};--c:#8DBEFF"><b>${n}/${list.length}</b></div><div><div class="cap" style="color:#B3C5EE">Badges unlocked</div><div class="big" style="font-size:34px;margin-top:4px">${n}</div><div class="lbl">+${fmt(pts)} points from badges</div></div></div></div>
    ${fresh.length ? `<div class="card" style="border-color:rgba(245,196,81,.4)"><b>Just unlocked:</b> ${fresh.map(f => esc(f.b_name)).join(', ')}</div>` : ''}
    <div class="badges">${sorted.map(b => { const g = got[b.code], v = pv[b.code] || 0; return `<div class="badge ${g ? 'got' : 'lock'}"><div class="medal">${medal(b.color, b.icon)}</div><h4>${esc(b.name)}</h4><p>${esc(b.description)}</p>
      ${g ? `<div class="chip green mt">${I.check} Unlocked ${ago(g.awarded_at)}</div>` : `<div class="prog"><i style="width:${Math.min(100, v / b.threshold * 100)}%"></i></div><div class="tiny dim">${val(b, v)} / ${val(b, Number(b.threshold))}</div>`}
      <div class="ptsTag" style="justify-content:center;width:100%"><i class="coin sm"></i>${fmt(b.points)}</div></div>`; }).join('')}</div>
  </div>`;
};
(Vz.ui = Vz.ui || {}).giftArt = giftArt; Vz.ui.giftLabel = giftLabel;
})();

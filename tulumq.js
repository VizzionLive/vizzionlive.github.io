(function () {
  /* Vizzion: Road to Tulum. Trip in April 2027. Qualifying runs Jan to Mar 2027, plus the Dec 27 tournament.
     Ways in: the monthly leaderboard spot in Jan, Feb, Mar (top creator on the board who hasn't qualified yet);
     win a Road to Tulum tournament in Dec, Jan, Feb or Mar (no spot if another agency wins);
     5M diamonds in any one month; 3M in two of the three months; or 2M in all three months. */
  const { sb, $, esc, I, S, go, toast, err, fmt, short, sheet, ico, isAdmin, isStaff, isSupporter, setTitle, people, monthKey, dayOfMonth, daysIn, countHtml, confetti } = Vz;
  const P = Vz.pages; const ui = Vz.ui = Vz.ui || {};
  const MONTHS = ['2027-01', '2027-02', '2027-03'];
  const TMONTHS = ['2026-12', '2027-01', '2027-02', '2027-03'];
  const MNAME = { '2026-12': 'December', '2027-01': 'January', '2027-02': 'February', '2027-03': 'March' };
  const START = Date.parse('2027-01-01T00:00:00Z'), CLOSE = Date.parse('2027-04-01T00:00:00Z'); /* months start at 00:00 UTC, 7 PM ET */
  const M5 = 5e6, M3 = 3e6, M2 = 2e6;
  const ET = (d, o) => new Date(d).toLocaleString('en-US', Object.assign({ timeZone: 'America/New_York' }, o));
  let timer = null;

  function css() {
    if ($('tqCss')) return;
    const s = document.createElement('style'); s.id = 'tqCss';
    s.textContent = `
.tq-big{position:relative;overflow:hidden;border-radius:26px;margin:0 0 14px;background:#150D2C;border:1px solid rgba(255,138,61,.45);box-shadow:0 18px 50px -18px rgba(255,110,70,.65);color:#fff}
.tq-sky{position:relative;height:170px;background:linear-gradient(180deg,#1D1150 0%,#5B2373 38%,#D9523F 74%,#FFB25C 100%);overflow:hidden}
.tq-big.page .tq-sky{height:230px}
.tq-sun{position:absolute;left:50%;bottom:-54px;width:140px;height:140px;margin-left:-70px;border-radius:50%;background:radial-gradient(circle,#FFF3CF 0%,#FFC062 52%,#FF8A3D 100%);box-shadow:0 0 70px 22px rgba(255,170,80,.5);animation:tqSun 6s ease-in-out infinite alternate}
@keyframes tqSun{from{transform:translateY(6px)}to{transform:translateY(-4px)}}
.tq-sea{position:absolute;left:0;right:0;bottom:0;height:34px;background:linear-gradient(180deg,rgba(21,13,44,.3),#150D2C)}
.tq-sea:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 4px,rgba(255,190,120,.25) 4px 5px)}
.tq-palm{position:absolute;bottom:26px;width:50px;height:100px;opacity:.95}.tq-palm.l{left:8px}.tq-palm.r{right:6px;transform:scaleX(-1);height:84px;width:44px}
.tq-star{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;opacity:.7;animation:tqTw 3s ease-in-out infinite}
@keyframes tqTw{50%{opacity:.15}}
.tq-top{position:absolute;left:18px;right:18px;top:16px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.tq-title{font:700 34px/0.92 'Space Grotesk',Inter,sans-serif;text-transform:uppercase;letter-spacing:-.5px;text-shadow:0 2px 18px rgba(20,8,40,.6)}
.tq-big.page .tq-title{font-size:44px}
.tq-chip{flex:none;background:rgba(20,10,40,.55);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:6px 11px;font:800 11px/1 Inter,sans-serif;letter-spacing:.6px;text-transform:uppercase;backdrop-filter:blur(6px)}
.tq-body{padding:6px 18px 18px}
.tq-h{font:800 23px/1.15 Inter,sans-serif}
.tq-sub{color:#FFC9A3;font:600 14px Inter,sans-serif;margin-top:6px}
.tq-cap{margin-top:16px;color:#FFB98C;font:800 11px Inter,sans-serif;letter-spacing:.8px;text-transform:uppercase}
.tq-big .count{margin-top:8px}
.tq-stats{display:flex;gap:6px;flex-wrap:wrap;margin-top:14px}
.tq-stats span{background:rgba(255,138,61,.13);border:1px solid rgba(255,138,61,.35);color:#FFD9BF;border-radius:999px;padding:6px 10px;font:700 12px Inter,sans-serif}
.tq-go{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:16px;padding:14px;border:0;border-radius:16px;background:linear-gradient(90deg,#FF8A3D,#FF5E62);color:#fff;font:800 16px Inter,sans-serif;box-shadow:0 10px 26px -10px rgba(255,94,98,.8);cursor:pointer}
.tq-go svg{width:18px;height:18px}
.tq-ghost{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:10px;padding:12px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#fff;font:700 14px Inter,sans-serif;cursor:pointer}
.tq-me{margin-top:16px;padding:14px;border-radius:18px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}
.tq-me .k{color:#D8C9F2;font:700 11px Inter,sans-serif;letter-spacing:.7px;text-transform:uppercase}
.tq-me .n{font:700 30px/1 'Space Grotesk',Inter,sans-serif;margin-top:6px}
.tq-me .p{color:#FFC9A3;font:600 13px Inter,sans-serif;margin-top:4px}
.tq-me .v{color:var(--ink2,#C9C2E0);font:500 13px/1.4 Inter,sans-serif;margin-top:10px}
.tq-in{display:flex;align-items:center;gap:10px;margin-top:16px;padding:14px;border-radius:16px;background:rgba(74,222,155,.13);border:1px solid rgba(74,222,155,.45);color:#7FF0BD;font:800 16px Inter,sans-serif}
.tq-in svg{width:20px;height:20px}
.tq-meter{position:relative;margin:14px 0 22px}
.tq-meter .tr{position:relative;height:12px;border-radius:99px;background:rgba(255,255,255,.09);overflow:visible}
.tq-meter .fl{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:linear-gradient(90deg,#FF8A3D,#FF5E62)}
.tq-meter .pc{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:repeating-linear-gradient(135deg,rgba(255,138,61,.35) 0 6px,rgba(255,138,61,.12) 6px 12px)}
.tq-meter .tk{position:absolute;top:-4px;width:2px;height:20px;background:rgba(255,255,255,.55);border-radius:2px}
.tq-meter .tk b{position:absolute;top:22px;left:50%;transform:translateX(-50%);font:800 11px Inter,sans-serif;color:#FFD9BF;white-space:nowrap}
.tq-next{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding:12px 14px;border-radius:16px;background:rgba(255,138,61,.1);border:1px solid rgba(255,138,61,.35)}
.tq-next .t{font:800 14px Inter,sans-serif}.tq-next .s{color:#FFC9A3;font:600 12px Inter,sans-serif;margin-top:2px}
.tq-next button{flex:none;border:0;border-radius:12px;padding:9px 14px;background:#FF7A45;color:#fff;font:800 13px Inter,sans-serif;cursor:pointer}
.tq-next .ok{flex:none;color:#7FF0BD;font:800 13px Inter,sans-serif}
.tq-ways{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 14px}
.tq-ways div{border-radius:18px;padding:14px 10px;text-align:center;background:linear-gradient(180deg,rgba(255,138,61,.14),rgba(255,138,61,.04));border:1px solid rgba(255,138,61,.3)}
.tq-ways i{display:block;font-style:normal;font-size:24px}
.tq-ways b{display:block;font:700 22px 'Space Grotesk',Inter,sans-serif;margin-top:6px}
.tq-ways span{display:block;color:var(--ink2);font:600 12px/1.3 Inter,sans-serif;margin-top:4px}
.tq-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 0;border-top:1px solid rgba(255,255,255,.07)}
.tq-row .t{font:700 15px Inter,sans-serif}.tq-row .s{color:var(--ink2);font:500 13px Inter,sans-serif;margin-top:2px}
.tq-pill{flex:none;border-radius:999px;padding:5px 10px;font:700 12px Inter,sans-serif;background:rgba(255,255,255,.07);color:var(--ink2)}
.tq-pill.ok{background:rgba(74,222,155,.14);color:#7FF0BD;border:1px solid rgba(74,222,155,.35)}
.tq-pill.live{background:rgba(255,138,61,.14);color:#FFC9A3;border:1px solid rgba(255,138,61,.4)}
.tq-pill.no{background:rgba(255,90,122,.1);color:#FF9AAF}
.tq-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:7px}
.tq-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#FF8A3D,#FF5E62)}
.tq-bar.ok i{background:linear-gradient(90deg,#34D399,#10B981)}
.tq-path{padding:12px 0;border-top:1px solid rgba(255,255,255,.07)}
.tq-path .row1{display:flex;justify-content:space-between;align-items:center;gap:8px}
.tq-path .t{font:700 14px Inter,sans-serif}.tq-path .s{color:var(--ink2);font:500 12px Inter,sans-serif;margin-top:4px}
.tq-race{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid rgba(255,255,255,.07)}
.tq-race .rk{width:26px;text-align:center;font:800 14px 'Space Grotesk',Inter,sans-serif;color:#FFB98C}
.tq-race .w{flex:1;min-width:0}.tq-race .h{font:700 14px Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tq-race .s{color:var(--ink2);font:500 12px Inter,sans-serif;margin-top:2px}
.tq-race.me .h{color:#FFC9A3}
.tq-who{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.tq-who span{display:flex;align-items:center;gap:6px;background:rgba(74,222,155,.1);border:1px solid rgba(74,222,155,.35);border-radius:999px;padding:5px 11px 5px 5px;font:700 13px Inter,sans-serif}
.tq-who span em{font-style:normal;color:var(--ink2);font-weight:500}
`;
    document.head.appendChild(s);
  }
  const palm = side => `<svg class="tq-palm ${side}" viewBox="0 0 46 92" aria-hidden="true"><path d="M24 92 C23 70 22 50 26 30" stroke="#1A0F2E" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M26 30 C16 22 6 24 0 32 C8 26 18 26 26 31Z M26 30 C30 18 40 14 46 18 C38 18 31 22 26 31Z M26 30 C20 14 10 8 3 10 C12 12 20 20 26 31Z M26 30 C36 26 44 30 46 38 C40 32 33 30 26 31Z M26 30 C28 20 26 8 20 2 C26 10 28 20 26 31Z" fill="#1A0F2E"/></svg>`;
  const stars = () => [[12, 18], [30, 40], [62, 14], [78, 32], [88, 12], [46, 26], [20, 52], [70, 50]].map(([x, y], i) => `<i class="tq-star" style="left:${x}%;top:${y}%;animation-delay:${i * 0.4}s"></i>`).join('');
  const sky = (chip) => `<div class="tq-sky">${stars()}<i class="tq-sun"></i>${palm('l')}${palm('r')}<i class="tq-sea"></i><div class="tq-top"><div class="tq-title">Road to<br>Tulum</div><div class="tq-chip">${esc(chip)}</div></div></div>`;

  const curM = () => monthKey(0);
  const mState = m => m < curM() ? 'final' : m === curM() ? 'live' : 'soon';
  const phase = () => Date.now() < START ? 'before' : Date.now() < CLOSE ? 'on' : 'over';
  const pace = v => Math.round(v / Math.max(1, dayOfMonth()) * daysIn(curM()));
  const left = () => Math.max(1, daysIn(curM()) - dayOfMonth() + 1);
  const perDay = (goal, cur) => fmt(Math.ceil(Math.max(0, goal - cur) / left()));

  async function data() {
    const [{ data: sm }, { data: ts }, ppl, mine] = await Promise.all([
      sb.from('stats_month').select('handle,month,diamonds').in('month', ['2026-12', ...MONTHS]).limit(8000),
      sb.from('tournaments').select('*').ilike('name', 'Road to Tulum%').order('starts_on'),
      people(),
      S.me ? sb.from('tournament_entries').select('tournament_id').eq('user_id', S.me.id) : Promise.resolve({ data: [] })]);
    const by = {};
    for (const r of sm || []) { const h = String(r.handle || '').toLowerCase(); (by[h] = by[h] || {})[r.month] = r.diamonds || 0; }
    const tour = {};
    for (const t of ts || []) { const m = String(t.starts_on).slice(0, 7); if (!tour[m]) tour[m] = t; }
    const champ = t => t && t.champion_id && ppl[t.champion_id] ? String(ppl[t.champion_id].tiktok_handle).toLowerCase() : null;
    const diaUpTo = (d, upTo) => { const ms = MONTHS.filter(x => x <= upTo), v = ms.map(m => d[m] || 0); if (v.some(x => x >= M5)) return '5M in one month'; if (v.filter(x => x >= M3).length >= 2) return '3M in two months'; if (ms.length === 3 && v.every(x => x >= M2)) return '2M in all three months'; return null; };
    /* monthly spot: the highest creator on that month's board who hasn't already qualified another way */
    const leaders = {}, lbWin = {};
    for (const m of MONTHS) {
      const rows = Object.entries(by).map(([h, d]) => [h, d[m] || 0]).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
      const taken = new Set(Object.entries(lbWin).filter(([mm]) => mm < m).map(([, h]) => h));
      for (const tm of TMONTHS) if (tm <= m) { const h = champ(tour[tm]); if (h) taken.add(h); }
      for (const [h, d] of Object.entries(by)) if (diaUpTo(d, m)) taken.add(h);
      const i = rows.findIndex(r => !taken.has(r[0])), pick = i >= 0 ? rows[i] : null;
      leaders[m] = { state: mState(m), rows, taken, h: pick ? pick[0] : null, d: pick ? pick[1] : 0, rank: i + 1 };
      if (leaders[m].state === 'final' && pick) lbWin[m] = pick[0];
    }
    const q = {};
    const add = (h, why) => { if (!h) return; (q[h] = q[h] || []).push(why); };
    for (const m of MONTHS) if (lbWin[m]) add(lbWin[m], MNAME[m] + ' leaderboard spot');
    for (const m of TMONTHS) { const h = champ(tour[m]); if (h) add(h, 'Won the ' + MNAME[m] + ' tournament'); }
    for (const [h, d] of Object.entries(by)) { const w = diaUpTo(d, MONTHS[2]); if (w) add(h, w); }
    const joined = new Set((mine.data || []).map(x => x.tournament_id));
    const next = (ts || []).find(t => t.status === 'open' && !t.champion_id && (!t.signup_closes || new Date(t.signup_closes) > new Date()));
    return { by, leaders, tour, champ, q, next, joined, ppl };
  }

  /* how close each creator is: the best of the three diamond goals, as 0..1 */
  function progress(d) {
    const v = MONTHS.map(m => d[m] || 0), s = v.slice().sort((a, b) => b - a);
    return Math.min(1, Math.max(s[0] / M5, (Math.min(1, s[0] / M3) + Math.min(1, s[1] / M3)) / 2, v.reduce((a, x) => a + Math.min(1, x / M2), 0) / 3));
  }
  const pk = v => v >= M5 ? 'instant-spot pace (5M)' : v >= M3 ? '3M pace' : v >= M2 ? '2M pace' : '';

  function meter(cur, pc) {
    const w = x => Math.min(100, x / M5 * 100);
    return `<div class="tq-meter"><div class="tr"><i class="pc" style="width:${w(pc)}%"></i><i class="fl" style="width:${w(cur)}%"></i>${[[M2, '2M'], [M3, '3M'], [M5, '5M']].map(([x, l]) => `<span class="tk" style="left:calc(${w(x)}% - 1px)"><b>${l}</b></span>`).join('')}</div></div>`;
  }

  /* what the viewer sees about themselves: diamonds so far, pace, and what's left */
  function meBlock(D, h) {
    const d = D.by[h] || {}, done = D.q[h], ph = phase();
    if (done) return `<div class="tq-in">${I.check}<div>You're going to Tulum<div style="font:600 12px Inter;color:#B7F5D7;margin-top:2px">${esc(done.join(' · '))}</div></div></div>`;
    if (ph === 'before') {
      const dec = d['2026-12'] || 0, pc = pace(dec), tag = pk(pc);
      return `<div class="tq-me"><div class="k">Your December so far</div><div class="n">${fmt(dec)}</div><div class="p">On pace for ${short(pc)} this month</div>${meter(dec, pc)}
        <div class="v">${tag ? `That's a ${tag}. Do that from January to March and you're going to Tulum.` : `To qualify from January to March: 5M in one month, 3M in two months, or 2M every month.`}</div></div>`;
    }
    if (ph === 'on') {
      const m = curM(), cur = d[m] || 0, pc = pace(cur);
      return `<div class="tq-me"><div class="k">Your ${MNAME[m]} so far</div><div class="n">${fmt(cur)}</div><div class="p">On pace for ${short(pc)}${pk(pc) ? ' · ' + pk(pc) : ''}</div>${meter(cur, pc)}
        <div class="v">${pc >= M5 ? 'Keep this pace and you hit 5M this month. That\'s an instant spot.' : `${perDay(M5, cur)} a day from here gets you to 5M this month.`}</div></div>`;
    }
    return '';
  }

  function paths(D, h) {
    const d = D.by[h] || {}, m = curM(), k = MONTHS.indexOf(m);
    if (k < 0) return '';
    const cur = d[m] || 0, pc = pace(cur), finals = MONTHS.slice(0, k).map(x => d[x] || 0);
    const have3 = finals.filter(x => x >= M3).length, can3 = have3 + (3 - k) >= 2, miss2 = finals.some(x => x < M2);
    const row = (t, st, sub, p) => `<div class="tq-path"><div class="row1"><span class="t">${t}</span><span class="tq-pill ${st}">${st === 'ok' ? 'On pace' : st === 'no' ? 'Out of reach' : 'Not yet'}</span></div><div class="tq-bar ${st === 'ok' ? 'ok' : ''}"><i style="width:${Math.round(Math.min(1, p) * 100)}%"></i></div><div class="s">${sub}</div></div>`;
    const L = D.leaders[m], i = L.rows.findIndex(r => r[0] === h), rank = i >= 0 ? i + 1 : null;
    const inLine = i >= 0 && !L.taken.has(h) ? L.rows.slice(0, i + 1).filter(r => !L.taken.has(r[0])).length : null;
    const gap = inLine > 1 && L.h ? L.d - cur + 1 : 0;
    return `<div class="card"><h3>Your road to Tulum</h3><div class="lbl">Hit any one of these and you're in</div>
      ${row('5M in one month', pc >= M5 ? 'ok' : '', pc >= M5 ? 'On pace for ' + short(pc) + ' in ' + MNAME[m] : perDay(M5, cur) + ' a day to hit 5M in ' + MNAME[m], cur / M5)}
      ${row('3M in two of the three months', !can3 ? 'no' : have3 + (pc >= M3 ? 1 : 0) >= 2 ? 'ok' : '', !can3 ? 'Not enough months left' : `${have3} of 2 done · ${pc >= M3 ? 'on pace for 3M in ' + MNAME[m] : perDay(M3, cur) + ' a day for 3M in ' + MNAME[m]}`, (have3 + Math.min(1, cur / M3)) / 2)}
      ${row('2M in all three months', miss2 ? 'no' : pc >= M2 ? 'ok' : '', miss2 ? 'A month already came in under 2M' : `${finals.length} of 3 done · ${pc >= M2 ? 'on pace for 2M in ' + MNAME[m] : perDay(M2, cur) + ' a day for 2M in ' + MNAME[m]}`, (finals.length + Math.min(1, cur / M2)) / 3)}
      ${row(MNAME[m] + ' leaderboard spot', inLine === 1 ? 'ok' : '', rank ? `You're #${rank} on the board${inLine === 1 ? ', first in line for the spot' : inLine ? ` · #${inLine} in line, ${fmt(gap)} behind @${esc(L.h)}` : ''}` : 'Go LIVE to get on the board', inLine === 1 ? 1 : rank ? Math.min(1, cur / Math.max(1, L.d)) : 0)}
    </div>`;
  }

  function nextRow(D) {
    const t = D.next; if (!t) return '';
    const inn = D.joined.has(t.id), creator = S.me && S.me.role === 'creator';
    const when = t.signup_closes ? ET(t.signup_closes, { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + ET(t.signup_closes, { hour: 'numeric', minute: '2-digit' }).replace(':00', '') + ' ET' : '';
    return `<div class="tq-next" data-tt="${t.id}"><div><div class="t">Next qualifier: ${esc(String(t.name).split(':').slice(1).join(':').trim() || t.name)}</div><div class="s">${esc(when)} · win it and you're in</div></div>${creator ? (inn ? `<span class="ok">${I.check} Signed up</span>` : `<button type="button" data-join="${t.id}">Sign up</button>`) : '<button type="button" data-open="' + t.id + '">Open</button>'}</div>`;
  }

  function countBlock() {
    const ph = phase();
    if (ph === 'over') return '<div class="tq-cap">Qualifying is over</div>';
    return `<div class="tq-cap">${ph === 'before' ? 'Diamond goals and leaderboard spots start in' : 'Qualifying ends in'}</div><div class="tq-count">${countHtml(ph === 'before' ? START : CLOSE)}</div>`;
  }

  function wire(root, again) {
    root.querySelectorAll('[data-join]').forEach(b => b.onclick = async e => {
      e.stopPropagation(); b.disabled = true; b.textContent = 'Signing up…';
      const { error } = await sb.rpc('join_tournament', { p_id: +b.dataset.join });
      if (error) { b.disabled = false; b.textContent = 'Sign up'; return err(error); }
      try { confetti(90); } catch (x) {}
      toast("You're signed up. Good luck!"); again && again();
    });
    root.querySelectorAll('[data-open]').forEach(b => b.onclick = e => { e.stopPropagation(); go('tournaments/' + b.dataset.open); });
    root.querySelectorAll('[data-tt]').forEach(b => b.onclick = e => { if (!e.target.closest('button')) go('tournaments/' + b.dataset.tt); });
    clearInterval(timer);
    timer = setInterval(() => { const c = document.querySelector('.tq-count'); if (!c) return clearInterval(timer); c.innerHTML = countHtml(phase() === 'before' ? START : CLOSE); }, 30000);
  }

  /* ---------- the page ---------- */
  P.tulum = async (arg) => {
    css(); setTitle && setTitle('Road to Tulum');
    const r = S.route;
    const D = await data();
    if (S.route !== r) return;
    const me = String(S.preview || (S.me && S.me.tiktok_handle) || '').toLowerCase();
    const creator = S.me && (S.me.role === 'creator' || S.preview);
    const staff = isStaff() && !S.preview;
    const going = Object.entries(D.q);
    const ph = phase(), live = MONTHS.includes(curM()) ? curM() : null;
    /* the race: who's closest */
    let race = Object.entries(D.by).map(([h, d]) => ({ h, p: progress(d), cur: live ? d[live] || 0 : d['2026-12'] || 0, q: D.q[h] }));
    race = race.map(x => ({ ...x, pc: pace(x.cur) })).filter(x => ph === 'before' ? x.cur > 0 : x.p > 0 || x.cur > 0);
    race.sort((a, b) => ph === 'before' ? b.pc - a.pc : (!!b.q - !!a.q) || b.p - a.p || b.pc - a.pc);
    const showAll = arg === 'all' && staff, shown = showAll ? race : race.slice(0, 10);
    const raceRow = (x, i) => `<div class="tq-race ${x.h === me ? 'me' : ''}"><div class="rk">${i + 1}</div><div class="w"><div class="h">@${esc(x.h)}</div><div class="s">${ph === 'before' ? `December ${short(x.cur)} · on pace for ${short(x.pc)}${pk(x.pc) ? ' · ' + pk(x.pc) : ''}` : x.q ? esc(x.q[0]) : `${MNAME[live] || ''} ${short(x.cur)} · pace ${short(x.pc)}`}</div>${ph === 'before' ? '' : `<div class="tq-bar ${x.q ? 'ok' : ''}"><i style="width:${x.q ? 100 : Math.round(x.p * 100)}%"></i></div>`}</div>${x.q ? `<span class="tq-pill ok">${I.check} Going</span>` : ph === 'before' ? '' : `<span class="tq-pill live">${Math.round(x.p * 100)}%</span>`}</div>`;

    const lbRow = m => { const L = D.leaders[m]; const pill = L.state === 'final' ? (L.h ? `<span class="tq-pill ok">${I.check} @${esc(L.h)}</span>` : '<span class="tq-pill">No winner</span>') : L.state === 'live' ? `<span class="tq-pill live">${L.h ? '@' + esc(L.h) + ' in line' : 'Open'}</span>` : '<span class="tq-pill">Starts ' + MNAME[m].slice(0, 3) + ' 1</span>';
      return `<div class="tq-row"><div><div class="t">${MNAME[m]}</div><div class="s">${L.state === 'final' ? (L.rank > 1 ? 'Final · #' + L.rank + ' on the board, everyone above already qualified' : 'Final') : L.state === 'live' ? (L.h ? short(L.d) + ' diamonds so far' + (L.rank > 1 ? ' · #' + L.rank + ' on the board' : '') : 'Nobody in line yet') : 'Top creator not yet qualified gets it'}</div></div>${pill}</div>`; };
    const tRow = m => { const t = D.tour[m], h = D.champ(t), none = !!(t && !h && t.status === 'closed');
      const sub = none ? 'Another agency won' : t ? (h ? 'Winner' : (t.signup_closes ? ET(t.signup_closes, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).replace(':00', '') + ' ET' : esc(t.name))) : 'Date coming soon';
      const pill = h ? `<span class="tq-pill ok">${I.check} @${esc(h)}</span>` : none ? '<span class="tq-pill">No spot</span>' : t ? `<button class="btn xs" data-open="${t.id}" type="button">${t.status === 'open' ? 'Sign up' : 'Open'}</button>` : '<span class="tq-pill">Soon</span>';
      const set = isAdmin() && t && !h && !none ? `<button class="btn xs" data-win="${t.id}" type="button" style="margin-left:6px">Set winner</button>` : '';
      return `<div class="tq-row"><div><div class="t">${MNAME[m]} tournament</div><div class="s">${sub}</div></div><div class="row" style="gap:0">${pill}${set}</div></div>`; };

    $('view').innerHTML = `<div class="fade">
      <div class="tq-big page">${sky('April 2027')}
        <div class="tq-body"><div class="tq-h">Win a free trip to Tulum, Mexico 🇲🇽</div>
          <div class="tq-sub">Free stay, worth thousands · The biggest thing we've ever done</div>
          ${countBlock()}
          <div class="tq-stats"><span>${going.length} going so far</span><span>7 guaranteed spots</span><span>Diamond goals: no limit</span></div>
          ${creator && me ? meBlock(D, me) : ''}
          ${nextRow(D)}
        </div></div>
      <div class="tq-ways"><div><i>🏆</i><b>4</b><span>Win a monthly tournament</span></div><div><i>👑</i><b>3</b><span>Top the monthly leaderboard</span></div><div><i>💎</i><b>∞</b><span>Hit a diamond goal</span></div></div>
      ${creator && me && !D.q[me] ? paths(D, me) : ''}
      ${going.length ? `<div class="card"><h3>Going to Tulum · ${going.length}</h3><div class="tq-who">${going.map(([h, w]) => `<span>${Vz.avatar ? Vz.avatar(h, 26) : ''}@${esc(h)} <em>· ${esc(w[0])}</em></span>`).join('')}</div></div>` : ''}
      <div class="card"><div class="chead"><div><h3>${ph === 'before' ? 'Who\'s in Tulum shape' : 'Race to Tulum'}</h3><div class="lbl">${ph === 'before' ? 'Top paces right now. Do this from January to March and you\'re going.' : 'Closest to a diamond goal right now'}</div></div>${ico('fire', 'o')}</div>
        ${shown.map(raceRow).join('') || '<p class="lbl">Nobody yet. Go LIVE.</p>'}
        ${staff && !showAll && race.length > 10 ? '<button class="btn block mt" id="tqAll" type="button">See everyone</button>' : ''}</div>
      <div class="card"><div class="chead"><div><h3>Win a tournament</h3><div class="lbl">One Road to Tulum tournament a month. Win it and you're in. If another agency wins, nobody gets that spot.</div></div>${ico('cup', 'g')}</div>${TMONTHS.map(tRow).join('')}</div>
      <div class="card"><div class="chead"><div><h3>Top the monthly leaderboard</h3><div class="lbl">January, February and March. If #1 already qualified, the spot goes to the next creator on the board.</div></div>${ico('crown', 'g')}</div>${MONTHS.map(lbRow).join('')}</div>
      <div class="card"><div class="chead"><div><h3>Hit a diamond goal</h3><div class="lbl">January to March. Anyone who hits one is going, no limit.</div></div>${ico('star', 'b')}</div>
        <div class="tq-row"><div><div class="t">5M in one month</div><div class="s">Instant. Any of the three months.</div></div><span class="tq-pill">5M</span></div>
        <div class="tq-row"><div><div class="t">3M in two of the three months</div><div class="s">Any two months.</div></div><span class="tq-pill">3M × 2</span></div>
        <div class="tq-row"><div><div class="t">2M in all three months</div><div class="s">January, February and March.</div></div><span class="tq-pill">2M × 3</span></div></div>
    </div>`;
    const v = $('view');
    wire(v, () => P.tulum(arg));
    v.querySelectorAll('[data-win]').forEach(b => b.onclick = () => setWinner(+b.dataset.win));
    const all = $('tqAll'); if (all) all.onclick = () => P.tulum('all');
  };

  async function setWinner(id) {
    const [{ data: t }, { data: board }] = await Promise.all([sb.from('tournaments').select('id,name').eq('id', id).maybeSingle(), sb.rpc('tournament_board', { p_id: id })]);
    const list = (board || []).map(r => r.handle).filter(Boolean);
    sheet(`<h3>Who won ${esc(t ? t.name : 'this tournament')}?</h3><p class="lbl mt">Pick the Vizzion creator who won. They qualify for Tulum, and the tournament closes. If someone from another agency won, nobody gets this spot.</p>
      ${list.length ? `<label class="fld mt"><span>Signed up</span><select id="twS"><option value="">Pick someone</option>${list.map(h => `<option>${esc(h)}</option>`).join('')}</select></label>` : ''}
      <label class="fld mt"><span>Or type their TikTok username</span><input id="twH" placeholder="@username" autocapitalize="off" autocorrect="off"></label>
      <div class="err" id="twE"></div><button class="btn gold block" id="twGo" type="button">${I.trophy} Set winner</button><button class="btn block mt" id="twNo" type="button">Another agency won (no spot)</button>`, (el, close) => {
      el.querySelector('#twNo').onclick = async () => { const { error } = await sb.from('tournaments').update({ champion_id: null, status: 'closed' }).eq('id', id); if (error) return err(error); close(); toast('Closed. Nobody gets this spot'); ui.tulum && ui.tulum.reset && ui.tulum.reset(); P.tulum(); };
      el.querySelector('#twGo').onclick = async () => {
        const h = (el.querySelector('#twH').value || (el.querySelector('#twS') || {}).value || '').trim().replace(/^@+/, '').toLowerCase();
        if (!h) return el.querySelector('#twE').textContent = 'Pick or type a username.';
        const ppl = await people(true), p = Object.values(ppl).find(x => String(x.tiktok_handle).toLowerCase() === h && x.role !== 'supporter');
        if (!p) return el.querySelector('#twE').textContent = "@" + h + " isn't in the Vizzion app yet. They need an account to be the winner.";
        const { error } = await sb.from('tournaments').update({ champion_id: p.id, status: 'closed' }).eq('id', id);
        if (error) return err(error);
        close(); toast('@' + h + ' won and is going to Tulum'); ui.tulum && ui.tulum.reset && ui.tulum.reset(); P.tulum();
      };
    });
  }

  /* ---------- the big banner at the top of Home ---------- */
  async function homeHero() {
    if (!S.me || isSupporter() || phase() === 'over' || $('tqHome')) return;
    const r = S.route; css();
    const D = await data();
    if (S.route !== r || $('tqHome')) return;
    const old = $('tlHome'); if (old) old.remove(); /* the tournament sign-up lives inside this banner now */
    const me = String(S.preview || S.me.tiktok_handle || '').toLowerCase();
    const creator = S.me.role === 'creator' || S.preview;
    const going = Object.keys(D.q).length;
    const html = `<div class="tq-big" id="tqHome">${sky('April 2027')}
      <div class="tq-body"><div class="tq-h">Win a free trip to Tulum 🇲🇽</div>
        <div class="tq-sub">${going} going so far · 7 guaranteed spots + diamond goals</div>
        ${countBlock()}
        ${creator ? meBlock(D, me) : ''}
        ${nextRow(D)}
        <button class="tq-go" type="button" id="tqHowGo">${I.trophy} See how to qualify</button>
      </div></div>`;
    const v = document.querySelector('#view .fade') || $('view');
    const first = [...v.children].find(c => !c.classList.contains('row')); /* right under the greeting */
    first ? first.insertAdjacentHTML('beforebegin', html) : v.insertAdjacentHTML('afterbegin', html);
    const el = $('tqHome');
    wire(el, () => { el.remove(); homeHero(); });
    $('tqHowGo').onclick = e => { e.stopPropagation(); go('tulum'); };
  }

  const _home = P.home;
  if (_home) P.home = async (...a) => { await _home(...a); try { await homeHero(); } catch (e) {} };
  const _tour = P.tournaments;
  if (_tour) P.tournaments = async (...a) => { await _tour(...a); try { const pg = $('tlPage'); if (pg && !$('tqGo')) { css(); pg.querySelector('.tl-body').insertAdjacentHTML('beforeend', '<button class="tq-ghost" id="tqGo" type="button">All the ways to qualify for Tulum ›</button>'); $('tqGo').onclick = e => { e.stopPropagation(); go('tulum'); }; } } catch (e) {} };
  ui.tulumq = { data };
})();

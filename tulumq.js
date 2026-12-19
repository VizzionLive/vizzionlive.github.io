(function () {
  /* Vizzion: Road to Tulum qualifier tracker (trip April 2027, qualifying Dec 2026 to Mar 2027)
     Ways in: #1 on the monthly diamond leaderboard in Jan, Feb or Mar; win a Road to Tulum tournament (Dec, Jan, Feb, Mar);
     5M diamonds in any one month; 3M in two of the three months; or 2M in all three months. */
  const { sb, $, esc, I, S, go, toast, err, fmt, short, sheet, ico, isAdmin, isSupporter, setTitle, people, monthKey } = Vz;
  const P = Vz.pages; const ui = Vz.ui = Vz.ui || {};
  const MONTHS = ['2027-01', '2027-02', '2027-03'];
  const TMONTHS = ['2026-12', '2027-01', '2027-02', '2027-03'];
  const MNAME = { '2026-12': 'December', '2027-01': 'January', '2027-02': 'February', '2027-03': 'March' };
  const CLOSE = Date.parse('2027-04-01T04:00:00Z'); /* qualifying ends with March (11 PM ET Mar 31) */
  const M5 = 5e6, M3 = 3e6, M2 = 2e6;

  function css() {
    if ($('tqCss')) return;
    const s = document.createElement('style'); s.id = 'tqCss';
    s.textContent = `
.tq-hero{position:relative;overflow:hidden;border-radius:24px;margin:0 0 14px;padding:20px 18px 18px;color:#fff;background:linear-gradient(165deg,#24145A 0%,#6A2A73 45%,#E4583F 85%,#FFAE57 130%);border:1px solid rgba(255,138,61,.4)}
.tq-hero:after{content:"";position:absolute;right:-40px;bottom:-60px;width:170px;height:170px;border-radius:50%;background:radial-gradient(circle,#FFF0C2 0%,#FFC062 50%,rgba(255,138,61,0) 72%);opacity:.75}
.tq-k{position:relative;font:700 30px/0.95 'Space Grotesk',Inter,sans-serif;text-transform:uppercase;letter-spacing:-.5px}
.tq-s{position:relative;margin-top:8px;color:#FFE0C8;font:600 14px Inter,sans-serif}
.tq-stats{position:relative;display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.tq-stats span{background:rgba(20,10,40,.45);border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:6px 11px;font:700 12px Inter,sans-serif}
.tq-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 0;border-top:1px solid rgba(255,255,255,.07)}
.tq-row:first-of-type{border-top:0}
.tq-row .t{font:700 15px Inter,sans-serif}.tq-row .s{color:var(--ink2);font:500 13px Inter,sans-serif;margin-top:2px}
.tq-pill{flex:none;border-radius:999px;padding:5px 10px;font:700 12px Inter,sans-serif;background:rgba(255,255,255,.07);color:var(--ink2)}
.tq-pill.ok{background:rgba(74,222,155,.14);color:#7FF0BD;border:1px solid rgba(74,222,155,.35)}
.tq-pill.live{background:rgba(255,138,61,.14);color:#FFC9A3;border:1px solid rgba(255,138,61,.4)}
.tq-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:7px}
.tq-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#FF8A3D,#FF5E62)}
.tq-bar.ok i{background:linear-gradient(90deg,#34D399,#10B981)}
.tq-months{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.tq-months div{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:10px;text-align:center}
.tq-months b{display:block;font:700 17px 'Space Grotesk',Inter,sans-serif;margin-top:3px}
.tq-months small{color:var(--ink2);font:600 11px Inter,sans-serif;text-transform:uppercase;letter-spacing:.5px}
.tq-who{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.tq-who span{background:rgba(74,222,155,.1);border:1px solid rgba(74,222,155,.3);border-radius:999px;padding:6px 10px;font:600 13px Inter,sans-serif}
.tq-who span em{font-style:normal;color:var(--ink2);font-weight:500}
.tq-home{cursor:pointer}
.tq-link{display:block;width:100%;margin-top:10px;background:none;border:0;color:#FFC9A3;font:700 13px Inter,sans-serif;text-align:center;cursor:pointer}
`;
    document.head.appendChild(s);
  }

  const curM = () => monthKey(0);
  const mState = m => m < curM() ? 'final' : m === curM() ? 'live' : 'soon';

  async function data() {
    const [{ data: sm }, { data: ts }, ppl] = await Promise.all([
      sb.from('stats_month').select('handle,month,diamonds').in('month', MONTHS).limit(5000),
      sb.from('tournaments').select('*').ilike('name', 'Road to Tulum%').order('starts_on'),
      people()]);
    const by = {};
    for (const r of sm || []) { const h = String(r.handle || '').toLowerCase(); (by[h] = by[h] || {})[r.month] = r.diamonds || 0; }
    const tour = {};
    for (const t of ts || []) { const m = String(t.starts_on).slice(0, 7); if (!tour[m]) tour[m] = t; }
    const champ = t => t && t.champion_id && ppl[t.champion_id] ? String(ppl[t.champion_id].tiktok_handle).toLowerCase() : null;
    const diaUpTo = (d, upTo) => { const ms = MONTHS.filter(x => x <= upTo), v = ms.map(m => d[m] || 0); if (v.some(x => x >= M5)) return '5M in one month'; if (v.filter(x => x >= M3).length >= 2) return '3M in two months'; if (ms.length === 3 && v.every(x => x >= M2)) return '2M in all three months'; return null; };
    const diaWay = d => diaUpTo(d, MONTHS[2]);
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
    for (const [h, d] of Object.entries(by)) { const w = diaWay(d); if (w) add(h, w); }
    return { by, leaders, tour, champ, q, diaWay };
  }

  const bar = (v, goal) => `<div class="tq-bar ${v >= goal ? 'ok' : ''}"><i style="width:${Math.min(100, Math.round(v / goal * 100))}%"></i></div>`;

  function myCard(D, h) {
    const d = D.by[h] || {}, v = MONTHS.map(m => d[m] || 0), done = D.q[h];
    const best = Math.max(...v), n3 = v.filter(x => x >= M3).length, n2 = v.filter(x => x >= M2).length;
    const lead = MONTHS.find(m => D.leaders[m].state === 'live');
    let rank = null, inLine = null;
    if (lead) { const L = D.leaders[lead], i = L.rows.findIndex(r => r[0] === h); rank = i >= 0 ? i + 1 : null; inLine = i >= 0 && !L.taken.has(h) ? L.rows.slice(0, i + 1).filter(r => !L.taken.has(r[0])).length : null; }
    return `<div class="card"><div class="chead"><div><h3>Your road</h3><div class="lbl">${done ? "You're going to Tulum: " + esc(done.join(', ')) : 'Hit any one of these to qualify'}</div></div>${done ? `<span class="tq-pill ok">${I.check} Qualified</span>` : ico('target', 'o')}</div>
      <div class="tq-months">${MONTHS.map((m, i) => `<div><small>${MNAME[m].slice(0, 3)}</small><b>${D.leaders[m].state === 'soon' ? '–' : short(v[i])}</b></div>`).join('')}</div>
      <div class="tq-row" style="display:block"><div class="row between"><span class="t" style="font-size:14px">5M in one month</span><span class="lbl">${short(best)} / 5M</span></div>${bar(best, M5)}</div>
      <div class="tq-row" style="display:block"><div class="row between"><span class="t" style="font-size:14px">3M in two of the three months</span><span class="lbl">${n3} of 2 months</span></div>${bar(n3, 2)}</div>
      <div class="tq-row" style="display:block"><div class="row between"><span class="t" style="font-size:14px">2M in all three months</span><span class="lbl">${n2} of 3 months</span></div>${bar(n2, 3)}</div>
      ${lead && !done ? `<div class="tq-row"><div><div class="t" style="font-size:14px">${MNAME[lead]} leaderboard spot</div><div class="s">${rank ? "You're #" + rank + ' on the board' + (inLine === 1 ? ', first in line for the spot' : inLine ? ' · #' + inLine + ' in line for the spot' : '') : 'Go LIVE to get on the board'}</div></div><span class="tq-pill ${inLine === 1 ? 'ok' : ''}">${rank ? '#' + rank : '–'}</span></div>` : ''}
    </div>`;
  }

  P.tulum = async () => {
    css(); setTitle && setTitle('Road to Tulum');
    const r = S.route;
    const D = await data();
    if (S.route !== r) return;
    const me = String(S.preview || (S.me && S.me.tiktok_handle) || '').toLowerCase();
    const creator = S.me && (S.me.role === 'creator' || S.preview);
    const qList = Object.entries(D.q);
    const closed = Date.now() >= CLOSE;
    const lbRow = m => { const L = D.leaders[m]; const pill = L.state === 'final' ? (L.h ? `<span class="tq-pill ok">${I.check} @${esc(L.h)}</span>` : '<span class="tq-pill">No winner</span>') : L.state === 'live' ? `<span class="tq-pill live">${L.h ? '@' + esc(L.h) + ' in line' : 'Open'}</span>` : '<span class="tq-pill">Starts ' + MNAME[m].slice(0, 3) + ' 1</span>';
      return `<div class="tq-row"><div><div class="t">${MNAME[m]}</div><div class="s">${L.state === 'final' ? (L.rank > 1 ? 'Final · #' + L.rank + ' on the board, everyone above already qualified' : 'Final') : L.state === 'live' ? (L.h ? short(L.d) + ' diamonds so far' + (L.rank > 1 ? ' · #' + L.rank + ' on the board' : '') : 'Nobody in line yet') : 'Top creator not yet qualified gets it'}</div></div>${pill}</div>`; };
    const tRow = m => { const t = D.tour[m], h = D.champ(t), none = !!(t && !h && t.status === 'closed');
      const sub = none ? 'Another agency won' : t ? (h ? 'Winner' : (t.signup_closes ? new Date(t.signup_closes).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).replace(':00', '') + ' ET' : esc(t.name))) : 'Date coming soon';
      const pill = h ? `<span class="tq-pill ok">${I.check} @${esc(h)}</span>` : none ? '<span class="tq-pill">No spot</span>' : t ? `<button class="btn xs" data-t="${t.id}" type="button">${t.status === 'open' ? 'Sign up' : 'Open'}</button>` : '<span class="tq-pill">Soon</span>';
      const set = isAdmin() && t && !h && !none ? `<button class="btn xs" data-win="${t.id}" type="button" style="margin-left:6px">Set winner</button>` : '';
      return `<div class="tq-row"><div><div class="t">${MNAME[m]} tournament</div><div class="s">${sub}</div></div><div class="row" style="gap:0">${pill}${set}</div></div>`; };
    const close = Object.entries(D.by).map(([h, d]) => { const v = MONTHS.map(m => d[m] || 0); const p = Math.max(Math.max(...v) / M5, v.filter(x => x >= M3).length / 2 + Math.max(0, ...v.filter(x => x < M3)) / M3 / 2, v.reduce((a, x) => a + Math.min(1, x / M2), 0) / 3); return [h, p, Math.max(...v)]; }).filter(x => !D.q[x[0]] && x[2] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
    $('view').innerHTML = `<div class="fade">
      <div class="tq-hero"><div class="tq-k">Road to Tulum</div><div class="tq-s">Trip in April 2027 · ${closed ? 'Qualifying is over' : 'Qualify by March 31'}</div>
        <div class="tq-stats"><span>${qList.length} qualified</span><span>3 leaderboard spots</span><span>4 tournament spots</span><span>Diamond goals: no limit</span></div></div>
      ${creator && me ? myCard(D, me) : ''}
      ${qList.length ? `<div class="card"><h3>Going to Tulum · ${qList.length}</h3><div class="tq-who">${qList.map(([h, w]) => `<span>@${esc(h)} <em>· ${esc(w[0])}</em></span>`).join('')}</div></div>` : ''}
      <div class="card"><div class="chead"><div><h3>Win a tournament</h3><div class="lbl">One Road to Tulum tournament a month. Win it and you're in. If another agency wins, nobody gets that spot.</div></div>${ico('cup', 'g')}</div>${TMONTHS.map(tRow).join('')}</div>
      <div class="card"><div class="chead"><div><h3>Finish #1 for the month</h3><div class="lbl">Top the monthly diamond leaderboard in January, February or March. If #1 already qualified, the spot goes to the next creator on the board.</div></div>${ico('crown', 'g')}</div>${MONTHS.map(lbRow).join('')}</div>
      <div class="card"><div class="chead"><div><h3>Hit a diamond goal</h3><div class="lbl">January to March. Anyone who hits one is in, no limit.</div></div>${ico('star', 'b')}</div>
        <div class="tq-row"><div><div class="t">5M in one month</div><div class="s">Instant. Any of the three months.</div></div><span class="tq-pill">5M</span></div>
        <div class="tq-row"><div><div class="t">3M in two of the three months</div><div class="s">Any two months.</div></div><span class="tq-pill">3M × 2</span></div>
        <div class="tq-row"><div><div class="t">2M in all three months</div><div class="s">January, February and March.</div></div><span class="tq-pill">2M × 3</span></div>
        ${close.length && MONTHS.some(m => mState(m) !== 'soon') ? `<div class="lbl" style="margin-top:12px">Closest right now</div><div class="tq-who">${close.map(([h, p]) => `<span style="background:rgba(255,138,61,.1);border-color:rgba(255,138,61,.3)">@${esc(h)} <em>· ${Math.round(p * 100)}%</em></span>`).join('')}</div>` : ''}
      </div>
    </div>`;
    const v = $('view');
    v.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go('tournaments/' + b.dataset.t));
    v.querySelectorAll('[data-win]').forEach(b => b.onclick = () => setWinner(+b.dataset.win));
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

  /* links into the tracker */
  const link = () => (css(), `<button class="tq-link" id="tqGo" type="button">All the ways to qualify for Tulum ›</button>`);
  const wireLink = () => { const b = $('tqGo'); if (b) b.onclick = e => { e.stopPropagation(); go('tulum'); }; };

  async function homeCard() {
    if (!S.me || isSupporter() || Date.now() >= CLOSE) return;
    const banner = $('tlHome');
    if (banner) { if (!$('tqGo')) { banner.querySelector('.tl-body').insertAdjacentHTML('beforeend', link()); wireLink(); } return; }
    if ($('tqHome')) return;
    const r = S.route; css();
    const D = await data();
    if (S.route !== r || $('tqHome') || $('tlHome')) return;
    const me = String(S.preview || S.me.tiktok_handle || '').toLowerCase(), done = D.q[me];
    const lead = MONTHS.find(m => D.leaders[m].state === 'live');
    const v = MONTHS.map(m => (D.by[me] || {})[m] || 0), best = Math.max(...v);
    const line = done ? "You're going to Tulum" : lead ? `${MNAME[lead]}: ${short(v[MONTHS.indexOf(lead)])} diamonds · 5M in one month qualifies you` : 'Qualifying runs January to March';
    const html = `<div class="card tq-home" id="tqHome"><div class="chead"><div><div class="cap" style="color:#FFB98C">Road to Tulum · April 2027</div><h3 style="margin-top:4px">${Object.keys(D.q).length} qualified so far</h3><div class="lbl">${esc(line)}</div></div>${done ? `<span class="tq-pill ok">${I.check} You're in</span>` : ico('target', 'o')}</div>${!done && lead ? bar(best, M5) : ''}</div>`;
    const vw = document.querySelector('#view .fade') || $('view');
    const first = [...vw.querySelectorAll(':scope > .card, :scope > .hero')].find(x => x.id !== 'tlHome');
    first ? first.insertAdjacentHTML('afterend', html) : vw.insertAdjacentHTML('beforeend', html);
    $('tqHome').onclick = () => go('tulum');
  }

  const _home = P.home;
  if (_home) P.home = async (...a) => { await _home(...a); try { await homeCard(); } catch (e) {} };
  const _tour = P.tournaments;
  if (_tour) P.tournaments = async (...a) => { await _tour(...a); try { const pg = $('tlPage'); if (pg && !$('tqGo')) { pg.querySelector('.tl-body').insertAdjacentHTML('beforeend', link()); wireLink(); } } catch (e) {} };
  ui.tulumq = { data };
})();

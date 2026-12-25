/* Vizzion · Christmas Day Challenge (Dec 25, 2026): most diamonds on the creator day of Dec 25 wins a Vault gift.
   The creator day runs 04:00 UTC to 04:00 UTC (11 PM ET Christmas Eve to 11 PM ET Christmas night), same as the Today leaderboard. */
(function () {
  const { sb, $, esc, short, fmt, I, S, avatar, go } = Vz;
  const P = Vz.pages;
  const DAY = '2026-12-25', START = Date.UTC(2026, 11, 25, 4), END = Date.UTC(2026, 11, 26, 4), HIDE = Date.UTC(2026, 11, 27, 4);
  const PRIZE = 'a Vault gift';
  const live = () => { const n = Date.now(); return n >= START && n < END; };
  const showing = () => { const n = Date.now(); return n >= START && n < HIDE; };
  const cd = () => { let s = Math.max(0, Math.floor((END - Date.now()) / 1000)); const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60; return h + 'h ' + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's'; };
  let tick = null;

  async function standings() {
    const { data } = await sb.from('stats_daily').select('handle,diamonds').eq('day', DAY).gt('diamonds', 0).order('diamonds', { ascending: false }).limit(500);
    return data || [];
  }

  function card(rows) {
    const meH = String(S.preview || (S.me && S.me.tiktok_handle) || '').toLowerCase();
    const myI = rows.findIndex(r => String(r.handle).toLowerCase() === meH);
    const top = rows.slice(0, 3);
    const medal = ['gold', 'silver', 'bronze'];
    const list = top.length ? top.map((r, i) => `<div class="xd-row${String(r.handle).toLowerCase() === meH ? ' me' : ''}"><span class="xd-rk ${medal[i]}">${i + 1}</span>${avatar(r.handle, 30)}<b>@${esc(r.handle)}</b><span class="xd-n">${I.dia || ''}${short(r.diamonds)}</span></div>`).join('') : '<div class="lbl" style="margin:8px 0 2px">Nobody on the board yet. Go LIVE and take #1.</div>';
    if (!live()) {
      const w = rows[0];
      return `<div class="card xd" id="xdCard"><div class="xd-top"><span class="xd-k">🎄 Christmas Day Challenge</span><span class="xd-cd">Final</span></div>
        <div class="xd-h">${w ? `@${esc(w.handle)} wins ${PRIZE}` : 'Christmas Day Challenge is over'}</div>
        ${w ? `<div class="lbl">Most diamonds on Christmas Day: ${fmt(w.diamonds)}. Congrats!</div>` : ''}
        <div class="xd-list">${list}</div></div>`;
    }
    let me = '';
    if (myI >= 0) {
      const r = rows[myI];
      me = myI === 0 ? `<div class="xd-me lead">You're #1 with ${fmt(r.diamonds)} diamonds. Hold it until 11 PM ET.</div>` : `<div class="xd-me">You're #${myI + 1} with ${fmt(r.diamonds)}. ${fmt(rows[0].diamonds - r.diamonds + 1)} more to take #1.</div>`;
    } else if (S.me && S.me.role === 'creator') me = '<div class="xd-me">You\u2019re not on the board yet today. Go LIVE to get in it.</div>';
    return `<div class="card xd" id="xdCard">
      <div class="xd-top"><span class="xd-k">🎄 Christmas Day Challenge</span><span class="xd-cd">Ends in <b id="xdCd">${cd()}</b></span></div>
      <div class="xd-h">Most diamonds today wins ${PRIZE}</div>
      <div class="lbl">Everything on today\u2019s leaderboard counts, from 11 PM ET Christmas Eve until 11 PM ET tonight.</div>
      <div class="xd-list">${list}</div>${me}
      <button class="btn primary block mt" id="xdGo" type="button">See today\u2019s leaderboard ${I.chev || ''}</button>
    </div>`;
  }

  function runTick() {
    clearInterval(tick);
    tick = setInterval(() => { const el = document.getElementById('xdCd'); if (!el) { clearInterval(tick); return; } if (!live()) { clearInterval(tick); el.textContent = '0h 00m 00s'; return; } el.textContent = cd(); }, 1000);
  }

  async function homeCard() {
    if (!showing() || !S.me || (Vz.isSupporter && Vz.isSupporter())) return;
    const r = S.route; const rows = await standings();
    if (S.route !== r || document.getElementById('xdCard')) return;
    const v = document.querySelector('#view .fade') || $('view'); if (!v) return;
    v.insertAdjacentHTML('afterbegin', card(rows));
    const b = document.getElementById('xdGo'); if (b) b.onclick = () => go('board');
    runTick();
  }

  function boardBanner() {
    if (!live() || document.getElementById('xdBan')) return;
    const v = document.querySelector('#view .fade'); if (!v) return;
    v.insertAdjacentHTML('afterbegin', `<div class="xd-ban" id="xdBan">🎄 <span><b>Christmas Day Challenge:</b> #1 in diamonds on the Today board at 11 PM ET wins ${PRIZE}.</span></div>`);
  }

  const _home = P.home;
  if (_home) P.home = async (...a) => { await _home(...a); try { await homeCard(); } catch (e) { console.error(e); } };
  const _board = P.board;
  if (_board) P.board = async (...a) => { await _board(...a); try { boardBanner(); } catch (e) { console.error(e); } };

  if (!document.getElementById('xdCss')) {
    const st = document.createElement('style'); st.id = 'xdCss';
    st.textContent = `
.xd{position:relative;overflow:hidden;border:1px solid rgba(255,120,130,.38);background:linear-gradient(135deg,rgba(220,38,60,.22),rgba(20,24,40,.9) 55%,rgba(34,160,90,.2))}
.xd::after{content:"";position:absolute;right:-30px;top:-30px;width:140px;height:140px;border-radius:50%;background:radial-gradient(circle,rgba(245,196,81,.28),transparent 70%);pointer-events:none}
.xd-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px}
.xd-k{font-size:12px;font-weight:750;letter-spacing:.08em;text-transform:uppercase;color:#FFD0D5}
.xd-cd{font-size:12px;color:var(--ink2);white-space:nowrap}.xd-cd b{color:#FFE7A8;font-variant-numeric:tabular-nums}
.xd-h{font:800 22px/1.2 var(--hd);margin-bottom:4px}
.xd-list{margin-top:12px;display:flex;flex-direction:column;gap:8px}
.xd-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.05)}
.xd-row.me{background:rgba(61,139,255,.16)}
.xd-row b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}
.xd-rk{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;color:#1a1a1a;flex:none}
.xd-rk.gold{background:#F5C451}.xd-rk.silver{background:#C9D2E0}.xd-rk.bronze{background:#D9935A}
.xd-n{display:flex;align-items:center;gap:4px;font-weight:750;font-variant-numeric:tabular-nums}.xd-n svg{width:15px;height:15px}
.xd-me{margin-top:10px;font-size:13px;color:var(--ink2)}.xd-me.lead{color:#FFE7A8;font-weight:650}
.xd-ban{display:flex;gap:8px;align-items:flex-start;margin-bottom:12px;padding:10px 12px;border-radius:12px;font-size:13px;background:linear-gradient(90deg,rgba(220,38,60,.2),rgba(34,160,90,.16));border:1px solid rgba(255,120,130,.3)}
`;
    document.head.appendChild(st);
  }
})();

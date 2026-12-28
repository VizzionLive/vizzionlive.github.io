/* Vizzion knockout bracket, March Madness style: 32 creators, two halves meeting in the Championship.
   Every round is best of 3 (first to 2 battle wins); the Championship is best of 5 (first to 3).
   Shared by the app (ko.js) and the public view-only page (cup.html).
   Creators are stored by TikTok username plus agency, so nobody needs an app account.
   state = { seed, slots: [32 x {h, ag} | null], sc: { "round-match": { handle: battle wins } } } */
(function (root) {
  const SIZE = 32, ROUNDS = 5;
  const RN = ['Round of 32', 'Sweet 16', 'Elite 8', 'Final 4', 'Championship'];
  const NEED = r => r === ROUNDS - 1 ? 3 : 2;
  const BEST = r => NEED(r) * 2 - 1;
  /* first-round matches in an order that spreads one agency across both halves of the bracket */
  const SPREAD = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
  const OTHER = ['#FF9F6B', '#A98BFF', '#45D9D3', '#FF6FCF', '#F5C451'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => { s = String(s || '').trim(); const m = s.match(/tiktok\.com\/@([A-Za-z0-9_.]+)/i); if (m) s = m[1]; return s.replace(/^@+/, '').replace(/[^A-Za-z0-9_.]/g, '').toLowerCase(); };
  const hash = s => { let h = 2166136261; for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const count = r => SIZE >> (r + 1);

  const pair = (st, r, i) => r === 0
    ? [st.slots[2 * i] ? st.slots[2 * i].h : null, st.slots[2 * i + 1] ? st.slots[2 * i + 1].h : null]
    : [st.win[(r - 1) + '-' + (2 * i)] || null, st.win[(r - 1) + '-' + (2 * i + 1)] || null];
  /* work out every series winner from the battle wins, round by round */
  function settle(st) {
    st.win = {};
    for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < count(r); i++) {
      const [a, b] = pair(st, r, i), s = st.sc[r + '-' + i] || {};
      if (a && b) { if ((s[a] || 0) >= NEED(r)) st.win[r + '-' + i] = a; else if ((s[b] || 0) >= NEED(r)) st.win[r + '-' + i] = b; }
    }
    return st;
  }
  function fix(st) {
    st = st && typeof st === 'object' ? st : {};
    const slots = (Array.isArray(st.slots) ? st.slots : []).slice(0, SIZE).map(x => x && x.h ? { h: norm(x.h), ag: String(x.ag || '').trim() || 'Other' } : null);
    while (slots.length < SIZE) slots.push(null);
    const sc = {};
    if (st.sc && typeof st.sc === 'object') for (const [k, v] of Object.entries(st.sc)) {
      if (!/^\d-\d{1,2}$/.test(k) || !v || typeof v !== 'object') continue;
      const o = {}; for (const [h, n] of Object.entries(v)) { const x = Math.floor(+n); if (x > 0) o[norm(h)] = Math.min(x, 3); }
      if (Object.keys(o).length) sc[k] = o;
    }
    return settle({ seed: st.seed || Math.floor(Math.random() * 1e9), locked: !!st.locked, slots, sc, win: {} });
  }
  const agOf = (st, h) => { const p = st.slots.find(x => x && x.h === h); return p ? p.ag : ''; };
  const started = st => Object.values(st.sc).some(s => Object.values(s).some(n => n > 0));
  const scoreOf = (st, r, i) => { const [a, b] = pair(st, r, i), s = st.sc[r + '-' + i] || {}; return [a ? s[a] || 0 : 0, b ? s[b] || 0 : 0]; };

  /* The draw: biggest agency first, each agency in a fixed random order (from seed).
     Everyone takes the first slot of a match before anyone takes a second slot, so first-round
     matches are between different agencies whenever the numbers allow. Adding people to a smaller
     agency later doesn't move anyone already placed. */
  function redraw(st) {
    const g = {};
    st.slots.filter(Boolean).forEach(p => (g[p.ag] = g[p.ag] || []).push(p));
    const groups = Object.entries(g).sort((a, b) => b[1].length - a[1].length || (a[0] === 'Vizzion' ? -1 : b[0] === 'Vizzion' ? 1 : a[0].localeCompare(b[0])));
    const order = [];
    groups.forEach(([, arr]) => arr.sort((a, b) => hash(st.seed + ':' + a.h) - hash(st.seed + ':' + b.h)).forEach(p => order.push(p)));
    const pos = SPREAD.map(m => 2 * m).concat(SPREAD.map(m => 2 * m + 1));
    st.slots = Array(SIZE).fill(null);
    order.forEach((p, k) => { st.slots[pos[k]] = p; });
    settle(st);
  }
  /* add creators: before any battle the draw is redone (unless it was seeded by hand); after that, open spots are filled in place */
  function add(st, list) {
    const have = new Set(st.slots.filter(Boolean).map(p => p.h)), out = { added: [], dup: [], full: [] };
    for (const p of list) {
      if (!p.h) continue;
      if (have.has(p.h)) { out.dup.push(p.h); continue; }
      let k = -1;
      if (started(st) || st.locked) {
        for (const m of SPREAD) { for (const j of [2 * m, 2 * m + 1]) if (k < 0 && !st.slots[j] && st.slots[j ^ 1] && st.slots[j ^ 1].ag !== p.ag) k = j; }
        if (k < 0) for (const m of SPREAD) if (k < 0 && !st.slots[2 * m] && !st.slots[2 * m + 1]) k = 2 * m;
      }
      if (k < 0) k = st.slots.findIndex(x => !x);
      if (k < 0) { out.full.push(p.h); continue; }
      st.slots[k] = { h: p.h, ag: p.ag }; have.add(p.h); out.added.push(p.h);
    }
    if (!started(st) && !st.locked) redraw(st); else settle(st);
    return out;
  }
  /* drop these creators' battle wins everywhere (after they're moved, swapped or taken out) */
  const forget = (st, hs) => { for (const key of Object.keys(st.sc)) { const s = st.sc[key]; hs.forEach(h => { delete s[h]; }); if (!Object.keys(s).length) delete st.sc[key]; } };
  function remove(st, h) {
    const k = st.slots.findIndex(x => x && x.h === h);
    if (k < 0) return false;
    st.slots[k] = null;
    forget(st, [h]);
    if (!started(st) && !st.locked) redraw(st); else settle(st);
    return true;
  }
  /* owners: swap two first-round spots (either can be open); the two creators start their series fresh */
  function swap(st, j, k) {
    if (j === k || !(j >= 0 && j < SIZE && k >= 0 && k < SIZE)) return false;
    const a = st.slots[j], b = st.slots[k];
    if (!a && !b) return false;
    forget(st, [a, b].filter(Boolean).map(p => p.h));
    st.slots[j] = b || null; st.slots[k] = a || null;
    settle(st);
    return true;
  }
  /* owners: put a new creator in spot j (whoever was there comes out) */
  function replace(st, j, h, ag) {
    h = norm(h);
    if (!h || !(j >= 0 && j < SIZE)) return false;
    if (st.slots.some((x, k) => x && x.h === h && k !== j)) return false;
    const old = st.slots[j];
    if (old) forget(st, [old.h]);
    st.slots[j] = { h, ag: String(ag || (old && old.ag) || '').trim() || 'Other' };
    settle(st);
    return true;
  }
  /* owners: decide a series by hand (h moves on) or clear it (h = null) */
  function setWin(st, r, i, h) {
    settle(st);
    const [a, b] = pair(st, r, i), key = r + '-' + i, old = st.win[key];
    if (!h) { if (!st.sc[key]) return false; delete st.sc[key]; settle(st); return true; }
    if (!a || !b || (h !== a && h !== b) || old === h) return false;
    const o = h === a ? b : a, ow = Math.min((st.sc[key] || {})[o] || 0, NEED(r) - 1);
    st.sc[key] = { [h]: NEED(r) };
    if (ow) st.sc[key][o] = ow;
    /* the old winner's later-round results no longer count */
    if (old) for (let rr = r + 1; rr < ROUNDS; rr++) for (let ii = 0; ii < count(rr); ii++) {
      const s2 = st.sc[rr + '-' + ii];
      if (s2 && s2[old] != null) { delete s2[old]; if (!Object.keys(s2).length) delete st.sc[rr + '-' + ii]; }
    }
    settle(st);
    return true;
  }
  /* add (d = 1) or take away (d = -1) a battle win in a series */
  function score(st, r, i, h, d) {
    settle(st);
    const [a, b] = pair(st, r, i);
    if (!a || !b || (h !== a && h !== b)) return false;
    const key = r + '-' + i, s = Object.assign({}, st.sc[key] || {});
    Object.keys(s).forEach(k => { if (k !== a && k !== b) delete s[k]; });
    const n = NEED(r), cur = s[h] || 0, other = s[h === a ? b : a] || 0;
    if (d > 0 && (cur >= n || other >= n)) return false;
    if (d < 0 && !cur) return false;
    s[h] = cur + (d > 0 ? 1 : -1);
    if (!s[h]) delete s[h];
    if (Object.keys(s).length) st.sc[key] = s; else delete st.sc[key];
    settle(st);
    return true;
  }
  function colors(st) {
    const c = { Vizzion: '#3D8BFF' }; let k = 0;
    st.slots.forEach(p => { if (p && !c[p.ag]) c[p.ag] = OTHER[k++ % OTHER.length]; });
    return c;
  }
  function whenET(d) {
    const day = d.toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'short', day: 'numeric' });
    const t = d.toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).replace(':00', '');
    return day + ' · ' + t + ' ET';
  }

  /* ---------- the bracket picture ---------- */
  const W = 152, H = 56, G = 26, U = 66, TOP = 62, PAD = 10;
  const CW = PAD * 2 + 9 * W + 8 * G, CH = TOP + 8 * U + 18;
  const colX = c => PAD + c * (W + G);
  const sideOf = (r, i) => r === ROUNDS - 1 ? -1 : (i < count(r) / 2 ? 0 : 1);
  const colOf = (r, i) => r === ROUNDS - 1 ? 4 : sideOf(r, i) === 0 ? r : 8 - r;
  const yOf = (r, i) => { if (r === ROUNDS - 1) return TOP + 4 * U; const unit = U * (1 << r), local = sideOf(r, i) ? i - count(r) / 2 : i; return TOP + unit * local + unit / 2; };

  function css() {
    if (typeof document === 'undefined' || document.getElementById('ko-css2')) return;
    const s = document.createElement('style'); s.id = 'ko-css2';
    s.textContent = `
.kom{border-color:rgba(245,196,81,.45);background:radial-gradient(120% 90% at 50% 0,rgba(245,196,81,.13),rgba(5,7,15,0) 60%),linear-gradient(180deg,rgba(17,24,48,.8),rgba(12,17,32,.95))}
.kom-top{display:flex;align-items:center;justify-content:space-between;gap:10px}.kom-top .cap{color:#F5C451}
.kom h3{font-size:20px;line-height:1.25;margin-top:6px}
.kom-vs{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px;margin:16px 0}
.kom-p{display:grid;justify-items:center;gap:6px;text-align:center;min-width:0}
.kom-p b{font-size:14.5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kom-p small{font-size:12px;color:var(--mute,#8E9BB8)}
.kom-m{text-align:center;font:800 24px var(--hd,'Space Grotesk',Inter,sans-serif);color:#F5C451;white-space:nowrap}
.kom-av{display:grid;place-items:center;border-radius:50%;background:rgba(61,139,255,.22);color:#fff;font-weight:800}
.kom-nx{margin-top:16px;padding-top:14px;border-top:1px solid var(--line,rgba(125,180,255,.14))}.kom-nx>b{font-size:15px}
.kom-r{display:flex;align-items:center;gap:10px;padding:8px 0}.kom-r>*{flex:none}.kom-r>.kom-t{flex:1;min-width:0}.kom-r b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kom-r small{font-size:12px;color:var(--mute,#8E9BB8)}
.kom .btn{text-decoration:none}
.ko-head h2{font-size:24px;margin-top:6px;line-height:1.15}
.ko-legend{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.ko-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--c)}
.ko-bwrap{position:relative;border:1px solid var(--line,rgba(125,180,255,.11));border-radius:22px;background:radial-gradient(120% 80% at 50% 45%,rgba(61,139,255,.10),rgba(5,7,15,0) 60%),linear-gradient(180deg,rgba(12,17,32,.9),rgba(5,7,15,.95));overflow:hidden;margin-bottom:12px}
.ko-zbar{flex:0 0 auto;display:flex;gap:4px;background:rgba(8,11,22,.85);border:1px solid var(--line2,rgba(125,180,255,.2));border-radius:12px;padding:3px}
.ko-zbar button{min-width:40px;height:36px;border:0;border-radius:9px;background:none;color:var(--ink,#EEF3FF);font:700 15px Inter,system-ui,sans-serif;cursor:pointer}
.ko-zbar button:hover{background:var(--s3,#18213A)}
.ko-scroll{overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
.ko-size{position:relative}
.ko-canvas{position:absolute;left:0;top:0;transform-origin:0 0}
.ko-svg{position:absolute;left:0;top:0;overflow:visible}
.ko-col{position:absolute;top:12px;text-align:center}
.ko-col b{display:block;font:800 13px var(--hd,'Space Grotesk',Inter,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:var(--ink,#EEF3FF)}
.ko-col span{display:block;font-size:11px;font-weight:650;color:var(--mute,#8E9BB8);margin-top:2px}
.ko-col.fin b{color:#F5C451}
.ko-b{position:absolute;display:flex;flex-direction:column;padding:0;border-radius:11px;overflow:hidden;background:#0D1326;border:1px solid rgba(125,180,255,.22);box-shadow:0 6px 18px rgba(0,0,0,.35);text-align:left;color:inherit;font:inherit}
button.ko-b{cursor:pointer}button.ko-b:hover{border-color:var(--blue2,#7DB4FF)}
.ko-b.live{border-color:rgba(245,196,81,.6)}
.ko-b.now{border-color:#FF3B6B;box-shadow:0 0 0 1px rgba(255,59,107,.35),0 6px 18px rgba(0,0,0,.35)}
.ko-p{flex:0 0 auto;font:700 11px Inter,system-ui,sans-serif;color:var(--mute,#8E9BB8);font-variant-numeric:tabular-nums}.ko-p.up{color:#FF9DB2}
.ko-b.fin{border-color:rgba(245,196,81,.55);box-shadow:0 0 0 1px rgba(245,196,81,.2),0 10px 28px rgba(245,196,81,.12)}
.ko-r{flex:1;display:flex;align-items:center;gap:6px;padding:0 8px 0 7px;border-left:4px solid var(--c,transparent);min-width:0}
.ko-r+.ko-r{border-top:1px solid rgba(125,180,255,.13)}
.ko-n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:600;color:var(--ink2,#C9D3EA)}
.ko-s{flex:0 0 auto;min-width:18px;text-align:center;font:800 13px Inter,system-ui,sans-serif;color:var(--mute,#8E9BB8)}
.ko-r.w{background:rgba(74,222,155,.12)}
.ko-r.w .ko-n{color:#fff;font-weight:800}.ko-r.w .ko-s{color:var(--green,#4ADE9B)}
.ko-r.l .ko-n,.ko-r.l .ko-s{color:var(--dim,#6F7C9C)}.ko-r.l .ko-n{text-decoration:line-through;text-decoration-color:rgba(111,124,156,.6)}
.ko-r.e .ko-n{color:var(--dim,#6F7C9C);font-weight:500;font-style:italic}
.ko-champ{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border-radius:16px;text-align:center;background:linear-gradient(180deg,rgba(245,196,81,.22),rgba(245,196,81,.05));border:1px solid rgba(245,196,81,.5)}
.ko-champ .cap{color:#F5C451}
.ko-champ b{font-size:14px;max-width:92%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ko-champ svg{width:26px;height:26px}
.ko-key{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:var(--mute,#8E9BB8);margin:0 2px 10px}`;
    document.head.appendChild(s);
  }

  /* the battle being played right now in a match: points for each side, from the tracker (only if it's fresh) */
  const pts = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + 'K' : String(n);
  function nowOn(b, k, x, y) {
    const L = b && b.live, m = L && L.m && L.m[k];
    if (!m || !x || !y || m.fin || Date.now() - new Date(L.at) > 150000 || Date.now() > m.end + 60000) return null;
    return m.a === x && m.b === y ? { p: [m.sa, m.sb], end: m.end } : m.a === y && m.b === x ? { p: [m.sb, m.sa], end: m.end } : null;
  }
  /* o = { admin, kicker, zoom } -> html */
  function render(b, o) {
    o = o || {}; css();
    const st = fix(b.state), col = colors(st), z = o.zoom || 1;
    const champ = st.win[(ROUNDS - 1) + '-0'], n = st.slots.filter(Boolean).length;
    const ags = {}; st.slots.forEach(p => { if (p) ags[p.ag] = (ags[p.ag] || 0) + 1; });
    const start = b.starts_at ? new Date(b.starts_at) : null;
    const status = champ ? 'Finished' : start && Date.now() >= start.getTime() ? 'Live now' : start ? whenET(start) : '';
    const cOf = ag => col[ag] || '#8E9BB8';
    const head = `<div class="card ko-head"><div class="cap">${esc(o.kicker || 'Tournament bracket')}</div><h2>${esc(b.name)}</h2>
      <div class="lbl">${esc(status)}${status ? ' · ' : ''}1v1 battles · best of 3, Championship best of 5</div>
      <div class="ko-legend">${Object.entries(ags).map(([a, c]) => `<span class="chip"><i class="ko-dot" style="--c:${cOf(a)}"></i>${esc(a)} · ${c}</span>`).join('')}${n < SIZE ? `<span class="chip">Open spots · ${SIZE - n}</span>` : ''}</div></div>`;
    /* column titles */
    let cols = '';
    for (let c = 0; c < 9; c++) { const r = c <= 4 ? c : 8 - c; cols += `<div class="ko-col${r === ROUNDS - 1 ? ' fin' : ''}" style="left:${colX(c)}px;width:${W}px"><b>${RN[r]}</b><span>Best of ${BEST(r)}</span></div>`; }
    /* connector lines */
    let paths = '';
    for (let r = 0; r < ROUNDS - 1; r++) for (let i = 0; i < count(r); i++) {
      const c = colOf(r, i), side = sideOf(r, i), y1 = yOf(r, i), y2 = yOf(r + 1, i >> 1), done = !!st.win[r + '-' + i];
      const x1 = side === 0 ? colX(c) + W : colX(c), x2 = side === 0 ? colX(c + 1) : colX(c - 1) + W, xm = (x1 + x2) / 2;
      paths += `<path d="M${x1} ${y1}H${xm}V${y2}H${x2}" stroke="${done ? 'rgba(74,222,155,.75)' : 'rgba(125,180,255,.3)'}" stroke-width="${done ? 2 : 1.5}" fill="none"/>`;
    }
    const fy = yOf(ROUNDS - 1, 0), cx = colX(4), chTop = fy - H / 2 - 150, chH = 104;
    paths += `<path d="M${cx + W / 2} ${chTop + chH}V${fy - H / 2}" stroke="${champ ? 'rgba(245,196,81,.8)' : 'rgba(245,196,81,.35)'}" stroke-width="2" fill="none"/>`;
    /* match boxes */
    let boxes = '';
    for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < count(r); i++) {
      const [a, bb] = pair(st, r, i), w = st.win[r + '-' + i], [sa, sb] = scoreOf(st, r, i), lv = !w ? nowOn(b, r + '-' + i, a, bb) : null, live = !w && (sa || sb || lv);
      const row = (h, s, side) => {
        if (!h) return `<div class="ko-r e"><span class="ko-n">${r === 0 ? 'Open spot' : 'TBD'}</span></div>`;
        const cls = w ? (w === h ? 'w' : 'l') : '';
        return `<div class="ko-r ${cls}" style="--c:${cOf(agOf(st, h))}"><span class="ko-n">@${esc(h)}</span>${lv ? `<span class="ko-p${lv.p[side] > lv.p[1 - side] ? ' up' : ''}">${pts(lv.p[side])}</span>` : ''}${(sa || sb || w || lv) ? `<span class="ko-s">${s}</span>` : ''}</div>`;
      };
      const tag = o.admin ? 'button' : 'div';
      const label = `${RN[r]}${r === ROUNDS - 1 ? '' : ' match ' + (i + 1)}: ${a ? '@' + a : 'open'} vs ${bb ? '@' + bb : 'open'}${(sa || sb) ? ', ' + sa + ' to ' + sb : ''}`;
      boxes += `<${tag}${o.admin ? ' type="button"' : ''} class="ko-b${r === ROUNDS - 1 ? ' fin' : ''}${live ? ' live' : ''}${lv ? ' now' : ''}" data-m="${r}|${i}" aria-label="${esc(label)}" style="left:${colX(colOf(r, i))}px;top:${yOf(r, i) - H / 2}px;width:${W}px;height:${H}px">${row(a, sa, 0)}${row(bb, sb, 1)}</${tag}>`;
    }
    const trophy = `<svg viewBox="0 0 24 24" fill="none" stroke="#F5C451" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4v3h-4z"/></svg>`;
    const champBox = `<div class="ko-champ" style="left:${cx}px;top:${chTop}px;width:${W}px;height:${chH}px">${trophy}<div class="cap">Champion</div><b>${champ ? '@' + esc(champ) : 'TBD'}</b></div>`;
    const canvas = `<div class="ko-canvas" style="width:${CW}px;height:${CH}px;transform:scale(${z})">${cols}<svg class="ko-svg" width="${CW}" height="${CH}" aria-hidden="true">${paths}</svg>${champBox}${boxes}</div>`;
    const zbar = `<div class="ko-zbar"><button type="button" data-kz="out" aria-label="Zoom out">−</button><button type="button" data-kz="fit" aria-label="Show the whole bracket">Fit</button><button type="button" data-kz="in" aria-label="Zoom in">+</button></div>`;
    const key = `<div class="ko-key"><span>Scores are battle wins in each series. A red box is a battle on right now, with the points.${o.admin ? ' Tap any match to score it, put someone through or move creators.' : ''}</span>${zbar}</div>`;
    return `<div class="ko">${head}${key}<div class="ko-bwrap"><div class="ko-scroll"><div class="ko-size" style="width:${Math.ceil(CW * z)}px;height:${Math.ceil(CH * z)}px">${canvas}</div></div></div></div>`;
  }

  /* draw the bracket into el and wire the zoom buttons; o.onMatch(r, i) for taps on a match (owners) */
  let zoom = null;
  function mount(el, b, o) {
    o = o || {};
    const old = el.querySelector('.ko-scroll'), oz = zoom;
    const keep = old ? { l: old.scrollLeft, t: old.scrollTop } : null;
    if (zoom == null) { const w = el.clientWidth || 360; zoom = w >= CW ? 1 : w >= 900 ? Math.max(0.6, (w - 4) / CW) : 0.8; }
    el.innerHTML = render(b, Object.assign({}, o, { zoom }));
    const sc = el.querySelector('.ko-scroll');
    if (keep && sc) { const k = oz ? zoom / oz : 1; sc.scrollLeft = keep.l * k; sc.scrollTop = keep.t * k; }
    el.querySelectorAll('[data-kz]').forEach(x => x.onclick = () => {
      const m = x.dataset.kz, wrapW = (sc && sc.clientWidth) || el.clientWidth || 360;
      zoom = m === 'in' ? Math.min(1.5, zoom + 0.15) : m === 'out' ? Math.max(0.2, zoom - 0.15) : Math.max(0.2, Math.min(1, (wrapW - 2) / CW));
      mount(el, b, o);
    });
    if (o.onMatch) el.querySelectorAll('button[data-m]').forEach(x => x.onclick = () => { const [r, i] = x.dataset.m.split('|'); o.onMatch(+r, +i); });
  }

  /* ---------- one creator's own matchup: who they battle now and who's next ---------- */
  /* everyone who can still come out of a match */
  const cand = (st, r, i) => { const w = st.win[r + '-' + i]; if (w) return [w]; const p = pair(st, r, i); if (r === 0) return p.filter(Boolean); return [0, 1].flatMap(k => p[k] ? [p[k]] : cand(st, r - 1, 2 * i + k)); };
  /* where h is right now: { r, i, foe, foes, next, out, champ } or null when h isn't in the bracket */
  function path(st, h) {
    h = norm(h); settle(st);
    const k = st.slots.findIndex(x => x && x.h === h);
    if (k < 0) return null;
    let r = 0, i = k >> 1;
    while (st.win[r + '-' + i] === h) { if (r === ROUNDS - 1) return { r, i, champ: true }; r++; i >>= 1; }
    const w = st.win[r + '-' + i], p = pair(st, r, i), foe = p[0] === h ? p[1] : p[0];
    if (w) return { r, i, out: true, foe: w };
    const side = r === 0 ? 0 : (p[0] === h ? 2 * i + 1 : 2 * i);
    return { r, i, foe, foes: foe || r === 0 ? [] : cand(st, r - 1, side), next: r < ROUNDS - 1 ? cand(st, r, i ^ 1) : null };
  }
  const tt = h => 'https://www.tiktok.com/@' + encodeURIComponent(h);
  const went = h => { try { return !!localStorage.getItem('ko_f_' + h); } catch (e) { return false; } };
  /* o = { me, avatar(handle, size), you, more } -> html, or '' when they aren't in it */
  function mine(b, o) {
    const st = fix(b.state), h = norm(o.me), p = path(st, h);
    if (!p) return '';
    css();
    const av = o.avatar || ((x, n) => `<span class="kom-av" style="width:${n}px;height:${n}px;font-size:${Math.round(n * 0.36)}px">${esc(x.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase())}</span>`);
    const you = o.you !== false, start = b.starts_at ? new Date(b.starts_at) : null, before = start && Date.now() < start.getTime();
    const etDay = d => d.toLocaleDateString('en-US', { timeZone: 'America/New_York' });
    const when = !before ? 'On now' : etDay(start) === etDay(new Date()) ? 'Tonight · ' + whenET(start).split(' · ')[1] : whenET(start);
    const row = x => `<div class="kom-r">${av(x, 36)}<span class="kom-t"><b>@${esc(x)}</b><small>${esc(agOf(st, x))}</small></span><a class="btn sm" href="${tt(x)}" target="_blank" rel="noopener" data-kf="${esc(x)}">${went(x) ? 'Open TikTok' : 'Follow'}</a></div>`;
    const list = a => a.slice(0, 4).map(row).join('') + (a.length > 4 ? `<div class="lbl">and ${a.length - 4} more</div>` : '');
    const shell = (tag, title, body) => `<div class="card kom" id="koMine"><div class="kom-top"><div class="cap">${esc(b.name)}</div><span class="chip">${esc(tag)}</span></div><h3>${title}</h3>${body}${o.more === false ? '' : '<button class="btn ghost block mt" type="button" data-kb>See the full bracket</button>'}</div>`;
    if (p.champ) return shell('Champion', you ? 'You won the whole tournament!' : '@' + esc(h) + ' won the whole tournament!', '');
    if (p.out) { const [x, y] = scoreOf(st, p.r, p.i); return shell('Final', `@${esc(p.foe)} won your ${RN[p.r]} series ${Math.max(x, y)}–${Math.min(x, y)}`, '<p class="lbl mt">Good run. Thanks for battling tonight.</p>'); }
    const nextHtml = p.next === null ? '<div class="kom-nx"><b>Win this one and you\'re the champion</b></div>'
      : p.next.length ? `<div class="kom-nx"><b>${p.next.length === 1 ? 'If you win, you face' : p.next.length === 2 ? 'If you win, you face the winner of' : 'If you win, you face one of'}</b>${list(p.next)}</div>` : '';
    if (!p.foe) return shell(RN[p.r], p.r === 0 ? 'Your opponent is coming soon' : `You're through to the ${RN[p.r]}!`, p.foes.length ? `<div class="kom-nx"><b>${p.foes.length === 2 ? 'You face the winner of' : 'You face one of'}</b>${list(p.foes)}</div>` : '');
    const [x, y] = scoreOf(st, p.r, p.i), mineFirst = pair(st, p.r, p.i)[0] === h, a = mineFirst ? x : y, c = mineFirst ? y : x;
    return shell(when, `You're battling @${esc(p.foe)}`, `<div class="lbl" style="margin-top:4px">${RN[p.r]} · first to ${NEED(p.r)} battle wins moves on</div>
      <div class="kom-vs"><div class="kom-p">${av(h, 60)}<b>@${esc(h)}</b><small>You</small></div><div class="kom-m">${before && !a && !c ? 'VS' : a + ' – ' + c}</div><div class="kom-p">${av(p.foe, 60)}<b>@${esc(p.foe)}</b><small>${esc(agOf(st, p.foe))}</small></div></div>
      <a class="btn primary block" href="${tt(p.foe)}" target="_blank" rel="noopener" data-kf="${esc(p.foe)}">${went(p.foe) ? 'Open' : 'Follow'} @${esc(p.foe)} on TikTok</a>${nextHtml}`);
  }
  /* remember who they already opened, so the buttons change */
  function wireMine(el, onBracket) {
    el.querySelectorAll('[data-kf]').forEach(a => a.addEventListener('click', () => { try { localStorage.setItem('ko_f_' + a.dataset.kf, '1'); } catch (e) {} setTimeout(() => { a.textContent = a.classList.contains('block') ? 'Open @' + a.dataset.kf + ' on TikTok' : 'Open TikTok'; }, 400); }));
    const bk = el.querySelector('[data-kb]'); if (bk && onBracket) bk.onclick = onBracket;
  }

  root.KO = { nowOn, pts, path, mine, wireMine, SIZE, ROUNDS, RN, NEED, BEST, esc, norm, fix, settle, pair, scoreOf, agOf, started, redraw, add, remove, swap, replace, setWin, score, render, mount, whenET, count };
})(typeof window !== 'undefined' ? window : globalThis);

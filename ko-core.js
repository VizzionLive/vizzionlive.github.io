/* Vizzion knockout bracket (1v1, single elimination, 32 creators).
   Shared by the app (ko.js) and the public view-only page (cup.html).
   Creators are stored by TikTok username plus agency, so nobody needs an app account.
   state = { seed, slots: [32 x {h, ag} | null], win: { "round-match": handle } } */
(function (root) {
  const SIZE = 32, ROUNDS = 5;
  const RN = ['Round 1', 'Round of 16', 'Quarterfinals', 'Semifinals', 'Final'];
  const TABS = ['Round 1', 'Last 16', 'Quarters', 'Semis', 'Final', 'Full bracket'];
  /* first-round matches in an order that spreads one agency across both halves of the bracket */
  const SPREAD = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
  const OTHER = ['#FF9F6B', '#A98BFF', '#45D9D3', '#FF6FCF', '#F5C451'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => { s = String(s || '').trim(); const m = s.match(/tiktok\.com\/@([A-Za-z0-9_.]+)/i); if (m) s = m[1]; return s.replace(/^@+/, '').replace(/[^A-Za-z0-9_.]/g, '').toLowerCase(); };
  const hash = s => { let h = 2166136261; for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const count = r => SIZE >> (r + 1);

  function fix(st) {
    st = st && typeof st === 'object' ? st : {};
    const slots = (Array.isArray(st.slots) ? st.slots : []).slice(0, SIZE).map(x => x && x.h ? { h: norm(x.h), ag: String(x.ag || '').trim() || 'Other' } : null);
    while (slots.length < SIZE) slots.push(null);
    return { seed: st.seed || Math.floor(Math.random() * 1e9), slots, win: st.win && typeof st.win === 'object' ? Object.assign({}, st.win) : {} };
  }
  const agOf = (st, h) => { const p = st.slots.find(x => x && x.h === h); return p ? p.ag : ''; };
  const pair = (st, r, i) => r === 0
    ? [st.slots[2 * i] ? st.slots[2 * i].h : null, st.slots[2 * i + 1] ? st.slots[2 * i + 1].h : null]
    : [st.win[(r - 1) + '-' + (2 * i)] || null, st.win[(r - 1) + '-' + (2 * i + 1)] || null];
  const started = st => Object.keys(st.win).length > 0;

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
  }

  /* add creators: before any result the draw is redone; after that, open spots are filled in place */
  function add(st, list) {
    const have = new Set(st.slots.filter(Boolean).map(p => p.h)), out = { added: [], dup: [], full: [] };
    for (const p of list) {
      if (!p.h) continue;
      if (have.has(p.h)) { out.dup.push(p.h); continue; }
      let k = -1;
      if (started(st)) {
        for (const m of SPREAD) { for (const j of [2 * m, 2 * m + 1]) if (k < 0 && !st.slots[j] && st.slots[j ^ 1] && st.slots[j ^ 1].ag !== p.ag) k = j; }
        if (k < 0) for (const m of SPREAD) if (k < 0 && !st.slots[2 * m] && !st.slots[2 * m + 1]) k = 2 * m;
      }
      if (k < 0) k = st.slots.findIndex(x => !x);
      if (k < 0) { out.full.push(p.h); continue; }
      st.slots[k] = { h: p.h, ag: p.ag }; have.add(p.h); out.added.push(p.h);
    }
    if (!started(st)) redraw(st);
    return out;
  }
  function remove(st, h) {
    const k = st.slots.findIndex(x => x && x.h === h);
    if (k < 0) return false;
    st.slots[k] = null;
    if (!started(st)) redraw(st);
    return true;
  }
  /* set or clear a match winner; results further on that depended on the old winner are cleared */
  function setWin(st, r, i, h) {
    const key = r + '-' + i, old = st.win[key];
    if (old && old !== h) {
      let rr = r + 1, ii = i >> 1, w = old;
      while (rr < ROUNDS) {
        const kk = rr + '-' + ii, cur = st.win[kk];
        if (!cur) break;
        if (rr === r + 1 || cur === w) { delete st.win[kk]; w = cur; } else break;
        rr++; ii >>= 1;
      }
    }
    if (h) st.win[key] = h; else delete st.win[key];
  }
  function current(st) {
    if (st.win[(ROUNDS - 1) + '-0']) return ROUNDS - 1;
    for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < count(r); i++) { const [a, b] = pair(st, r, i); if (a && b && !st.win[r + '-' + i]) return r; }
    return 0;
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

  function css() {
    if (typeof document === 'undefined' || document.getElementById('ko-css')) return;
    const s = document.createElement('style'); s.id = 'ko-css';
    s.textContent = `
.ko-head h2{font-size:24px;margin-top:6px;line-height:1.15}
.ko-legend{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.ko-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--c)}
.ko-tabs{display:flex;margin:2px 0 12px}
.ko-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.ko-m{background:linear-gradient(180deg,rgba(17,24,48,.55),rgba(12,17,32,.9));border:1px solid var(--line,rgba(125,180,255,.11));border-radius:18px;padding:10px}
.ko-ml{font-size:11px;font-weight:750;letter-spacing:.1em;text-transform:uppercase;color:var(--mute,#8E9BB8);padding:2px 6px 8px}
.ko-p{display:flex;align-items:center;gap:10px;width:100%;min-height:50px;padding:7px 9px;border-radius:13px;border:1px solid transparent;background:none;text-align:left;color:var(--ink,#EEF3FF);font:inherit}
.ko-p+.ko-p{margin-top:5px}
button.ko-p{cursor:pointer}button.ko-p:hover{background:var(--s2,#111830)}
.ko-p.win{background:rgba(74,222,155,.1);border-color:rgba(74,222,155,.38)}
.ko-p.lose{opacity:.42}
.ko-p.empty{color:var(--dim,#6F7C9C);font-size:13.5px;border:1px dashed var(--line2,rgba(125,180,255,.2));justify-content:center}
.ko-h{font-weight:650;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ko-ag{font-size:11.5px;font-weight:700;color:var(--c);padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);white-space:nowrap}
.ko-ck{color:var(--green,#4ADE9B);font-weight:800;font-size:16px}
.ko-av{width:34px;height:34px;flex:0 0 34px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;color:#06101F;background:var(--c)}
.ko-p .av{flex:0 0 auto}
.ko-champ{margin-top:14px;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,rgba(245,196,81,.2),rgba(245,196,81,.05));border:1px solid rgba(245,196,81,.42)}
.ko-champ b{font-size:17px}
.ko-tree{display:flex;gap:10px;overflow-x:auto;padding-bottom:10px}
.ko-col{flex:0 0 168px;display:flex;flex-direction:column}
.ko-col h4{font-size:11px;font-weight:750;letter-spacing:.1em;text-transform:uppercase;color:var(--mute,#8E9BB8);margin:0 0 8px;font-family:inherit}
.ko-colb{display:flex;flex-direction:column;justify-content:space-around;height:1100px}
.ko-mini{border:1px solid var(--line,rgba(125,180,255,.11));border-radius:10px;background:var(--s1,#0C1120);font-size:12.5px;overflow:hidden}
.ko-mini div{padding:6px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-left:3px solid var(--c,transparent);color:var(--ink2,#C9D3EA)}
.ko-mini div+div{border-top:1px solid var(--line,rgba(125,180,255,.11))}
.ko-mini .w{font-weight:750;color:var(--ink,#EEF3FF);background:rgba(74,222,155,.08)}
.ko-mini .l{color:var(--dim,#6F7C9C)}
.ko-mini .e{color:var(--dim,#6F7C9C);border-left-color:transparent}
.ko-cmini{border-color:rgba(245,196,81,.45)}`;
    document.head.appendChild(s);
  }

  /* o = { tab, admin, av(handle, agency) -> html, kicker } */
  function render(b, o) {
    o = o || {}; css();
    const st = fix(b.state), col = colors(st), tab = o.tab == null ? current(st) : o.tab;
    const champ = st.win[(ROUNDS - 1) + '-0'], n = st.slots.filter(Boolean).length;
    const ags = {}; st.slots.forEach(p => { if (p) ags[p.ag] = (ags[p.ag] || 0) + 1; });
    const start = b.starts_at ? new Date(b.starts_at) : null;
    const status = champ ? 'Finished' : start && Date.now() >= start.getTime() ? 'Live now' : start ? whenET(start) : '';
    const cOf = ag => col[ag] || '#8E9BB8';
    const av = o.av || ((h, ag) => `<span class="ko-av" style="--c:${cOf(ag)}" aria-hidden="true">${esc((h[0] || '?').toUpperCase())}</span>`);
    const chip = ag => `<span class="ko-ag" style="--c:${cOf(ag)}">${esc(ag)}</span>`;
    const head = `<div class="card ko-head"><div class="cap">${esc(o.kicker || 'Tournament bracket')}</div><h2>${esc(b.name)}</h2>
      <div class="lbl">${esc(status)}${status ? ' · ' : ''}1v1 knockout · ${SIZE} creators</div>
      <div class="ko-legend">${Object.entries(ags).map(([a, c]) => `<span class="chip"><i class="ko-dot" style="--c:${cOf(a)}"></i>${esc(a)} · ${c}</span>`).join('')}${n < SIZE ? `<span class="chip">Open spots · ${SIZE - n}</span>` : ''}</div>
      ${champ ? `<div class="ko-champ">${av(champ, agOf(st, champ))}<div><div class="cap" style="color:#F5C451">Champion</div><b>@${esc(champ)}</b> ${chip(agOf(st, champ))}</div></div>` : ''}</div>`;
    const tabs = `<div class="seg ko-tabs">${TABS.map((t, k) => `<button type="button" data-kt="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    const match = (r, i) => {
      const [a, bb] = pair(st, r, i), w = st.win[r + '-' + i];
      const row = (h, side) => {
        if (!h) return `<div class="ko-p empty">${r === 0 ? 'Open spot' : 'Winner of ' + (r === 1 ? 'Round 1' : RN[r - 1]) + ' match ' + (2 * i + side + 1)}</div>`;
        const ag = agOf(st, h), cls = w ? (w === h ? 'win' : 'lose') : '';
        const inner = `${av(h, ag)}<span class="ko-h">@${esc(h)}</span>${chip(ag)}${w === h ? '<span class="ko-ck" aria-label="Winner">✓</span>' : ''}`;
        return o.admin ? `<button type="button" class="ko-p ${cls}" data-pick="${r}|${i}|${esc(h)}">${inner}</button>` : `<div class="ko-p ${cls}">${inner}</div>`;
      };
      return `<div class="ko-m"><div class="ko-ml">${r === ROUNDS - 1 ? 'Final' : 'Match ' + (i + 1)}${w ? ' · done' : ''}</div>${row(a, 0)}${row(bb, 1)}</div>`;
    };
    let body;
    if (tab === TABS.length - 1) {
      const cols = [];
      for (let r = 0; r < ROUNDS; r++) {
        const ms = Array.from({ length: count(r) }, (_, i) => {
          const [a, bb] = pair(st, r, i), w = st.win[r + '-' + i];
          const line = h => h ? `<div class="${w ? (w === h ? 'w' : 'l') : ''}" style="--c:${cOf(agOf(st, h))}">@${esc(h)}</div>` : `<div class="e">${r === 0 ? 'Open spot' : 'TBD'}</div>`;
          return `<div class="ko-mini">${line(a)}${line(bb)}</div>`;
        }).join('');
        cols.push(`<div class="ko-col"><h4>${RN[r]}</h4><div class="ko-colb">${ms}</div></div>`);
      }
      cols.push(`<div class="ko-col"><h4>Champion</h4><div class="ko-colb"><div class="ko-mini ko-cmini"><div class="${champ ? 'w' : 'e'}"${champ ? ` style="--c:${cOf(agOf(st, champ))}"` : ''}>${champ ? '@' + esc(champ) : 'TBD'}</div></div></div></div>`);
      body = `<div class="ko-tree">${cols.join('')}</div>`;
    } else body = `<div class="ko-list">${Array.from({ length: count(tab) }, (_, i) => match(tab, i)).join('')}</div>`;
    return `<div class="ko">${head}${tabs}${body}</div>`;
  }

  root.KO = { SIZE, ROUNDS, RN, TABS, esc, norm, fix, pair, agOf, started, redraw, add, remove, setWin, current, render, whenET, count };
})(typeof window !== 'undefined' ? window : globalThis);

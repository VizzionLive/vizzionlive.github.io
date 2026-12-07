(function () {
  /* Vizzion: Gift Gallery Reset Series bracket (groups of 4, 3-strike elimination, finals) */
  const { sb, esc, I, S, avatar, isAdmin, sheet, toast, err } = Vz;
  const P = Vz.pages; const ui = Vz.ui = Vz.ui || {};
  const OUT = 3, need = best => Math.floor(best / 2) + 1;
  const ET = (d, o) => new Date(d).toLocaleString('en-US', Object.assign({ timeZone: 'America/New_York' }, o));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const alive = ps => ps.filter(p => p.s < OUT);
  const boWinner = m => m ? (m.wa >= need(m.best) ? m.a : m.wb >= need(m.best) ? m.b : null) : null;
  function makeGroups(hs) {
    const ps = shuffle(hs), g = Math.max(1, Math.ceil(ps.length / 4));
    const groups = Array.from({ length: g }, (_, i) => ({ name: 'Group ' + (i + 1), players: [], winner: null }));
    ps.forEach((h, i) => groups[i % g].players.push({ h, s: 0 }));
    return groups;
  }
  function settle(st) {
    st.champion = null;
    for (let r = 0; r < st.rounds.length; r++) {
      const round = st.rounds[r];
      round.groups.forEach(gr => { const a = alive(gr.players); gr.winner = gr.players.length === 1 ? gr.players[0].h : a.length === 1 ? a[0].h : null; });
      const winners = round.groups.map(gr => gr.winner);
      if (!winners.every(Boolean)) { st.rounds = st.rounds.slice(0, r + 1); st.final = null; return st; }
      if (r < st.rounds.length - 1) {
        const next = st.rounds[r + 1].groups.flatMap(g => g.players.map(p => p.h)).sort().join(',');
        if (next === winners.slice().sort().join(',')) continue;
        st.rounds = st.rounds.slice(0, r + 1); st.final = null;
      }
      if (winners.length === 1) { st.final = null; st.champion = winners[0]; return st; }
      if (winners.length > 4) { st.rounds.push({ groups: makeGroups(winners) }); st.final = null; return st; }
      const key = winners.slice().sort().join(',');
      if (!st.final || st.final.key !== key) {
        st.final = winners.length === 2 ? { key, type: 'bo', best: 5, a: winners[0], b: winners[1], wa: 0, wb: 0 }
          : winners.length === 3 ? { key, type: 'strikes', players: winners.map(h => ({ h, s: 0 })) }
          : { key, type: 'semis', semis: [{ a: winners[0], b: winners[1], wa: 0, wb: 0, best: 3 }, { a: winners[2], b: winners[3], wa: 0, wb: 0, best: 3 }], final: null };
      }
      const f = st.final;
      if (f.type === 'bo') st.champion = boWinner(f);
      else if (f.type === 'strikes') { const a = alive(f.players); st.champion = a.length === 1 ? a[0].h : null; }
      else {
        const w = f.semis.map(boWinner);
        if (w.every(Boolean)) { const k2 = w.join(','); if (!f.final || f.final.k !== k2) f.final = { k: k2, type: 'bo', best: 5, a: w[0], b: w[1], wa: 0, wb: 0 }; st.champion = boWinner(f.final); }
        else f.final = null;
      }
      return st;
    }
    return st;
  }

  const dots = s => `<span class="bk-dots" title="${s} strike${s === 1 ? '' : 's'}">${[0, 1, 2].map(i => `<i class="${i < s ? 'on' : ''}"></i>`).join('')}</span>`;
  function rowStrike(p, path, adm, me) {
    const out = p.s >= OUT;
    return `<div class="bk-row ${out ? 'out' : ''} ${p.h === me ? 'me' : ''}">${avatar(p.h, 26)}<b>@${esc(p.h)}</b>${dots(p.s)}${adm ? `<span class="bk-btns"><button class="btn xs" data-act="s-" data-path="${path}" type="button" ${p.s ? '' : 'disabled'}>−</button><button class="btn xs" data-act="s+" data-path="${path}" type="button" ${out ? 'disabled' : ''}>Strike</button></span>` : ''}</div>`;
  }
  function rowBo(m, side, path, adm, me) {
    const h = m[side], w = m['w' + side], done = boWinner(m);
    return `<div class="bk-row ${done === h ? 'won' : done ? 'out' : ''} ${h === me ? 'me' : ''}">${avatar(h, 26)}<b>@${esc(h)}</b><span class="bk-wins">${w}</span>${adm ? `<span class="bk-btns"><button class="btn xs" data-act="w-" data-path="${path}.${side}" type="button" ${w ? '' : 'disabled'}>−</button><button class="btn xs" data-act="w+" data-path="${path}.${side}" type="button" ${done ? 'disabled' : ''}>Win</button></span>` : ''}</div>`;
  }
  const boBlock = (title, m, path, adm, me) => `<div class="bk-group"><div class="bk-gh"><b>${title}</b>${boWinner(m) ? `<span class="chip gold">${I.trophy} @${esc(boWinner(m))}</span>` : `<span class="lbl">first to ${need(m.best)}</span>`}</div>${rowBo(m, 'a', path, adm, me)}${rowBo(m, 'b', path, adm, me)}</div>`;

  const RULES = `<div class="bk-rules"><b>How the series works</b><ul>
    <li>Groups of 4 battle together, 1v1v1v1.</li>
    <li>Last place each battle gets a strike. 3 strikes and you're out.</li>
    <li>Last one standing wins the group.</li>
    <li>2 groups: the group winners play a 1v1 final, best of 5.</li>
    <li>3 groups: the group winners play 1v1v1, 3 strikes.</li>
    <li>4 groups: two 1v1 semifinals, best of 3. The winners play a 1v1 final, best of 5.</li></ul></div>`;

  function eventOf(b) {
    const lw = b.series_last || b.last_week_end;
    if (Date.now() < new Date(lw).getTime() + 6 * 36e5 && (b.last_bracket || (b.last_signups || []).length)) return { we: lw, st: b.last_bracket, signups: b.last_signups || [] };
    return { we: b.series_week || b.week_end, st: b.bracket, signups: b.signups || [] };
  }

  let EV = null;
  function renderBracket(b) {
    const view = document.getElementById('view'); if (!view || !b) return;
    const resetCard = view.querySelector('.fade > .card'); if (!resetCard) return;
    const prize = resetCard.querySelector('.gr-prize'); if (prize && !resetCard.querySelector('.bk-rules')) prize.insertAdjacentHTML('afterend', RULES);
    const old = document.getElementById('bkCard'); if (old) old.remove();
    EV = eventOf(b); const st = EV.st && EV.st.rounds ? EV.st : null, adm = isAdmin(), me = b.me;
    let body = '';
    if (!st) {
      body = adm ? `<p class="lbl">When sign-ups close, make the groups. The app shuffles everyone into groups of 4.</p><button class="btn primary block mt" id="bkMake" type="button" ${EV.signups.length >= 2 ? '' : 'disabled'}>Make groups from ${EV.signups.length} sign-up${EV.signups.length === 1 ? '' : 's'}</button>`
        : '<p class="lbl">Groups are made when the series starts at 11:30 PM ET. Check back here to follow your group live.</p>';
    } else {
      const multi = st.rounds.length > 1;
      st.rounds.forEach((round, r) => {
        body += `<div class="bk-stage">${multi ? 'Round ' + (r + 1) + ' · ' : ''}Groups</div>`;
        body += round.groups.map((gr, g) => `<div class="bk-group"><div class="bk-gh"><b>${esc(gr.name)}</b>${gr.winner ? `<span class="chip gold">${I.trophy} @${esc(gr.winner)}</span>` : `<span class="lbl">${alive(gr.players).length} left</span>`}</div>${gr.players.map((p, i) => rowStrike(p, `r${r}.g${g}.p${i}`, adm, me)).join('')}</div>`).join('');
      });
      const f = st.final;
      if (f && f.type === 'bo') body += `<div class="bk-stage">Final · 1v1, best of 5</div>` + boBlock('Final', f, 'f', adm, me);
      if (f && f.type === 'strikes') body += `<div class="bk-stage">Final · 1v1v1, 3 strikes</div><div class="bk-group">${f.players.map((p, i) => rowStrike(p, `f.p${i}`, adm, me)).join('')}</div>`;
      if (f && f.type === 'semis') {
        body += `<div class="bk-stage">Semifinals · 1v1, best of 3</div>` + f.semis.map((m, k) => boBlock('Semifinal ' + (k + 1), m, 'sm' + k, adm, me)).join('');
        if (f.final) body += `<div class="bk-stage">Final · 1v1, best of 5</div>` + boBlock('Final', f.final, 'ff', adm, me);
      }
      if (st.champion) body += `<div class="bk-champ">${I.trophy}<div><b>@${esc(st.champion)} wins the Reset Series</b><div class="lbl">Prize: ${esc(((b.prizes || {}).reset) || 'Leopard (15K)')}</div></div></div>`;
      if (adm) body += `<p class="tiny dim mt">Tap Strike on whoever finishes last in each battle. Group winners move on by themselves.</p><button class="btn sm block mt" id="bkRedo" type="button">Start the bracket over</button>`;
    }
    resetCard.insertAdjacentHTML('afterend', `<div class="card" id="bkCard"><div class="chead"><div><h3>Reset Series bracket</h3><div class="lbl">${ET(EV.we, { weekday: 'long', month: 'short', day: 'numeric' })} · 11:30 PM ET</div></div>${st && !st.champion ? '<span class="chip red rm-live"><i></i>Live</span>' : ''}</div>${body}</div>`);
    const card = document.getElementById('bkCard');
    const mk = card.querySelector('#bkMake');
    if (mk) mk.onclick = async () => { mk.disabled = true; await save(EV.we, settle({ rounds: [{ groups: makeGroups(EV.signups.map(p => p.handle)) }], final: null, champion: null, made_at: new Date().toISOString() }), null); };
    const redo = card.querySelector('#bkRedo');
    if (redo) redo.onclick = () => sheet(`<h3>Start the bracket over?</h3><p class="lbl mt">This clears every group, strike and result for this series.</p><button class="btn primary block mt" id="bkYes" type="button">Clear and start over</button><button class="btn block mt" data-close type="button">Cancel</button>`, (el, close) => { el.querySelector('#bkYes').onclick = async () => { close(); await save(EV.we, {}, null); }; });
    card.querySelectorAll('[data-act]').forEach(x => x.onclick = () => { card.querySelectorAll('[data-act]').forEach(y => y.disabled = true); act(x.dataset.act, x.dataset.path); });
  }

  async function act(a, path) {
    const prev = EV.st && EV.st.champion, st = JSON.parse(JSON.stringify(EV.st));
    const step = a.endsWith('+') ? 1 : -1;
    const m = path.match(/^r(\d+)\.g(\d+)\.p(\d+)$/), fm = path.match(/^f\.p(\d+)$/);
    if (m) { const p = st.rounds[+m[1]].groups[+m[2]].players[+m[3]]; p.s = Math.max(0, Math.min(OUT, p.s + step)); }
    else if (fm) { const p = st.final.players[+fm[1]]; p.s = Math.max(0, Math.min(OUT, p.s + step)); }
    else { const [k, side] = path.split('.'); const match = k === 'f' ? st.final : k === 'ff' ? st.final.final : st.final.semis[+k.slice(2)]; match['w' + side] = Math.max(0, (match['w' + side] || 0) + step); }
    await save(EV.we, settle(st), prev);
  }

  async function save(we, st, prevChamp) {
    const { error } = await sb.rpc('gallery_bracket_save', { p_week_end: we, p_state: st });
    if (error) { err(error); if (ui.galleryReload) await ui.galleryReload(); return; }
    if (st && st.champion && st.champion !== prevChamp) {
      const r = await sb.rpc('gallery_set_winner', { p_week_end: we, p_kind: 'reset', p_handle: st.champion });
      if (!r.error) toast('@' + st.champion + ' wins the Reset Series. They got a notification.');
    }
    if (ui.galleryReload) await ui.galleryReload();
  }

  ui.afterGallery = renderBracket;
  const _g = P.gallery;
  if (_g) P.gallery = async (...a) => {
    await _g(...a);
    const r0 = S.route;
    const t = setInterval(async () => {
      if (S.route !== r0) return clearInterval(t);
      if (!document.getElementById('bkCard') || document.querySelector('#bkCard [data-act]:disabled:not([data-path])')) return;
      if (!(EV && EV.st && EV.st.rounds) || isAdmin()) return;
      try { if (ui.galleryReload) await ui.galleryReload(); } catch (e) {}
    }, 20000);
    S.leave = () => clearInterval(t);
  };
})();

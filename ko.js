(function () {
  /* Vizzion: knockout brackets in the app (route #ko/<id>), plus a bracket card on the tournament page.
     The same bracket is shown read-only at cup.html?id=<id> for creators who aren't in the app.
     Only admins (the owners) can add creators, redo the draw or add battle wins. */
  const { sb, $, esc, S, avatar, isAdmin, sheet, toast, err, go, copyText, empty } = Vz;
  const P = Vz.pages;
  const KO = window.KO;
  const pub = id => location.origin + location.pathname.replace(/[^/]*$/, '') + 'cup.html?id=' + id;
  let tick = null;
  const load = id => sb.from('ko_brackets').select('*').eq('id', id).maybeSingle();

  /* read the latest copy, change it, save it (so two owners editing don't undo each other); returns the new state */
  async function change(id, fn) {
    const { data, error } = await load(id);
    if (error || !data) { err(error || { message: 'Bracket not found' }); return null; }
    const st = KO.fix(data.state);
    const msg = fn(st);
    if (msg === false) return null;
    const save = { seed: st.seed, locked: !!st.locked, slots: st.slots, sc: st.sc };
    const r = await sb.from('ko_brackets').update({ state: save, updated_at: new Date().toISOString() }).eq('id', id).select('id');
    if (r.error) { err(r.error); return null; }
    if (!r.data || !r.data.length) { err({ message: 'Only the owners can change the bracket' }); return null; }
    if (msg) toast(msg);
    P.ko(id);
    return st;
  }

  function addSheet(id, st) {
    const ags = [...new Set(st.slots.filter(Boolean).map(p => p.ag))];
    const open = KO.SIZE - st.slots.filter(Boolean).length;
    sheet(`<h3>Add creators</h3>
      <p class="lbl mt">${open} open spot${open === 1 ? '' : 's'}. Paste TikTok usernames, one per line or separated by spaces. They don't need the app.</p>
      <label class="lbl mt2" for="koAg" style="display:block">Agency</label>
      <input class="inp mt" id="koAg" list="koAgs" placeholder="Agency name">
      <datalist id="koAgs">${['Vizzion', ...ags.filter(a => a !== 'Vizzion')].map(a => `<option value="${esc(a)}">`).join('')}</datalist>
      <label class="lbl mt2" for="koHs" style="display:block">Usernames</label>
      <textarea class="inp mt" id="koHs" rows="6" placeholder="@username" style="resize:vertical"></textarea>
      <p class="tiny dim mt">${KO.started(st) ? 'Battles have started, so new creators go into the open spots as they are.' : 'First-round matches stay between different agencies where possible. Nobody already placed gets moved.'}</p>
      <div class="row mt2" style="gap:8px"><button class="btn primary" id="koGo">Add</button><button class="btn ghost" data-close>Cancel</button></div>`, (el, close) => {
      el.querySelector('#koGo').onclick = () => {
        const ag = el.querySelector('#koAg').value.trim();
        const hs = el.querySelector('#koHs').value.split(/[\s,]+/).map(KO.norm).filter(Boolean);
        if (!ag) return toast('Type the agency name');
        if (!hs.length) return toast('Paste at least one username');
        close();
        change(id, s => {
          const r = KO.add(s, hs.map(h => ({ h, ag })));
          const bits = [r.added.length + ' added'];
          if (r.dup.length) bits.push(r.dup.length + ' already in');
          if (r.full.length) bits.push(r.full.length + " didn't fit: " + r.full.map(h => '@' + h).join(', '));
          return r.added.length ? bits.join(' · ') : (toast(bits.join(' · ')), false);
        });
      };
    });
  }

  /* score keeper for one series: + after each battle, − to fix a mistake */
  async function matchSheet(id, r, i) {
    const { data } = await load(id);
    if (!data) return;
    const autoRows = async () => ((await sb.from('ko_auto_counted').select('winner,battle_at').eq('bracket_id', id).eq('match_key', r + '-' + i).order('battle_at')).data || []);
    let auto = await autoRows();
    const body = st => {
      const [a, b] = KO.pair(st, r, i), [sa, sb] = KO.scoreOf(st, r, i), w = st.win[r + '-' + i], need = KO.NEED(r);
      const row = (h, s) => h ? `<div class="li" style="gap:10px">${avatar(h, 40)}<div style="flex:1;min-width:0"><div class="t" style="overflow:hidden;text-overflow:ellipsis">@${esc(h)}</div><div class="s">${esc(KO.agOf(st, h))}${w === h ? ' · moves on' : ''}</div></div>
          <div class="row" style="gap:6px;align-items:center"><button class="btn sm" data-d="-1" data-h="${esc(h)}" ${s ? '' : 'disabled'} aria-label="Take a battle win away from @${esc(h)}">−</button><b style="min-width:24px;text-align:center;font-size:22px">${s}</b><button class="btn primary sm" data-d="1" data-h="${esc(h)}" ${w || !a || !b ? 'disabled' : ''} aria-label="Add a battle win for @${esc(h)}">+</button></div></div>`
        : `<div class="li"><div class="s">${r === 0 ? 'Open spot' : 'Waiting on the earlier match'}</div></div>`;
      return `<h3>${KO.RN[r]}${r === KO.ROUNDS - 1 ? '' : ' · match ' + (i + 1)}</h3>
        <p class="lbl mt">Best of ${KO.BEST(r)}: first to ${need} battle wins moves on.</p>
        <p class="tiny dim mt">${(a && KO.agOf(st, a) === 'Vizzion') || (b && KO.agOf(st, b) === 'Vizzion') ? 'Battles here count by themselves from tik.tools once the tournament starts. Only tap + for a battle that didn\'t show up, or − to fix one.' : 'Neither creator is with Vizzion, so tik.tools can\'t see these battles. Tap + for whoever won each battle.'}</p>
        <div class="mt2">${row(a, sa)}${row(b, sb)}</div>
        ${auto.length ? `<div class="mt2"><div class="cap">Counted by tik.tools</div>${auto.map(x => `<div class="tiny dim mt">@${esc(x.winner)} won · ${esc(new Date(x.battle_at).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }))} ET</div>`).join('')}</div>` : ''}
        ${w ? `<p class="lbl mt2" style="color:var(--green)">@${esc(w)} wins the series ${Math.max(sa, sb)}–${Math.min(sa, sb)}.</p>` : ''}
        ${r === 0 && !sa && !sb ? [a, b].filter(Boolean).map(h => `<button class="btn no block mt" data-rm="${esc(h)}">Take @${esc(h)} out of the bracket</button>`).join('') : ''}
        <button class="btn ghost block mt2" data-close>Done</button>`;
    };
    sheet(body(KO.fix(data.state)), (el, close) => {
      const wire = () => {
        el.querySelectorAll('[data-close]').forEach(x => x.onclick = close);
        el.querySelectorAll('[data-d]').forEach(btn => btn.onclick = async () => {
          el.querySelectorAll('button').forEach(x => { x.disabled = true; });
          const h = btn.dataset.h, d = +btn.dataset.d;
          const ns = await change(id, s => {
            const before = s.win[r + '-' + i];
            if (!KO.score(s, r, i, h, d)) return (toast('That score can\'t change'), false);
            const after = s.win[r + '-' + i];
            return after && after !== before ? '@' + after + ' moves on' : '';
          });
          const fresh = ns || KO.fix(((await load(id)).data || {}).state);
          auto = await autoRows();
          el.innerHTML = body(fresh); wire();
        });
        el.querySelectorAll('[data-rm]').forEach(btn => btn.onclick = () => {
          const h = btn.dataset.rm; close();
          change(id, s => { const [x, y] = KO.scoreOf(s, 0, i); if (x || y) return (toast('This match already has battles in'), false); KO.remove(s, h); return '@' + h + ' taken out'; });
        });
      };
      wire();
    });
  }

  P.ko = async (id) => {
    id = +id; clearInterval(tick);
    const v = $('view'); const t = $('ptitle'); if (t) t.textContent = 'Bracket';
    if (!v.querySelector('.ko')) v.innerHTML = `<div class="card"><div class="lbl">Loading the bracket…</div></div>`;
    const { data: b, error } = await load(id);
    if (!String(S.route || '').startsWith('ko')) return;
    if (error || !b) { v.innerHTML = `<div class="card">${empty('cup', 'Bracket not found', '')}</div>`; return; }
    const st = KO.fix(b.state), admin = isAdmin();
    let host = $('koHost');
    if (!host) {
      v.innerHTML = `<div class="fade"><div id="koHost"></div><div id="koTools"></div></div>`;
      host = $('koHost');
    }
    KO.mount(host, b, { admin, kicker: admin ? 'Bracket · only owners can edit' : 'Tournament bracket', onMatch: admin ? (r, i) => matchSheet(id, r, i) : null });
    $('koTools').innerHTML = admin ? `<div class="card"><div class="row wrap" style="gap:8px">
        ${st.slots.some(x => !x) ? '<button class="btn primary" id="koAdd">Add creators</button>' : ''}
        <button class="btn" id="koLink">Copy public link</button>
        ${KO.started(st) || st.locked ? '' : '<button class="btn ghost" id="koDraw">Redo the draw</button>'}</div>
        <p class="tiny dim mt">${st.locked ? 'The matchups are seeded, so they stay as they are. ' : ''}Battles with a Vizzion creator are scored by themselves from tik.tools once it starts. Tap a match to add battle wins by hand, fix a score or take a creator out. The public link shows only this bracket, no app, and anyone can open it without signing in.</p></div>` : '';
    const add = $('koAdd'); if (add) add.onclick = () => addSheet(id, st);
    const lk = $('koLink'); if (lk) lk.onclick = () => copyText(pub(id), 'Public link copied');
    const dr = $('koDraw'); if (dr) dr.onclick = () => sheet(`<h3>Redo the draw?</h3><p class="lbl mt">Everyone gets new first-round opponents. Matches stay between different agencies where possible.</p><div class="row mt2" style="gap:8px"><button class="btn primary" id="koYes">Redo the draw</button><button class="btn ghost" data-close>Cancel</button></div>`, (el, close) => {
      el.querySelector('#koYes').onclick = () => { close(); change(id, s => { if (KO.started(s)) return (toast('Battles have already started'), false); s.seed = Math.floor(Math.random() * 1e9); KO.redraw(s); return 'New draw made'; }); };
    });
    tick = setInterval(async () => {
      if (!String(S.route || '').startsWith('ko')) return clearInterval(tick);
      const sh = document.getElementById('sheet'); if (sh && !sh.classList.contains('hide')) return;
      const { data } = await load(id);
      if (data && data.updated_at !== b.updated_at && String(S.route || '').startsWith('ko')) P.ko(id);
    }, 30000);
    S.leave = () => clearInterval(tick);
  };

  /* a bracket card at the top of the tournament page */
  const _tour = P.tournaments;
  if (_tour) P.tournaments = async (id, ...a) => {
    const out = await _tour(id, ...a);
    if (id) try {
      const { data } = await sb.from('ko_brackets').select('id,name,starts_at,state').eq('tournament_id', +id).maybeSingle();
      if (data && String(S.route) === 'tournaments/' + id && !document.getElementById('koCard')) {
        const st = KO.fix(data.state), n = st.slots.filter(Boolean).length, champ = st.win[(KO.ROUNDS - 1) + '-0'];
        const hostEl = $('view').querySelector('.fade') || $('view');
        hostEl.insertAdjacentHTML('afterbegin', `<div class="card click" id="koCard" role="link" tabindex="0">
          <div class="row between" style="gap:10px"><div><div class="cap">Bracket</div><h3 style="font-size:19px;margin-top:6px">${champ ? 'Champion: @' + esc(champ) : esc(n === KO.SIZE ? 'All ' + KO.SIZE + ' creators are in' : n + ' of ' + KO.SIZE + ' creators in')}</h3>
          <div class="lbl">Best of 3 · Championship best of 5${data.starts_at ? ' · ' + esc(KO.whenET(new Date(data.starts_at))) : ''}</div></div>
          <span class="link" style="white-space:nowrap">See bracket ›</span></div></div>`);
        const c = $('koCard'); c.onclick = () => go('ko/' + data.id); c.onkeydown = e => { if (e.key === 'Enter') go('ko/' + data.id); };
      }
    } catch (e) {}
    return out;
  };
})();

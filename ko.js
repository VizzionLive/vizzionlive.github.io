(function () {
  /* Vizzion: knockout brackets in the app (route #ko/<id>), plus a bracket card on the tournament page.
     The same bracket is shown read-only at cup.html?id=<id> for creators who aren't in the app.
     Only admins (the owners) can add creators, redo the draw or enter winners. */
  const { sb, $, esc, S, avatar, isAdmin, sheet, toast, err, go, copyText, empty } = Vz;
  const P = Vz.pages;
  const KO = window.KO;
  const pub = id => location.origin + location.pathname.replace(/[^/]*$/, '') + 'cup.html?id=' + id;
  let view = { id: null, tab: null }, tick = null;
  const load = id => sb.from('ko_brackets').select('*').eq('id', id).maybeSingle();

  /* read the latest copy, change it, save it (so two owners editing don't undo each other) */
  async function change(id, fn) {
    const { data, error } = await load(id);
    if (error || !data) return err(error || { message: 'Bracket not found' });
    const st = KO.fix(data.state);
    const msg = fn(st);
    if (msg === false) return;
    const r = await sb.from('ko_brackets').update({ state: st, updated_at: new Date().toISOString() }).eq('id', id).select('id');
    if (r.error) return err(r.error);
    if (!r.data || !r.data.length) return err({ message: 'Only the owners can change the bracket' });
    if (msg) toast(msg);
    P.ko(id);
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
      <p class="tiny dim mt">${KO.started(st) ? 'Results are in, so new creators go into the open spots as they are.' : 'The draw is set up so first-round matches are between different agencies. Nobody already placed gets moved.'}</p>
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

  function pickSheet(id, st, r, i, h) {
    const [a, b] = KO.pair(st, r, i), w = st.win[r + '-' + i];
    const both = a && b;
    const canRemove = r === 0 && !w;
    sheet(`<h3>${r === KO.ROUNDS - 1 ? 'Final' : KO.RN[r] + ' · Match ' + (i + 1)}</h3>
      <p class="lbl mt">@${esc(a || 'open spot')} vs @${esc(b || 'open spot')}</p>
      <div class="mt2" style="display:flex;flex-direction:column;gap:8px">
        ${both && w !== h ? `<button class="btn primary block" id="koWin">@${esc(h)} won</button>` : ''}
        ${w ? `<button class="btn block" id="koUndo">Undo this result</button>` : ''}
        ${!both && !w ? `<p class="tiny dim">The winner can be entered once both creators are in this match.</p>` : ''}
        ${canRemove ? `<button class="btn no block" id="koRm">Take @${esc(h)} out of the bracket</button>` : ''}
        <button class="btn ghost block" data-close>Cancel</button>
      </div>`, (el, close) => {
      const on = (sel, fn) => { const x = el.querySelector(sel); if (x) x.onclick = () => { close(); fn(); }; };
      on('#koWin', () => change(id, s => { const [x, y] = KO.pair(s, r, i); if (h !== x && h !== y) return (toast('This match changed, try again'), false); KO.setWin(s, r, i, h); return '@' + h + ' moves on'; }));
      on('#koUndo', () => change(id, s => { KO.setWin(s, r, i, null); return 'Result removed'; }));
      on('#koRm', () => change(id, s => { if (s.win['0-' + i]) return (toast('This match already has a result'), false); KO.remove(s, h); return '@' + h + ' taken out'; }));
    });
  }

  P.ko = async (id) => {
    id = +id; clearInterval(tick);
    const v = $('view'); const t = $('ptitle'); if (t) t.textContent = 'Bracket';
    if (view.id !== id) view = { id, tab: null };
    if (!v.querySelector('.ko')) v.innerHTML = `<div class="card"><div class="lbl">Loading the bracket…</div></div>`;
    const { data: b, error } = await load(id);
    if (!String(S.route || '').startsWith('ko')) return;
    if (error || !b) { v.innerHTML = `<div class="card">${empty('cup', 'Bracket not found', '')}</div>`; return; }
    const st = KO.fix(b.state), admin = isAdmin();
    const draw = () => {
      const tools = admin ? `<div class="card"><div class="row wrap" style="gap:8px">
          <button class="btn primary" id="koAdd">Add creators</button>
          <button class="btn" id="koLink">Copy public link</button>
          ${KO.started(st) ? '' : '<button class="btn ghost" id="koDraw">Redo the draw</button>'}</div>
          <p class="tiny dim mt">Tap a creator to mark the winner or take her out. The public link shows only this bracket, no app, and anyone can open it without signing in.</p></div>` : '';
      v.innerHTML = `<div class="fade">${KO.render(b, { tab: view.tab, admin, av: h => avatar(h, 34), kicker: admin ? 'Bracket · only owners can edit' : 'Tournament bracket' })}${tools}</div>`;
      v.querySelectorAll('[data-kt]').forEach(x => x.onclick = () => { view.tab = +x.dataset.kt; draw(); });
      v.querySelectorAll('[data-pick]').forEach(x => x.onclick = () => { const [r, i, h] = x.dataset.pick.split('|'); pickSheet(id, st, +r, +i, h); });
      const add = $('koAdd'); if (add) add.onclick = () => addSheet(id, st);
      const lk = $('koLink'); if (lk) lk.onclick = () => copyText(pub(id), 'Public link copied');
      const dr = $('koDraw'); if (dr) dr.onclick = () => sheet(`<h3>Redo the draw?</h3><p class="lbl mt">Everyone gets new first-round opponents. Matches stay between different agencies where possible.</p><div class="row mt2" style="gap:8px"><button class="btn primary" id="koYes">Redo the draw</button><button class="btn ghost" data-close>Cancel</button></div>`, (el, close) => {
        el.querySelector('#koYes').onclick = () => { close(); change(id, s => { if (KO.started(s)) return (toast('Results are already in'), false); s.seed = Math.floor(Math.random() * 1e9); KO.redraw(s); return 'New draw made'; }); };
      });
    };
    draw();
    tick = setInterval(async () => {
      if (!String(S.route || '').startsWith('ko')) return clearInterval(tick);
      if (!document.getElementById('sheet') || !document.getElementById('sheet').classList.contains('hide')) return;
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
        const host = $('view').querySelector('.fade') || $('view');
        host.insertAdjacentHTML('afterbegin', `<div class="card click" id="koCard" role="link" tabindex="0">
          <div class="row between" style="gap:10px"><div><div class="cap">Bracket</div><h3 style="font-size:19px;margin-top:6px">${champ ? 'Champion: @' + esc(champ) : esc(n + ' of ' + KO.SIZE + ' creators in')}</h3>
          <div class="lbl">1v1 knockout${data.starts_at ? ' · ' + esc(KO.whenET(new Date(data.starts_at))) : ''}</div></div>
          <span class="link" style="white-space:nowrap">See bracket ›</span></div></div>`);
        const c = $('koCard'); c.onclick = () => go('ko/' + data.id); c.onkeydown = e => { if (e.key === 'Enter') go('ko/' + data.id); };
      }
    } catch (e) {}
    return out;
  };
})();

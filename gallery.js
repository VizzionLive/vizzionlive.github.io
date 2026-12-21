(function () {
  /* Vizzion: weekly gallery races (Gallery Reset Series sign-ups + A/B/C league gallery race) */
  const { sb, $, esc, I, ico, empty, S, avatar, isAdmin, sheet, go, toast, err } = Vz;
  const P = Vz.pages; const ui = Vz.ui = Vz.ui || {};
  const ET = (d, o) => new Date(d).toLocaleString('en-US', Object.assign({ timeZone: 'America/New_York' }, o));
  const LG = { A: ['gold', 'A League'], B: ['blue', 'B League'], C: ['teal', 'C League'] };
  const left = to => { const ms = new Date(to) - Date.now(); if (ms <= 0) return 'now'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m + 'm'; };
  const sameDay = we => ET(we, { year: 'numeric', month: 'numeric', day: 'numeric' }) === ET(Date.now(), { year: 'numeric', month: 'numeric', day: 'numeric' });
  const when = we => (sameDay(we) ? 'Tonight' : ET(we, { weekday: 'short', month: 'short', day: 'numeric' })) + ' · 11:30 PM ET';
  // League race: the gallery has to be filled by Wednesday 11:59 PM ET (the database enforces it too)
  const raceDl = we => new Date(new Date(we).getTime() - 4 * 864e5 + 29 * 6e4 + 59e3);
  const raceDlTxt = we => ET(raceDl(we), { weekday: 'long', month: 'short', day: 'numeric' }) + ' · 11:59 PM ET';
  const raceClosed = we => Date.now() > raceDl(we).getTime();
  const tm = d => ET(d, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  const dayLbl = we => new Date(we) - Date.now() > 6 * 864e5 ? ET(we, { weekday: 'short', month: 'short', day: 'numeric' }) : ET(we, { weekday: 'long' });
  let B = null;

  async function load() { const { data, error } = await sb.rpc('gallery_board'); if (error) throw error; B = data; return data; }
  ui.galleryReload = async () => { await load(); if (String(S.route || '').startsWith('gallery')) render(); };

  function people(list) {
    if (!list || !list.length) return '<div class="lbl">Nobody yet. Be the first.</div>';
    return `<div class="gr-people">${list.slice(0, 30).map(p => `<span class="gr-p">${avatar(p.handle, 28, p.avatar)}<span>${esc(p.name || '@' + p.handle)}</span></span>`).join('')}${list.length > 30 ? `<span class="lbl">+${list.length - 30} more</span>` : ''}</div>`;
  }

  function adminClaims(l, b) {
    const cs = (b.claims || []).filter(c => c.league === l && c.status === 'pending');
    if (!cs.length || !isAdmin()) return '';
    return `<div class="gr-claims">${cs.map(c => `<div class="gr-claim"><div style="min-width:0"><b>@${esc(c.handle)}</b><div class="lbl">Claimed ${tm(c.claimed_at)}</div></div><div class="row" style="gap:6px;flex:none"><button class="btn xs" data-pv="${esc(c.proof)}" type="button">Screenshot</button><button class="btn xs primary" data-ok="${c.user_id}" data-we="${c.week_end}" type="button">Approve</button><button class="btn xs" data-no="${c.user_id}" data-we="${c.week_end}" type="button">Reject</button></div></div>`).join('')}</div>`;
  }

  function raceBlock(l, b) {
    const [c, name] = LG[l], w = (b.winners || {})[l], top = (b.races || {})[l] || [], pz = (b.prizes || {})[l] || '';
    const rows = top.filter(r => r.lit > 0 || r.done).slice(0, 5).map(r => {
      const pc = r.total ? Math.round(r.lit / r.total * 100) : 0;
      return `<div class="gr-row ${r.handle === b.me ? 'me' : ''}">${avatar(r.handle, 28, r.avatar)}<div class="gr-rm"><div class="row between" style="gap:8px"><b>@${esc(r.handle)}</b><span class="lbl">${r.done ? 'Filled ' + tm(r.done) : r.lit + ' / ' + r.total}</span></div><div class="prog ${r.done ? 'gold' : ''}"><i style="width:${pc}%"></i></div></div></div>`;
    }).join('');
    return `<div class="gr-race">
      <div class="row between" style="gap:8px"><div class="row" style="gap:8px"><span class="lgb ${c}">${I.medal}${l}</span><b>${name}</b></div><span class="chip gold">${esc(pz)}</span></div>
      ${w ? `<div class="gr-win">${I.trophy}<span><b>@${esc(w.handle)}</b> filled it first${w.won_at ? ' · ' + tm(w.won_at) : ''}</span></div>` : '<div class="lbl" style="margin:6px 0 2px">Open. Nobody has filled it yet this week.</div>'}
      ${rows}${adminClaims(l, b)}
    </div>`;
  }

  function render() {
    const b = B, isCreator = b.can_enter != null ? !!b.can_enter : b.role === 'creator', pz = b.prizes || {}, SW = b.series_week || b.week_end, SL = b.series_last || b.last_week_end, lw = b.series_last_winner || (b.last_winners || {}).reset;
    const reset = `<div class="card">
      <div class="chead"><div class="row" style="gap:12px">${ico('gift', 'p', true)}<div><h3>Gallery Reset Series</h3><div class="lbl">Every Sunday at 11:30 PM ET, when the gift gallery resets</div></div></div></div>
      <div class="gr-prize"><span>Winner gets</span><b>${esc(pz.reset || 'Leopard (15K)')}</b></div>
      <div class="row between wrap mt" style="gap:10px"><div><div class="lbl">Next one</div><div class="gr-when">${when(SW)}</div></div><span class="chip blue">${I.clock} in ${left(SW)}</span></div>
      ${isCreator ? (b.signed_up ? `<div class="gr-in mt">${I.check}<span>You're signed up</span></div><button class="btn block sm mt" id="grOut" type="button">Can't make it</button>` : `<button class="btn primary block mt" id="grIn" type="button">Sign me up</button>`) : `<button class="btn primary block mt" type="button" disabled>Sign me up</button><p class="tiny dim" style="margin:6px 0 0">Creators sign up with this button. You're seeing the ${b.role} view.</p>`}
      <h4 class="gr-h">${b.signups.length} signed up</h4>
      ${people(b.signups)}
      ${lw ? `<div class="gr-win">${I.trophy}<span><b>@${esc(lw.handle)}</b> won last week${lw.prize ? ' · ' + esc(lw.prize) : ''}</span></div>` : ''}
      ${isAdmin() && ((b.last_signups || []).length || lw) ? `<div class="gr-admin mt"><div class="lbl">Owner tools</div><button class="btn sm block mt" id="grPick" type="button">${lw ? 'Change' : 'Pick'} the winner for ${ET(SL, { weekday: 'short', month: 'short', day: 'numeric' })}</button></div>` : ''}
    </div>`;
    const races = `<div class="card">
      <div class="chead"><div class="row" style="gap:12px">${ico('trophy', 'g', true)}<div><h3>League gallery race</h3><div class="lbl">First to light every gift in their league's gallery by Wednesday night wins</div></div></div></div>
      <div class="gr-races">${['A', 'B', 'C'].map(l => raceBlock(l, b)).join('')}</div>
      <p class="tiny dim mt">Lit every gift? Tap the button and add a screenshot of your full gallery. The first approved claim in each league wins. Your gallery has to be full by ${raceDlTxt(b.week_end)} to count${raceClosed(b.week_end) ? ' (closed for this week, the next race starts after the Sunday reset)' : ''}.</p>
      ${isCreator ? (b.my_claim ? `<div class="gr-in mt ${b.my_claim.status}">${I.check}<span>${b.my_claim.status === 'approved' ? 'You won the ' + b.my_claim.league + ' League race' : b.my_claim.status === 'rejected' ? 'Your claim wasn\u2019t approved' : 'Claim sent for ' + b.my_claim.league + ' League. Waiting for review'}</span></div>` : '') + (!b.my_claim || b.my_claim.status === 'rejected' ? (raceClosed(b.week_end) ? '<div class="lbl mt">Claims closed Wednesday night. The next race starts after the Sunday reset.</div>' : '<button class="btn primary block mt" id="grClaim" type="button">I filled my gallery</button>') : '') : ''}
    </div>`;
    const hist = (b.history || []).length ? `<div class="card"><h3 class="mb">Past winners</h3>${b.history.map(h => `<div class="gr-hrow"><span class="lbl">${ET(h.week_end, { month: 'short', day: 'numeric' })}</span><span>${h.kind === 'reset' ? 'Reset Series' : h.kind + ' League'}</span><b>@${esc(h.handle)}</b><span class="lbl">${esc(h.prize || '')}</span></div>`).join('')}</div>` : '';
    $('view').innerHTML = `<div class="fade">${reset}${races}${hist}</div>`;
    if (ui.afterGallery) { try { ui.afterGallery(B); } catch (e) { console.error(e); } }
    const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
    on('grIn', () => setSign(true));
    on('grOut', () => setSign(false));
    on('grPick', () => pick(B.series_last || B.last_week_end, B.last_signups || []));
    on('grClaim', claimSheet);
    document.querySelectorAll('#view [data-pv]').forEach(x => x.onclick = async () => { const { data, error } = await sb.storage.from('proofs').createSignedUrl(x.dataset.pv, 300); if (error) return err(error); sheet(`<img src="${esc(data.signedUrl)}" alt="Gallery screenshot" style="width:100%;border-radius:16px"><button class="btn block mt" data-close>Close</button>`); });
    document.querySelectorAll('#view [data-ok], #view [data-no]').forEach(x => x.onclick = async () => { const ok = !!x.dataset.ok; x.disabled = true; const { error } = await sb.rpc('gallery_review', { p_week_end: x.dataset.we, p_user: x.dataset.ok || x.dataset.no, p_ok: ok }); if (error) { x.disabled = false; return err(error); } toast(ok ? 'Approved. They\u2019re the winner and got a notification.' : 'Rejected. They got a notification.'); await load(); render(); });
  }

  async function claimSheet() {
    let mine = 'B';
    try { const { data } = await sb.rpc('league_info', { p_handle: B.me }); const L = String((data && data.league) || '')[0]; if (['A', 'B', 'C'].includes(L)) mine = L; } catch (e) {}
    sheet(`<h3>I filled my gallery</h3><p class="lbl mt">Pick your league and add a screenshot that shows every gift lit.</p>
      <div class="seg full mt" id="grL">${['A', 'B', 'C'].map(l => `<button type="button" data-l="${l}" class="${l === mine ? 'on' : ''}">${l} League</button>`).join('')}</div>
      <label class="fld mt"><span>Screenshot of your gallery</span><input id="grF" type="file" accept="image/*"></label>
      <div class="err" id="grE"></div>
      <button class="btn primary block" id="grSend" type="button">Send for review</button>`, (el, close) => {
      let lg = mine;
      el.querySelectorAll('#grL button').forEach(x => x.onclick = () => { lg = x.dataset.l; el.querySelectorAll('#grL button').forEach(y => y.classList.toggle('on', y === x)); });
      el.querySelector('#grSend').onclick = async () => {
        const f = el.querySelector('#grF').files[0], E = el.querySelector('#grE'), btn = el.querySelector('#grSend'); E.textContent = '';
        if (!f) { E.textContent = 'Add a screenshot of your full gallery.'; return; }
        btn.disabled = true; btn.textContent = 'Sending\u2026';
        const ext = ((f.name || '').split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const path = S.me.id + '/gallery-' + Date.now() + '.' + ext;
        const up = await sb.storage.from('proofs').upload(path, f, { upsert: true });
        if (up.error) { E.textContent = up.error.message; btn.disabled = false; btn.textContent = 'Send for review'; return; }
        const { error } = await sb.rpc('gallery_claim', { p_league: lg, p_proof: path });
        if (error) { E.textContent = error.message; btn.disabled = false; btn.textContent = 'Send for review'; return; }
        close(); toast('Sent. You\u2019ll get a notification when it\u2019s reviewed.'); await load(); render();
      };
    });
  }

  async function setSign(v) {
    const { error } = await sb.rpc('gallery_signup', { p_on: v });
    if (error) return err(error);
    toast(v ? "You're signed up for Sunday" : 'Removed. You can sign up again before Sunday.');
    await load(); render();
  }

  function pick(we, list) {
    sheet(`<h3>Gallery Reset Series winner</h3><p class="lbl mt">${ET(we, { weekday: 'long', month: 'short', day: 'numeric' })} · 11:30 PM ET</p>
      ${list.length ? `<div class="gr-pick mt">${list.map(p => `<button class="btn sm block" data-h="${esc(p.handle)}" type="button">@${esc(p.handle)}</button>`).join('')}</div>` : '<p class="lbl mt">Nobody signed up for this one.</p>'}
      <label class="fld mt"><span>Or type a username</span><input id="grH" placeholder="@username" autocapitalize="off" autocorrect="off"></label>
      <button class="btn primary block" id="grSave" type="button">Save winner</button>`, (el, close) => {
      const save = async h => {
        if (!h || !String(h).trim()) return toast('Pick a winner');
        const { error } = await sb.rpc('gallery_set_winner', { p_week_end: we, p_kind: 'reset', p_handle: h });
        if (error) return err(error);
        close(); toast('Winner saved. They got a notification.'); await load(); render();
      };
      el.querySelectorAll('[data-h]').forEach(x => x.onclick = () => save(x.dataset.h));
      el.querySelector('#grSave').onclick = () => save(el.querySelector('#grH').value);
    });
  }

  P.gallery = async () => {
    const r = S.route;
    $('view').innerHTML = Vz.skel ? Vz.skel() : '';
    try { await load(); } catch (e) { $('view').innerHTML = empty('gift', "Couldn't load gallery races", (e && e.message) || ''); return; }
    if (S.route !== r) return;
    render();
  };

  async function promo(where) {
    if (!S.me || document.getElementById('grHome')) return;
    const r = S.route; const { data: b } = await sb.rpc('gallery_board');
    if (!b || S.route !== r) return;
    const SW = b.series_week || b.week_end, creator = b.can_enter != null ? !!b.can_enter : S.me.role === 'creator', ms = new Date(SW) - Date.now();
    
    const v = document.querySelector('#view .fade') || $('view'), first = v.querySelector('.card, .hero');
    const sub = (sameDay(SW) ? 'Tonight' : dayLbl(SW)) + ' at 11:30 PM ET · winner gets a ' + esc((b.prizes || {}).reset || 'Leopard (15K)');
    const prize = esc((b.prizes || {}).reset || 'Leopard (15K)'), n = (b.signups || []).length;
    const btnHtml = creator ? (b.signed_up ? `<div class="gr-in mt">${I.check}<span>You're signed up</span></div>` : '<button class="btn primary block mt" id="grHomeIn" type="button">Sign up</button>') : '<button class="btn primary block mt" id="grHomeStaff" type="button">Sign up</button>';
    const html = `<div class="card gr-promo" id="grHome"><div class="row" style="gap:12px;align-items:flex-start">${ico('gift', 'p', true)}<div style="flex:1;min-width:0"><div class="gr-k">Gift Gallery Reset Series</div><div class="gr-pt">Sign up · winner gets a ${prize}</div><div class="lbl">${sameDay(SW) ? 'Tonight' : dayLbl(SW)} at 11:30 PM ET · ${n} signed up</div></div></div>${btnHtml}</div>`;
    if (where === 'home' && first) first.insertAdjacentHTML('afterend', html); else v.insertAdjacentHTML('afterbegin', html);
    const st = document.getElementById('grHomeStaff');
    if (st) st.onclick = e => { e.stopPropagation(); toast("Creators tap this to sign up. You're signed in as " + (S.me.role === 'admin' ? 'an admin' : 'a manager') + '.'); };
    const btn = document.getElementById('grHomeIn');
    if (btn) btn.onclick = async e => { e.stopPropagation(); const { error } = await sb.rpc('gallery_signup', { p_on: true }); if (error) return err(error); toast("You're signed up for Sunday"); btn.outerHTML = `<div class="gr-in mt">${I.check}<span>You're signed up</span></div>`; };
    document.getElementById('grHome').onclick = e => { if (!e.target.closest('button')) go('gallery'); };
  }
  /* sign-up card on Tournaments (always) and Home (Friday until the reset) */
  const _tour = P.tournaments;
  if (_tour) P.tournaments = async (...a) => { await _tour(...a); try { await promo('tournaments'); } catch (e) {} };
  const _home = P.home;
  if (_home) P.home = async (...a) => { await _home(...a); try { await promo('home'); } catch (e) {} };
})();

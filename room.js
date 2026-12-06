(function () {
  /* Vizzion: Training room (group calls with screen share, powered by Daily Prebuilt) */
  const { sb, $, esc, I, ico, empty, S, avatar, sheet, go, toast, err, isSupporter } = Vz;
  const P = Vz.pages;
  const LIB = 'https://cdn.jsdelivr.net/npm/@daily-co/daily-js@0.95.0';
  let R = null, call = null, beat = null;

  async function info() { const { data, error } = await sb.rpc('room_info'); if (error) throw error; R = data; return data; }
  function loadLib() {
    if (window.Daily || window.DailyIframe) return Promise.resolve();
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = LIB; s.crossOrigin = 'anonymous'; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the call. Check your connection and try again.")); document.head.appendChild(s); });
  }
  const ping = v => sb.rpc('room_ping', { p_in: v }).then(() => {}, () => {});
  window.addEventListener('pagehide', () => { if (call) ping(false); });

  async function join() {
    if (call) { const w = document.getElementById('rmCall'); if (w) w.classList.remove('hide'); return; }
    try { if (!R) await info(); } catch (e) { return err(e); }
    if (!R || !R.url) return toast("The room isn't set up yet");
    try { await loadLib(); } catch (e) { return err(e); }
    const D = window.Daily || window.DailyIframe;
    const wrap = document.createElement('div'); wrap.className = 'rm-call'; wrap.id = 'rmCall';
    wrap.innerHTML = `<div class="rm-bar"><b>${esc(R.title || 'Training room')}</b><button class="btn sm" id="rmLeave" type="button">Leave</button></div><div class="rm-frame" id="rmFrame"></div>`;
    document.body.appendChild(wrap); document.body.style.overflow = 'hidden';
    const end = () => {
      try { if (call) call.destroy(); } catch (e) {}
      call = null; clearInterval(beat); beat = null;
      const w = document.getElementById('rmCall'); if (w) w.remove(); document.body.style.overflow = '';
      ping(false).then(() => { if (S.route === 'room') P.room(); });
    };
    try {
      call = D.createFrame(document.getElementById('rmFrame'), { iframeStyle: { width: '100%', height: '100%', border: '0' }, showLeaveButton: true, showFullscreenButton: true });
    } catch (e) { end(); return err(e); }
    call.on('left-meeting', end);
    call.on('error', e => toast((e && e.errorMsg) || 'The call ran into a problem'));
    document.getElementById('rmLeave').onclick = () => { if (call) call.leave().catch(end); else end(); };
    const name = (S.me.display_name || ('@' + S.me.tiktok_handle)) + (S.me.role === 'admin' ? ' (host)' : '');
    try { await call.join({ url: R.url, userName: name, startVideoOff: true, startAudioOff: true }); }
    catch (e) { toast("Couldn't join the call. Try again."); end(); return; }
    ping(true); beat = setInterval(() => ping(true), 30000);
  }
  Vz.joinRoom = join;

  const statusChip = r => r.live ? '<span class="chip red rm-live"><i></i>Live now</span>' : (r.people || []).length ? `<span class="chip blue">${r.people.length} in the call</span>` : '<span class="chip">Open</span>';

  function render() {
    const r = R, n = (r.people || []).length;
    const ppl = n ? `<div class="gr-people">${r.people.map(p => `<span class="gr-p">${avatar(p.handle, 28, p.avatar)}<span>${esc(p.name || '@' + p.handle)}${p.role === 'admin' ? ' · host' : ''}</span></span>`).join('')}</div>` : "<div class=\"lbl\">Nobody's in the call right now.</div>";
    const host = r.admin ? `<div class="card"><h3 class="mb">Host settings</h3>
      <div class="row wrap" style="gap:8px">${r.live ? '<button class="btn sm" id="rmEnd" type="button">End live</button>' : `<button class="btn primary sm" id="rmLive" type="button" ${r.url ? '' : 'disabled'}>Go live and notify everyone</button><button class="btn sm" id="rmQuiet" type="button" ${r.url ? '' : 'disabled'}>Go live quietly</button>`}</div>
      <label class="fld mt"><span>Room name</span><input id="rmTitle" value="${esc(r.title || 'Training room')}"></label>
      <label class="fld"><span>Daily room link</span><input id="rmUrl" placeholder="https://yourname.daily.co/training-room" value="${esc(r.url || '')}" autocapitalize="off" autocorrect="off"></label>
      <label class="fld"><span>Next training (everyone sees this)</span><input id="rmNext" placeholder="Tuesdays at 8 PM ET" value="${esc(r.next || '')}"></label>
      <button class="btn block" id="rmSave" type="button">Save</button></div>` : '';
    $('view').innerHTML = `<div class="fade">
      <div class="card">
        <div class="chead"><div class="row" style="gap:12px">${ico('users', 'b', true)}<div><h3>${esc(r.title || 'Training room')}</h3><div class="lbl">Group calls for training</div></div></div>${statusChip(r)}</div>
        ${r.next ? `<div class="rm-next">${I.cal}<span><b>Next training:</b> ${esc(r.next)}</span></div>` : ''}
        ${r.url ? `<button class="btn primary block mt" id="rmJoin" type="button">${call ? 'Back to the call' : 'Join the call'}</button>` : "<div class=\"lbl mt\">The room isn't set up yet.</div>"}
        <h4 class="gr-h">In the call${n ? ' · ' + n : ''}</h4>${ppl}
        <p class="tiny dim mt">Your mic and camera start off. Turn them on in the call when you want to talk. To share your screen, join from a computer and tap Share.</p>
      </div>${host}</div>`;
    const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
    const val = id => (document.getElementById(id) || {}).value || '';
    on('rmJoin', join);
    on('rmSave', async () => { const { error } = await sb.rpc('room_set', { p_url: val('rmUrl'), p_title: val('rmTitle'), p_next: val('rmNext') }); if (error) return err(error); toast('Saved'); await info(); render(); });
    on('rmQuiet', async () => { const { error } = await sb.rpc('room_go_live', { p_live: true, p_notify: false }); if (error) return err(error); toast('Live'); await info(); render(); });
    on('rmEnd', async () => { const { error } = await sb.rpc('room_go_live', { p_live: false, p_notify: false }); if (error) return err(error); toast('Ended'); await info(); render(); });
    on('rmLive', () => sheet(`<h3>Go live?</h3><p class="lbl mt">Every creator and manager in the app gets a notification that training is starting.</p><button class="btn primary block mt" id="rmGo" type="button">Go live and notify</button><button class="btn block mt" data-close type="button">Cancel</button>`, (el, close) => {
      el.querySelector('#rmGo').onclick = async () => { const { data, error } = await sb.rpc('room_go_live', { p_live: true, p_notify: true }); if (error) return err(error); close(); toast('Live. ' + (data || 0) + ' people notified.'); await info(); render(); };
    }));
  }

  P.room = async () => {
    const r0 = S.route;
    $('view').innerHTML = Vz.skel ? Vz.skel() : '';
    try { await info(); } catch (e) { $('view').innerHTML = empty('users', "Couldn't load the training room", (e && e.message) || ''); return; }
    if (S.route !== r0) return;
    render();
    const t = setInterval(async () => {
      if (S.route !== r0) return clearInterval(t);
      const a = document.activeElement; if (a && a.closest && a.closest('#view input')) return;
      try { await info(); if (S.route === r0) render(); } catch (e) {}
    }, 20000);
    S.leave = () => clearInterval(t);
  };

  /* banner on Home and Training while a session is live or people are in the call */
  const banner = async () => {
    if (isSupporter() || document.getElementById('rmBanner')) return;
    const r0 = S.route; let r; try { r = await info(); } catch (e) { return; }
    if (S.route !== r0 || !r || !r.url || !(r.live || (r.people || []).length)) return;
    const v = document.querySelector('#view .fade') || $('view'); if (!v) return;
    const n = (r.people || []).length;
    v.insertAdjacentHTML('afterbegin', `<div class="card rm-banner" id="rmBanner"><div class="row" style="gap:12px">${ico('users', 'r')}<div style="flex:1;min-width:0"><b>${esc(r.title || 'Training room')}${r.live ? ' is live' : ''}</b><div class="lbl">${n ? n + ' in the call now' : 'Starting now'}</div></div><button class="btn primary sm" id="rmBannerJoin" type="button">Join</button></div></div>`);
    document.getElementById('rmBannerJoin').onclick = e => { e.stopPropagation(); join(); };
    document.getElementById('rmBanner').onclick = e => { if (!e.target.closest('button')) go('room'); };
  };
  for (const name of ['home', 'learn']) {
    const orig = P[name];
    if (orig) P[name] = async (...a) => { await orig(...a); try { await banner(); } catch (e) {} };
  }
})();

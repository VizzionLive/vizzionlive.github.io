(function () {
  /* Vizzion: fan club card on creators' Home, and keeping fans out of the creator sign-up */
  const { sb, $, esc, I, S, go, toast, fmt, sheet, ico } = Vz;
  const P = Vz.pages;
  const clean = v => String(v || '').trim().replace(/^(https?:\/\/)?(www\.|m\.)?tiktok\.com\//i, '').replace(/^@+/, '').replace(/[\/?#\s].*$/, '');
  const lookup = async q => { const { data } = await sb.rpc('fan_club_lookup', { p_q: clean(q) }); return (data || [])[0] || null; };
  const goJoin = code => { location.href = location.pathname + '?gifter=' + encodeURIComponent(code); };

  function askCreator(title, btn, prefill, onPick) {
    sheet(`<h3>${title}</h3><p class="lbl mt">Type the TikTok username of the creator you support.</p>
      <label class="fld mt"><span>Creator's TikTok username</span><input id="fcQ" placeholder="@creator" autocapitalize="off" autocorrect="off" value="${esc(prefill ? '@' + prefill : '')}"></label>
      <div class="err" id="fcErr"></div><button class="btn fest block" id="fcGo" type="button">${btn}</button>`, (el, close) => {
      const b = el.querySelector('#fcGo');
      b.onclick = async () => {
        el.querySelector('#fcErr').textContent = ''; b.disabled = true;
        try { await onPick(el.querySelector('#fcQ').value, close); } catch (e) { el.querySelector('#fcErr').textContent = e.message || String(e); }
        b.disabled = false;
      };
    });
  }

  /* 1) sign-in screen: a clear way in for fans */
  const card = document.querySelector('#auth .gate-card');
  if (card && !$('fanP')) card.insertAdjacentHTML('afterend', '<p class="gate-sub small" id="fanP">Here to support a creator? <a href="#" id="fanJoin">Join their fan club</a></p>');
  const fj = $('fanJoin');
  if (fj) fj.onclick = e => {
    e.preventDefault();
    askCreator('Join a fan club', `${I.heart} Find their fan club`, '', async q => {
      const c = await lookup(q);
      if (!c) throw new Error("We couldn't find that creator in Vizzion. Check the username.");
      goJoin(c.code);
    });
  };

  /* 2) creator sign-up form: a creator's code usually means this person is a fan */
  let confirmed = false;
  document.addEventListener('submit', async e => {
    if (!e.target || e.target.id !== 'fUp' || confirmed) return;
    const code = (($('upRef') || {}).value || '').trim();
    if (!code) return;
    e.preventDefault(); e.stopImmediatePropagation();
    let c = null; try { c = await lookup(code); } catch (x) {}
    const resubmit = () => { confirmed = true; $('fUp').requestSubmit(); confirmed = false; };
    if (!c || c.role !== 'creator') return resubmit();
    sheet(`<h3>Joining @${esc(c.handle)}'s fan club?</h3><p class="lbl mt">That code belongs to a creator. If you're here to support them, join their fan club. If you're a creator joining Vizzion, keep going.</p>
      <div class="g2 mt"><button class="btn" id="fcCr" type="button">I'm a creator</button><button class="btn fest" id="fcFan" type="button">${I.heart} I'm a fan</button></div>`, (el, close) => {
      el.querySelector('#fcFan').onclick = () => { close(); goJoin(c.code); };
      el.querySelector('#fcCr').onclick = () => { close(); resubmit(); };
    });
  }, true);

  /* 3) waiting screen: someone who meant to join a fan club can switch themselves */
  const wr = $('waitRefresh');
  if (wr && !$('waitFanP')) wr.insertAdjacentHTML('afterend', '<p class="gate-sub small" id="waitFanP"><a href="#" id="waitFan">Here to support a creator? Switch to a fan account</a></p>');
  const wf = $('waitFan');
  if (wf) wf.onclick = async e => {
    e.preventDefault();
    let pre = '';
    try { if (S.me && S.me.referred_by) { const c = await lookup(S.me.referred_by); if (c && c.role === 'creator') pre = c.handle; } } catch (x) {}
    askCreator('Switch to a fan account', `${I.heart} Join their fan club`, pre, async (q, close) => {
      const { data, error } = await sb.rpc('switch_to_supporter', { p_q: clean(q) });
      if (error) throw new Error(error.message);
      close(); toast("You're in @" + data + "'s fan club");
      try { history.replaceState(null, '', location.pathname + '#fan'); } catch (x) {}
      setTimeout(() => location.reload(), 600);
    });
  };

  /* 4) creators' Home: their fan club up front */
  async function fanCard() {
    if (!S.me || S.me.role !== 'creator' || S.preview || $('fcHome')) return;
    const r = S.route;
    const { count } = await sb.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'supporter').eq('supporting', S.me.id);
    if (S.route !== r || $('fcHome')) return;
    const ch = (S.channels || []).find(c => c.channel === 'fans:' + S.me.id), unread = ch ? ch.unread || 0 : 0, n = count || 0;
    const html = `<div class="card" id="fcHome"><div class="chead"><div><h3>${esc(S.teamName || 'Your fan club')}</h3><div class="lbl">${n ? fmt(n) + ' supporter' + (n === 1 ? '' : 's') : 'No supporters yet'}${unread ? ' · <b style="color:var(--ink)">' + unread + ' new message' + (unread === 1 ? '' : 's') + '</b>' : ''}</div></div>${ico('heart', 'p')}</div>
      <p class="lbl" style="margin:0">${n ? 'Your gifters get your LIVE alerts and chat with you here.' : 'Share your link so your gifters get your LIVE alerts and can chat with you.'}</p>
      <div class="g2 mt"><button class="btn primary" id="fcChat" type="button">${I.chat || ''} Fan chat</button><button class="btn" id="fcInv" type="button">${I.heart} Invite fans</button></div></div>`;
    const v = document.querySelector('#view .fade') || $('view');
    const first = [...v.querySelectorAll(':scope > .card, :scope > .hero')].find(x => x.id !== 'tlHome');
    first ? first.insertAdjacentHTML('afterend', html) : v.insertAdjacentHTML('beforeend', html);
    $('fcChat').onclick = () => go('fanchat');
    $('fcInv').onclick = () => go('supporters');
  }
  const _home = P.home;
  if (_home) P.home = async (...a) => { await _home(...a); try { await fanCard(); } catch (e) {} };
})();

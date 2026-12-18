(function () {
  /* Vizzion: Road to Tulum qualifiers. Big sign-up banner on Home and Tournaments, its own tournament page.
     Uses the tournaments row (name starting "Road to Tulum"); sign-ups go through join_tournament.
     signup_closes is the start time (sign-ups close when the bracket starts). */
  const { sb, $, esc, I, S, go, toast, err, fmt, countHtml, confetti, isStaff, isSupporter, setTitle } = Vz;
  const P = Vz.pages; const ui = Vz.ui = Vz.ui || {};
  const INFO = {
    'Road to Tulum: Qualifier #1': { pills: ['1v1 battles', '32 creators', '3 agencies', '12 Vizzion spots'], spots: 12, format: 'Single elimination' }
  };
  const ET = (d, o) => new Date(d).toLocaleString('en-US', Object.assign({ timeZone: 'America/New_York' }, o));
  let T = null, at = 0, tick = null;

  async function load(force) {
    if (ui.tulumFake) return ui.tulumFake;
    if (!force && T !== null && Date.now() - at < 60000) return T;
    const { data } = await sb.from('tournaments').select('*').ilike('name', 'Road to Tulum%').eq('status', 'open').order('created_at', { ascending: false }).limit(1);
    T = (data && data[0]) || false; at = Date.now(); return T;
  }
  async function entries(t) {
    if (ui.tulumFakeBoard) return ui.tulumFakeBoard;
    const { data } = await sb.rpc('tournament_board', { p_id: t.id });
    return data || [];
  }
  const startOf = t => t.signup_closes ? new Date(t.signup_closes).getTime() : Vz.etMidnight(t.starts_on).getTime() + 864e5;
  const stateOf = t => { const s = startOf(t), now = Date.now(); return t.status === 'closed' || t.champion_id || now > s + 10 * 36e5 ? 'done' : now >= s ? 'live' : 'soon'; };
  const info = t => INFO[t.name] || { pills: [], spots: 0, format: '' };
  const parts = t => { const [a, b] = String(t.name).split(':'); return { k: (a || '').trim(), q: (b || '').trim() }; };
  const isCreator = () => S.me && S.me.role === 'creator';

  function css() {
    if ($('tlCss')) return;
    const s = document.createElement('style'); s.id = 'tlCss';
    s.textContent = `
.tl-card{position:relative;overflow:hidden;border-radius:24px;margin:0 0 14px;background:#150D2C;border:1px solid rgba(255,138,61,.4);box-shadow:0 14px 44px -16px rgba(255,110,70,.55);cursor:pointer;color:#fff}
.tl-sky{position:relative;height:150px;background:linear-gradient(180deg,#24145A 0%,#6A2A73 40%,#E4583F 76%,#FFAE57 100%);overflow:hidden}
.tl-sun{position:absolute;left:50%;bottom:-46px;width:118px;height:118px;margin-left:-59px;border-radius:50%;background:radial-gradient(circle,#FFF0C2 0%,#FFC062 52%,#FF8A3D 100%);box-shadow:0 0 50px 16px rgba(255,170,80,.5)}
.tl-sea{position:absolute;left:0;right:0;bottom:0;height:30px;background:linear-gradient(180deg,rgba(21,13,44,.35),#150D2C);}
.tl-sea:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 4px,rgba(255,190,120,.22) 4px 5px)}
.tl-palm{position:absolute;bottom:22px;width:46px;height:92px;opacity:.9}
.tl-palm.l{left:10px}.tl-palm.r{right:8px;transform:scaleX(-1);height:78px;width:40px}
.tl-top{position:absolute;left:18px;right:18px;top:16px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.tl-k{font:700 30px/0.95 'Space Grotesk',Inter,sans-serif;letter-spacing:-.5px;text-transform:uppercase;text-shadow:0 2px 14px rgba(20,8,40,.55)}
.tl-q{flex:none;background:rgba(20,10,40,.55);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:5px 10px;font:700 11px/1 Inter,sans-serif;letter-spacing:.6px;text-transform:uppercase;backdrop-filter:blur(6px)}
.tl-body{padding:4px 18px 18px}
.tl-h{font:800 23px/1.15 Inter,sans-serif;margin-top:2px}
.tl-s{color:#FFC9A3;font:600 14px Inter,sans-serif;margin-top:6px}
.tl-pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.tl-pills span{background:rgba(255,138,61,.14);border:1px solid rgba(255,138,61,.35);color:#FFD9BF;border-radius:999px;padding:5px 10px;font:600 12px Inter,sans-serif}
.tl-cap{margin-top:16px;color:#FFB98C;font:700 11px Inter,sans-serif;letter-spacing:.8px;text-transform:uppercase}
.tl-card .count{margin-top:8px}
.tl-go{margin-top:16px;background:linear-gradient(90deg,#FF8A3D,#FF5E62)!important;color:#fff!important;border:0!important;font-weight:800!important;box-shadow:0 8px 24px -8px rgba(255,94,98,.7)}
.tl-in{margin-top:16px;display:flex;align-items:center;justify-content:center;gap:8px;padding:13px;border-radius:14px;background:rgba(74,222,155,.12);border:1px solid rgba(74,222,155,.4);color:#7FF0BD;font:700 15px Inter,sans-serif}
.tl-in svg{width:18px;height:18px}
.tl-n{margin-top:10px;text-align:center;color:#D8C9F2;font:500 13px Inter,sans-serif}
.tl-live{display:inline-flex;align-items:center;gap:6px;margin-top:14px;padding:6px 12px;border-radius:999px;background:#FF3B5C;font:800 12px Inter,sans-serif;letter-spacing:.6px}
.tl-sec{margin-top:0}
.tl-sec p{white-space:pre-wrap;color:var(--ink2);margin:0;font-size:14px;line-height:1.5}
.tl-who{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.tl-who span{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:6px 10px;font:600 13px Inter,sans-serif}
.tl-who span.me{border-color:rgba(255,138,61,.6);color:#FFC9A3}
.tl-leave{display:block;margin:12px auto 0;background:none;border:0;color:#B9A9D9;font:500 13px Inter,sans-serif;text-decoration:underline;cursor:pointer}
`;
    document.head.appendChild(s);
  }

  const palm = side => `<svg class="tl-palm ${side}" viewBox="0 0 46 92" aria-hidden="true"><path d="M24 92 C23 70 22 50 26 30" stroke="#1A0F2E" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M26 30 C16 22 6 24 0 32 C8 26 18 26 26 31Z M26 30 C30 18 40 14 46 18 C38 18 31 22 26 31Z M26 30 C20 14 10 8 3 10 C12 12 20 20 26 31Z M26 30 C36 26 44 30 46 38 C40 32 33 30 26 31Z M26 30 C28 20 26 8 20 2 C26 10 28 20 26 31Z" fill="#1A0F2E"/></svg>`;

  function banner(t, list, big) {
    const st = stateOf(t), inf = info(t), p = parts(t), start = startOf(t);
    const mine = list.some(r => r.user_id === S.me.id), n = list.length;
    const when = ET(start, { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + ET(start, { hour: 'numeric', minute: '2-digit' }).replace(':00', '') + ' ET';
    let action = '';
    if (st === 'soon') {
      if (isCreator()) action = mine ? `<div class="tl-in">${I.check}<span>You're signed up</span></div>` : `<button class="btn block tl-go" id="tlJoin" type="button">${I.trophy} Sign up</button>`;
      else action = `<button class="btn block tl-go" id="tlSee" type="button">See who signed up</button>`;
    } else if (st === 'live') action = `<div class="tl-live">● LIVE NOW</div>`;
    const spots = inf.spots ? ` · ${inf.spots} Vizzion spots` : '';
    const count = st === 'soon' ? `<div class="tl-cap">Starts in</div><div id="tlCount">${countHtml(start)}</div>` : '';
    const foot = st === 'soon' ? `<div class="tl-n">${n ? fmt(n) + ' signed up so far' : 'Be the first to sign up'}${spots}</div>${mine && inf.spots ? `<div class="tl-n" style="margin-top:4px">You'll hear from us if you get one of the ${inf.spots} spots.</div>` : ''}` : '';
    return `<div class="tl-card${big ? ' tl-big' : ''}" id="${big ? 'tlPage' : 'tlHome'}">
      <div class="tl-sky"><i class="tl-sun"></i>${palm('l')}${palm('r')}<i class="tl-sea"></i>
        <div class="tl-top"><div class="tl-k">${esc(p.k)}</div>${p.q ? `<div class="tl-q">${esc(p.q)}</div>` : ''}</div></div>
      <div class="tl-body">
        <div class="tl-h">${esc(t.prize ? 'Win a ' + t.prize.charAt(0).toLowerCase() + t.prize.slice(1) : 'Win a trip to Tulum')}</div>
        <div class="tl-s">${esc(when)}${inf.format ? ' · ' + esc(inf.format) : ''}</div>
        ${inf.pills.length ? `<div class="tl-pills">${inf.pills.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
        ${count}${action}${foot}
      </div></div>`;
  }

  function wire(t, onDone) {
    const j = $('tlJoin');
    if (j) j.onclick = async e => {
      e.stopPropagation(); j.disabled = true; j.textContent = 'Signing up…';
      const { error } = await sb.rpc('join_tournament', { p_id: t.id });
      if (error) { j.disabled = false; j.innerHTML = `${I.trophy} Sign up`; return err(error); }
      try { confetti(90); } catch (x) {}
      toast("You're signed up for the Road to Tulum");
      onDone && onDone();
    };
    const s = $('tlSee'); if (s) s.onclick = e => { e.stopPropagation(); go('tournaments/' + t.id); };
    const h = $('tlHome'); if (h) h.onclick = e => { if (!e.target.closest('button')) go('tournaments/' + t.id); };
    clearInterval(tick);
    tick = setInterval(() => { const c = $('tlCount'); if (!c) return clearInterval(tick); c.innerHTML = countHtml(startOf(t)); }, 30000);
  }

  async function promo(where) {
    if (!S.me || isSupporter() || $('tlHome')) return;
    const r = S.route, t = await load();
    if (!t || stateOf(t) === 'done' || S.route !== r) return;
    const list = await entries(t);
    if (S.route !== r || $('tlHome')) return;
    css();
    const v = document.querySelector('#view .fade') || $('view');
    if (where === 'tournaments') {
      v.querySelectorAll(`[data-t="${t.id}"]`).forEach(el => el.remove());
      v.insertAdjacentHTML('afterbegin', banner(t, list));
    } else { const first = v.querySelector('.card, .hero'); first ? first.insertAdjacentHTML('beforebegin', banner(t, list)) : v.insertAdjacentHTML('afterbegin', banner(t, list)); }
    wire(t, () => { const el = $('tlHome'); if (el) el.remove(); at = 0; promo(where); });
  }

  async function page(t) {
    css(); setTitle && setTitle(parts(t).k);
    const list = await entries(t), st = stateOf(t), mine = list.some(r => r.user_id === S.me.id);
    const ppl = t.champion_id && Vz.people ? await Vz.people() : null, champ = ppl && ppl[t.champion_id];
    $('view').innerHTML = `<div class="fade">
      ${banner(t, list, true)}
      ${champ ? `<div class="card"><h3>🏆 Champion</h3><p class="lbl mt">@${esc(champ.tiktok_handle)} is going to Tulum.</p></div>` : ''}
      ${t.rules || t.description ? `<div class="card tl-sec"><h3 class="mb">The details</h3><p>${esc(t.rules || t.description)}</p></div>` : ''}
      <div class="card tl-sec"><h3>Signed up${list.length ? ' · ' + fmt(list.length) : ''}</h3>
        ${list.length ? `<div class="tl-who">${list.map(r => `<span class="${r.user_id === S.me.id ? 'me' : ''}">@${esc(r.handle || '')}</span>`).join('')}</div>` : `<p class="lbl mt">Nobody yet. Sign-ups are open.</p>`}
        ${mine && st === 'soon' ? '<button class="tl-leave" id="tlLeave" type="button">Take my name off</button>' : ''}
      </div>
    </div>`;
    wire(t, () => page(t));
    const l = $('tlLeave');
    if (l) l.onclick = async () => { const { error } = await sb.from('tournament_entries').delete().eq('tournament_id', t.id).eq('user_id', S.me.id); error ? err(error) : (toast('Your name is off the list'), page(t)); };
  }

  const _tour = P.tournaments;
  if (_tour) P.tournaments = async (id, ...a) => {
    if (id) { const t = await load(); if (t && +id === t.id) return page(t); }
    await _tour(id, ...a);
    if (!id) try { await promo('tournaments'); } catch (e) {}
  };
  const _home = P.home;
  if (_home) P.home = async (...a) => { await _home(...a); try { await promo('home'); } catch (e) {} };
  ui.tulum = { load, promo, page, reset: () => { T = null; at = 0; } };
})();

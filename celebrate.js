/* Vizzion: the "you're going to Mexico" moment for whoever wins a Road to Tulum tournament.
   The winner sees it once, the next time they open the app. Everyone else sees "Jaz is going to Mexico" once (for two weeks after the tournament).
   The owners each get one labelled preview of the winner's version. What an account has seen is kept with the account, so it's once per person, not per phone.
   The winner and the owners can replay it from the Road to Tulum page (or #celebrate). */
(function () {
  const { sb, $, esc, S, I, avatar, isAdmin, isSupporter, people, go } = Vz;
  const P = Vz.pages, NICK = { xjzmine: 'Jaz' };
  /* w = the winner's own, a = everyone else's, p = the owners' preview */
  let had = null;
  const local = k => { try { return !!localStorage.getItem('cz_' + k); } catch (e) { return false; } };
  const save = (m, id) => { if (had) had.add(m + id); sb.rpc('popup_mark', { p_kind: 'cz' + m, p_ref: id, p_action: 'seen' }).then(() => {}, () => {}); };
  async function loadSeen(ids) {
    if (had) return; const { data, error } = await sb.from('popup_seen').select('kind,ref_id').eq('user_id', S.me.id).in('kind', ['czw', 'cza', 'czp']);
    if (error) return; had = new Set((data || []).map(x => x.kind.slice(2) + x.ref_id));
    /* seen on this phone before the account kept track: save it to the account too */
    ids.forEach(id => ['w', 'a', 'p'].forEach(m => { if (local(m + id) && !had.has(m + id)) save(m, id); }));
  }
  const seen = k => local(k) || !!(had && had.has(k));
  const mark = (m, id) => {
    if (seen(m + id)) return; try { localStorage.setItem('cz_' + m + id, '1'); } catch (e) {} save(m, id);
  };
  let open = false, busy = false;

  async function wins() {
    const { data } = await sb.from('tournaments').select('id,name,champion_id,starts_on').ilike('name', 'Road to Tulum%').not('champion_id', 'is', null).order('starts_on', { ascending: false }).limit(8);
    return data || [];
  }
  /* battles won and lost, and the final, from the bracket */
  async function record(t, h) {
    try {
      const { data } = await sb.from('ko_brackets').select('state').eq('tournament_id', t.id).maybeSingle();
      if (!data || !window.KO) return null;
      const st = KO.fix(data.state); let w = 0, l = 0;
      Object.values(st.sc).forEach(s => { if (s[h] == null) return; Object.entries(s).forEach(([k, n]) => { if (k === h) w += n; else l += n; }); });
      const f = KO.pair(st, KO.ROUNDS - 1, 0), foe = f[0] === h ? f[1] : f[0], [x, y] = KO.scoreOf(st, KO.ROUNDS - 1, 0);
      if (!h) return st.win[(KO.ROUNDS - 1) + '-0'] || null; return st.win[(KO.ROUNDS - 1) + '-0'] === h ? { w, l, foe, fw: Math.max(x, y), fl: Math.min(x, y) } : null;
    } catch (e) { return null; }
  }

  const palm = c => `<svg class="cz-palm ${c}" viewBox="0 0 120 220" aria-hidden="true"><path d="M58 218c4-52 2-96 10-140l7 2c-6 44-3 88-4 138z"/><path d="M71 80C52 60 28 58 8 74c22-8 42-6 63 6z"/><path d="M71 80C60 52 40 36 16 38c24 4 42 18 55 42z"/><path d="M71 80C70 48 58 24 38 14c16 16 26 38 33 66z"/><path d="M71 80c4-30 18-50 40-56-18 14-30 32-40 56z"/><path d="M71 80c16-22 34-28 48-20-18 0-34 8-48 20z"/><path d="M71 80c18-6 34 0 42 18-12-12-26-18-42-18z"/><path d="M71 80C54 82 40 94 36 114c8-16 20-26 35-34z"/></svg>`;
  const plane = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M60 30c0-3-4-5-9-5H39L24 5h-6l7 20H13l-6-8H2l4 13-4 13h5l6-8h12l-7 20h6l15-20h12c5 0 9-2 9-5z"/></svg>';
  const stars = () => Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37 + 11) % 100}%;top:${(i * 53 + 7) % 62}%;animation-delay:${(i % 9) * .22}s;--s:${1 + i % 3 * .7}px"></i>`).join('');

  async function show(t, o) {
    if (open) return; open = true; o = o || {};
    const m = o.preview ? 'p' : o.all ? 'a' : 'w', ppl = await people().catch(() => null), p = ppl && ppl[t.champion_id];
    const h = p ? String(p.tiktok_handle).toLowerCase() : await record(t, null);
    if (!h) { open = false; return; }
    const who = NICK[h] || '@' + h, r = await record(t, h), can = !isSupporter();
    const day = new Date(t.starts_on + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    const ov = document.createElement('div'); ov.className = 'cz' + (o.preview ? ' pre' : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', o.all ? who + ' is going to Mexico' : who + ", you're going to Mexico");
    const scene = () => `<div class="cz-scene" aria-hidden="true"><div class="cz-day"></div><div class="cz-night">${stars()}</div><div class="cz-glow"></div><div class="cz-sun"></div><div class="cz-sea"></div><div class="cz-fly"><span></span>${plane}</div>${palm('l')}${palm('r')}<div class="cz-shade"></div></div>
      <div class="cz-one"><div class="cz-k">${esc(day)} tournament</div><div class="cz-av"><svg class="cz-crown" viewBox="0 0 48 34" aria-hidden="true"><path d="M4 30h40l3-23-12 9L24 2 13 16 1 7z"/></svg>${avatar(h, 124)}</div><div class="cz-n">${esc(who)}</div><div class="cz-w">Champion</div></div>
      <div class="cz-two"><div class="cz-top"><div class="cz-k">Tournament champion</div><h1>${esc(who)}${o.all ? ' is' : ", you're"} going to <em>Mexico</em></h1><p>${o.all ? `${esc(who)} won the ${esc(day)} tournament and a free trip to Tulum.` : `You won the ${esc(day)} tournament, so your free trip to Tulum is locked in.`}</p></div>
        <div class="cz-tk"><div class="cz-th"><b>VIZZION</b><span>Boarding pass</span></div>
          <div class="cz-rt"><div><b>LIVE</b><small>From</small></div><div class="cz-ln">${plane}</div><div><b>TQO</b><small>Tulum, Mexico</small></div></div>
          <div class="cz-cut"></div>
          <div class="cz-gr"><div><small>Passenger</small><b>@${esc(h)}</b></div><div><small>When</small><b>April 2027</b></div><div><small>Seat</small><b>1A</b></div>${r ? `<div><small>Battles</small><b>${r.w}-${r.l}</b></div><div><small>Final</small><b>${r.fw}-${r.fl} win</b></div>` : ''}<div><small>Fare</small><b>Free</b></div></div>
          <div class="cz-bar"></div></div>
        <div class="cz-bt">${o.preview ? '<button class="btn primary block" data-z="x" type="button">Close preview</button><button class="btn block" data-z="again" type="button">Play it again</button>' : o.all ? (can ? '<button class="btn primary block" data-z="more" type="button">See how you can go too</button><button class="btn block" data-z="x" type="button">Close</button>' : '<button class="btn primary block" data-z="x" type="button">Close</button>') : '<button class="btn primary block" data-z="x" type="button">Let\'s go</button><button class="btn block" data-z="more" type="button">See the Road to Tulum</button>'}</div>
        <div class="cz-by">${o.all ? 'Congrats, ' + esc(who) + '!' : 'Congrats from Zach, Zach and everyone at Vizzion'}</div></div>`;
    const tag = o.preview ? `<div class="cz-tag">Preview: what ${esc(who)} sees when she opens the app</div>` : '';
    /* .tour keeps the app's other pop-ups waiting until this is closed */
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; let T = [];
    const close = () => { T.forEach(clearTimeout); clearTimeout(sawIt); mark(m, t.id); ov.classList.add('out'); setTimeout(() => { ov.remove(); open = false; document.body.classList.remove('cz-on'); }, 260); };
    const play = () => {
      T.forEach(clearTimeout); T = []; ov.innerHTML = '<i class="tour" hidden style="display:none"></i>' + scene() + tag;
      if (!calm && Vz.confetti) { T.push(setTimeout(() => Vz.confetti(60), 700), setTimeout(() => Vz.confetti(130), 3300), setTimeout(() => Vz.confetti(80), 5200)); }
      ov.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { const a = b.dataset.z; if (a === 'again') return play(); close(); if (a === 'more') go('tulum'); });
      T.push(setTimeout(() => { const b = ov.querySelector('[data-z]'); if (b) b.focus({ preventScroll: true }); }, calm ? 50 : 4600));
    };
    css(); document.body.classList.add('cz-on'); document.body.appendChild(ov); play();
    /* it counts as seen once it has played, even if they leave without closing it */
    const sawIt = setTimeout(() => mark(m, t.id), 6000);
  }

  async function check() {
    if (open || busy || !S.me || S.preview || document.hidden) return;
    if (document.querySelector('.pop,.mo,.tour,.wrapped')) { setTimeout(check, 2500); return; }
    busy = true;
    try {
      const list = await wins(); if (!list.length) { busy = false; return; }
      await loadSeen(list.map(t => t.id)); if (!had) { busy = false; setTimeout(check, 8000); return; } /* can't tell what they've seen: don't risk showing it twice */
      const mine = list.find(t => t.champion_id === S.me.id && !seen('w' + t.id)), t = list[0], fresh = Date.now() < new Date(t.starts_on + 'T12:00:00').getTime() + 14 * 864e5;
      if (mine) await show(mine);
      else if (isAdmin()) { if (!seen('p' + t.id)) await show(t, { preview: true }); }
      else if (fresh && t.champion_id !== S.me.id && !seen('a' + t.id)) await show(t, { all: true });
    } catch (e) { console.warn(e); }
    busy = false;
  }
  const boot = setInterval(() => { if (!S.me || !$('app') || $('app').classList.contains('hide')) return; clearInterval(boot); setTimeout(check, 700); }, 400);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(check, 600); });

  async function replay() { const list = await wins(), mine = list.find(t => t.champion_id === S.me.id); if (mine) return show(mine); if (isAdmin() && list[0]) return show(list[0], { preview: true }); }
  P.celebrate = () => { go('home', true); replay(); };
  const _tulum = P.tulum;
  if (_tulum) P.tulum = async (...a) => {
    await _tulum(...a);
    try {
      const list = await wins(), mine = list.find(t => t.champion_id === S.me.id), t = mine || (isAdmin() && !S.preview ? list[0] : null);
      if (!t || $('czPlay') || !/^tulum/.test(S.route)) return;
      const p = (await people())[t.champion_id], h = p ? String(p.tiktok_handle).toLowerCase() : '';
      const v = document.querySelector('#view .fade') || $('view');
      v.insertAdjacentHTML('afterbegin', `<button class="btn gold block mb" id="czPlay" type="button">${I.trophy} ${mine ? 'Watch your celebration again' : 'See ' + esc(NICK[h] || '@' + h) + "'s celebration"}</button>${mine ? '' : '<button class="btn block mb" id="czAll" type="button">See what everyone else gets</button>'}`);
      $('czPlay').onclick = () => show(t, { preview: !mine }); if ($('czAll')) $('czAll').onclick = () => show(t, { all: true });
    } catch (e) {}
  };

  function css() {
    if ($('czCss')) return;
    const s = document.createElement('style'); s.id = 'czCss';
    s.textContent = `
.cz{position:fixed;inset:0;z-index:9500;overflow:hidden;color:#fff;background:#0B0722;animation:fadein .3s}
body.cz-on .vzi,body.cz-on .vzp,body.cz-on .nbs{display:none!important}
.cz.out{opacity:0;transition:opacity .25s}
.cz-scene,.cz-scene>*{position:absolute}.cz-scene{inset:0}
.cz-day,.cz-night{inset:0}
.cz-day{background:linear-gradient(180deg,#2B1463 0%,#7A2B7E 26%,#E2564F 46%,#FFB25C 60%)}
.cz-night{background:linear-gradient(180deg,#070516,#150C3A 60%,#2A1550);animation:czNight 1.5s 2.7s ease-in-out forwards}
.cz-night i{position:absolute;width:var(--s);height:var(--s);border-radius:50%;background:#fff;animation:czTw 2.2s ease-in-out infinite}
.cz-sun{left:50%;top:31%;width:min(58vw,260px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 40%,#FFF6D2,#FFD06B 52%,#FF9A48);transform:translate(-50%,120%);opacity:0;animation:czSun 2.2s 2.8s cubic-bezier(.2,.75,.25,1) forwards}
.cz-glow{left:50%;top:31%;width:min(122vw,546px);aspect-ratio:1;margin-top:max(-32vw,-143px);border-radius:50%;background:radial-gradient(closest-side,rgba(255,196,110,.7) 40%,rgba(255,170,90,.22) 72%,rgba(255,170,90,0));transform:translate(-50%,60%);opacity:0;animation:czSun 2.2s 2.8s cubic-bezier(.2,.75,.25,1) forwards}
.cz-sea{opacity:0;animation:czIn 1.2s 2.8s forwards;left:0;right:0;top:56%;bottom:0;background:repeating-linear-gradient(180deg,rgba(255,205,140,.16) 0 2px,transparent 2px 9px),linear-gradient(180deg,#A2415E,#3A1757 34%,#120A2E)}
.cz-palm{bottom:0;height:70%;fill:#0D0620;stroke:none;width:auto;transform-origin:50% 100%;animation:czSway 6s ease-in-out infinite}
.cz-palm.l{left:-150px}.cz-palm.r{right:-138px;height:64%;--fx:-1;animation-delay:-2.4s}
.cz-fly{left:0;top:34%;width:58px;height:58px;transform:translateX(-140px);animation:czFly 5.2s 3.2s linear forwards}
.cz-fly svg{position:relative;width:58px;height:58px;fill:#fff;stroke:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.35))}
.cz-fly span{position:absolute;right:48px;top:28px;width:46vw;height:3px;border-radius:3px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.85))}
.cz-shade{inset:0;background:linear-gradient(180deg,rgba(11,7,34,.5),rgba(11,7,34,0) 40%,rgba(11,7,34,.72) 88%);opacity:0;animation:czIn .8s 3.4s forwards}
.cz-one,.cz-two{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:calc(22px + env(safe-area-inset-top)) 22px calc(18px + env(safe-area-inset-bottom))}
.cz-one{justify-content:center;animation:czOut .5s 2.6s ease-in forwards}
.cz-k{font:800 12.5px var(--hd);letter-spacing:.16em;text-transform:uppercase;color:#FFE1A6}
.cz-one .cz-k{animation:czUp .6s .15s both}
.cz-av{position:relative;margin:62px 0 18px;border-radius:50%;padding:6px;background:conic-gradient(from 20deg,#FFE9A8,#F0B43A,#FFF6D2,#D98E1C,#FFE9A8);box-shadow:0 0 70px rgba(245,196,81,.55);animation:czPop .75s .35s cubic-bezier(.2,1.3,.4,1) both}
.cz-crown{position:absolute;left:50%;top:-44px;width:76px;height:54px;margin-left:-38px;fill:#F5C451;stroke:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.4));animation:czDrop .6s .95s cubic-bezier(.3,1.5,.5,1) both}
.cz-n{font:800 46px/1.1 var(--hd);animation:czUp .6s 1.1s both}
.cz-w{font:750 21px var(--hd);color:#FFD982;margin-top:4px;animation:czUp .6s 1.35s both}
.cz-two{justify-content:space-between;gap:14px;overflow-y:auto;visibility:hidden;animation:czShow 0s 3s forwards}
.cz-two>*{flex:none;width:100%;max-width:400px}
.cz-top{padding-top:3vh;animation:czUp .8s 3.1s both}
.cz-top h1{font:800 clamp(33px,10.2vw,46px)/1.06 var(--hd);letter-spacing:-.02em;margin:10px 0 10px;text-wrap:balance;text-shadow:0 4px 26px rgba(20,6,40,.55)}
.cz-top em{font-style:normal;color:#FFE08A}
.cz-top p{margin:0 auto;max-width:320px;font-size:16px;line-height:1.45;color:#FFF1E2;text-shadow:0 2px 12px rgba(20,6,40,.6)}
.cz-tk{margin-top:auto;border-radius:22px;background:#FFF8EC;color:#1C1238;text-align:left;box-shadow:0 26px 60px rgba(8,3,26,.55);animation:czTicket .9s 3.9s cubic-bezier(.2,1.05,.3,1) both;overflow:hidden}
.cz-th{display:flex;justify-content:space-between;align-items:center;padding:11px 18px;background:#1E3FB8;color:#fff;font-size:13px}.cz-th b{font:800 14px var(--hd);letter-spacing:.2em}
.cz-rt{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;padding:14px 18px 10px}
.cz-rt b{display:block;font:800 31px/1 var(--hd)}.cz-rt small,.cz-gr small{display:block;font-size:12px;color:#6B6288}.cz-rt small{margin-top:4px}.cz-rt>div:last-child{text-align:right}
.cz-ln{position:relative;height:24px;border-bottom:0;background:linear-gradient(90deg,#B9AFD0 60%,transparent 0) 0 50%/10px 2px repeat-x}
.cz-ln svg{position:absolute;left:0;top:0;width:24px;height:24px;fill:#1E3FB8;stroke:none;background:#FFF8EC;box-shadow:0 0 0 5px #FFF8EC;animation:czGo 1.8s 4.6s cubic-bezier(.5,0,.3,1) both}
.cz-cut{position:relative;height:0;border-top:2px dashed #DCCFB8;margin:4px 16px}
.cz-cut::before,.cz-cut::after{content:"";position:absolute;top:-10px;width:18px;height:18px;border-radius:50%;background:#2A1444}.cz-cut::before{left:-26px}.cz-cut::after{right:-26px}
.cz-gr{display:grid;grid-template-columns:1.35fr 1fr .8fr;gap:10px 12px;padding:10px 18px 12px}.cz-gr b{font-size:15px;white-space:nowrap}
.cz-bar{height:26px;margin:0 18px 15px;background:repeating-linear-gradient(90deg,#1C1238 0 2px,transparent 2px 5px,#1C1238 5px 6px,transparent 6px 10px,#1C1238 10px 13px,transparent 13px 15px)}
.cz-bt{display:grid;gap:9px;animation:czUp .6s 4.6s both}.cz-bt .btn:not(.primary){background:rgba(13,6,32,.55);border-color:rgba(255,255,255,.28);color:#fff}
.cz-by{font-size:13px;color:#F3DDE6;animation:czUp .6s 4.9s both}
.cz-tag{position:absolute;z-index:5;left:12px;right:12px;top:calc(8px + env(safe-area-inset-top));margin:0 auto;max-width:400px;padding:8px 14px;border-radius:12px;background:#fff;color:#1C1238;font-size:13px;font-weight:700;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.cz.pre .cz-two{padding-top:calc(58px + env(safe-area-inset-top))}
@media(max-height:720px){.cz-top{padding-top:0}.cz-top h1{font-size:31px;margin:6px 0}.cz-top p{font-size:14.5px}.cz-bar{display:none}.cz-gr{padding-bottom:14px}.cz-two{gap:10px}}
@keyframes czIn{to{opacity:1}}@keyframes czNight{to{opacity:0}}@keyframes czTw{50%{opacity:.25}}
@keyframes czSun{to{transform:translate(-50%,0);opacity:1}}
@keyframes czSway{0%,100%{transform:scaleX(var(--fx,1)) rotate(-1.4deg)}50%{transform:scaleX(var(--fx,1)) rotate(1.6deg)}}
@keyframes czFly{from{transform:translate(-140px,40px) rotate(-7deg)}to{transform:translate(calc(100vw + 60vw),-50px) rotate(-7deg)}}
@keyframes czUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes czPop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@keyframes czDrop{from{opacity:0;transform:translateY(-46px) rotate(-16deg)}to{opacity:1;transform:none}}
@keyframes czOut{to{opacity:0;transform:scale(1.12);visibility:hidden}}
@keyframes czShow{to{visibility:visible}}
@keyframes czTicket{from{opacity:0;transform:translateY(60vh) rotate(5deg)}to{opacity:1;transform:none}}
@keyframes czGo{from{left:0}to{left:calc(100% - 24px)}}
@media(prefers-reduced-motion:reduce){.cz *{animation-duration:.01s!important;animation-delay:0s!important}.cz-one,.cz-fly{display:none}}
`;
    document.head.appendChild(s);
  }
})();

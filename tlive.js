/* Vizzion: tournament live board (route #tlive/<bracket id>) for owners and managers.
   Every match that can be played right now, who's LIVE, and which of our creators still need to get on, with one-tap ways to reach them.
   LIVE status comes from the tracker, which checks everyone in the bracket about every 2 minutes. Phone numbers only reach the owners. */
(function () {
  const { sb, $, esc, I, ico, empty, sh, S, avatar, isAdmin, isStaff, sheet, go, setTitle, toast, err, copyText, dmChannel } = Vz;
  const P = Vz.pages, KO = window.KO;
  const enc = encodeURIComponent, OURS = 'Vizzion';
  let timer = null, D = null;

  const load = async id => { const { data, error } = await sb.rpc('ko_live', { p_id: id || null }); if (error) throw error; return data; };
  const mins = ms => { const m = Math.max(0, Math.round(ms / 60000)); if (m < 1) return 'just now'; if (m < 60) return m + ' min'; const h = Math.floor(m / 60); return h < 24 ? h + 'h ' + (m % 60) + 'm' : Math.floor(h / 24) + ' day' + (h >= 48 ? 's' : ''); };
  const agoT = iso => { if (!iso) return ''; const t = mins(Date.now() - new Date(iso)); return t === 'just now' ? t : t + ' ago'; };
  const at = iso => new Date(iso).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).replace(':00', '') + ' ET';

  /* work everything out from the bracket and who's LIVE */
  function build(d) {
    const st = KO.fix(d.state), who = d.who || {}, on = h => !!(who[h] && who[h].live), ag = h => KO.agOf(st, h);
    const started = Date.now() >= +new Date(d.starts_at), open = [], done = [];
    for (let r = 0; r < KO.ROUNDS; r++) for (let i = 0; i < KO.count(r); i++) {
      const [a, b] = KO.pair(st, r, i); if (!a || !b) continue;
      const w = st.win[r + '-' + i], [x, y] = KO.scoreOf(st, r, i);
      const last = (d.battles || []).find(q => (q.h === a && q.o === b) || (q.h === b && q.o === a));
      const m = { r, i, a, b, x, y, w, last, lv: w ? null : KO.nowOn(d, r + '-' + i, a, b), n: (on(a) ? 1 : 0) + (on(b) ? 1 : 0), ours: ag(a) === OURS || ag(b) === OURS };
      (w ? done : open).push(m);
    }
    open.sort((p, q) => (q.lv ? 1 : 0) - (p.lv ? 1 : 0) || q.n - p.n || (q.ours ? 1 : 0) - (p.ours ? 1 : 0) || p.r - q.r || p.i - q.i);
    done.reverse();
    const mine = st.slots.filter(p => p && p.ag === OURS).map(p => { const t = KO.path(st, p.h) || {}; return { h: p.h, w: who[p.h] || {}, on: on(p.h), t, foe: t.foe || null, foeOn: t.foe ? on(t.foe) : false }; });
    const still = mine.filter(m => !m.t.out);
    /* most urgent first: the opponent is already LIVE, then a known opponent, then whoever was LIVE longest ago */
    const off = still.filter(m => !m.on).sort((p, q) => (q.foeOn ? 1 : 0) - (p.foeOn ? 1 : 0) || (q.foe ? 1 : 0) - (p.foe ? 1 : 0) || String(p.w.last || '').localeCompare(String(q.w.last || '')));
    const left = st.slots.filter(p => p && !(KO.path(st, p.h) || {}).out);
    return { st, ag, on, started, open, done, mine, off, ons: still.filter(m => m.on), out: mine.filter(m => m.t.out), left, leftOn: left.filter(p => on(p.h)).length, both: open.filter(m => m.n === 2).length, bat: open.filter(m => m.lv).length };
  }

  const first = m => { const n = String(m.w.name || '').replace(/[^A-Za-z .'-]/g, ' ').trim().split(/\s+/)[0] || ''; return n.length >= 2 && n.length <= 12 ? n[0].toUpperCase() + n.slice(1).toLowerCase() : ''; };
  function msg(m, b) {
    const hi = first(m) ? 'hey ' + first(m) + '!' : 'hey!', need = KO.NEED(m.t.r || 0);
    if (!m.foe) return `${hi} you're through to the next round of the tournament. stay on or hop back on LIVE so you're ready when your next opponent is set`;
    if (!b.started) return `${hi} the tournament starts at ${at(D.starts_at)} tonight and you're battling @${m.foe} first. can you get on LIVE a few minutes early so you're ready? first to ${need} battle wins moves on`;
    return `${hi} the tournament is on and you're up against @${m.foe}${m.foeOn ? ", they're already LIVE" : ''}. can you hop on LIVE now? first to ${need} battle wins moves on`;
  }
  const tel = p => { const s = String(p || '').replace(/[^0-9+]/g, ''); return s.length < 10 ? '' : s[0] === '+' ? s : s.length === 10 ? '+1' + s : '+' + s; };

  const face = (h, w, on, n) => `<span class="avl${on ? ' on' : ''}">${avatar(h, n, w && w.av)}${on ? '<i>LIVE</i>' : ''}</span>`;
  function offRow(m, b) {
    const w = m.w, num = tel(w.phone), t = msg(m, b);
    return `<div class="tv-p"><div class="tv-h">${face(m.h, w, false, 42)}<div class="tv-t"><b>@${esc(m.h)}</b>
        <small>${m.foe ? 'vs @' + esc(m.foe) : 'Waiting for their next opponent'}</small>
        ${m.foeOn ? '<small class="tv-hot">Opponent is LIVE now</small>' : ''}
        <small>${w.last ? 'Last LIVE ' + agoT(w.last) : 'No recent LIVE'}${w.grp ? ' · ' + esc(w.grp) : ''}</small></div></div>
      <div class="tv-b">${num ? `<a class="btn sm primary" href="sms:${esc(num)}?&body=${enc(t)}">Text</a>` : ''}${w.uid ? `<button class="btn sm" data-chat="${esc(m.h)}">App chat</button>` : ''}<a class="btn sm" href="https://www.tiktok.com/@${enc(m.h)}" target="_blank" rel="noopener">TikTok</a></div></div>`;
  }
  const watch = h => `https://www.tiktok.com/@${enc(h)}/live`;
  function onRow(m) {
    return `<div class="tv-p"><div class="tv-h">${face(m.h, m.w, true, 42)}<div class="tv-t"><b>@${esc(m.h)}</b>
        <small>${m.foe ? 'vs @' + esc(m.foe) + (m.foeOn ? ' · both on' : ' · opponent not on yet') : m.t.champ ? 'Champion' : 'Waiting for their next opponent'}</small>
        <small>${m.w.since ? 'LIVE for ' + mins(Date.now() - new Date(m.w.since)).replace('just now', 'under a minute') : 'LIVE now'}</small></div>
      <a class="btn sm" href="${watch(m.h)}" target="_blank" rel="noopener">Watch</a></div></div>`;
  }
  function matchCard(m, b) {
    const who = D.who || {}, side = (h, s) => `<div class="tv-s${m.w ? (m.w === h ? ' w' : ' l') : ''}">${face(h, who[h], b.on(h), 34)}<div class="tv-t"><b>@${esc(h)}</b><small${b.ag(h) === OURS ? ' class="tv-us"' : ''}>${esc(b.ag(h))}</small></div>${m.lv ? `<span class="tv-pt${m.lv.p[h === m.a ? 0 : 1] > m.lv.p[h === m.a ? 1 : 0] ? ' up' : ''}">${m.lv.p[h === m.a ? 0 : 1].toLocaleString()}</span>` : ''}<span class="tv-n">${s}</span></div>`;
    const left = m.lv ? Math.max(0, Math.round((m.lv.end - Date.now()) / 1000)) : 0;
    const chip = m.w ? `<span class="chip green">@${esc(m.w)} moves on</span>` : m.lv ? `<span class="chip red">Battle on · ${left ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : 'ending'}</span>` : m.n === 2 ? '<span class="chip red">Both LIVE</span>' : m.n === 1 ? `<span class="chip gold">Waiting on @${esc(b.on(m.a) ? m.b : m.a)}</span>` : '<span class="chip">Nobody on yet</span>';
    const lb = m.last, res = lb ? `Last battle: @${esc(lb.won ? lb.h : lb.o)} won ${Math.max(lb.hs || 0, lb.os || 0).toLocaleString()} to ${Math.min(lb.hs || 0, lb.os || 0).toLocaleString()}, ${agoT(lb.at)}` : '';
    const lv = [m.a, m.b].filter(h => b.on(h));
    return `<div class="tv-m${!m.w && m.n === 2 ? ' hot' : ''}"><div class="tv-mt"><span class="cap">${esc(KO.RN[m.r])}</span>${chip}</div>${side(m.a, m.x)}${side(m.b, m.y)}${res ? `<div class="tiny dim">${res}</div>` : ''}
      ${!m.w && lv.length ? `<div class="tv-b">${lv.map(h => `<a class="btn sm" href="${watch(h)}" target="_blank" rel="noopener">Watch @${esc(h)}</a>`).join('')}</div>` : ''}</div>`;
  }

  const synced = () => { const t = D && D.sync ? Math.max(0, Math.round((Date.now() - new Date(D.sync)) / 60000)) : null; return t == null ? '' : 'Checked ' + (t < 1 ? 'just now' : t + ' min ago') + (t > 7 ? ' · the tracker is behind' : ''); };
  function draw() {
    const b = build(D), v = $('view'), champ = b.st.win[(KO.ROUNDS - 1) + '-0'];
    const sig = new Date(D.starts_at), togo = sig - Date.now();
    const old = $('tvRoot'), openDone = old && old.querySelector('#tvDone') && old.querySelector('#tvDone').open;
    const nud = nudged();
    v.innerHTML = `<div class="${old ? '' : 'fade'}" id="tvRoot">
      <div class="card"><div class="cap">${esc(D.name)}</div><h2 style="font-size:23px;margin:6px 0 2px">${champ ? '@' + esc(champ) + ' won it' : b.started ? 'On now' : 'Starts in ' + mins(togo)}</h2>
        <div class="lbl">${b.started ? 'Started ' + at(D.starts_at) : esc(KO.whenET(sig))} · ${synced()}</div>
        <div class="tv-k"><div><b>${b.ons.length}<i>/${b.ons.length + b.off.length}</i></b><span>of ours LIVE</span></div><div><b>${b.started ? b.bat : b.both}<i>/${b.open.length}</i></b><span>${b.started ? 'battles on now' : 'matches with both LIVE'}</span></div><div><b>${b.leftOn}<i>/${b.left.length}</i></b><span>everyone LIVE</span></div></div>
        <button class="btn ghost block mt" data-go2="ko/${D.id}">Open the bracket</button></div>
      ${sh('Not on yet', b.off.length ? b.off.length + ' of our creators to reach' : '')}
      <div class="card tv-c">${b.off.length ? `${isAdmin() ? `<button class="btn gold block" id="tvAll">Alert ${b.off.length === 1 ? 'them' : 'all ' + b.off.length} in the app</button>${nud ? `<p class="tiny dim" style="margin:8px 0 0;text-align:center">Last alert sent ${agoT(nud)}</p>` : ''}` : ''}${b.off.map(m => offRow(m, b)).join('')}` : `<div class="lbl" style="padding:14px 0">${b.mine.length ? 'Everyone of ours who is still in is LIVE.' : 'None of our creators are in this bracket.'}</div>`}</div>
      ${sh('Our creators on now', '')}
      <div class="card tv-c">${b.ons.map(onRow).join('') || '<div class="lbl" style="padding:14px 0">None of ours are LIVE yet.</div>'}</div>
      ${sh('Matches', b.started ? 'Battles on right now come first' : 'Matches with both creators LIVE come first')}
      ${b.open.map(m => matchCard(m, b)).join('') || '<div class="card"><div class="lbl">No matches waiting to be played.</div></div>'}
      ${b.done.length ? `<details id="tvDone"${openDone ? ' open' : ''}><summary>Finished matches (${b.done.length})</summary>${b.done.map(m => matchCard(m, b)).join('')}</details>` : ''}
      ${b.out.length ? `<p class="lbl" style="margin:14px 4px">Out: ${b.out.map(m => '@' + esc(m.h)).join(', ')}</p>` : ''}
      <p class="tiny dim" style="margin:14px 4px">LIVE status refreshes about every 2 minutes. Battle scores refresh about every 20 seconds, and wins go on the bracket by themselves.</p></div>`;
    v.querySelectorAll('[data-go2]').forEach(x => x.onclick = () => go(x.dataset.go2));
    v.querySelectorAll('[data-chat]').forEach(x => x.onclick = () => { const m = b.mine.find(q => q.h === x.dataset.chat); copyText(msg(m, b), 'Message copied. Paste it in the chat.'); go('chat/' + dmChannel(m.w.uid)); });
    const all = $('tvAll'); if (all) all.onclick = () => nudgeSheet(b);
  }

  const nKey = () => 'tv_nudge_' + D.id;
  const nudged = () => { try { return localStorage.getItem(nKey()); } catch (e) { return null; } };
  function nudgeSheet(b) {
    const reach = b.off.filter(m => m.w.uid), miss = b.off.filter(m => !m.w.uid);
    const t = b.started ? 'The tournament is on. Get on LIVE now' : 'Tournament starts at ' + at(D.starts_at) + '. Get on LIVE early';
    const s = b.started ? 'Your opponent is waiting. Tap to see who you\'re battling.' : 'Tap to see who you\'re battling and be ready a few minutes before.';
    sheet(`<h3>Alert ${reach.length} creator${reach.length === 1 ? '' : 's'}?</h3><p class="lbl mt">This goes to ${reach.map(m => '@' + esc(m.h)).join(', ')} as a notification in the app and on their phone if they have alerts on.${miss.length ? ' Not in the app: ' + miss.map(m => '@' + esc(m.h)).join(', ') + '.' : ''}</p>
      <label class="fld mt"><span>Title</span><input id="tvT" maxlength="120" value="${esc(t)}"></label>
      <label class="fld"><span>Message</span><textarea id="tvB" rows="3" maxlength="300">${esc(s)}</textarea></label>
      <button class="btn gold block" id="tvGo">Send the alert</button><button class="btn block mt" data-close>Cancel</button>`, (el, close) => {
      el.querySelector('#tvGo').onclick = async e => {
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Sending…';
        const { data, error } = await sb.rpc('ko_nudge', { p_id: D.id, p_handles: reach.map(m => m.h), p_title: el.querySelector('#tvT').value.trim(), p_body: el.querySelector('#tvB').value.trim() });
        if (error) { btn.disabled = false; btn.textContent = 'Send the alert'; return err(error); }
        try { localStorage.setItem(nKey(), new Date().toISOString()); } catch (x) {}
        close(); toast('Sent to ' + data + ' creator' + (data === 1 ? '' : 's')); if (String(S.route).startsWith('tlive')) draw();
      };
    });
  }

  P.tlive = async id => {
    if (!isStaff()) return go('home');
    setTitle('Tournament live'); clearInterval(timer);
    const r = S.route;
    const got = await load(+id || null);
    if (S.route !== r) return;
    if (!got) { $('view').innerHTML = `<div class="card">${empty('cup', 'No tournament right now', 'This fills in when a bracket is about to start.')}</div>`; return; }
    D = got; draw();
    timer = setInterval(async () => {
      if (S.route !== r) return clearInterval(timer);
      if (document.hidden) return;
      const n = await load(+id || null).catch(() => null);
      const s = $('sheet'); if (!n || S.route !== r || (s && !s.classList.contains('hide'))) return;
      const y = window.scrollY; D = n; draw(); window.scrollTo(0, y);
    }, 15000);
    S.leave = () => clearInterval(timer);
  };

  /* the way in: a card at the top of Home for owners and managers, from the day of the tournament until it's over */
  const _home = P.home;
  if (_home) P.home = async (...a) => {
    await _home(...a);
    try {
      if (!isStaff() || S.preview || S.route !== 'home') return;
      const d = await load(null); if (!d || S.route !== 'home' || $('tvHome') || +new Date(d.starts_at) - Date.now() > 24 * 3600000) return;
      D = d; const b = build(d); if (b.st.win[(KO.ROUNDS - 1) + '-0']) return;
      const v = document.querySelector('#view .fade') || $('view');
      v.insertAdjacentHTML('afterbegin', `<button class="card tv-home" id="tvHome"><span class="tv-t"><span class="cap">${b.started ? 'Tournament on now' : 'Tournament ' + at(d.starts_at)}</span><b>${b.ons.length} of ${b.ons.length + b.off.length} of ours LIVE</b><small>${b.off.length ? b.off.length + ' to reach out to · ' : ''}${b.started ? b.bat + ' battle' + (b.bat === 1 ? '' : 's') + ' on now' : b.both + ' match' + (b.both === 1 ? '' : 'es') + ' with both LIVE'}</small></span><span class="muted">${I.chev}</span></button>`);
      $('tvHome').onclick = () => go('tlive/' + d.id);
    } catch (e) { console.warn(e); }
  };
  /* and a button on the bracket page */
  const _ko = P.ko;
  if (_ko) P.ko = async (id, ...a) => {
    const out = await _ko(id, ...a);
    if (isStaff() && $('koTools') && !$('tvOpen') && /^ko(\/|$)/.test(S.route)) {
      $('koTools').insertAdjacentHTML('beforebegin', '<button class="btn primary block mb" id="tvOpen">See who\'s LIVE and who to reach</button>');
      $('tvOpen').onclick = () => go('tlive/' + (+id));
    }
    return out;
  };

  const st = document.createElement('style');
  st.textContent = `
.tv-k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px;text-align:center}
.tv-k b{display:block;font:800 26px/1.1 var(--hd);font-variant-numeric:tabular-nums}.tv-k i{font-style:normal;font-size:16px;color:var(--mute)}.tv-k span{display:block;font-size:12px;line-height:1.3;color:var(--mute);margin-top:4px}
.tv-c{padding-top:14px;padding-bottom:6px}
.tv-p{padding:14px 0;border-top:1px solid var(--line)}.tv-p:first-child{border-top:0;padding-top:4px}.tv-c>.btn+.tv-p,.tv-c>p+.tv-p{border-top:0}
.tv-h,.tv-s{display:flex;align-items:center;gap:12px}.tv-h>*,.tv-s>*{flex:none}
.tv-t{flex:1 1 0!important;min-width:0;text-align:left}.tv-t b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tv-t small{display:block;font-size:12.5px;line-height:1.45;color:var(--mute)}
.tv-t small.tv-hot{color:#FF9DB2;font-weight:700}.tv-t small.tv-us{color:var(--blue2);font-weight:650}
.tv-b{display:flex;gap:8px;margin-top:12px}.tv-b .btn{flex:1 1 0;min-width:0;min-height:42px;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;text-align:center;line-height:26px}
.tv-h .btn{text-decoration:none;min-height:40px}
.tv-m{border:1px solid var(--line);border-radius:20px;background:linear-gradient(180deg,rgba(17,24,48,.6),rgba(12,17,32,.95));padding:14px 16px;margin-bottom:10px}
.tv-m.hot{border-color:rgba(255,59,107,.5)}
.tv-pt{font:700 15px var(--hd);color:var(--mute);font-variant-numeric:tabular-nums}.tv-pt.up{color:#FF9DB2}
.tv-mt{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}.tv-mt .chip{min-width:0;overflow:hidden;text-overflow:ellipsis;display:block;line-height:26px}
.tv-s{padding:8px 0}.tv-n{font:800 20px var(--hd);min-width:18px;text-align:right}.tv-s.l{opacity:.5}.tv-s.w .tv-n{color:var(--green)}
#tvDone summary{cursor:pointer;font-weight:650;padding:14px 4px;color:var(--ink2)}
.tv-home{display:flex;align-items:center;gap:12px;width:100%;color:var(--ink);font:inherit;border-color:rgba(255,59,107,.45);background:linear-gradient(90deg,rgba(255,59,107,.16),rgba(12,17,32,.9));cursor:pointer}.tv-home b{font:750 19px/1.3 var(--hd);margin:4px 0 2px}
`;
  document.head.appendChild(st);
})();

/* Vizzion · fun layer: motion, celebrations, explainers, online count, leagues + gift gallery, smarter performance, coach, wrapped */
(() => {
const { sb, $, esc, fmt, short, hrs, hh, ago, when, dateNice, toast, err, I, ico, empty, sh, S, avatar, ringAv, isStaff, isAdmin, isSupporter, people, sheet, go, setTitle, monthKey, monthName, today, tierOf, tierTag, myStats } = Vz;
const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
const myH = () => String(S.preview || S.me?.tiktok_handle || '').toLowerCase();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const wrap = (name, after) => { const old = P[name]; if (!old) return; P[name] = async (arg) => { const r = S.route; await old(arg); if (S.route !== r) return; try { await after(arg, r); } catch (e) { console.error(e); } }; };

/* ---------- rolling numbers ---------- */
const LAST = new Map();
function odometer(el, key) {
  const target = el.textContent.trim();
  if (!/^[\d,]{1,13}$/.test(target)) return;
  const prev = LAST.get(key); LAST.set(key, target);
  if (calm || prev === target) return;
  const digits = [...target].filter(c => /\d/.test(c));
  const start = prev && prev.replace(/\D/g, '').length === digits.length ? prev.replace(/\D/g, '') : digits.map(() => '0').join('');
  el.setAttribute('aria-label', target);
  let j = 0;
  el.innerHTML = [...target].map(ch => /\d/.test(ch) ? `<span class="od" aria-hidden="true"><span class="odc" style="transform:translateY(-${+start[j++] * 10}%)">${'0123456789'.split('').map(d => `<i>${d}</i>`).join('')}</span></span>` : `<span class="odx" aria-hidden="true">${ch}</span>`).join('');
  el.classList.add('odo');
  requestAnimationFrame(() => requestAnimationFrame(() => el.querySelectorAll('.odc').forEach((c, i) => { c.style.transitionDelay = (i * 45) + 'ms'; c.style.transform = `translateY(-${+digits[i] * 10}%)`; })));
}
function countUp(el, key) {
  const t = el.textContent.trim(), m = t.match(/^([\d,]+(?:\.\d+)?)([KM]?)$/);
  if (!m) return;
  const target = parseFloat(m[1].replace(/,/g, '')), suf = m[2], dec = (m[1].split('.')[1] || '').length;
  const prev = LAST.get(key); LAST.set(key, target);
  if (calm || prev === target || !isFinite(target)) return;
  const from = typeof prev === 'number' ? prev : 0, t0 = performance.now(), dur = 750;
  const show = v => (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suf;
  const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = show(from + (target - from) * e); if (p < 1) requestAnimationFrame(step); else el.textContent = t; };
  requestAnimationFrame(step);
}
let fxTimer = null;
function fxScan() {
  const v = $('view'); if (!v) return;
  const r = S.route;
  v.querySelectorAll('.big:not([data-fx])').forEach((el, i) => { el.dataset.fx = 1; odometer(el, r + ':big:' + i); });
  v.querySelectorAll('.rv:not([data-fx]), .tile .v:not([data-fx]), .rgrid b:not([data-fx])').forEach((el, i) => { el.dataset.fx = 1; countUp(el, r + ':n:' + i); });
}
new MutationObserver(() => { clearTimeout(fxTimer); fxTimer = setTimeout(fxScan, 30); }).observe(document.getElementById('view') || document.body, { childList: true, subtree: true });

/* ---------- confetti ---------- */
Vz.confetti = (n = 70) => {
  if (calm) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const colors = ['#3D8BFF', '#7DB4FF', '#F5C451', '#FF6FCF', '#4ADE9B', '#A98BFF', '#FFFFFF'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.style.left = (Math.random() * 100) + '%'; s.style.background = colors[i % colors.length];
    s.style.setProperty('--dx', ((Math.random() * 2 - 1) * 140) + 'px'); s.style.setProperty('--r', (Math.random() * 900) + 'deg');
    s.style.animationDelay = (Math.random() * .3) + 's'; s.style.animationDuration = (1.5 + Math.random() * 1.2) + 's';
    if (i % 3 === 0) s.style.borderRadius = '50%';
    box.appendChild(s);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 3200);
};
const once = (k) => { const key = 'vz_once_' + k; if (sessionStorage.getItem(key)) return false; sessionStorage.setItem(key, 1); return true; };

/* ---------- "how this works" explainers ---------- */
const EX = {
  diamonds: ['How your diamonds are counted', 'We track every gift on your LIVEs and update your diamonds every 2 minutes while you\'re streaming. Your day follows TikTok\'s day: it resets at 11 PM ET, the same time Backstage rolls over. A new month starts at 7 PM ET on the last day of the month.'],
  board: ['How the leaderboard works', 'Everyone at Vizzion, ranked by diamonds or LIVE hours. The little arrows show how many places you moved since yesterday. Tap a period to switch between today, this week and this month.'],
  hours: ['What counts as LIVE hours', 'Every minute you stream counts, and your hours update every 2 minutes while you\'re LIVE. A TikTok day runs 11 PM to 11 PM ET, so a stream after 11 PM counts toward the next day. More hours means more chances to earn and more reach from TikTok.'],
  rankings: ['How Daily Rankings pay', 'TikTok ranks every US creator by diamonds each day. If you finish in the top 99 when the board resets at 11 PM ET (8 PM PT), you get points automatically. 1st to 3rd gets 90,000 points, and every spot down to 99 still pays.'],
  recaps: ['What a LIVE recap is', 'A few minutes after you end a stream, we build a short report: diamonds, how long you streamed, your battles, your top gifter and one tip for next time. Green means you beat your last stream, red means you didn\'t.'],
  points: ['What points are for', 'Points are Vizzion\'s rewards. You earn them from Daily Rankings, monthly goals, the leaderboard, battles, leagues, badges and tasks. Spend them on coin gifts in Rewards.'],
  league: ['What TikTok leagues are', 'TikTok puts every LIVE creator in a league each week, from D up to A. We check yours while you\'re LIVE. Reaching B League pays 1,000 points and A League pays 2,000, one time each.'],
  gallery: ['What the Gift Gallery is', 'Each week TikTok gives you a gallery of gifts to collect. A gift "lights up" when viewers send it enough times. Light every gift in an A League gallery in one week for 3,000 points.'],
  perf: ['How to read this page', 'The tall bars are your diamonds each month. The striped part of this month is where you\'re headed if you keep your current pace. Below that you\'ll see your best times to go LIVE and where your diamonds come from.'],
  besttime: ['How we pick your best time', 'We look at your tracked streams from the last 4 weeks and compare diamonds per hour for each day and time of day. The more you stream, the smarter this gets.'],
};
ui.info = k => `<button class="infob" type="button" data-ex="${k}" aria-label="How this works">?</button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ex]'); if (!b) return;
  e.stopPropagation(); e.preventDefault();
  const [t, d] = EX[b.dataset.ex] || ['', ''];
  sheet(`<div class="row" style="gap:12px;margin-bottom:12px">${ico('help', 'b', true)}<h3>${esc(t)}</h3></div><p style="color:var(--ink2);line-height:1.6;margin:0 0 16px">${esc(d)}</p><button class="btn primary block" data-close>Got it</button>`);
}, true);
const addInfo = (sel, key) => { const el = $('view').querySelector(sel); if (el && !el.querySelector('.infob')) el.insertAdjacentHTML('beforeend', ' ' + ui.info(key)); };

/* ---------- who's online ---------- */
let pres = null;
function presence() {
  if (pres || !S.me || isSupporter()) return;
  const side = $('side'); if (side && !$('onlineCt')) side.querySelector('.side-head')?.insertAdjacentHTML('afterend', '<div class="online" id="onlineCt"><i></i><span>Connecting…</span></div>');
  pres = sb.channel('online-now', { config: { presence: { key: S.me.id } } });
  pres.on('presence', { event: 'sync' }, () => {
    const n = Object.keys(pres.presenceState()).length, el = $('onlineCt');
    if (el) el.innerHTML = `<i></i><span><b>${n}</b> online now</span>`;
  }).subscribe(async st => { if (st === 'SUBSCRIBED') { try { await pres.track({ h: S.me.tiktok_handle, at: Date.now() }); } catch (e) {} } });
}

/* ---------- celebrate good news as it lands ---------- */
let fxCh = null;
function fxListen() {
  if (fxCh || !S.me) return;
  fxCh = sb.channel('fx-' + S.me.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + S.me.id }, p => {
    const n = p.new || {};
    if (Vz.ui && Vz.ui.notifyOwns && Vz.ui.notifyOwns(n)) return;
    if (n.kind === 'recap' || n.kind === 'reward' || /\+/.test(n.title || '') || /Unlocked|Reached|Champion|approved/i.test(n.title || '')) Vz.confetti();
  }).subscribe();
}
const boot = setInterval(() => { if (S.me && $('app') && !$('app').classList.contains('hide')) { clearInterval(boot); presence(); fxListen(); } }, 800);

/* ---------- leagues + gift gallery ---------- */
const LC = { A: 'gold', B: 'blue', C: 'teal', D: 'dim' };
ui.leagueBadge = l => l ? `<span class="lgb ${LC[String(l)[0]] || 'dim'}">${I.medal}${esc(l)}</span>` : '';
async function leagueOf(h) { const { data } = await sb.rpc('league_info', { p_handle: h }); return data || {}; }
function gallerySheet(g, h) {
  if (!g || !g.gifts) return sheet(`<h3>Gift Gallery</h3><p class="lbl mt">We'll load your gallery the next time you go LIVE.</p><button class="btn block mt" data-close>Close</button>`);
  const ends = g.ends ? new Date(g.ends) : null;
  sheet(`<div class="row between mb"><div class="row" style="gap:10px">${g.icon ? `<img src="${esc(g.icon)}" alt="" style="width:36px;height:36px">` : ico('gift', 'p', true)}<div><h3>${esc(g.league || '')} League gallery</h3><div class="lbl">${g.lit} of ${g.total} lit${ends ? ' · resets ' + ends.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : ''}</div></div></div>${ui.info('gallery')}</div>
    <div class="prog lg ${g.all_lit ? 'gold' : ''}"><i style="width:${g.total ? Math.round(g.lit / g.total * 100) : 0}%"></i></div>
    <div class="ggrid">${g.gifts.map(x => `<div class="gg ${x.lit ? 'lit' : ''}"><img src="${esc(x.lit ? x.img : (x.off || x.img))}" alt="${esc(x.n)}" loading="lazy" onerror="this.style.visibility='hidden'"><b>${esc(x.n)}</b><span>${x.lit ? 'Lit ✓' : (x.sent || 0) + ' / ' + (x.goal || 1)}</span></div>`).join('')}</div>
    <p class="tiny dim" style="margin:12px 0">Ask viewers for the gifts that aren't lit yet. ${g.league === 'A' ? 'Light them all this week for 3,000 points.' : 'Once your gallery is A League, lighting every gift pays 3,000 points.'}</p>
    <button class="btn block" data-close>Close</button>`);
}
ui.gallerySheet = gallerySheet;

wrap('tasks', async (_, r) => {
  const anchor = $('view').querySelector('.task[data-go2="rankings"]'); if (!anchor) return;
  const lg = await leagueOf(myH()); if (S.route !== r) return;
  const g = lg.gallery, L = lg.league, letter = (L || '')[0];
  const html = `<div class="task" id="tLeague"><span class="ico v">${I.medal}</span><div><div style="font-weight:650">Leagues ${ui.info('league')}</div><div class="lbl">Reach B League, then A League · checked while you're LIVE</div>
      <div class="row wrap mt" style="gap:6px">${L ? ui.leagueBadge(L) + `<span class="lbl">your league, seen ${ago(lg.league_at)}</span>` : '<span class="lbl">We\'ll check your league next time you go LIVE</span>'}</div>
      <div class="pay">${[['Reach B League', '+1,000', letter === 'B' || letter === 'A'], ['Reach A League', '+2,000', letter === 'A']].map(([a, b, hit]) => `<div class="${hit ? 'hit' : ''}"><span>${a}</span><b>${hit ? '✓ ' : ''}${b}</b></div>`).join('')}</div></div><div class="ptsTag">up to +3K</div></div>
    <div class="task click" id="tGallery"><span class="ico p">${I.gift}</span><div><div style="font-weight:650">A League Gift Gallery ${ui.info('gallery')}</div><div class="lbl">Light every gift in your A League gallery in one week</div>
      ${g && g.gifts ? `<div class="gmini mt">${g.gifts.slice(0, 8).map(x => `<img class="${x.lit ? 'lit' : ''}" src="${esc(x.lit ? x.img : (x.off || x.img))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`).join('')}</div><div class="prog"><i style="width:${g.total ? Math.round(g.lit / g.total * 100) : 0}%"></i></div><div class="lbl">${esc(g.league || '')} League gallery · ${g.lit} / ${g.total} lit · tap to see every gift</div>` : '<div class="lbl mt">Your gallery shows up after your next LIVE.</div>'}</div><div class="ptsTag">+3,000</div></div>`;
  anchor.insertAdjacentHTML('afterend', html);
  $('tGallery').onclick = (e) => { if (!e.target.closest('[data-ex]')) gallerySheet(g, myH()); };
});
wrap('creator', async (h, r) => {
  h = String(h || '').toLowerCase();
  const chips = $('view').querySelector('.fade > .card .row.wrap'); if (!chips) return;
  const lg = await leagueOf(h); if (S.route !== r || !lg.league) return;
  chips.insertAdjacentHTML('beforeend', ui.leagueBadge(lg.league) + (lg.gallery ? `<button class="chip click" id="cGal">${I.gift} Gallery ${lg.gallery.lit}/${lg.gallery.total}</button>` : ''));
  const b = $('cGal'); if (b) b.onclick = () => gallerySheet(lg.gallery, h);
});

/* ---------- home: league chip, gifter invite, wrapped, coach ---------- */
wrap('home', async (_, r) => {
  const v = $('view'); const fade = v.querySelector('.fade'); if (!fade) return;
  addInfo('.fade > .hero .cap', 'diamonds');
  const h = myH();
  const [lg, sup] = await Promise.all([leagueOf(h), S.me.role === 'creator' && !S.preview ? sb.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'supporter').eq('supporting', S.me.id) : Promise.resolve({ count: 1 })]);
  if (S.route !== r) return;
  const chips = fade.querySelector(':scope > .row.wrap.mb');
  if (chips && lg.league) chips.insertAdjacentHTML('beforeend', ui.leagueBadge(lg.league + ' League'));
  const extra = document.createElement('div');
  const mon = new Date().getMonth();
  if (mon === 11 || mon === 0) extra.innerHTML += `<div class="wrapcard click" data-go4="wrapped"><div><div class="cap">Vizzion Wrapped</div><div class="t">Your ${mon === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear()} on LIVE</div><div class="lbl">Tap to replay your year</div></div><span class="wplay">${I.chev}</span></div>`;
  if (!sup.count && S.me.role === 'creator' && !S.preview) extra.innerHTML += `<div class="card invite"><div class="chead"><div><h3>Bring your gifters into Vizzion</h3><div class="lbl">Free for them · takes a minute</div></div><span class="hearts">${I.heart}</span></div>
      <div class="mock"><div class="mk"><span class="dotlive"></span><div><b>@${esc(h)} just went LIVE</b><span>Tap to come watch</span></div></div>
      <div class="mk"><span>${I.chat}</span><div><b>Your fan chat</b><span>"Big battle at 9 tonight, pull up 🔥"</span></div></div>
      <div class="mk"><span>${I.mega}</span><div><b>Ping</b><span>Goes straight to every supporter's phone</span></div></div></div>
      <button class="btn fest block mt" data-go4="supporters">${I.qr} Get my invite link</button></div>`;
  extra.innerHTML += `<div class="annbar" data-go4="coach">${ico('bolt', 'v')}<div style="flex:1;min-width:0"><div class="cap" style="color:#C9B8FF">Vizzion Coach</div><div class="t">Got a question? Ask me anything about your LIVEs</div></div><span class="muted">${I.chev}</span></div>`;
  fade.appendChild(extra);
  const wc = extra.querySelector('.wrapcard'), hero = fade.querySelector(':scope > .hero'); if (wc && hero) hero.parentNode.insertBefore(wc, hero.nextSibling);
  fade.querySelectorAll('[data-go4]').forEach(b => b.onclick = () => go(b.dataset.go4));
});

/* ---------- explainers on other pages + small celebrations ---------- */
wrap('board', async () => {
  const s = $('view').querySelector('.fade > .lbl.mb'); if (s && !s.querySelector('.infob')) s.insertAdjacentHTML('beforeend', ' ' + ui.info($('view').querySelector('.bigseg.hours') ? 'hours' : 'board'));
  const meCard = $('view').querySelector('.fade > .card.row.between div[style*="font:700 20px"]');
  if (meCard && /^#[123]\b/.test(meCard.textContent.trim()) && once('podium-' + S.route)) Vz.confetti(50);
});
wrap('rankings', async () => { addInfo('.fade > .hero.gold .cap', 'rankings'); if ($('view').querySelector('.card.mine .rv') && /^#/.test($('view').querySelector('.card.mine .rv').textContent) && once('onboard')) Vz.confetti(60); });
wrap('recaps', async () => addInfo('.fade > .hero .cap', 'recaps'));
wrap('rewards', async () => addInfo('.fade .cap', 'points'));

/* ---------- performance: best time of day + where diamonds come from ---------- */
const SLOTS = [['Late night', '12a–4a'], ['Early', '4a–8a'], ['Morning', '8a–12p'], ['Afternoon', '12p–4p'], ['Evening', '4p–8p'], ['Night', '8p–12a']];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const etParts = iso => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date(iso)).map(x => [x.type, x.value])); return { d: DAYS.indexOf(p.weekday), h: (+p.hour) % 24 }; };
wrap('performance', async (_, r) => {
  addInfo('.fade > .hero .cap', 'perf');
  const tiles = $('view').querySelector('.fade > .g2'); if (!tiles) return;
  const h = myH(), cm = monthKey(0), since = new Date(Date.now() - 28 * 86400000).toISOString(), mStart = new Date(cm + '-01T00:00:00Z').toISOString();
  const [{ data: st }, { data: bt }, { data: fh }] = await Promise.all([
    sb.from('live_streams').select('started_at,ended_at,duration_secs,diamonds').eq('handle', h).gte('started_at', since).limit(500),
    sb.from('live_battles').select('own_score,started_at').eq('handle', h).gte('started_at', mStart).limit(1000),
    sb.from('followers_history').select('day,followers').eq('handle', h).gte('day', cm + '-01').order('day').limit(40)]);
  if (S.route !== r) return;
  const streams = (st || []).filter(s => (s.duration_secs || 0) >= 600);
  const cell = {}; streams.forEach(s => { const { d, h: hr } = etParts(s.started_at), k = d + ':' + Math.floor(hr / 4); const c = cell[k] = cell[k] || { dia: 0, hrs: 0, n: 0 }; c.dia += s.diamonds || 0; c.hrs += (s.duration_secs || 0) / 3600; c.n++; });
  const score = k => cell[k] && cell[k].hrs ? cell[k].dia / cell[k].hrs : 0;
  const keys = Object.keys(cell).sort((a, b) => score(b) - score(a)), top = score(keys[0]) || 0;
  const enough = streams.length >= 3;
  const lvl = k => { const v = score(k); return !v ? '' : v >= top * .99 ? 'l3' : v >= top * .6 ? 'l2' : 'l1'; };
  const label = k => { const [d, s] = k.split(':').map(Number); return `${DAYS[d]} · ${SLOTS[s][1]}`; };
  const month = (st || []).filter(s => s.started_at >= mStart);
  const tracked = month.reduce((a, s) => a + (s.diamonds || 0), 0), battle = Math.min(tracked, (bt || []).reduce((a, b) => a + (b.own_score || 0), 0)), solo = Math.max(0, tracked - battle);
  const nStreams = month.filter(s => s.ended_at).length, avgPer = nStreams ? Math.round(month.filter(s => s.ended_at).reduce((a, s) => a + (s.diamonds || 0), 0) / nStreams) : 0;
  const nowF = (S.live[h] || {}).followers, firstF = (fh || [])[0];
  const gained = nowF && firstF ? nowF - firstF.followers : null;
  const box = document.createElement('div');
  box.innerHTML = `<div class="g3 mb">
      <div class="tile">${ico('live', 'r')}<div class="lbl">Streams</div><div class="v">${nStreams}</div><div class="sub dim">tracked this month</div></div>
      <div class="tile">${ico('dia', 'b')}<div class="lbl">Avg per stream</div><div class="v">${short(avgPer)}</div><div class="sub dim">diamonds</div></div>
      <div class="tile">${ico('users', 'p')}<div class="lbl">New followers</div><div class="v ${gained > 0 ? 'up' : ''}">${gained == null ? '–' : (gained >= 0 ? '+' : '') + short(gained)}</div><div class="sub dim">${firstF ? 'since ' + dateNice(firstF.day) : 'tracking soon'}</div></div>
    </div>
    <div class="card">
      <div class="chead"><div><h3>Best time to go LIVE ${ui.info('besttime')}</h3><div class="lbl">Diamonds per hour · last 4 weeks · Eastern time</div></div>${ico('fire', 'o')}</div>
      ${enough && keys[0] ? `<div class="besttime"><div class="cap" style="color:var(--gold2)">${I.trophy} Your best time</div><div class="t">${label(keys[0])}</div><div class="lbl">${short(Math.round(top))} diamonds an hour</div>${keys.length > 1 ? `<div class="row wrap mt" style="gap:6px"><span class="lbl">Also strong:</span>${keys.slice(1, 3).map(k => `<span class="chip">${label(k)}</span>`).join('')}</div>` : ''}</div>`
      : `<div class="tip">${I.clock}<span>We need ${3 - streams.length > 0 ? 3 - streams.length : 'a few'} more tracked stream${3 - streams.length === 1 ? '' : 's'} (10 min or longer) to find your best time. The grid fills in as you go LIVE.</span></div>`}
      <div class="tgrid"><div></div>${DAYS.map(d => `<div class="th">${d}</div>`).join('')}
        ${SLOTS.map((s, si) => `<div class="tlab">${s[0]}<span>${s[1]}</span></div>${DAYS.map((_, di) => { const k = di + ':' + si; return `<div class="tc ${lvl(k)}" title="${DAYS[di]} ${s[1]}">${cell[k] ? (lvl(k) === 'l3' ? '🔥' : '') : ''}</div>`; }).join('')}`).join('')}</div>
      <div class="tlegend"><span><i class="lg0"></i>No data</span><span><i class="lg1"></i>OK</span><span><i class="lg2"></i>Good</span><span><i class="lg3"></i>Best</span></div>
    </div>
    <div class="card">
      <div class="chead"><div><h3>Where your diamonds come from</h3><div class="lbl">Tracked streams this month · ${fmt(tracked)} diamonds</div></div>${ico('chart', 'b')}</div>
      ${tracked ? [['Battles', 'Gifts during TikTok battles', battle, 'o'], ['Regular gifting', 'Gifts outside of battles', solo, 'b']].map(([t, d, val, c]) => `<div class="src"><div class="row between"><div><b>${t}</b><div class="lbl">${d}</div></div><div style="text-align:right"><b>${short(val)}</b><div class="lbl">${Math.round(val / tracked * 100)}% · ≈ ${Vz.usd(val)}</div></div></div><div class="prog ${c === 'o' ? 'gold' : ''}"><i style="width:${Math.round(val / tracked * 100)}%"></i></div></div>`).join('')
      : `<div class="lbl">Shows up after your first tracked stream this month.</div>`}
    </div>`;
  tiles.parentNode.insertBefore(box, tiles.nextSibling);
});

/* ---------- Vizzion Coach ---------- */
let coachMsgs = null;
const LEVELS = Vz.LEVELS || [];
async function coachCtx() {
  const [s, ppl] = await Promise.all([myStats(), people()]);
  const c = s.cur || { diamonds: 0, live_minutes: 0, valid_days: 0 }, tier = tierOf(s.last), next = S.tiers.find(t => t.rank === tier.rank + 1);
  return { s, c, tier, next, ppl, h: myH() };
}
const fmtTierReq = t => [t.min_diamonds ? short(t.min_diamonds) + ' diamonds' : '', t.min_valid_days ? t.min_valid_days + ' valid days' : '', t.min_live_hours ? t.min_live_hours + ' LIVE hours' : ''].filter(Boolean).join(' + ');
const KB = [
  { q: 'How do I reach the next tier?', k: ['tier', 'gold', 'platinum', 'elite', 'silver', 'rank up', 'level up'], a: async x => {
    if (!x.next) return `You're already in our top tier, <b>${esc(x.tier.name)}</b>. Keep your numbers up to hold it next month.`;
    return `You're <b>${esc(x.tier.name)}</b> this month. <b>${esc(x.next.name)}</b> needs ${fmtTierReq(x.next)} in a month.<br><br>So far this month you have <b>${short(x.c.diamonds)}</b> diamonds, <b>${x.c.valid_days}</b> valid days and <b>${hh(x.c.live_minutes)}</b> LIVE. Your tier for next month is set by how this month ends.`; }, go: ['tiers', 'See all tiers'] },
  { q: 'When is my best time to go LIVE?', k: ['best time', 'when', 'what time', 'schedule', 'day'], a: async x => {
    const wd = [0, 0, 0, 0, 0, 0, 0], wn = [0, 0, 0, 0, 0, 0, 0];
    x.s.daily.forEach(d => { if (d.diamonds > 0) { const k = new Date(d.day + 'T12:00:00Z').getUTCDay(); wd[k] += d.diamonds; wn[k]++; } });
    const avg = wd.map((v, i) => wn[i] ? v / wn[i] : 0), best = avg.indexOf(Math.max(...avg));
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return avg[best] ? `Your strongest day lately is <b>${names[best]}</b>, about <b>${short(Math.round(avg[best]))}</b> diamonds on average.<br><br>Performance has a grid that also shows your best <i>time of day</i>, and it gets smarter every time you go LIVE.` : `I don't have enough of your streams yet. Go LIVE a few times this week and check Performance. It'll show your best day and time.`; }, go: ['performance', 'Open Performance'] },
  { q: 'How do Daily Rankings pay?', k: ['daily ranking', 'rankings', 'top 99', 'board', 'reset', '90k', '90,000'], a: async x => {
    const { data } = await sb.from('daily_board').select('rank,score,handle,period').order('period', { ascending: false }).order('rank').limit(99);
    const rows = (data || []).filter(r => r.period === data[0]?.period), me = rows.find(r => r.handle === x.h);
    return `Finish in TikTok's US top 99 when the board resets at <b>11 PM ET</b> and points land automatically:<br>1–3: <b>90,000</b> · 4–10: <b>45,000</b> · 11–20: <b>30,000</b> · 21–50: <b>10,000</b> · 51–99: <b>5,000</b>.<br><br>${me ? `Right now you're <b>#${me.rank}</b>. Hold it!` : rows.length ? `You're not on today's board yet. #99 has ${short(rows[rows.length - 1].score)} diamonds today.` : ''}`; }, go: ['rankings', 'See the live board'] },
  { q: 'How do I earn points?', k: ['points', 'earn', 'coins', 'reward', 'redeem', 'gift'], a: async x => {
    const { data: rw } = await sb.from('rewards').select('name,cost').eq('active', true).order('cost');
    const nxt = (rw || []).find(r => r.cost > S.balance);
    return `The biggest ones: <b>Daily Rankings</b> (up to 90,000 a day), <b>monthly goals</b>, the <b>monthly leaderboard</b>, <b>leagues</b>, <b>badges</b>, battles and tasks.<br><br>You have <b>${fmt(S.balance)}</b> points${nxt ? `, ${fmt(nxt.cost - S.balance)} more for <b>${esc(nxt.name)}</b>` : ''}.`; }, go: ['rewards', 'Open Rewards'] },
  { q: "What's my LIVE level this month?", k: ['level', 'goal', 'goals', 'activeness', 'hours', 'valid'], a: async x => {
    const lv = Vz.levelOf ? Vz.levelOf(x.c.live_minutes, x.c.valid_days) : 0, nx = LEVELS.find(l => l.l === lv + 1);
    return `You're on <b>Level ${lv}</b> with ${hh(x.c.live_minutes)} LIVE and ${x.c.valid_days} valid days.${nx ? `<br><br>Level ${nx.l} needs <b>${nx.h}h</b> and <b>${nx.d} valid days</b> and pays <b>${fmt(nx.p)}</b> points when the month closes.` : ' That\'s the top level. Amazing.'}`; }, go: ['tasks', 'See my goals'] },
  { q: 'What counts as a valid day?', k: ['valid day', 'valid days', 'count'], a: async () => `A valid day is a TikTok day (11 PM to 11 PM ET) where you stream at least 1 hour. It counts as soon as you pass the hour, and the app updates every 2 minutes while you're LIVE.` },
  { q: 'How are my diamonds counted?', k: ['diamonds', 'count', 'wrong', 'not updating', 'backstage', 'number'], a: async () => EX.diamonds[1] },
  { q: 'How do I get my gifters to join?', k: ['gifter', 'supporter', 'fan', 'invite', 'qr', 'join'], a: async () => `Open <b>Supporters</b> and share your link or QR code. Put it in your bio or show the QR on your LIVE. Gifters sign up in about a minute with their TikTok @, then get your LIVE alerts and a private chat with you.` , go: ['supporters', 'Get my invite link'] },
  { q: 'What are leagues?', k: ['league', 'gallery', 'a league', 'b league'], a: async x => { const lg = await leagueOf(x.h); return `${EX.league[1]}${lg.league ? `<br><br>Last time we checked you were in <b>${esc(lg.league)}</b>.` : ''}`; }, go: ['tasks', 'See leagues'] },
  { q: 'How do battles work here?', k: ['battle', 'battles', 'wager', 'versus', 'pk'], a: async () => `Two kinds: <b>TikTok battles</b> are tracked automatically, so you'll see your wins and losses in Battles and in each recap. <b>Vizzion battles</b> are ones you set up with other Vizzion creators in the app, and you can put points on the line.`, go: ['battles', 'Open Battles'] },
  { q: 'Who is my manager?', k: ['manager', 'help', 'contact', 'talk'], a: async x => { const m = ui.myManager ? ui.myManager(x.ppl) : null; return m ? `Your manager is <b>${esc(m.display_name || '@' + m.tiktok_handle)}</b>. Message them anytime from Messages.` : `You don't have a manager assigned yet. Head to Support and we'll get you one.`; }, go: ['messages', 'Open Messages'] },
];
function coachLoad() { if (!coachMsgs) coachMsgs = store.get('vz_coach_' + (S.me?.id || ''), []); return coachMsgs; }
function coachSave() { store.set('vz_coach_' + (S.me?.id || ''), coachMsgs.slice(-30)); }
function bestMatch(text) {
  const t = text.toLowerCase(); let best = null, sc = 0;
  for (const e of KB) { let s = 0; for (const k of e.k) if (t.includes(k)) s += k.length > 6 ? 2 : 1; if (e.q.toLowerCase() === t) s += 10; if (s > sc) { sc = s; best = e; } }
  return sc ? best : null;
}
async function coachAsk(text) {
  coachLoad(); coachMsgs.push({ me: true, t: esc(text) }); coachSave(); renderCoach(true);
  const e = bestMatch(text); let a, g = null;
  try { if (e) { a = await e.a(await coachCtx()); g = e.go || null; } } catch (x) { a = null; }
  if (!a) a = `I'm not sure about that one yet. Try one of the questions below, or ask your manager. They're one tap away in Messages.`;
  await new Promise(r => setTimeout(r, 450));
  coachMsgs.push({ me: false, t: a, go: g }); coachSave(); renderCoach(false);
}
function renderCoach(typing) {
  const box = $('cMsgs'); if (!box) return;
  box.innerHTML = coachMsgs.map(m => `<div class="cb ${m.me ? 'me' : ''}">${m.me ? '' : `<span class="cbot">${I.bolt}</span>`}<div class="cbody">${m.t}${m.go ? `<button class="btn xs mt" data-go5="${esc(m.go[0])}">${esc(m.go[1])} ${I.chev}</button>` : ''}</div></div>`).join('') + (typing ? `<div class="cb"><span class="cbot">${I.bolt}</span><div class="cbody typing"><i></i><i></i><i></i></div></div>` : '');
  box.querySelectorAll('[data-go5]').forEach(b => b.onclick = () => go(b.dataset.go5));
  box.lastElementChild && box.lastElementChild.scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' });
}
P.coach = async () => {
  coachLoad();
  const name = (S.me.display_name || S.me.tiktok_handle || '').split(' ')[0];
  $('view').innerHTML = `<div class="fade coach">
    <div class="hero violet"><div class="row" style="gap:12px"><span class="cbot lg">${I.bolt}</span><div><div class="cap" style="color:#C9B8FF">Vizzion Coach</div><h2 style="font-size:21px;margin-top:2px">${Vz.greet()}, ${esc(name)}</h2></div></div>
      <p class="lbl" style="margin:10px 0 0">Ask me about your numbers, tiers, Daily Rankings, points or getting more gifters. I use your real stats.</p></div>
    <div class="qgrid">${KB.slice(0, 4).map((e, i) => `<button class="qcard" data-q="${i}"><span class="ico ${['g', 'o', 'b', 'p'][i]}">${I[['star', 'clock', 'crown', 'coin'][i]] || I.star}</span><b>${esc(e.q)}</b></button>`).join('')}</div>
    <div class="chips mb">${KB.slice(4).map((e, i) => `<button data-q="${i + 4}">${esc(e.q)}</button>`).join('')}</div>
    <div class="row between" style="margin:4px 4px 8px"><div class="cap">Your chat</div>${coachMsgs.length ? '<button class="link" id="cNew">New chat</button>' : ''}</div>
    <div id="cMsgs" class="cmsgs">${coachMsgs.length ? '' : `<div class="lbl" style="text-align:center;padding:14px">Tap a question above or type your own below.</div>`}</div>
    <form class="cform" id="cForm"><input class="inp" id="cIn" placeholder="Ask anything about your LIVEs…" autocomplete="off" maxlength="200"><button class="btn primary" aria-label="Send">${I.send}</button></form>
  </div>`;
  if (coachMsgs.length) renderCoach(false);
  $('view').querySelectorAll('[data-q]').forEach(b => b.onclick = () => coachAsk(KB[+b.dataset.q].q));
  $('cForm').onsubmit = e => { e.preventDefault(); const t = $('cIn').value.trim(); if (!t) return; $('cIn').value = ''; coachAsk(t); };
  const n = $('cNew'); if (n) n.onclick = () => { coachMsgs = []; coachSave(); P.coach(); };
};

/* ---------- Vizzion Wrapped ---------- */
P.wrapped = async () => {
  const h = myH(), yr = new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear();
  $('view').innerHTML = `<div class="card">${empty('star', 'Building your year…', 'One second.')}</div>`;
  const [{ data: months }, { data: days }, { data: bts }, { data: tg }, { data: led }, { data: bad }] = await Promise.all([
    sb.from('stats_month').select('month,diamonds,live_minutes,valid_days').eq('handle', h).like('month', yr + '-%'),
    sb.from('stats_daily').select('day,diamonds').eq('handle', h).gte('day', yr + '-01-01').lte('day', yr + '-12-31').order('diamonds', { ascending: false }).limit(1),
    sb.from('live_battles').select('won').eq('handle', h).gte('started_at', yr + '-01-01'),
    sb.from('top_gifters').select('gifter,display_name,diamonds').eq('handle', h).order('diamonds', { ascending: false }).limit(1),
    S.preview ? Promise.resolve({ data: [] }) : sb.from('points_ledger').select('amount').eq('user_id', S.me.id).gt('amount', 0).gte('created_at', yr + '-01-01'),
    S.preview ? Promise.resolve({ data: [] }) : sb.from('badge_awards').select('code').eq('user_id', S.me.id)]);
  const M = (months || []).sort((a, b) => a.month.localeCompare(b.month));
  const dia = M.reduce((a, m) => a + (m.diamonds || 0), 0), mins = M.reduce((a, m) => a + (m.live_minutes || 0), 0), vd = M.reduce((a, m) => a + (m.valid_days || 0), 0);
  const best = M.slice().sort((a, b) => b.diamonds - a.diamonds)[0], bd = (days || [])[0];
  const wins = (bts || []).filter(b => b.won === true).length, losses = (bts || []).filter(b => b.won === false).length;
  const pts = (led || []).reduce((a, l) => a + l.amount, 0), nb = (bad || []).length, tier = tierOf(M.find(m => m.month === monthKey(-1)) || M[M.length - 1]);
  const mx = Math.max(1, ...M.map(m => m.diamonds));
  const slides = [
    `<div class="ws s0"><div class="wcap">Vizzion Wrapped ${yr}</div>${ringAv(h, 96, 'gold')}<h1>@${esc(h)}</h1><p>Here's your year on LIVE.</p><div class="whint">Tap to start →</div></div>`,
    dia ? `<div class="ws s1"><div class="wcap">You earned</div><div class="wbig big">${fmt(dia)}</div><p>diamonds this year</p><div class="wpill">≈ ${Vz.usd(dia)}</div></div>` : '',
    mins ? `<div class="ws s2"><div class="wcap">You were LIVE for</div><div class="wbig">${fmt(Math.round(mins / 60))}<small>hours</small></div><p>across ${vd} valid days. That's ${Math.round(mins / 60 / 24 * 10) / 10} full days on camera.</p></div>` : '',
    best ? `<div class="ws s3"><div class="wcap">Your biggest month</div><div class="wbig">${monthName(best.month)}</div><p>${fmt(best.diamonds)} diamonds</p><div class="wbars">${M.map(m => `<i class="${m.month === best.month ? 'on' : ''}" style="height:${Math.max(6, Math.round(m.diamonds / mx * 100))}%"><span>${monthName(m.month, 'short')[0]}</span></i>`).join('')}</div></div>` : '',
    bd && bd.diamonds ? `<div class="ws s4"><div class="wcap">Your best single day</div><div class="wbig">${fmt(bd.diamonds)}</div><p>diamonds on ${new Date(bd.day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p></div>` : '',
    wins + losses ? `<div class="ws s5"><div class="wcap">In TikTok battles you went</div><div class="wbig">${wins}–${losses}</div><p>${Math.round(wins / (wins + losses) * 100)}% win rate${wins > losses ? '. Winner energy.' : '. Next year is yours.'}</p></div>` : '',
    tg && tg[0] ? `<div class="ws s6"><div class="wcap">Your biggest fan lately</div><div class="wbig" style="font-size:34px">@${esc(tg[0].gifter)}</div><p>${fmt(tg[0].diamonds)} diamonds in the last 30 days. Say thank you!</p></div>` : '',
    pts || nb ? `<div class="ws s7"><div class="wcap">With Vizzion you collected</div><div class="wbig">${fmt(pts)}<small>points</small></div><p>${nb ? `and unlocked ${nb} badge${nb === 1 ? '' : 's'}` : 'Keep stacking them'}</p></div>` : '',
    `<div class="ws s8"><div class="wcap">You're heading into ${yr + 1} as</div><div style="margin:14px 0">${tierTag(tier.name)}</div><h1>Here's to an even bigger year.</h1><div class="row" style="gap:8px;justify-content:center;margin-top:18px"><button class="btn" id="wShare">${I.share} Share</button><button class="btn primary" id="wDone">Done</button></div></div>`
  ].filter(Boolean);
  let i = 0, timer = null;
  const ov = document.createElement('div'); ov.className = 'wrapped'; ov.innerHTML = `<div class="wbarz">${slides.map(() => '<b><i></i></b>').join('')}</div><button class="wclose" aria-label="Close">${I.x}</button><div class="wstage"></div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const close = () => { clearTimeout(timer); ov.remove(); document.body.style.overflow = ''; go(isSupporter() ? 'fan' : 'home'); };
  const show = n => {
    i = Math.max(0, Math.min(slides.length - 1, n));
    ov.querySelector('.wstage').innerHTML = slides[i];
    ov.querySelectorAll('.wbarz b').forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'on' : ''; });
    const sEl = ov.querySelector('.wbig.big'); if (sEl) { sEl.removeAttribute('data-fx'); odometer(sEl, 'wrapped:' + i + ':' + Date.now()); }
    if (i === slides.length - 1) { Vz.confetti(80); const d = ov.querySelector('#wDone'); if (d) d.onclick = e => { e.stopPropagation(); close(); }; const s = ov.querySelector('#wShare'); if (s) s.onclick = async e => { e.stopPropagation(); const text = `My ${yr} on TikTok LIVE with Vizzion: ${short(dia)} diamonds, ${fmt(Math.round(mins / 60))} hours LIVE.`; try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Copied to share'); } } catch (x) {} }; }
    clearTimeout(timer); if (i < slides.length - 1) timer = setTimeout(() => show(i + 1), 5200);
  };
  ov.querySelector('.wclose').onclick = e => { e.stopPropagation(); close(); };
  ov.onclick = e => { if (e.target.closest('button')) return; const x = e.clientX / window.innerWidth; show(x < .33 ? i - 1 : i + 1); };
  show(0);
};

/* ---------- first-time tour ---------- */
const TOUR = [
  ['star', 'b', 'Welcome to Vizzion', "Everything about your LIVEs in one place. Here's a quick 20-second tour."],
  ['dia', 'b', 'Your diamonds, live', 'Home shows your diamonds for the month and for today. They update every couple of minutes while you stream.'],
  ['coin', 'g', 'Earn points', 'Points come from Daily Rankings, monthly goals, leagues, badges and more. Spend them on coin gifts in Rewards.'],
  ['trophy', 'o', 'Compete and climb', 'See where you rank by diamonds or LIVE hours, and get a recap with a tip after every stream.'],
  ['help', 'v', 'Help is one tap away', 'Tap the little ? next to anything to see how it works. Or ask Vizzion Coach, or message your manager.']
];
ui.tour = () => {
  if (document.querySelector('.tour')) return;
  let i = 0;
  const ov = document.createElement('div'); ov.className = 'tour';
  const draw = () => {
    const [ic, c, t, d] = TOUR[i], last = i === TOUR.length - 1;
    ov.innerHTML = `<div class="tcard"><div class="tico">${ico(ic, c, true)}</div><h2>${esc(t)}</h2><p>${esc(d)}</p>
      <div class="tdots">${TOUR.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row" style="gap:8px">${i ? '<button class="btn" data-t="back">Back</button>' : '<button class="btn ghost" data-t="skip">Skip</button>'}<button class="btn primary" style="flex:1" data-t="next">${last ? "Let's go" : 'Next'}</button></div></div>`;
    ov.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const a = b.dataset.t; if (a === 'back') { i--; draw(); } else if (a === 'skip' || (a === 'next' && last)) { done(a === 'next'); } else { i++; draw(); } });
  };
  const done = (party) => { try { localStorage.setItem('vz_tour_' + S.me.id, '1'); } catch (e) {} ov.classList.add('out'); setTimeout(() => ov.remove(), 250); if (party) Vz.confetti(60); };
  draw(); document.body.appendChild(ov);
};
const tourBoot = setInterval(() => {
  if (!S.me || !$('app') || $('app').classList.contains('hide')) return;
  clearInterval(tourBoot);
  let seen = false; try { seen = !!localStorage.getItem('vz_tour_' + S.me.id); } catch (e) {}
  if (!seen && !isSupporter()) setTimeout(ui.tour, 1200);
}, 900);
wrap('coach', async () => { const f = $('view').querySelector('.fade'); if (f) { f.insertAdjacentHTML('beforeend', '<p class="tiny dim" style="text-align:center;margin-top:12px"><button class="link" id="replayTour">Replay the app tour</button></p>'); $('replayTour').onclick = ui.tour; } });


/* ---------- points pill: quick look instead of jumping away ---------- */
const pillBoot = setInterval(() => {
  const pill = $('ptsPill'); if (!S.me || !pill || !$('sideNav') || !$('sideNav').children.length) return; if (isSupporter()) { clearInterval(pillBoot); return; }
  clearInterval(pillBoot);
  pill.onclick = async () => {
    await Vz.refreshPoints();
    const [{ data: rw }, { data: led }] = await Promise.all([sb.from('rewards').select('name,cost').eq('active', true).order('cost'), sb.from('points_ledger').select('amount,reason,created_at').eq('user_id', S.me.id).order('created_at', { ascending: false }).limit(4)]);
    const nxt = (rw || []).find(r => r.cost > S.balance), pct = nxt ? Math.min(100, Math.round(S.balance / nxt.cost * 100)) : 100;
    sheet(`<div class="row between mb"><div><div class="cap">Your points</div><div class="row" style="gap:8px;margin-top:6px"><i class="coin"></i><span style="font:700 30px var(--hd)">${fmt(S.balance)}</span></div></div>${ui.info('points')}</div>
      ${nxt ? `<div class="lbl">${fmt(nxt.cost - S.balance)} more for <b style="color:var(--ink)">${esc(nxt.name)}</b></div><div class="prog lg gold"><i style="width:${pct}%"></i></div>` : `<div class="lbl">You can redeem any reward right now 🎉</div>`}
      <div class="cap" style="margin:16px 0 6px">Latest</div>
      ${(led || []).map(l => `<div class="li li2"><div><div class="t">${esc(l.reason)}</div><div class="s">${ago(l.created_at)}</div></div><span class="ptsTag" style="${l.amount < 0 ? 'color:var(--red)' : ''}">${l.amount > 0 ? '+' : ''}${fmt(l.amount)}</span></div>`).join('') || '<div class="lbl">Nothing yet. Your first points show up here.</div>'}
      <div class="g2 mt"><button class="btn" data-pg="rewards#earn">How to earn</button><button class="btn gold" data-pg="rewards">Open Rewards</button></div>`, (el, close) => el.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { close(); go('rewards'); if (b.dataset.pg.includes('#earn')) setTimeout(() => { const e = $('earn'); if (e) e.scrollIntoView({ behavior: 'smooth' }); }, 900); }));
  };
}, 900);

})();

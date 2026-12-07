/* Vizzion · creator profiles: banners, frames, name styles, accent color, headline, schedule, socials, badge showcase */
(() => {
const { sb, $, esc, fmt, short, hrs, ago, dateNice, toast, err, I, ico, empty, sh, S, avatar, isStaff, isAdmin, isSupporter, sheet, go, setTitle, tierTag } = Vz;
const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
const conf = n => Vz.confetti && Vz.confetti(n);

/* ---------- catalog (unlock rules match the database) ---------- */
const BANNERS = [
  ['aurora', 'Aurora'], ['midnight', 'Midnight'], ['ocean', 'Ocean'], ['sunset', 'Sunset'], ['rose', 'Rose'], ['mint', 'Mint'],
  ['neon', 'Neon', { tier: 2 }], ['gold', 'Gold rush', { tier: 3 }], ['diamond', 'Diamond', { tier: 4 }], ['elite', 'Elite', { tier: 5 }],
  ['league', 'League star', { league: 1 }], ['crown', 'Top 10', { top10: 1 }],
  ['flame', 'Flame', { price: 5000 }], ['galaxy', 'Galaxy', { price: 15000 }], ['holo', 'Holo', { price: 30000 }]];
const FRAMES = [['none', 'None'], ['classic', 'Classic'], ['neon', 'Neon', { tier: 2 }], ['gold', 'Gold', { tier: 3 }], ['diamond', 'Diamond', { tier: 4 }],
  ['league', 'League', { league: 1 }], ['crown', 'Crown', { top10: 1 }], ['fire', 'Fire', { price: 8000 }], ['rainbow', 'Rainbow', { price: 20000 }]];
const NAMES = [['plain', 'Plain'], ['glow', 'Glow', { tier: 3 }], ['gradient', 'Gradient', { price: 3000 }], ['gold', 'Gold', { tier: 5, price: 25000 }]];
const ACCENTS = [['blue', '#3D8BFF'], ['cyan', '#45D9D3'], ['violet', '#A98BFF'], ['pink', '#FF5FC8'], ['gold', '#F5C451'], ['green', '#34D399'], ['red', '#FF5A7A'], ['white', '#EEF3FF']];
const SOCIALS = [['instagram', 'Instagram', h => 'https://instagram.com/' + h], ['youtube', 'YouTube', h => 'https://youtube.com/@' + h], ['x', 'X', h => 'https://x.com/' + h],
  ['snapchat', 'Snapchat', h => 'https://snapchat.com/add/' + h], ['twitch', 'Twitch', h => 'https://twitch.tv/' + h], ['link', 'Link', h => /^https?:\/\//i.test(h) ? h : 'https://' + h]];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIERN = ['', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Elite'];
const ruleText = r => !r ? 'Free' : [r.tier ? TIERN[r.tier] + ' tier' : '', r.league ? 'B or A League' : '', r.top10 ? 'Top 10 on Daily Rankings' : ''].filter(Boolean).join(' · ') + (r.price ? `${r.tier || r.league || r.top10 ? ' or ' : ''}${fmt(r.price)} pts` : '');
const accentHex = k => (ACCENTS.find(a => a[0] === k) || ACCENTS[0])[1];
const socialUrl = (k, v) => { const s = SOCIALS.find(x => x[0] === k); const h = String(v || '').trim().replace(/^@/, ''); return s && h ? s[2](encodeURIComponent(h).replace(/%2F/g, '/').replace(/%3A/g, ':')) : null; };

/* ---------- shared renderers ---------- */
function bannerStyle(p) { return p.banner === 'custom' && p.banner_url ? `background-image:linear-gradient(180deg,rgba(5,8,18,.05),rgba(5,8,18,.55)),url('${esc(p.banner_url)}');background-size:cover;background-position:center` : ''; }
function bannerClass(p) { return 'pbanner bn-' + (p.banner && p.banner !== 'custom' ? p.banner : p.banner === 'custom' && p.banner_url ? 'custom' : 'aurora'); }
function framed(h, size, url, frame, live) {
  const f = frame && frame !== 'none' ? frame : '';
  return `<span class="pframe ${f ? 'fr-' + f : ''}" style="--sz:${size}px">${avatar(h, size, url)}${f === 'crown' ? `<i class="frcrown">${I.crown}</i>` : ''}${live ? '<i class="frlive">LIVE</i>' : ''}</span>`;
}
const nameHtml = (name, style) => `<span class="pname ns-${esc(style || 'plain')}">${esc(name)}</span>`;
ui.framedAv = framed; ui.profileName = nameHtml;
function schedText(sc) {
  if (!sc || !(sc.days || []).length) return '';
  const d = DAYS.filter(x => sc.days.includes(x)), days = d.length === 7 ? 'Every day' : d.length === 5 && !d.includes('Sat') && !d.includes('Sun') ? 'Weekdays' : d.join(', ');
  let t = ''; if (sc.time) { const [hh, mm] = sc.time.split(':').map(Number); t = ' at ' + ((hh % 12) || 12) + (mm ? ':' + String(mm).padStart(2, '0') : '') + (hh < 12 ? ' AM' : ' PM') + ' ET'; }
  return days + t;
}

/* =====================================================================
   PUBLIC PROFILE  #profile/<handle>
   ===================================================================== */
P.profile = async (arg) => {
  const h = String(arg || S.me.tiktok_handle || '').toLowerCase().replace(/^@/, '');
  setTitle('Profile');
  $('view').innerHTML = `<div class="fade"><div class="card">${empty('user', 'Loading profile…', '')}</div></div>`;
  const { data: p, error } = await sb.rpc('public_profile', { p_handle: h });
  if (error || !p) { $('view').innerHTML = `<div class="card">${empty('user', 'Profile not found', error ? error.message : 'This creator isn\'t on Vizzion.')}</div>`; return; }
  if (p.avatar_url) S.avatars[h] = p.avatar_url;
  const me = h === String(S.me.tiktok_handle || '').toLowerCase();
  const live = p.is_live || (S.live[h] || {}).is_live;
  const ac = accentHex(p.accent);
  const soc = Object.entries(p.socials || {}).map(([k, v]) => [k, v, socialUrl(k, v)]).filter(x => x[2]);
  const sched = schedText(p.schedule);
  const bat = p.battles || {}, bt = (bat.w || 0) + (bat.l || 0);
  $('view').innerHTML = `<div class="fade prof" style="--ac:${ac}">
    <div class="pcardx">
      <div class="${bannerClass(p)}" style="${bannerStyle(p)}"><i class="bnfx"></i></div>
      <div class="phead">
        ${framed(h, 96, p.avatar_url, p.frame || 'classic', live)}
        <div class="pact">${me ? `<button class="btn sm" id="pfEdit">${I.edit || I.gear} Edit profile</button>` : p.on_app && p.user_id && !isSupporter() ? `<button class="btn sm primary" id="pfDm">${I.chat} Message</button>` : ''}
          <a class="btn sm" href="https://www.tiktok.com/@${encodeURIComponent(h)}${live ? '/live' : ''}" target="_blank" rel="noopener">${live ? I.live + ' Watch LIVE' : I.ext + (me ? ' Your TikTok' : ' Follow on TikTok')}</a></div>
      </div>
      <div class="pbody">
        <h2>${nameHtml(p.display_name || '@' + h, p.name_style)}</h2>
        <div class="lbl">@${esc(h)}${p.group ? ' · ' + esc(p.group) : ''}</div>
        <div class="row wrap" style="gap:6px;margin-top:10px">${p.tier ? tierTag(p.tier, true) : ''}${p.league ? `<span class="chip blue" style="height:24px">${I.medal} ${esc(p.league)} League</span>` : ''}${live ? '<span class="livepill">LIVE now</span>' : ''}${p.badges ? `<span class="chip" style="height:24px">${I.medal} ${p.badges} badges</span>` : ''}</div>
        ${p.headline ? `<p class="phl">${esc(p.headline)}</p>` : ''}
        ${p.goal ? `<div class="pgoal">${I.target}<span>Goal</span><b>${esc(p.goal)}</b></div>` : ''}
      </div>
    </div>
    <div class="g3 pstats">
      <div class="tile"><div class="v">${short(p.month?.diamonds || 0)}</div><div class="lbl">diamonds this month</div></div>
      <div class="tile"><div class="v">${fmt(Math.round((p.month?.minutes || 0) / 60))}h</div><div class="lbl">LIVE this month</div></div>
      <div class="tile"><div class="v">${p.month?.days || 0}</div><div class="lbl">valid days</div></div>
      <div class="tile"><div class="v">${p.streams30 || 0}</div><div class="lbl">LIVEs in 30 days</div></div>
      <div class="tile"><div class="v">${bt ? `${bat.w}–${bat.l}` : '–'}</div><div class="lbl">battles (30 days)</div></div>
      <div class="tile"><div class="v">${p.best ? short(p.best.diamonds) : '–'}</div><div class="lbl">best LIVE</div></div>
    </div>
    ${(p.showcase || []).length ? `<div class="card"><div class="chead"><h3>Showcase</h3>${ico('medal', 'g')}</div><div class="pshow">${p.showcase.map(b => `<div><span class="ico" style="background:${esc(b.color || 'rgba(125,180,255,.15)')}">${I[b.icon] || I.medal}</span><b>${esc(b.name)}</b><small>${esc(b.description || '')}</small></div>`).join('')}</div></div>` : ''}
    ${p.bio || sched ? `<div class="card">${p.bio ? `<div class="cap mb">About</div><p class="pbio">${esc(p.bio)}</p>` : ''}${sched ? `<div class="psched">${I.cal}<div><b>Usually LIVE</b><span>${esc(sched)}${p.schedule?.note ? ' · ' + esc(p.schedule.note) : ''}</span></div></div>` : ''}</div>` : ''}
    ${soc.length ? `<div class="psoc">${soc.map(([k, v, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener nofollow"><b>${esc((SOCIALS.find(s => s[0] === k) || [k, k])[1])}</b><span>${esc(String(v).replace(/^https?:\/\//, '').slice(0, 28))}</span></a>`).join('')}</div>` : ''}
    <p class="tiny dim" style="text-align:center;margin-top:12px">With Vizzion since ${p.joined ? dateNice(p.joined) : '–'}</p>
    ${isStaff() && !me ? `<button class="btn block mt" id="pfStats">${I.chart} Open full stats</button>` : ''}
    ${me && !p.headline && !p.bio && !p.banner ? `<div class="card click" id="pfNudge" style="border-style:dashed"><div class="chead"><div><h3>Make it yours</h3><div class="lbl">Pick a banner, a frame, add your schedule and socials</div></div>${ico('star', 'p')}</div></div>` : ''}
  </div>`;
  const e = $('pfEdit'); if (e) e.onclick = () => go('editprofile');
  const n = $('pfNudge'); if (n) n.onclick = () => go('editprofile');
  const d = $('pfDm'); if (d) d.onclick = () => go('chat/' + Vz.dmChannel(p.user_id));
  const st = $('pfStats'); if (st) st.onclick = () => go('creator/' + h);
};

/* =====================================================================
   EDIT PROFILE
   ===================================================================== */
async function shrink(file, max = 1400) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
}
P.editprofile = async () => {
  if (isSupporter()) return go('fan');
  setTitle('Edit profile');
  const [{ data: cos }, { data: aw }, { data: badges }] = await Promise.all([sb.rpc('my_cosmetics'), sb.from('badge_awards').select('code').eq('user_id', S.me.id), sb.from('badges').select('code,name,icon,color,description')]);
  const C = cos || { unlocked: [], owned: [], balance: 0 };
  const can = (kind, k, r) => !r || C.unlocked.includes(kind + ':' + k);
  const earned = (badges || []).filter(b => (aw || []).some(a => a.code === b.code));
  const me = S.me;
  const st = { banner: me.banner || 'aurora', banner_url: me.banner_url || null, accent: me.accent || 'blue', frame: me.frame || 'classic', name_style: me.name_style || 'plain',
    headline: me.headline || '', bio: me.bio || '', goal: me.goal || '', socials: { ...(me.socials || {}) }, schedule: { days: [], time: '', note: '', ...(me.schedule || {}) }, showcase: [...(me.showcase || [])] };
  const sw = (kind, list, cur) => list.map(([k, l, r]) => { const ok = can(kind, k, r); return `<button class="sw ${kind}sw ${cur === k ? 'on' : ''} ${ok ? '' : 'locked'}" data-k="${k}" data-kind="${kind}" title="${esc(ruleText(r))}">
      ${kind === 'banner' ? `<i class="bn-${k}"></i>` : kind === 'frame' ? `<span class="pframe ${k !== 'none' ? 'fr-' + k : ''}" style="--sz:40px">${avatar(me.tiktok_handle, 40, me.avatar_url)}</span>` : `<span class="pname ns-${k}">Aa</span>`}
      <b>${esc(l)}</b><small>${ok ? (cur === k ? 'Using' : 'Unlocked') : esc(ruleText(r))}</small>${ok ? '' : `<em>${I.lock || '🔒'}</em>`}</button>`; }).join('');
  const preview = () => `<div class="pcardx sm" style="--ac:${accentHex(st.accent)}"><div class="${bannerClass(st)}" style="${bannerStyle(st)}"><i class="bnfx"></i></div>
    <div class="phead">${framed(me.tiktok_handle, 72, me.avatar_url, st.frame, false)}</div>
    <div class="pbody"><h2 style="font-size:20px">${nameHtml(me.display_name || '@' + me.tiktok_handle, st.name_style)}</h2><div class="lbl">@${esc(me.tiktok_handle)}</div>${st.headline ? `<p class="phl">${esc(st.headline)}</p>` : '<p class="phl dim">Add a headline below</p>'}${st.goal ? `<div class="pgoal">${I.target}<span>Goal</span><b>${esc(st.goal)}</b></div>` : ''}</div></div>`;
  $('view').innerHTML = `<div class="fade edprof">
    <div id="epPrev">${preview()}</div>
    <div class="row between mb" style="margin-top:6px"><span class="lbl">${fmt(C.balance || 0)} points to spend</span><button class="btn xs" id="epView">${I.eye || I.user} See my profile</button></div>
    ${sh('Banner', 'Free ones, plus some you unlock')}
    <div class="swgrid" id="epBanners">${sw('banner', BANNERS, st.banner)}
      <label class="sw bannersw ${st.banner === 'custom' ? 'on' : ''}" data-k="custom" data-kind="banner"><i class="bn-custom" style="${st.banner_url ? `background-image:url('${esc(st.banner_url)}');background-size:cover` : ''}">${st.banner_url ? '' : I.camera}</i><b>Your photo</b><small>${st.banner_url ? 'Tap to change' : 'Upload'}</small><input type="file" id="epBnIn" accept="image/*" class="hide"></label></div>
    ${sh('Accent color', 'Buttons and highlights on your profile')}
    <div class="accents">${ACCENTS.map(([k, c]) => `<button data-acc="${k}" class="${st.accent === k ? 'on' : ''}" style="background:${c}" aria-label="${k}"></button>`).join('')}</div>
    ${sh('Photo frame', 'Shows around your picture')}
    <div class="swgrid" id="epFrames">${sw('frame', FRAMES, st.frame)}</div>
    ${sh('Name style', '')}
    <div class="swgrid" id="epNames">${sw('name', NAMES, st.name_style)}</div>
    <div class="card mt">
      <label class="fld"><span>Headline</span><input id="epHl" maxlength="80" value="${esc(st.headline)}" placeholder="Battle queen 👑 · LIVE every night"></label>
      <label class="fld"><span>About you</span><textarea id="epBio" maxlength="300" placeholder="Your niche, what your LIVEs are like, what you're working toward">${esc(st.bio)}</textarea></label>
      <label class="fld"><span>Goal</span><input id="epGoal" maxlength="60" value="${esc(st.goal)}" placeholder="Road to A League · 1M this month"></label>
    </div>
    <div class="card"><div class="chead"><div><h3>LIVE schedule</h3><div class="lbl">Let fans and your team know when to catch you</div></div>${ico('cal', 'b')}</div>
      <div class="daychips">${DAYS.map(d => `<button data-day="${d}" class="${st.schedule.days.includes(d) ? 'on' : ''}">${d}</button>`).join('')}</div>
      <div class="g2 mt"><label class="fld"><span>Usual start time (ET)</span><input id="epTime" type="time" value="${esc(st.schedule.time || '')}"></label><label class="fld"><span>Note (optional)</span><input id="epNote" maxlength="40" value="${esc(st.schedule.note || '')}" placeholder="Battles at 10"></label></div></div>
    <div class="card"><div class="chead"><div><h3>Socials</h3><div class="lbl">Usernames only, we build the links</div></div>${ico('link', 'v')}</div>
      ${SOCIALS.map(([k, l]) => `<label class="fld"><span>${l}</span><input data-soc="${k}" value="${esc(st.socials[k] || '')}" placeholder="${k === 'link' ? 'yourlink.com' : '@username'}" maxlength="80"></label>`).join('')}</div>
    <div class="card"><div class="chead"><div><h3>Badge showcase</h3><div class="lbl">Pin up to 3 badges you've earned</div></div>${ico('medal', 'g')}</div>
      <div class="showpick">${earned.map(b => `<button data-sc="${esc(b.code)}" class="${st.showcase.includes(b.code) ? 'on' : ''}"><span class="ico" style="background:${esc(b.color || 'rgba(125,180,255,.15)')}">${I[b.icon] || I.medal}</span><b>${esc(b.name)}</b></button>`).join('') || '<div class="lbl">Earn badges in Achievements and pin them here.</div>'}</div></div>
    <div class="savebar"><button class="btn primary block" id="epSave">Save profile</button></div>
  </div>`;
  const v = $('view'), refresh = () => { $('epPrev').innerHTML = preview(); };
  v.querySelectorAll('.sw[data-kind]').forEach(b => b.addEventListener('click', async ev => {
    const kind = b.dataset.kind, k = b.dataset.k;
    if (kind === 'banner' && k === 'custom') { if (!st.banner_url) return; }
    if (b.classList.contains('locked')) {
      ev.preventDefault();
      const list = kind === 'banner' ? BANNERS : kind === 'frame' ? FRAMES : NAMES, r = (list.find(x => x[0] === k) || [])[2] || {};
      return sheet(`<h3>${esc((list.find(x => x[0] === k) || [k, k])[1])} is locked</h3><p class="lbl">Unlock it with: <b>${esc(ruleText(r))}</b></p>
        ${r.price ? `<div class="tip">${I.coin}<span>You have <b>${fmt(C.balance || 0)}</b> points.${(C.balance || 0) >= r.price ? '' : ` You need ${fmt(r.price - (C.balance || 0))} more.`}</span></div><button class="btn gold block mt" id="buyGo" ${(C.balance || 0) >= r.price ? '' : 'disabled'}>${I.coin} Unlock for ${fmt(r.price)} points</button>` : '<p class="lbl">Keep going LIVE, it unlocks automatically.</p>'}
        <button class="btn block mt" data-close>Not now</button>`, (el, close) => {
        const g = el.querySelector('#buyGo'); if (g) g.onclick = async () => {
          g.disabled = true; const { data, error } = await sb.rpc('buy_cosmetic', { p_item: kind + ':' + k });
          if (error) { g.disabled = false; return toast(error.message.replace(/^.*?: /, '')); }
          C.balance = data; C.unlocked.push(kind + ':' + k); conf(70); toast('Unlocked! 🎉'); close();
          b.classList.remove('locked'); const em = b.querySelector('em'); if (em) em.remove(); b.querySelector('small').textContent = 'Unlocked'; Vz.refreshPoints && Vz.refreshPoints(); b.click();
        };
      });
    }
    if (kind === 'banner') st.banner = k; else if (kind === 'frame') st.frame = k; else st.name_style = k;
    b.parentElement.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x === b)); refresh();
  }));
  $('epBnIn').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; toast('Uploading banner…');
    try {
      const blob = await shrink(f, 1600), path = `${S.me.id}/banner-${Date.now()}.jpg`;
      const up = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (up.error) return err(up.error);
      st.banner_url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl; st.banner = 'custom';
      const lab = v.querySelector('label.bannersw'); lab.querySelector('i').style.cssText = `background-image:url('${st.banner_url}');background-size:cover`; lab.querySelector('i').innerHTML = '';
      v.querySelectorAll('#epBanners .sw').forEach(x => x.classList.toggle('on', x === lab)); refresh(); toast('Banner ready. Tap Save.');
    } catch (x) { err(x); }
  };
  v.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => { st.accent = b.dataset.acc; v.querySelectorAll('[data-acc]').forEach(x => x.classList.toggle('on', x === b)); refresh(); });
  v.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { const d = b.dataset.day; st.schedule.days = st.schedule.days.includes(d) ? st.schedule.days.filter(x => x !== d) : [...st.schedule.days, d]; b.classList.toggle('on'); });
  v.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { const c = b.dataset.sc; if (st.showcase.includes(c)) st.showcase = st.showcase.filter(x => x !== c); else { if (st.showcase.length >= 3) return toast('Pick up to 3'); st.showcase.push(c); } b.classList.toggle('on', st.showcase.includes(c)); });
  ['epHl', 'epGoal'].forEach(id => $(id).oninput = () => { st.headline = $('epHl').value; st.goal = $('epGoal').value; refresh(); });
  $('epView').onclick = () => go('profile/' + S.me.tiktok_handle);
  $('epSave').onclick = async () => {
    const socials = {}; v.querySelectorAll('[data-soc]').forEach(i => { const x = i.value.trim(); if (x) socials[i.dataset.soc] = x.slice(0, 80); });
    const upd = { banner: st.banner, banner_url: st.banner_url, accent: st.accent, frame: st.frame, name_style: st.name_style, headline: $('epHl').value.trim() || null, bio: $('epBio').value.trim() || null, goal: $('epGoal').value.trim() || null,
      socials: Object.keys(socials).length ? socials : null, schedule: { days: st.schedule.days, time: $('epTime').value || '', note: $('epNote').value.trim() }, showcase: st.showcase };
    $('epSave').disabled = true;
    const { error } = await sb.from('profiles').update(upd).eq('id', S.me.id);
    $('epSave').disabled = false;
    if (error) return toast(error.message.replace(/^.*?: /, ''));
    Object.assign(S.me, upd); conf(40); toast('Profile saved'); go('profile/' + S.me.tiktok_handle);
  };
};

/* ---------- You page: profile card on top ---------- */
const you1 = P.you;
P.you = P.more = async (...a) => {
  await you1(...a);
  if (isSupporter() || !S.route.match(/^(you|more)/)) return;
  const hero = document.querySelector('#view .hero'); if (!hero) return;
  const me = S.me, card = document.createElement('div');
  card.className = 'pcardx sm click';
  card.style.setProperty('--ac', accentHex(me.accent));
  card.innerHTML = `<div class="${bannerClass(me)}" style="${bannerStyle(me)}"><i class="bnfx"></i></div><div class="phead">${framed(me.tiktok_handle, 64, me.avatar_url, me.frame || 'classic', false)}<div class="pact"><button class="btn sm" id="youEdit">${I.edit || I.gear} Customize</button></div></div>
    <div class="pbody"><h2 style="font-size:19px">${nameHtml(me.display_name || '@' + me.tiktok_handle, me.name_style)}</h2><div class="lbl">${me.headline ? esc(me.headline) : 'Tap to see your profile'}</div></div>`;
  hero.before(card);
  card.onclick = e => { if (e.target.closest('#youEdit')) return go('editprofile'); go('profile/' + me.tiktok_handle); };
};
})();

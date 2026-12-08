(() => {
const { sb, $, esc, fmt, short, ago, when, toast, err, I, ico, empty, sh, S, avatar, ringAv, tierOf, tierTag, isStaff, isAdmin, isSupporter, myStats, refreshPoints, people, sheet, go, copyText, dmChannel } = Vz;
const P = Vz.pages;

/* ---------- you ---------- */
const GRID = [
  ['Overview', [['livefest', 'LIVE Fest', 'fest', 'p'], ['tasks', 'Tasks', 'tasks', 'gr'], ['announcements', 'News', 'mega', 'b']]],
  ['Fans and chat', [['supporters', 'Supporters', 'heart', 'p'], ['messages', 'Messages', 'chat', 'b'], ['chat/global', 'Global Chat', 'users', 'v']]],
  ['Performance', [['performance', 'Performance', 'chart', 'b'], ['goals', 'Goals', 'target', 'gr'], ['recaps', 'LIVE Recaps', 'live', 'r'], ['rankings', 'Daily Rankings', 'crown', 'g'], ['board', 'Leaderboard', 'trophy', 'o'], ['gifters', 'Top Gifters', 'heart', 'p'], ['tiers', 'Tiers', 'star', 'v']]],
  ['Compete', [['battles', 'Battles', 'battle', 'o'], ['tournaments', 'Tournaments', 'cup', 'g'], ['gallery', 'Gift Gallery', 'gift', 'p'], ['achievements', 'Badges', 'medal', 'v']]],
  ['Rewards', [['rewards', 'Rewards', 'gift', 'g'], ['refer', 'Refer & Earn', 'link', 'gr'], ['guides', 'LIVE Guides', 'book', 't'], ['learn', 'Training', 'book', 'v'], ['room', 'Training room', 'users', 'b']]],
  ['Help', [['coach', 'Coach', 'bolt', 'v'], ['support', 'Support', 'help', 'b'], ['account', 'Account', 'gear', 'v']]]
];
P.you = P.more = async () => {
  const sup = isSupporter();
  const s = sup ? null : await myStats();
  const tier = s ? tierOf(s.last) : null;
  const grid = sup ? [[S.teamName || 'Fan club', [['fan', 'Home', 'home', 'p'], ['fanchat', S.teamName ? 'Team chat' : 'Fan chat', 'chat', 'b'], ['account', 'Account', 'gear', 'v']]]] : GRID.concat(isStaff() ? [['Staff', [['hq', 'Manager HQ', 'rocket', 'b'], ['alerts', 'Alerts', 'bolt', 'r'], ['notinapp', 'Not in app', 'user', 'o'], ['mrewards', 'Rewards', 'gift', 'g'], ['focus', 'Rank-up', 'target', 'b'], ['incremental', 'Incremental', 'chart', 'v'], ['recruits', 'Recruits', 'rocket', 'gr'], ...(isAdmin() ? [['flags', 'Flags', 'shield', 'r'], ['coins', 'Coins', 'coin', 'g']] : []), ['team', isAdmin() ? 'All creators' : 'My creators', 'users', 'b'], ['scout', 'Scout', 'target', 'o'], ['pipeline', 'Pipeline', 'link', 'p'], ['admin', isAdmin() ? 'Admin' : 'Review', 'shield', 'gr']]]] : []);
  $('view').innerHTML = `<div class="fade">
    <div class="hero" style="text-align:center">
      <div style="display:flex;justify-content:center;margin-bottom:12px">${ringAv(S.me.tiktok_handle, 84, sup ? 'pink' : tier && tier.rank >= 3 ? 'gold' : '')}</div>
      <h2 style="font-size:24px">@${esc(S.me.tiktok_handle)}</h2>
      <div class="lbl">${esc(S.me.display_name || '')}</div>
      <div class="row" style="justify-content:center;gap:6px;margin-top:10px">${tier ? tierTag(tier.name) : '<span class="chip violet">Supporter</span>'}${S.me.role !== 'creator' && !sup ? `<span class="chip blue" style="text-transform:capitalize">${esc(S.me.role)}</span>` : ''}</div>
      ${sup ? '' : `<div class="g2 mt2"><div style="background:rgba(0,0,0,.25);border-radius:16px;padding:12px"><div class="lbl">Points</div><div class="ptsTag" style="font-size:18px;justify-content:center"><i class="coin sm"></i>${fmt(S.balance)}</div></div><div style="background:rgba(0,0,0,.25);border-radius:16px;padding:12px"><div class="lbl">This month</div><div style="font:700 18px var(--hd)">${short(s?.cur?.diamonds || 0)} <span class="lbl" style="font:500 12px Inter">diamonds</span></div></div></div>`}
      <button class="btn sm mt" data-go2="account">${I.camera} Edit profile</button>
    </div>
    ${grid.map(([h, items]) => `<div class="cap menu-h">${h}</div><div class="menu">${items.map(([k, l, ic, c]) => `<button data-go2="${k}">${ico(ic, c)}${l}</button>`).join('')}</div>`).join('')}
    ${isStaff() ? `<div class="card mt2"><div class="chead"><div><h3>Preview a creator</h3><div class="lbl">See Home, Tasks and Performance with a creator's real stats</div></div>${ico('users', 'v')}</div><div class="row" style="gap:8px"><input class="inp" id="pvH" placeholder="@handle" value="${esc(S.preview || '')}"><button class="btn sm" id="pvGo">Preview</button></div>${S.preview ? '<button class="btn xs ghost mt" id="pvOff">Stop previewing</button>' : ''}</div>` : ''}
    <button class="btn block mt2" id="signOut">${I.out} Sign out</button>
    <p class="tiny dim" style="text-align:center;margin-top:16px">Vizzion Live · v4</p>
  </div>`;
  $('view').querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
  const pv = $('pvGo'); if (pv) pv.onclick = () => { const h = $('pvH').value.trim().replace(/^@/, '').toLowerCase(); if (h) Vz.setPreview(h); };
  const po = $('pvOff'); if (po) po.onclick = () => Vz.setPreview(null);
  $('signOut').onclick = async () => { await sb.auth.signOut(); location.hash = ''; location.reload(); };
};

/* ---------- account ---------- */
async function shrink(file, max = 512) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const r = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  const side = Math.min(img.width, img.height), sx = (img.width - side) / 2, sy = (img.height - side) / 2, out = Math.round(Math.min(max, side));
  c.width = out; c.height = out; c.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, out, out);
  return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.86));
}
P.account = async () => {
  const sup = isSupporter(), standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iphone|ipad/i.test(navigator.userAgent);
  $('view').innerHTML = `<div class="fade">
    <div class="card" style="text-align:center">
      <div style="display:flex;justify-content:center" id="avWrap">${ringAv(S.me.tiktok_handle, 92)}</div>
      <label class="btn sm mt" style="cursor:pointer">${I.camera} Change photo<input type="file" id="avIn" accept="image/*" class="hide"></label>
      <div class="lbl mt">Use your TikTok profile picture so your team recognizes you.</div>
    </div>
    <div class="card"><h3 class="mb">Your details</h3>
      <label class="fld"><span>Name</span><input id="aName" value="${esc(S.me.display_name || '')}"></label>
      <label class="fld"><span>Phone</span><input id="aPhone" type="tel" value="${esc(S.me.phone || '')}"></label>
      ${sup ? '' : `<label class="fld"><span>About you</span><input id="aBio" value="${esc(S.me.bio || '')}" placeholder="Your niche, schedule, battle style"></label>
      <label class="fld"><span>Birthday</span><input id="aBday" type="date" value="${esc(S.me.birthday || '')}"><small>Unlocks birthday points. Only you and your managers see it.</small></label>`}
      <label class="fld"><span>Email</span><input value="${esc(S.me.email || '')}" disabled></label>
      <button class="btn primary block" id="aSave">Save changes</button></div>
    ${standalone ? '' : `<div class="card"><div class="chead"><h3>Add Vizzion to your home screen</h3>${ico('share', 'b')}</div><p class="lbl" style="margin:0 0 12px">It opens full screen like a normal app, one tap from your home screen.</p><button class="btn primary block" type="button" onclick="VzInstall.open()">Show me how</button></div>`}
    ${window.VzPush ? VzPush.cardHtml() : ''}
    <button class="btn block" id="aOut">${I.out} Sign out</button>
  </div>`;
  if (window.VzPush) VzPush.bind($('view'));
  $('avIn').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    toast('Uploading…');
    try {
      const blob = await shrink(f), path = `${S.me.id}/avatar-${Date.now()}.jpg`;
      const up = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (up.error) return err(up.error);
      const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      const { error } = await sb.from('profiles').update({ avatar_url: url }).eq('id', S.me.id);
      if (error) return err(error);
      S.me.avatar_url = url; S.avatars[S.me.tiktok_handle] = url;
      $('avWrap').innerHTML = ringAv(S.me.tiktok_handle, 92); $('meBtn').innerHTML = avatar(S.me.tiktok_handle, 38);
      document.querySelectorAll('.tabs [data-go="you"] .av').forEach(a => a.outerHTML = avatar(S.me.tiktok_handle, 24));
      toast('Photo updated');
    } catch (x) { err(x); }
  };
  $('aSave').onclick = async () => {
    const upd = { display_name: $('aName').value.trim(), phone: $('aPhone').value.trim() };
    if (!sup) { upd.bio = $('aBio').value.trim(); upd.birthday = $('aBday').value || null; }
    const { error } = await sb.from('profiles').update(upd).eq('id', S.me.id);
    if (error) return err(error);
    Object.assign(S.me, upd); toast('Saved');
  };
  $('aOut').onclick = async () => { await sb.auth.signOut(); location.hash = ''; location.reload(); };
};

/* ---------- refer ---------- */
P.refer = async () => {
  const s = await myStats(); const tier = tierOf(s.last);
  const PAY = { Bronze: 25, Silver: 25, Gold: 50, Platinum: 75, Elite: 100 }, pay = PAY[tier.name] || 25;
  const { data: refs } = await sb.from('profiles').select('tiktok_handle,status,created_at,avatar_url').eq('referred_by', S.me.ref_code || '___').neq('role', 'supporter');
  (refs || []).forEach(r => { if (r.avatar_url) S.avatars[r.tiktok_handle] = r.avatar_url; });
  const link = location.origin + location.pathname + '?ref=' + encodeURIComponent(S.me.ref_code || '');
  $('view').innerHTML = `<div class="fade">
    <div class="hero green">
      <div class="cap" style="color:#9FEBC8">Your referral payout · ${esc(tier.name)}</div>
      <div class="row" style="gap:6px;margin:6px 0 2px"><span class="big" style="color:#B8F5D9">$${pay}</span></div>
      <div class="lbl" style="color:#9FEBC8">for every creator you bring to Vizzion</div>
      <div class="linkbox mt"><code style="color:#B8F5D9">${esc(S.me.ref_code || '—')}</code><button class="btn xs" id="cpR">${I.copy} Copy link</button></div>
      <button class="btn block mt" id="shR" style="background:rgba(74,222,155,.18);border-color:rgba(74,222,155,.45)">${I.share} Share invite</button>
    </div>
    <div class="g2 mb"><div class="tile">${ico('users', 'b')}<div class="lbl">Referred</div><div class="v">${(refs || []).length}</div></div><div class="tile">${ico('check', 'gr')}<div class="lbl">Joined</div><div class="v">${(refs || []).filter(r => r.status === 'approved').length}</div></div></div>
    <div class="card"><h3 class="mb">What you earn by tier</h3>
      <div class="pay">${Object.entries(PAY).filter(([k]) => k !== 'Bronze').map(([k, v]) => `<div class="${k === tier.name ? 'hit' : ''}"><span>${k}</span><b>$${v}</b></div>`).join('')}</div>
      <div class="steps mt2"><div><b>1</b><span>Half is paid after their first month with Vizzion.</span></div><div><b>2</b><span>The other half after month two, once they hit 20 LIVE hours that month.</span></div><div><b style="background:linear-gradient(135deg,#FFE29A,#D99A2B);color:#2A1D00">+</b><span><b style="color:var(--gold2)">$500 bonus</b> if they're verified or have 200K+ followers and earn 500K diamonds in a month within their first 3 months.</span></div></div>
    </div>
    <div class="card tight">${(refs || []).map(r => `<div class="li">${avatar(r.tiktok_handle, 40)}<div><div class="t">@${esc(r.tiktok_handle)}</div><div class="s">Signed up ${ago(r.created_at)}</div></div><span class="chip ${r.status === 'approved' ? 'green' : 'gold'}">${r.status === 'approved' ? 'Joined' : 'Pending'}</span></div>`).join('') || empty('link', 'No referrals yet', 'Share your link. Creators who sign up with it show up here.')}</div>
  </div>`;
  $('cpR').onclick = () => copyText(link, 'Invite link copied');
  $('shR').onclick = async () => { if (navigator.share) { try { await navigator.share({ title: 'Join Vizzion Live', text: 'Join my agency on TikTok LIVE', url: link }); } catch (e) {} } else copyText(link, 'Invite link copied'); };
};

/* ---------- support ---------- */
const KINDS = [['general', 'General support', 'Payouts, tiers, the app.', 'chat', 'b'], ['ban', 'Ban appeal', 'Banned or restricted? Send your appeal.', 'shield', 'r'], ['traffic', 'Traffic support', 'Ask the team to back an upcoming LIVE.', 'bolt', 'o'], ['battle', 'Battle dispute', 'Report a result that looks wrong.', 'battle', 'v'], ['invoice', 'Send an invoice', 'Billing Vizzion for work or events.', 'cal', 'gr']];
P.support = async () => {
  const [{ data: reqs }, ppl] = await Promise.all([sb.from('support_requests').select('*').eq('user_id', S.me.id).order('created_at', { ascending: false }), people()]);
  const mgr = (Vz.ui.myManager && Vz.ui.myManager(ppl)) || Object.values(ppl).find(p => p.role === 'admin' && p.id !== S.me.id);
  $('view').innerHTML = `<div class="fade">
    ${mgr ? `<div class="hero"><div class="row between"><div class="row" style="gap:12px">${ringAv(mgr.tiktok_handle, 52)}<div><div class="cap" style="color:#B3C5EE">Your ${mgr.role === 'manager' ? 'manager' : 'team'}</div><div style="font:700 18px var(--hd)">${esc(mgr.display_name || '@' + mgr.tiktok_handle)}</div><div class="lbl">Usually replies the same day</div></div></div></div><button class="btn primary block mt" id="dmMgr">${I.chat} Message ${esc((mgr.display_name || mgr.tiktok_handle).split(' ')[0])}</button></div>` : ''}
    ${sh('Raise a request', 'Pick what it is about')}
    <div class="g2">${KINDS.map(([k, t, d, ic, c]) => `<button class="tile" data-k="${k}" style="text-align:left;color:var(--ink)">${ico(ic, c)}<div style="font-weight:700;margin-top:10px">${t}</div><div class="lbl" style="margin-top:2px">${d}</div></button>`).join('')}</div>
    ${sh('Your requests', '')}
    <div class="card tight">${(reqs || []).map(r => `<div class="li li2"><div><div class="t">${esc((KINDS.find(k => k[0] === r.kind) || [, r.kind])[1])}</div><div class="s" style="white-space:pre-wrap">${esc(r.body.slice(0, 180))}</div>${r.reply ? `<div class="small mt" style="white-space:pre-wrap;color:var(--blue2);margin-top:6px"><b>Reply:</b> ${esc(r.reply)}</div>` : ''}</div><span class="chip ${r.status === 'answered' ? 'green' : r.status === 'closed' ? '' : 'gold'}" style="text-transform:capitalize">${r.status}</span></div>`).join('') || empty('help', '', 'Requests you send show up here with their status.')}</div>
  </div>`;
  const dm = $('dmMgr'); if (dm) dm.onclick = () => go('chat/' + dmChannel(mgr.id));
  $('view').querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = KINDS.find(x => x[0] === b.dataset.k);
    sheet(`<div class="row">${ico(k[3], k[4])}<div><h3>${k[1]}</h3><div class="lbl">${k[2]}</div></div></div><label class="fld mt"><span>Details</span><textarea id="sb" placeholder="Tell us what's going on"></textarea></label><button class="btn primary block" id="sgo">Send</button>`, (el, close) => {
      el.querySelector('#sgo').onclick = async () => { const body = el.querySelector('#sb').value.trim(); if (!body) return toast('Add some details'); const { error } = await sb.from('support_requests').insert({ user_id: S.me.id, kind: k[0], body }); if (error) return err(error); close(); toast('Sent to your team'); P.support(); };
    });
  });
};

/* ---------- LIVE guides ---------- */
const GUIDES = [
  ['bolt', 'b', 'Before you go LIVE', 'Set-up that makes people stay', ['Light facing you and a clean, interesting background.', 'Phone at eye level on a stand, plugged in, with Do Not Disturb on.', 'Strong Wi‑Fi or 5G. Test your sound before you start.', 'Give people a reason to stay: a goal, a game, a Q&A or a battle.', 'Go LIVE at the same times each week so your viewers build the habit.']],
  ['chat', 'v', 'Keep the room engaged', 'Turn viewers into regulars', ['Greet people by name as they join.', 'Ask easy questions that are quick to answer in chat.', 'Set a tap or gift goal and call out the progress.', 'Switch it up every 10–15 minutes: a game, a challenge, a story, a battle.', 'Pin a comment that explains what is happening right now.']],
  ['heart', 'p', 'Take care of your gifters', 'The people who make your month', ['Thank every gift by name, big or small.', 'Know your top supporters and check in with them between LIVEs.', 'Share your supporters link so fans get your LIVE alerts.', 'Never promise something you cannot deliver.']],
  ['battle', 'o', 'Battles playbook', 'Win more of the battles you take', ['Warm up first: talk to chat for 15–20 minutes and build 5–10K taps before your first battle.', 'Pick opponents close to your level.', 'Let your top gifters know before a big battle starts.', 'Save your biggest push for the final seconds and any bonus moments.', 'Win or lose, thank the room and keep the energy up.']],
  ['shield', 'gr', 'Vizzion rules', 'Keep your account and your agency safe', ['No Cash App, Venmo or Linktree links in your TikTok bio.', 'Viewer wishes: nothing humiliating, demeaning or dangerous.', 'Keep your language and actions clean on LIVE.', 'Follow the TikTok Community Guidelines at all times.']]
];
P.guides = async () => {
  $('view').innerHTML = `<div class="fade">
    <div class="hero"><div class="row between"><div><div class="cap" style="color:#B3C5EE">The Vizzion playbook</div><h2 style="font-size:22px;margin-top:6px">Everything that works on LIVE</h2><div class="lbl">Tap a section to open it</div></div>${ico('book', 'b', true)}</div></div>
    ${GUIDES.map(([ic, c, t, d, items], i) => `<details class="card guide"${i === 0 ? ' open' : ''}><summary>${ico(ic, c, true)}<div><h4>${t}</h4><p>${d}</p></div><span class="chev">${I.chev}</span></summary><ul>${items.map(x => `<li>${I.check}<span>${esc(x)}</span></li>`).join('')}</ul></details>`).join('')}
    ${sh('Stream tools', 'Optional extras that work with TikTok LIVE')}
    <div class="card"><div class="li li2" style="grid-template-columns:auto minmax(0,1fr) auto">${ico('live', 'b', true)}<div><div class="t">TikTok LIVE Studio</div><div class="s" style="white-space:normal">TikTok's own app for going LIVE from your computer with scenes and overlays.</div></div><span></span></div>
      <div class="li li2" style="grid-template-columns:auto minmax(0,1fr) auto">${ico('bolt', 'o', true)}<div><div class="t">TikFinity</div><div class="s" style="white-space:normal">Free sound alerts, text-to-speech, overlays and gift-controlled games.</div></div><a class="btn xs" href="https://tikfinity.zerody.one" target="_blank" rel="noopener">Open ${I.ext}</a></div>
      <div class="li li2" style="grid-template-columns:auto minmax(0,1fr) auto">${ico('shield', 'gr', true)}<div><div class="t">Community Guidelines</div><div class="s" style="white-space:normal">TikTok's rules for LIVE. Worth a read once in a while.</div></div><a class="btn xs" href="https://www.tiktok.com/community-guidelines" target="_blank" rel="noopener">Read ${I.ext}</a></div></div>
    <button class="btn block" data-go2="support">${I.help} Ask your manager a question</button>
  </div>`;
  $('view').querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
};
})();

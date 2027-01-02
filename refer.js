/* Vizzion: Bring a friend. Creators send in a friend's TikTok @ or share their link, and get paid when the friend joins and hits diamond goals.
   Amounts live in the database (content: refer). Until it is switched on, only owners see it. */
(function () {
  const { sb, $, esc, short, ago, I, S, avatar, isAdmin, sheet, go, setTitle, toast, err, copyText, empty } = Vz;
  const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
  let cfg = null, D = null, O = null, tab = 'friends';
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clean = e => String((e && e.message) || e || 'Something went wrong').replace(/^.*?: /, '');
  const usd = n => '$' + Number(n || 0).toLocaleString('en-US');
  const isCreator = () => !!S.me && (S.me.role === 'creator' || !!S.preview);
  const live = () => !!(cfg && cfg.live);
  const goals = () => (cfg && cfg.goals) || [];
  const joinAmt = () => (D && D.join) || (cfg && cfg.join && cfg.join.Bronze) || 25;
  const goalSum = () => goals().reduce((a, g) => a + Number(g.usd), 0);
  const maxAmt = j => (j == null ? joinAmt() : j) + goalSum();
  const topAmt = () => Math.max(...Object.values((cfg && cfg.join) || { a: 25 }).map(Number)) + goalSum();
  const link = () => location.origin + location.pathname + '?ref=' + encodeURIComponent(S.me.ref_code || '');
  const inviteText = () => 'hey you should come do TikTok LIVE with me. Vizzion gets you set up, finds you battles and helps you start earning. use my link so they know I sent you: ' + link();
  const coins = n => `<span class="rf-coins" aria-hidden="true">${'<i class="coin"></i>'.repeat(n)}</span>`;

  async function load() {
    const { data } = await sb.from('content').select('data').eq('slug', 'refer').maybeSingle();
    cfg = (data && data.data) || null;
    S.referOn = !!cfg && (isAdmin() || live());
    return cfg;
  }
  async function mine() { const { data, error } = await sb.rpc('my_referrals'); if (error) throw error; if (data) { D = data; cfg = data.cfg || cfg; } return D; }

  /* ---------- the pieces ---------- */
  const steps = (j, hit) => `<ol class="rf-steps">
      <li class="${hit >= 0 ? 'on' : ''}" data-s="-1"><span class="rf-dot">${I.check}</span><span class="rf-l">They join and stick around</span><b>+${usd(j)}</b></li>
      ${goals().map((g, i) => `<li class="${i < hit ? 'on' : ''}" data-s="${i}"><span class="rf-dot">${I.check}</span><span class="rf-l">They hit ${short(g.d)} diamonds</span><b>+${usd(g.usd)}</b></li>`).join('')}
    </ol>`;
  function friendRow(r) {
    const bar = r.pct == null ? '' : `<div class="rf-bar" role="img" aria-label="${r.pct}% of the way there"><i style="width:${Math.max(3, r.pct)}%"></i></div>`;
    const line = r.st === 'in' ? (r.next ? `${r.pct}% of the way to your next <b>${usd(r.next.usd)}</b> · ${r.left} day${r.left === 1 ? '' : 's'} left` : 'They hit every goal. You got the max!')
      : r.st === 'over' ? 'Their 90 days are done' : r.st === 'left' ? 'They left Vizzion' : r.st === 'closed' ? 'Not this time' : r.st === 'contacted' ? 'We messaged them' : r.how === 'link' ? 'They signed up. We\'re looking at it now' : 'Sent to us ' + ago(r.at);
    return `<div class="rf-f ${r.st === 'closed' || r.st === 'left' ? 'off' : ''}">${avatar(r.h, 42, r.av)}<div class="rf-fm"><div class="rf-ft">@${esc(r.h)}</div><div class="rf-fs">${line}</div>${bar}</div>${r.earn ? `<div class="rf-fe"><b>${usd(r.earn)}</b><small>${r.paid >= r.earn ? 'paid' : 'earned'}</small></div>` : r.st === 'sent' && r.how === 'form' && !r.demo ? `<button class="rf-x" type="button" data-rm="${r.id}" aria-label="Remove @${esc(r.h)}">${I.x}</button>` : ''}</div>`;
  }
  function pageHtml(d, o) {
    o = o || {}; const mgr = o.manager; if (mgr) d = Object.assign({}, d, { join: topAmt() - goalSum() }); const rows = d.rows || [], j = d.join;
    const friends = rows.length ? `<section class="rf-sec"><div class="rf-h"><h2>Your friends</h2>${d.earned ? `<span class="rf-sum">${usd(d.earned)} earned${d.paid ? ' · ' + usd(d.paid) + ' paid' : ''}</span>` : ''}</div><div class="rf-list">${rows.map(friendRow).join('')}</div></section>` : '';
    return `<div class="fade rf">
      <section class="rf-hero">${coins(7)}
        ${mgr ? '<p class="rf-k">For your creators</p>' : ''}
        <h1><small>Get up to</small><span data-rfmax>${usd(maxAmt(j))}</span></h1>
        <p class="rf-sub">${mgr ? 'for every friend they bring to Vizzion. Your own recruits count for your manager rewards, so this one is for your creators.' : 'for every friend you bring to Vizzion. You get paid when they join, then again every time they hit a diamond goal.'}</p>
        ${mgr ? `<button class="rf-go" type="button" data-rfmgr>${I.copy} Copy a text for my creators</button>` : `<button class="rf-go" type="button" data-rfadd>${I.plus} Add a friend</button><button class="rf-gh" type="button" data-rfshare>${I.share} Share my link</button>`}
      </section>
      ${friends}
      <section class="rf-sec rf-calc"><h2>What would ${mgr ? 'they' : 'you'} make?</h2>
        <p class="rf-p">Slide to how many diamonds the friend does in their first ${d.cfg.days || 90} days.</p>
        <output class="rf-out" for="rfR"><b data-rfout>${usd(j)}</b><span data-rfd></span></output>
        <input class="rf-r" id="rfR" type="range" min="0" max="${goals().length * 100}" value="150" aria-label="Diamonds your friend does">
        ${steps(j, 1)}
        ${Number(d.cfg.big) ? `<div class="rf-big"><span>${I.star}</span><div><b>+${usd(d.cfg.big)} on top</b><small>if they're verified or have 200K+ followers and do 500K diamonds in one month in their first 3 months</small></div></div>` : ''}
      </section>
      <section class="rf-sec"><h2>How it works</h2>
        <ol class="rf-how"><li><b>Send us their TikTok @</b>or share your link with them.</li><li><b>We reach out</b>and get them set up to go LIVE.</li><li><b>They go LIVE, you get paid</b>and you can watch their progress right here.</li></ol>
        <ul class="rf-rules"><li>They have to be 18 or older, new to Vizzion, and not signed to another agency.</li><li>Diamonds count for their first ${d.cfg.days || 90} days.</li><li>${mgr ? 'Joining pays them ' + usd(Math.min(...Object.values(d.cfg.join).map(Number))) + ' to ' + usd(j) + ', depending on their tier.' : 'The ' + usd(j) + ' for joining goes up with your tier.'} Half comes after their first month, and half after their second if they went LIVE 20+ hours that month.</li><li>Zach and Zach send the money once a goal is hit.</li></ul>
      </section></div>`;
  }
  function wirePage(v, d, o) {
    o = o || {}; if (o.manager) d = Object.assign({}, d, { join: topAmt() - goalSum() });
    const r = v.querySelector('.rf-r'), out = v.querySelector('[data-rfout]'), dl = v.querySelector('[data-rfd]'), g = goals();
    let shown = null;
    const draw = () => {
      let x = Number(r.value); const near = Math.round(x / 100); if (Math.abs(x - near * 100) < 7) x = near * 100;
      const i = Math.min(g.length, Math.floor(x / 100)), fr = (x - i * 100) / 100, lo = i ? Number(g[i - 1].d) : 0, hi = i < g.length ? Number(g[i].d) : lo, dia = Math.round((lo + (hi - lo) * fr) / 1000) * 1000;
      const sum = d.join + g.slice(0, i).reduce((a, b) => a + Number(b.usd), 0);
      dl.textContent = dia ? `if they do ${short(dia)}` : 'just for joining';
      r.style.setProperty('--p', (x / (g.length * 100) * 100) + '%'); r.setAttribute('aria-valuetext', short(dia) + ' diamonds, ' + usd(sum));
      v.querySelectorAll('.rf-steps li').forEach(li => li.classList.toggle('on', Number(li.dataset.s) < i));
      if (shown !== sum) { out.textContent = usd(sum); if (shown != null && !calm()) { out.classList.remove('pop1'); void out.offsetWidth; out.classList.add('pop1'); } shown = sum; }
    };
    r.oninput = draw; draw();
    const q = s => v.querySelector(s);
    if (q('[data-rfadd]')) q('[data-rfadd]').onclick = () => addSheet(o);
    if (q('[data-rfshare]')) q('[data-rfshare]').onclick = share;
    if (q('[data-rfmgr]')) q('[data-rfmgr]').onclick = () => copyText('do you know anyone who\'d be good on TikTok LIVE? if you bring them to Vizzion you get up to ' + usd(topAmt()) + ' for each one. open the Vizzion app and tap Bring a friend', 'Copied. Paste it to your creators');
    v.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { b.disabled = true; const { data, error } = await sb.rpc('referral_remove', { p_id: +b.dataset.rm }); if (error) { b.disabled = false; return toast(clean(error)); } D = data; toast('Removed'); render(); });
  }
  async function share() {
    if (navigator.share) { try { await navigator.share({ text: inviteText() }); } catch (e) {} } else copyText(inviteText(), 'Message copied. Paste it to your friend');
  }
  function addSheet(o) {
    sheet(`<h3>Who should be LIVE?</h3><p class="lbl" style="margin:6px 0 14px">Send us their TikTok and we'll reach out to them.</p>
      <label class="fld"><span>Their TikTok username</span><input id="rfH" placeholder="@theirname" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"></label>
      <label class="fld"><span>Anything we should know? (optional)</span><input id="rfN" maxlength="180" placeholder="Their Instagram, or how you know them"></label>
      <p class="lbl" style="margin:0 0 12px">They have to be 18 or older and not signed to another agency.</p>
      <div class="err" id="rfE"></div><button class="rf-go" type="button" id="rfS">Send them in</button>`, (el, close) => {
      const h = el.querySelector('#rfH'), e = el.querySelector('#rfE'), b = el.querySelector('#rfS'); setTimeout(() => h.focus(), 60);
      b.onclick = async () => {
        e.textContent = ''; const val = h.value.trim();
        if (!val || /\s/.test(val)) { e.textContent = 'Type their TikTok username, like @theirname'; return h.focus(); }
        if (o && o.demo) { e.textContent = 'This is just the preview. It works once it\'s on for creators.'; return; }
        b.disabled = true; b.textContent = 'Sending…';
        const { data, error } = await sb.rpc('referral_add', { p_handle: val, p_note: el.querySelector('#rfN').value });
        if (error) { b.disabled = false; b.textContent = 'Send them in'; e.textContent = clean(error); return; }
        D = data; const nm = (data.rows.find(x => x.st === 'sent') || {}).h || val.replace(/^@/, ''); close(); if (Vz.confetti) Vz.confetti(80);
        render(); doneSheet(nm);
      };
      h.onkeydown = k => { if (k.key === 'Enter') { k.preventDefault(); el.querySelector('#rfN').focus(); } };
    });
  }
  function doneSheet(nm) {
    sheet(`<div class="rf-done">${coins(5)}<h3>Got it. @${esc(nm)} is on our list</h3><p class="lbl">Give them a heads up. They're way more likely to say yes if they hear it from you first.</p></div>
      <button class="rf-go" type="button" id="rfT">${I.share} Text them first</button><button class="btn block mt" type="button" id="rfM">${I.plus} Add another friend</button>`, (el, close) => {
      el.querySelector('#rfT').onclick = share;
      el.querySelector('#rfM').onclick = () => { close(); addSheet(); };
    });
  }

  /* ---------- owners: who was sent in, what you owe, the amounts ---------- */
  const DEMO = () => ({ join: joinAmt(), cfg, earned: joinAmt() + Number((goals()[0] || {}).usd || 0), paid: 0, rows: goals().length > 1 ? [
    { id: 1, demo: 1, h: 'example.friend', st: 'in', pct: 62, left: 41, earn: Number(goals()[0].usd), paid: 0, next: goals()[1] }, { id: 2, demo: 1, h: 'another.friend', st: 'sent', how: 'form', at: new Date(Date.now() - 36e5).toISOString() }] : [] });
  const what = it => it.k === 'join1' ? 'first month done' : it.k === 'join2' ? 'second month done' : it.k === 'big' ? 'big account bonus' : 'hit ' + short(it.d);
  function ownerHtml() {
    const rows = (O && O.rows) || [], due = rows.flatMap(r => (r.items || []).filter(x => x.st === 'due' || (x.st === 'check' && x.k === 'big')).map(x => ({ r, x }))), sure = due.filter(z => z.x.st === 'due'), owe = sure.reduce((a, z) => a + z.x.usd, 0), paid = rows.reduce((a, r) => a + (r.items || []).filter(x => x.st === 'paid').reduce((b, x) => b + x.usd, 0), 0);
    const todo = rows.filter(r => !r.joined && r.status === 'sent');
    let body = '';
    if (tab === 'friends') body = rows.length ? `<div class="rf-list">${rows.map(r => `<div class="rf-o"><div class="rf-ot">${avatar(r.h, 40, r.av)}<div class="rf-fm"><div class="rf-ft">@${esc(r.h)}</div><div class="rf-fs">from @${esc(r.by)} · ${ago(r.at)}${r.how === 'link' ? ' · used their link' : ''}</div></div><span class="chip ${r.joined ? 'green' : r.status === 'contacted' ? 'blue' : r.status === 'closed' ? '' : 'gold'}">${r.joined ? (r.here ? short(r.t) + ' so far' : 'Left') : r.status === 'contacted' ? 'Messaged' : r.status === 'closed' ? 'Not a fit' : 'New'}</span></div>
        ${r.note ? `<p class="rf-note">${esc(r.note)}</p>` : ''}
        ${r.joined ? '' : `<div class="rf-ob"><a class="btn xs" href="https://www.tiktok.com/@${encodeURIComponent(r.h)}" target="_blank" rel="noopener">TikTok ${I.ext}</a>${r.status === 'contacted' ? '' : `<button class="btn xs primary" type="button" data-os="${r.id}:contacted">I messaged them</button>`}${r.status === 'closed' ? `<button class="btn xs" type="button" data-os="${r.id}:sent">Put back</button>` : `<button class="btn xs" type="button" data-os="${r.id}:closed">Not a fit</button>`}</div>`}</div>`).join('')}</div>` : `<div class="card">${empty('users', 'No friends sent in yet', live() ? 'They show up here the second a creator adds one.' : 'They show up here once it\'s on for creators.')}</div>`;
    else if (tab === 'pay') body = (due.length ? `<div class="rf-list">${due.map(({ r, x }) => `<div class="rf-o"><div class="rf-ot">${avatar(r.by, 40)}<div class="rf-fm"><div class="rf-ft">${usd(x.usd)} to @${esc(r.by)}</div><div class="rf-fs">@${esc(r.h)} ${what(x)}${x.st === 'check' ? '. Only pay this if they\'re verified' : ''}</div></div><button class="btn xs primary" type="button" data-pay="${r.id}:${x.k}:${x.usd}:${esc(r.by)}">Mark paid</button></div></div>`).join('')}</div>` : `<div class="card">${empty('check', 'Nothing to pay right now', 'When a friend hits a goal, it shows up here with who to pay.')}</div>`) + (paid ? `<p class="lbl" style="margin:12px 4px">${usd(paid)} paid so far</p>` : '');
    else body = `<p class="lbl" style="margin:0 4px 12px">This is what creators see. The friends are made up, and the top amount depends on their tier.</p><div id="rfDemo"></div>`;
    return `<div class="fade rf"><div class="rf-own">
        <div class="rf-on ${live() ? 'is' : ''}"><i></i><div><b>${live() ? 'On for every creator' : 'Only owners see this'}</b><small>${live() ? 'It\'s in their menu and on their Home page.' : 'Creators still see the old page until you turn it on.'}</small></div>${live() ? '' : '<button class="btn sm primary" type="button" id="rfLive">Turn on</button>'}</div>
        <div class="rf-tiles"><div><small>To message</small><b>${todo.length}</b></div><div><small>Joined</small><b>${rows.filter(r => r.joined).length}</b></div><div><small>You owe</small><b>${usd(owe)}</b></div></div>
        <div class="g2"><button class="btn sm" type="button" id="rfAmt">${I.edit || I.gear} Change amounts</button><button class="btn sm" type="button" id="rfPop">${I.mega} See the pop-up</button></div></div>
      <div class="seg full mb" id="rfTabs">${[['friends', 'Friends' + (todo.length ? ` (${todo.length})` : '')], ['pay', 'To pay' + (sure.length ? ` (${sure.length})` : '')], ['view', 'Creator view']].map(([k, l]) => `<button type="button" data-t="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}</div>`;
  }
  async function oset(id, a, k) { const { data, error } = await sb.rpc('owner_referral_set', { p_id: id, p_do: a, p_key: k || null }); if (error) return toast(clean(error)); O = data; render(); }
  function wireOwner(v) {
    v.querySelectorAll('#rfTabs [data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
    v.querySelectorAll('[data-os]').forEach(b => b.onclick = () => { const [i, a] = b.dataset.os.split(':'); b.disabled = true; oset(+i, a); });
    v.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => { const [i, k, u, h] = b.dataset.pay.split(':'); sheet(`<h3>You sent @${esc(h)} ${usd(u)}?</h3><p class="lbl" style="margin:6px 0 14px">This only marks it as paid in the app. It doesn't send any money.</p><div class="g2"><button class="btn" data-close>Not yet</button><button class="btn primary" id="pGo">Yes, it's paid</button></div>`, (el, close) => { el.querySelector('#pGo').onclick = () => { close(); oset(+i, 'pay', k); }; }); });
    $('rfPop').onclick = () => ui.popPreview && ui.popPreview({ kind: 'announce', id: 0, title: 'x', cta_route: 'refer', tone: 'green' });
    $('rfAmt').onclick = amounts;
    if ($('rfLive')) $('rfLive').onclick = () => sheet(`<h3>Turn it on for every creator?</h3><p class="lbl" style="margin:6px 0 14px">They get the new page, a spot on their Home page and in the menu, and a pop-up the next time they open the app. Each person sees the pop-up once.</p><div class="g2"><button class="btn" data-close>Not yet</button><button class="btn primary" id="lGo">Turn it on</button></div>`, (el, close) => { el.querySelector('#lGo').onclick = async e => { e.target.disabled = true; const ok = await turnOn(); close(); if (ok) { toast('It\'s on'); if (Vz.confetti) Vz.confetti(90); render(); } }; });
    const dm = $('rfDemo'); if (dm) { const d = DEMO(); dm.innerHTML = pageHtml(d); wirePage(dm, d, { demo: 1 }); }
  }
  async function turnOn() {
    const next = Object.assign({}, cfg, { live: true });
    const { error } = await sb.from('content').update({ data: next, updated_at: new Date().toISOString() }).eq('slug', 'refer'); if (error) { err(error); return false; }
    cfg = next;
    const { data: had } = await sb.from('announcements').select('id').eq('cta_route', 'refer').limit(1);
    if (!(had || []).length) { const a = await sb.from('announcements').insert({ title: `Bring a friend, get up to ${usd(topAmt())} 💸`, body: 'Know someone who should be LIVE? Send us their TikTok @ and we\'ll reach out.\n\nYou get paid when they join, then again every time they hit a diamond goal in their first ' + (cfg.days || 90) + ' days. Your max depends on your tier.', audience: 'all', cta_route: 'refer', cta_label: 'Add a friend', tone: 'green', popup: true, pinned: false, created_by: S.me.id }); if (a.error) { err(a.error); return false; } }
    return true;
  }
  function amounts() {
    const T = Object.keys(cfg.join || {});
    sheet(`<h3>Change the amounts</h3><p class="lbl" style="margin:6px 0 12px">New amounts count right away for anyone who hasn't hit that goal yet or hasn't been paid for it.</p>
      <div class="cap" style="margin-bottom:6px">Diamond goals</div>${goals().map((g, i) => `<div class="rf-am"><label><small>Diamonds</small><input class="inp" inputmode="numeric" data-gd="${i}" value="${Number(g.d).toLocaleString('en-US')}"></label><label><small>They get</small><input class="inp" inputmode="numeric" data-gu="${i}" value="${g.usd}"></label></div>`).join('')}
      <div class="cap" style="margin:14px 0 6px">For joining, by the creator's tier</div><div class="rf-at">${T.map(t => `<label><small>${esc(t)}</small><input class="inp" inputmode="numeric" data-jt="${esc(t)}" value="${cfg.join[t]}"></label>`).join('')}<label><small>Big account</small><input class="inp" inputmode="numeric" id="amB" value="${cfg.big || 0}"></label></div>
      <div class="err" id="amE"></div><button class="btn primary block mt" id="amS">Save</button>`, (el, close) => {
      const n = x => Number(String(x.value).replace(/[^0-9]/g, '')) || 0;
      el.querySelector('#amS').onclick = async () => {
        const gs = goals().map((g, i) => ({ d: n(el.querySelector(`[data-gd="${i}"]`)), usd: n(el.querySelector(`[data-gu="${i}"]`)) })).filter(g => g.d && g.usd).sort((a, b) => a.d - b.d);
        if (!gs.length || new Set(gs.map(g => g.d)).size !== gs.length) { el.querySelector('#amE').textContent = 'Each goal needs its own diamond number and an amount.'; return; }
        const next = Object.assign({}, cfg, { goals: gs, join: Object.fromEntries(T.map(t => [t, n(el.querySelector(`[data-jt="${t}"]`))])), big: n(el.querySelector('#amB')) });
        const { error } = await sb.from('content').update({ data: next, updated_at: new Date().toISOString() }).eq('slug', 'refer'); if (error) return err(error);
        cfg = next; D = null; close(); toast('Saved'); P.refer();
      };
    });
  }

  /* ---------- page ---------- */
  const old = P.refer;
  function render() {
    if (!String(S.route).startsWith('refer')) return;
    css(); const v = $('view');
    if (isAdmin() && !S.preview) { v.innerHTML = ownerHtml(); wireOwner(v); return; }
    const o = { manager: S.me.role === 'manager' && !S.preview }; v.innerHTML = pageHtml(D, o); wirePage(v, D, o);
  }
  P.refer = async (...a) => {
    try {
      await load();
      if (!S.referOn) return old && old(...a);
      setTitle('Bring a friend');
      await mine(); if (isAdmin() && !S.preview) { const { data, error } = await sb.rpc('owner_referrals'); if (error) throw error; O = data; }
      if (!D) return old && old(...a);
      render();
    } catch (e) { console.warn(e); if (old) old(...a); }
  };

  /* ---------- Home ---------- */
  function homeCard() {
    const r = D && (D.rows || []).filter(x => x.st === 'in' && x.pct != null).sort((a, b) => b.pct - a.pct)[0];
    const tag = isAdmin() && !live() ? '<em class="rf-tag">Only owners see this</em>' : '';
    const txt = r ? `<b>@${esc(r.h)} is ${r.pct}% of the way to your next ${usd(r.next.usd)}</b>` : `<b>Get up to ${usd(maxAmt())}</b><small>Know someone who should be LIVE? Send us their @ and get paid.</small>`;
    return `<button class="rf-home" id="rfHome" type="button">${coins(4)}<span class="rf-hk">Bring a friend${D && D.earned ? ` · ${usd(D.earned)} earned` : ''}${tag}</span>${txt}${r ? `<span class="rf-bar"><i style="width:${Math.max(3, r.pct)}%"></i></span>` : ''}<span class="rf-hg">${r ? 'See your friends' : 'Add a friend'} ${I.chev}</span></button>`;
  }
  const _home = P.home;
  if (_home) P.home = async (...a) => {
    await _home(...a);
    try {
      if (S.route !== 'home' || !S.me) return;
      if (!cfg) await load();
      if (!S.referOn || !(isCreator() || (isAdmin() && !live()))) return;
      if (!D) await mine(); if (!D || S.route !== 'home' || $('rfHome')) return;
      css(); const v = $('view'), h = v.querySelector('.hero'); if (!h) return;
      h.insertAdjacentHTML('afterend', homeCard()); $('rfHome').onclick = () => go('refer');
    } catch (e) { console.warn(e); }
  };

  /* ---------- menu + pop-up ---------- */
  function addNav() {
    if (!S.referOn) return; css(); const b = document.querySelector('#sideNav [data-go="board"]');
    if (b && !document.querySelector('#sideNav [data-go="refer"]')) { b.insertAdjacentHTML('afterend', `<button class="nav" data-go="refer">${I.users}<span>Bring a friend</span></button>`); document.querySelector('#sideNav [data-go="refer"]').onclick = () => go('refer'); }
  }
  const _gb = ui.growthBoot;
  ui.growthBoot = async () => { try { if (_gb) _gb(); } catch (e) {} try { await load(); addNav(); } catch (e) { console.warn(e); } };
  ui.referPop = () => {
    if (!cfg || !goals().length) return null; css();
    const mgr = S.me.role === 'manager', amt = mgr ? topAmt() : maxAmt();
    if (!calm()) setTimeout(() => Vz.confetti && Vz.confetti(70), 350);
    return `<div class="popcard rf-pop" style="--c1:#34D399;--c2:#06301F"><button class="popx" aria-label="Close">${I.x}</button>
      <div class="rf-pa">${coins(9)}<small>Get up to</small><b>${usd(amt)}</b></div>
      <div class="popbody"><h2>${mgr ? 'Your creators can get paid for bringing friends' : 'Know someone who should be LIVE?'}</h2>
        <p>${mgr ? 'They get paid when a friend joins, then again every time that friend hits a diamond goal. Tell them about it on your next check-in.' : 'Bring them to Vizzion. You get paid when they join, then again every time they hit a diamond goal.'}</p>
        <div class="rf-mini"><div><span>Joins</span><b>+${usd(joinAmt())}</b></div>${goals().map(g => `<div><span>${short(g.d)}</span><b>+${usd(g.usd)}</b></div>`).join('')}</div>
        <div class="popbtns"><button class="rf-go" data-a="open">${mgr ? 'See how it works' : I.plus + ' Add a friend'}</button><button class="btn block" data-a="read">Maybe later</button></div>
      </div></div>`;
  };

  function css() {
    if ($('rfCss')) return; const s = document.createElement('style'); s.id = 'rfCss'; s.textContent = `
.rf{--m:#4ADE9B;--m2:#B9FBDA;--deep:#052317}
.rf h2{font:700 19px/1.2 var(--hd);margin:0}
.rf-hero{position:relative;overflow:hidden;border-radius:28px;padding:26px 20px 20px;text-align:center;border:1px solid rgba(74,222,155,.34);background:radial-gradient(95% 70% at 50% 0%,rgba(52,211,153,.38),transparent 70%),linear-gradient(175deg,#07402A,#052317 55%,#07131A);margin-bottom:16px}
.rf-hero>*{position:relative}
.rf-k{margin:0;font-weight:700;font-size:14px;color:var(--m2,#B9FBDA)}
.rf-hero h1{margin:6px 0 4px;font-family:var(--hd);line-height:1}
.rf-hero h1 small{display:block;font-size:17px;font-weight:600;letter-spacing:0;color:#D9F7E8;margin-bottom:4px}
.rf-hero h1 span,.rf-pa b{display:block;font:700 clamp(76px,25vw,112px)/.95 var(--hd);letter-spacing:-.025em;color:transparent;background:linear-gradient(180deg,#fff 12%,#8DF5C2 62%,#34D399);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 10px 30px rgba(52,211,153,.35))}
.rf-sub{margin:10px auto 18px;max-width:32ch;color:#CFEFDF;font-size:15px;line-height:1.5;text-wrap:pretty}
.rf-go{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:54px;border:0;border-radius:17px;padding:0 18px;font:700 16.5px Inter,sans-serif;color:#04210F;background:linear-gradient(180deg,#7DF5BB,#34D399);box-shadow:0 12px 34px -12px rgba(52,211,153,.75);cursor:pointer;transition:transform .1s}
.rf-go:active{transform:scale(.985)}.rf-go:disabled{opacity:.6}.rf-go svg{width:19px;height:19px}
.rf-gh{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;margin-top:8px;border-radius:17px;border:1px solid rgba(185,251,218,.28);background:rgba(3,20,13,.35);color:#D9F7E8;font:650 15px Inter,sans-serif;cursor:pointer}.rf-gh svg{width:18px;height:18px}
.rf-coins{position:absolute!important;inset:0;pointer-events:none;overflow:hidden}
.rf-coins .coin{position:absolute;width:24px;height:24px;left:7%;top:16%;opacity:.95;animation:rfbob 4.6s ease-in-out infinite}
.rf-coins .coin:nth-child(2){left:auto;right:8%;top:11%;width:31px;height:31px;animation-delay:-1.4s}
.rf-coins .coin:nth-child(3){left:4%;top:42%;width:15px;height:15px;opacity:.7;animation-delay:-2.6s}
.rf-coins .coin:nth-child(4){left:auto;right:5%;top:39%;width:18px;height:18px;opacity:.8;animation-delay:-3.3s}
.rf-coins .coin:nth-child(5){left:21%;top:6%;width:13px;height:13px;opacity:.6;animation-delay:-.7s}
.rf-coins .coin:nth-child(6){left:auto;right:25%;top:5%;width:12px;height:12px;opacity:.55;animation-delay:-2s}
.rf-coins .coin:nth-child(7){left:13%;top:30%;width:11px;height:11px;opacity:.5;animation-delay:-3.9s}
.rf-coins .coin:nth-child(8){left:auto;right:15%;top:58%;width:14px;height:14px;opacity:.6;animation-delay:-1s}
.rf-coins .coin:nth-child(9){left:16%;top:62%;width:20px;height:20px;opacity:.75;animation-delay:-3s}
@keyframes rfbob{50%{transform:translateY(-11px) rotate(16deg)}}
.rf-sec{border:1px solid var(--line);border-radius:24px;padding:18px 16px;margin-bottom:16px;background:linear-gradient(180deg,rgba(17,24,48,.6),rgba(12,17,32,.92))}
.rf-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}
.rf-sum{font-weight:700;font-size:13.5px;color:#4ADE9B;white-space:nowrap}
.rf-p{margin:4px 0 0;color:var(--mute);font-size:14px}
.rf-out{display:flex;align-items:baseline;gap:10px;margin:14px 0 6px}
.rf-out b{font:700 52px/1 var(--hd);letter-spacing:-.02em;color:#7DF5BB;font-variant-numeric:tabular-nums;display:inline-block;transform-origin:0 80%}
.rf-out b.pop1{animation:rfpop .34s cubic-bezier(.2,.9,.3,1.5)}
@keyframes rfpop{0%{transform:scale(.9)}55%{transform:scale(1.1)}100%{transform:none}}
.rf-out span{color:var(--ink2);font-size:15px}
.rf-r{-webkit-appearance:none;appearance:none;width:100%;height:36px;margin:2px 0 10px;background:none;cursor:pointer;--p:0%;touch-action:pan-y}
.rf-r::-webkit-slider-runnable-track{height:12px;border-radius:99px;background:linear-gradient(90deg,#34D399,#7DF5BB) 0/var(--p) 100% no-repeat,rgba(255,255,255,.1)}
.rf-r::-moz-range-track{height:12px;border-radius:99px;background:linear-gradient(90deg,#34D399,#7DF5BB) 0/var(--p) 100% no-repeat,rgba(255,255,255,.1)}
.rf-r::-webkit-slider-thumb{-webkit-appearance:none;width:32px;height:32px;margin-top:-10px;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#FFF4C9,var(--gold) 55%,#B9851A);box-shadow:0 0 0 4px rgba(6,20,15,.9),0 6px 18px rgba(0,0,0,.5)}
.rf-r::-moz-range-thumb{width:32px;height:32px;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#FFF4C9,var(--gold) 55%,#B9851A);box-shadow:0 0 0 4px rgba(6,20,15,.9),0 6px 18px rgba(0,0,0,.5)}
.rf-steps{list-style:none;margin:0;padding:0}
.rf-steps li{display:flex;align-items:center;gap:12px;padding:11px 2px;border-top:1px solid var(--line);color:var(--dim);transition:color .2s}
.rf-steps li:first-child{border-top:0}
.rf-steps .rf-l{flex:1;min-width:0;font-size:15px}
.rf-steps b{font:700 17px var(--hd);font-variant-numeric:tabular-nums}
.rf-dot{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:2px solid var(--line2);color:transparent;transition:all .2s}
.rf-dot svg{width:15px;height:15px}
.rf-steps li.on{color:var(--ink)}.rf-steps li.on b{color:#7DF5BB}
.rf-steps li.on .rf-dot{background:#34D399;border-color:#34D399;color:#04210F}
.rf-big{display:flex;gap:12px;align-items:flex-start;margin-top:12px;padding:14px;border-radius:18px;background:rgba(245,196,81,.1);border:1px solid rgba(245,196,81,.3)}
.rf-big span{flex:none;color:var(--gold)}.rf-big svg{width:24px;height:24px}
.rf-big b{display:block;font:700 17px var(--hd);color:var(--gold2)}.rf-big small{display:block;font-size:13.5px;line-height:1.45;color:var(--ink2);margin-top:2px}
.rf-how{list-style:none;counter-reset:h;margin:12px 0 0;padding:0}
.rf-how li{counter-increment:h;position:relative;padding:0 0 14px 42px;color:var(--ink2);font-size:14.5px;line-height:1.45}
.rf-how li::before{content:counter(h);position:absolute;left:0;top:1px;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font:700 14px var(--hd);background:rgba(74,222,155,.16);color:#7DF5BB}
.rf-how b{display:block;color:var(--ink);font-size:15.5px}
.rf-rules{margin:4px 0 0;padding:14px 0 0 18px;border-top:1px solid var(--line);color:var(--mute);font-size:13.5px;line-height:1.5}.rf-rules li{margin-bottom:6px}
.rf-f{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line)}.rf-list .rf-f:first-child{border-top:0}
.rf-f.off{opacity:.55}.rf-fm{flex:1;min-width:0}
.rf-ft{font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rf-fs{font-size:13.5px;color:var(--mute);line-height:1.4}.rf-fs b{color:#7DF5BB}
.rf-bar{display:block;height:8px;border-radius:99px;background:rgba(255,255,255,.1);margin-top:8px;overflow:hidden}.rf-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#34D399,#9CF7CB)}
.rf-fe{text-align:right;flex:none}.rf-fe b{display:block;font:700 18px var(--hd);color:#7DF5BB}.rf-fe small{font-size:12px;color:var(--dim)}
.rf-x{flex:none;width:44px;height:44px;margin-right:-10px;border:0;background:none;color:var(--dim);display:grid;place-items:center;cursor:pointer}.rf-x svg{width:17px;height:17px}
.rf-done{position:relative;text-align:center;padding:26px 8px 18px}.rf-done h3{font-size:21px;margin-bottom:6px}
.rf-home{position:relative;overflow:hidden;display:block;width:100%;text-align:left;border-radius:24px;padding:16px 18px;margin-bottom:14px;border:1px solid rgba(74,222,155,.34);color:var(--ink);background:radial-gradient(80% 120% at 100% 0%,rgba(52,211,153,.34),transparent 65%),linear-gradient(165deg,#07402A,#06201A 60%,#0B1226);cursor:pointer}
.rf-home>*{position:relative;display:block}.rf-hk{font-weight:700;font-size:13.5px;color:#B9FBDA}
.rf-home>b{font:700 26px/1.12 var(--hd);letter-spacing:-.02em;margin:3px 64px 3px 0;text-wrap:balance}.rf-home .rf-bar+.rf-hg{margin-top:12px}
.rf-home>small{font-size:14px;color:#CFEFDF;line-height:1.45;margin-right:54px}
.rf-hg{display:inline-flex!important;align-items:center;gap:6px;margin-top:12px;padding:9px 14px;border-radius:12px;background:#34D399;color:#04210F;font-weight:700;font-size:14.5px}.rf-hg svg{width:15px;height:15px}
.rf-home .rf-coins .coin{left:auto;right:20px;top:14px;width:34px;height:34px}.rf-home .rf-coins .coin:nth-child(2){right:54px;top:34px;width:20px;height:20px}.rf-home .rf-coins .coin:nth-child(3){right:22px;top:58px;width:16px;height:16px}.rf-home .rf-coins .coin:nth-child(4){right:58px;top:12px;width:11px;height:11px}
.rf-tag{font-style:normal;font-weight:600;font-size:12px;color:#04210F;background:#B9FBDA;border-radius:99px;padding:2px 8px;margin-left:8px}
.side .nav[data-go="refer"]{color:#8DF5C2}
.rf-pop .popbody{padding-top:0}.rf-pop .popbody h2{text-wrap:balance}.rf-pa{position:relative;text-align:center;padding:38px 20px 16px;overflow:hidden;background:radial-gradient(75% 90% at 50% 20%,rgba(52,211,153,.5),transparent 72%)}
.rf-pa>*{position:relative}.rf-pa .rf-coins .coin:nth-child(2){right:7%;top:47%;width:27px;height:27px}.rf-pa .rf-coins .coin:nth-child(4){right:17%;top:15%}.rf-pa .rf-coins .coin:nth-child(8){right:5%;top:80%}.rf-pa .rf-coins .coin:nth-child(9){left:6%;top:76%}.rf-pa small{display:block;font:600 17px var(--hd);color:#D9F7E8;margin-bottom:4px}.rf-pa b{animation:popin .6s cubic-bezier(.2,.9,.3,1.3) .1s both}
.rf-mini{display:flex;gap:6px;margin-top:14px}.rf-mini div{flex:1;min-width:0;border-radius:14px;padding:9px 2px;background:rgba(74,222,155,.1);border:1px solid rgba(74,222,155,.24)}.rf-mini span{display:block;font-size:12px;color:#CFEFDF}.rf-mini b{font:700 15px var(--hd);color:#8DF5C2}
.rf-own{margin-bottom:16px}.rf-on{display:flex;align-items:center;gap:12px;padding:14px;border-radius:18px;border:1px solid rgba(245,196,81,.32);background:rgba(245,196,81,.09)}.rf-on.is{border-color:rgba(74,222,155,.34);background:rgba(74,222,155,.09)}
.rf-on i{flex:none;width:10px;height:10px;border-radius:50%;background:var(--gold)}.rf-on.is i{background:#4ADE9B}.rf-on div{flex:1;min-width:0}.rf-on b{display:block;font-size:15px}.rf-on small{font-size:13px;color:var(--mute)}
.rf-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}.rf-tiles div{padding:12px;border-radius:16px;background:var(--s1);border:1px solid var(--line)}.rf-tiles small{display:block;font-size:12.5px;color:var(--mute)}.rf-tiles b{font:700 23px var(--hd)}
.rf-o{border:1px solid var(--line);border-radius:18px;padding:12px;margin-bottom:10px;background:rgba(17,24,48,.6)}.rf-ot{display:flex;align-items:center;gap:12px}.rf-note{margin:10px 0 0;font-size:14px;color:var(--ink2);overflow-wrap:anywhere}.rf-ob{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.rf-am{display:grid;grid-template-columns:3fr 2fr;gap:8px;margin-bottom:8px}.rf-at{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rf-am small,.rf-at small{display:block;font-size:12.5px;color:var(--mute);margin-bottom:3px}.rf-am .inp,.rf-at .inp{width:100%}
@media(prefers-reduced-motion:reduce){.rf-coins .coin,.rf-pa b,.rf-out b.pop1{animation:none}}`; document.head.appendChild(s);
  }
})();

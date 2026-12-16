/* ---------- LIVE tips videos (v59) ----------
   1. New creators see the LIVE tips videos as a pop-up the first time they open the app (after the app tour).
   2. Admins can upload a video straight into any lesson, and into the LIVE tips course from its page. */
(function () {
  const { sb, $, esc, I, S, isAdmin, toast } = Vz;
  const P = Vz.pages;
  const TIPS = 9;                              // course id: "LIVE tips: watch these first"
  const SINCE = new Date('2026-12-16T03:00:00Z'); // creators who joined from this point on get the pop-up
  const BUCKET = 'training';
  const pub = p => sb.storage.from(BUCKET).getPublicUrl(p).data.publicUrl;
  const key = () => 'vz_tips_' + S.me.id;
  const clean = n => String(n || 'video.mp4').replace(/[^\w.-]+/g, '_').slice(-60);

  async function upload(file, path) {
    const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'video/mp4', upsert: true });
    if (error) throw error;
    return pub(path) + '?v=' + Date.now();
  }

  /* ---------- pop-up player ---------- */
  async function tips(opts) {
    if (document.querySelector('.tipsov')) return;
    const { data } = await sb.from('course_lessons').select('id,title,video_url,sort').eq('course_id', TIPS).order('sort').order('id');
    const ls = (data || []).filter(l => l.video_url);
    if (!ls.length) return;
    let i = 0;
    const ov = document.createElement('div'); ov.className = 'tour tipsov';
    const stop = () => ov.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} });
    const done = (final) => {
      if (!(opts && opts.preview)) { try { localStorage.setItem(key(), final ? '1' : 'later:' + Date.now()); } catch (e) {} }
      stop(); ov.classList.add('out'); setTimeout(() => ov.remove(), 250);
      if (final) { try { sb.from('lesson_progress').upsert(ls.map(l => ({ user_id: S.me.id, lesson_id: l.id })), { ignoreDuplicates: true }).then(() => {}); } catch (e) {} }
    };
    const draw = () => {
      const l = ls[i], last = i === ls.length - 1;
      stop();
      ov.innerHTML = `<div class="tcard" style="padding:18px 16px 16px">
        <div class="cap" style="color:#B3C5EE">Watch these first · ${i + 1} of ${ls.length}</div>
        <h2 style="font-size:20px;margin:6px 0 12px">${esc(l.title)}</h2>
        <video src="${esc(l.video_url)}" playsinline controls ${i ? 'autoplay' : ''} preload="metadata" style="display:block;width:100%;max-height:56vh;border-radius:16px;background:#000;margin:0 auto 4px"></video>
        <div class="tdots">${ls.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
        <div class="row" style="gap:8px">${i ? '<button class="btn" data-t="back">Back</button>' : '<button class="btn ghost" data-t="later">Later</button>'}<button class="btn primary" style="flex:1" data-t="next">${last ? 'Done' : 'Next tip'}</button></div>
        <p class="tiny dim" style="margin:10px 0 0">You can watch these again any time in Training.</p></div>`;
      const v = ov.querySelector('video'); if (v) v.onended = () => { if (!last) { i++; draw(); } };
      ov.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
        const a = b.dataset.t;
        if (a === 'back') { i--; draw(); } else if (a === 'later') done(false); else if (last) done(true); else { i++; draw(); }
      });
    };
    draw(); document.body.appendChild(ov);
  }
  Vz.tips = tips;

  const boot = setInterval(() => {
    if (!S.me || !$('app') || $('app').classList.contains('hide')) return;
    if (S.me.role !== 'creator' || S.viewAs || S.realMe) { clearInterval(boot); return; }
    if (document.querySelector('.tour')) return;                 // let the app tour finish first
    let tour = false, st = null; try { tour = !!localStorage.getItem('vz_tour_' + S.me.id); st = localStorage.getItem(key()); } catch (e) {}
    if (!tour) return;
    clearInterval(boot);
    if (!S.me.created_at || new Date(S.me.created_at) < SINCE) return;
    if (st === '1') return;
    if (st && st.indexOf('later:') === 0 && (Date.now() - +st.slice(6) < 864e5 || st.indexOf('|again') > 0)) return;
    if (st && st.indexOf('later:') === 0) { try { localStorage.setItem(key(), st + '|again'); } catch (e) {} }
    setTimeout(tips, 800);
  }, 1000);

  /* ---------- admin: upload a video into any lesson (lesson editor) ---------- */
  new MutationObserver(() => {
    const v = document.querySelector('#sheetCard #lV');
    if (!v || v.dataset.up || !isAdmin()) return;
    v.dataset.up = '1';
    const lab = v.closest('label') || v;
    lab.insertAdjacentHTML('afterend', `<label class="btn block" style="cursor:pointer;margin-bottom:6px">Upload a video instead<input type="file" accept="video/*" id="lVf" hidden></label><div class="tiny dim" id="lVs" style="margin-bottom:12px"></div>`);
    document.getElementById('lVf').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      const s = document.getElementById('lVs'); s.textContent = 'Uploading… keep this open.';
      try { v.value = await upload(f, 'lessons/' + Date.now() + '-' + clean(f.name)); s.textContent = 'Uploaded. Tap Save to keep it.'; }
      catch (er) { s.textContent = 'Upload failed: ' + (er.message || er); }
    };
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- admin: add the videos from the LIVE tips course page ---------- */
  const _learn = P.learn;
  if (_learn) P.learn = async (arg) => {
    const r = S.route; await _learn(arg); if (S.route !== r) return;
    try {
      if (String(arg || '') !== String(TIPS) || !isAdmin() || S.viewAs) return;
      const { data } = await sb.from('course_lessons').select('id,title,video_url,sort').eq('course_id', TIPS).order('sort').order('id');
      const ls = data || []; const missing = ls.filter(l => !l.video_url).length;
      const back = $('kBack'); if (!back) return;
      back.insertAdjacentHTML('beforebegin', `<div class="card"><div class="row between mb"><h3>Videos</h3><span class="chip ${missing ? '' : 'blue'}">${ls.length - missing}/${ls.length} added</span></div>
        <p class="lbl" style="margin:0 0 10px">Only admins see this. Pick the matching video for each tip. New creators get these as a pop-up the first time they open the app.</p>
        ${ls.map((l, k) => `<div class="li" style="grid-template-columns:auto minmax(0,1fr) auto"><div class="rk ${l.video_url ? 'r1' : ''}">${l.video_url ? (I.check || '✓') : k + 1}</div><div><div class="t">${esc(l.title)}</div><div class="s" id="tvs${l.id}">${l.video_url ? 'Video added' : 'No video yet'}</div></div><label class="btn xs" style="cursor:pointer">${l.video_url ? 'Replace' : 'Upload'}<input type="file" accept="video/*" data-tv="${l.id}" hidden></label></div>`).join('')}
        <button class="btn block mt" id="tvPrev" ${ls.length - missing ? '' : 'disabled'}>Preview the pop-up</button></div>`);
      document.querySelectorAll('#view [data-tv]').forEach(inp => inp.onchange = async e => {
        const f = e.target.files[0]; if (!f) return; const id = +inp.dataset.tv; const s = document.getElementById('tvs' + id);
        s.textContent = 'Uploading… keep this open.';
        try {
          const url = await upload(f, 'tips/' + id + '-' + clean(f.name));
          const { error } = await sb.from('course_lessons').update({ video_url: url }).eq('id', id); if (error) throw error;
          toast('Video added'); P.learn(arg);
        } catch (er) { s.textContent = 'Upload failed: ' + (er.message || er); }
      });
      const pv = document.getElementById('tvPrev'); if (pv) pv.onclick = () => tips({ preview: true });
    } catch (e) { console.error(e); }
  };
})();

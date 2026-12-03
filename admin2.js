(() => {
const { sb, $, esc, fmt, short, dateNice, when, toast, err, I, ico, empty, S, go, sheet } = Vz;
const A = () => $('adm');
const T = Vz.adminTabs = Vz.adminTabs || {};
const dtLocal = iso => { if (!iso) return ''; const d = new Date(iso); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

/* ---------- tournaments ---------- */
T.tourn = async function tourn() {
  const { data } = await sb.from('tournaments').select('*').order('starts_on', { ascending: false });
  A().innerHTML = `<button class="btn primary block mb" id="tnNew">${I.plus} New tournament</button><div class="card tight">${(data || []).map(t => `<div class="li li2"><div><div class="t">${esc(t.name)} <span class="chip ${t.status === 'open' ? 'blue' : ''}" style="margin-left:4px">${t.status}</span></div><div class="s">${dateNice(t.starts_on)} → ${dateNice(t.ends_on)} · ${t.division ? esc(t.division) + ' · ' : ''}${t.metric}${t.prize ? ' · ' + esc(t.prize) : ''}</div></div><div class="row" style="gap:6px"><button class="btn xs" data-tv="${t.id}">View</button><button class="btn xs" data-te="${t.id}">Edit</button></div></div>`).join('') || empty('cup', 'No tournaments yet', 'Create one and every creator gets a notification.')}</div>`;
  const edit = t => sheet(`<h3>${t ? 'Edit tournament' : 'New tournament'}</h3>
    <label class="fld mt"><span>Name</span><input id="nn" value="${esc(t?.name || '')}" placeholder="Frost Fest"></label>
    <div class="g2"><label class="fld"><span>Division name</span><input id="ndv" value="${esc(t?.division || '')}" placeholder="Elite"></label><label class="fld"><span>Ranked by</span><select id="nm"><option value="diamonds" ${t?.metric !== 'hours' ? 'selected' : ''}>Diamonds</option><option value="hours" ${t?.metric === 'hours' ? 'selected' : ''}>LIVE hours</option></select></label></div>
    <div class="g2"><label class="fld"><span>Min diamonds last month</span><input id="nmin" type="number" min="0" value="${t?.min_diamonds ?? 0}"></label><label class="fld"><span>Max (blank = no cap)</span><input id="nmax" type="number" min="0" value="${t?.max_diamonds ?? ''}"></label></div>
    <div class="g2"><label class="fld"><span>Starts</span><input id="ns" type="date" value="${t?.starts_on || Vz.today()}"></label><label class="fld"><span>Ends</span><input id="ne" type="date" value="${t?.ends_on || Vz.today()}"></label></div>
    <label class="fld"><span>Sign-ups close (optional)</span><input id="nsc" type="datetime-local" value="${dtLocal(t?.signup_closes)}"></label>
    <label class="fld"><span>Prize</span><input id="np" value="${esc(t?.prize || '')}" placeholder="$2,000 prize pool"></label>
    <div class="g2"><label class="fld"><span>Points for playing</span><input id="njp" type="number" min="0" value="${t?.join_points ?? 0}"></label><label class="fld"><span>Points for champion</span><input id="ncp" type="number" min="0" value="${t?.champion_points ?? 0}"></label></div>
    <label class="fld"><span>About</span><textarea id="nd">${esc(t?.description || '')}</textarea></label>
    <label class="fld"><span>Rules</span><textarea id="nr">${esc(t?.rules || '')}</textarea></label>
    <label class="fld"><span>Status</span><select id="nst"><option ${t?.status !== 'closed' ? 'selected' : ''}>open</option><option ${t?.status === 'closed' ? 'selected' : ''}>closed</option></select></label>
    <button class="btn primary block" id="nGo">Save</button>`, (el, close) => el.querySelector('#nGo').onclick = async () => {
      const v = id => el.querySelector(id).value;
      const row = { name: v('#nn').trim(), division: v('#ndv').trim() || null, metric: v('#nm'), min_diamonds: +v('#nmin') || 0, max_diamonds: v('#nmax') === '' ? null : +v('#nmax'), starts_on: v('#ns'), ends_on: v('#ne'), signup_closes: v('#nsc') ? new Date(v('#nsc')).toISOString() : null, prize: v('#np').trim() || null, join_points: +v('#njp') || 0, champion_points: +v('#ncp') || 0, description: v('#nd').trim() || null, rules: v('#nr').trim() || null, status: v('#nst') };
      if (!row.name) return toast('Add a name');
      if (row.ends_on < row.starts_on) return toast('End date is before the start');
      const { error } = t ? await sb.from('tournaments').update(row).eq('id', t.id) : await sb.from('tournaments').insert(row);
      if (error) return err(error);
      close(); toast(t ? 'Saved' : 'Created. Everyone got a notification.'); tourn();
    });
  $('tnNew').onclick = () => edit(null);
  A().querySelectorAll('[data-te]').forEach(b => b.onclick = () => edit((data || []).find(t => t.id === +b.dataset.te)));
  A().querySelectorAll('[data-tv]').forEach(b => b.onclick = () => go('tournaments/' + b.dataset.tv));
};

/* ---------- trip ---------- */
T.trip = async function trip() {
  const { data } = await sb.from('content').select('data').eq('slug', 'trip').maybeSingle();
  const t = data?.data || { active: false, name: 'Vizzion Trip', goal: 500000, seats: 10, months: [], milestones: [] };
  const msRow = (m = {}) => `<div class="g2 msr" style="margin-bottom:8px"><input class="inp" data-d type="number" placeholder="Diamonds in a month" value="${m.diamonds ?? ''}"><input class="inp" data-s type="number" placeholder="Season score" value="${m.score ?? ''}"></div>`;
  A().innerHTML = `<div class="card">
    <div class="chead"><div><h3>Trip tracker</h3><div class="lbl">Shows on Home and Rewards when it's on</div></div>${ico('rocket', 'p')}</div>
    <label class="toggle"><input type="checkbox" id="trA" ${t.active ? 'checked' : ''}> Show the trip tracker to creators</label>
    <label class="fld"><span>Name</span><input id="trN" value="${esc(t.name || '')}"></label>
    <div class="g2"><label class="fld"><span>Ends on</span><input id="trE" type="date" value="${esc(t.ends_on || '')}"></label><label class="fld"><span>Seats</span><input id="trS" type="number" min="0" value="${t.seats ?? ''}"></label></div>
    <div class="g2"><label class="fld"><span>Season score goal</span><input id="trG" type="number" min="0" value="${t.goal ?? ''}"></label><label class="fld"><span>Months that count</span><input id="trM" value="${esc((t.months || []).join(', '))}" placeholder="2026-10, 2026-11, 2026-12"></label></div>
    <div class="cap" style="margin:6px 0 8px">Monthly milestones (only the highest counts each month)</div>
    <div id="trMs">${(t.milestones || []).map(msRow).join('')}</div>
    <button class="btn sm mb" id="trAdd">${I.plus} Add milestone</button>
    <label class="fld"><span>Note</span><input id="trNote" value="${esc(t.note || '')}"></label>
    <button class="btn primary block" id="trSave">Save trip</button></div>`;
  $('trAdd').onclick = () => $('trMs').insertAdjacentHTML('beforeend', msRow());
  $('trSave').onclick = async () => {
    const ms = [...A().querySelectorAll('.msr')].map(r => ({ diamonds: +r.querySelector('[data-d]').value, score: +r.querySelector('[data-s]').value })).filter(m => m.diamonds > 0 && m.score > 0).sort((a, b) => a.diamonds - b.diamonds);
    const nd = { active: $('trA').checked, name: $('trN').value.trim() || 'Vizzion Trip', ends_on: $('trE').value || null, seats: +$('trS').value || 0, goal: +$('trG').value || 0, months: $('trM').value.split(',').map(s => s.trim()).filter(s => /^\d{4}-\d{2}$/.test(s)), milestones: ms, note: $('trNote').value.trim() };
    const { error } = await sb.from('content').upsert({ slug: 'trip', data: nd, updated_at: new Date().toISOString() });
    if (error) return err(error);
    if (Vz.ui && Vz.ui.clearContent) Vz.ui.clearContent('trip');
    toast('Trip saved');
  };
};

/* ---------- badges ---------- */
T.badges = async function badges() {
  const { data } = await sb.from('badges').select('*').order('sort');
  A().innerHTML = `<div class="card"><div class="chead"><div><h3>Badges</h3><div class="lbl">Creators unlock these automatically. Change points or turn one off.</div></div>${ico('medal', 'v')}</div>
    ${(data || []).map(b => `<div class="li" style="grid-template-columns:minmax(0,1fr) 96px auto"><div><div class="t">${esc(b.name)}</div><div class="s" style="white-space:normal">${esc(b.description)}</div></div><input class="inp" type="number" min="0" data-bp="${esc(b.code)}" value="${b.points}" style="padding:9px 10px"><label class="toggle" style="margin:0"><input type="checkbox" data-ba="${esc(b.code)}" ${b.active ? 'checked' : ''}></label></div>`).join('')}
    <button class="btn primary block mt" id="bSave">Save badges</button></div>`;
  $('bSave').onclick = async () => {
    const rows = (data || []).map(b => ({ code: b.code, points: +A().querySelector(`[data-bp="${b.code}"]`).value || 0, active: A().querySelector(`[data-ba="${b.code}"]`).checked }));
    for (const r of rows) { const { error } = await sb.from('badges').update({ points: r.points, active: r.active }).eq('code', r.code); if (error) return err(error); }
    toast('Badges saved');
  };
};
})();

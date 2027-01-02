/* Vizzion: Tiers. Where you are, what the next tier takes, and what every tier gets. Staff also see who is in each tier. */
(function () {
  const { sb, $, esc, short, I, S, avatar, tierOf, tierTag, myStats, monthKey, monthName, dayOfMonth, daysIn, isStaff, isAdmin, go } = Vz;
  const P = Vz.pages, ui = Vz.ui = Vz.ui || {};
  const RANKS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Elite'];
  const mult = t => '×' + Number(t.points_multiplier || 1).toFixed(2).replace(/\.?0+$/, '');
  const medal = (n, cls) => `<span class="tm ${RANKS.includes(n) ? n : 'Bronze'} ${cls || ''}">${I.star}</span>`;
  const needs = t => [t.min_diamonds ? short(t.min_diamonds) + ' diamonds' : '', t.min_valid_days ? t.min_valid_days + ' valid days' : '', t.min_live_hours ? t.min_live_hours + ' LIVE hours' : ''].filter(Boolean);
  const blank = { diamonds: 0, valid_days: 0, live_minutes: 0 };
  const parts = (t, c) => [
    t.min_diamonds ? ['Diamonds', c.diamonds || 0, t.min_diamonds, short] : null,
    t.min_valid_days ? ['Valid days', c.valid_days || 0, t.min_valid_days, String] : null,
    t.min_live_hours ? ['LIVE hours', Math.floor((c.live_minutes || 0) / 60), t.min_live_hours, String] : null].filter(Boolean);
  const pctOf = (t, c) => { const p = parts(t, c); return p.length ? Math.min(...p.map(x => Math.min(1, x[1] / x[2]))) : 1; };
  const own = s => !isStaff() || !!S.preview || !!(s && (s.cur || s.last));

  /* ---------- the strip on Home ---------- */
  ui.tierStrip = s => {
    css();
    if (!S.tiers.length) return '';
    if (!own(s)) return `<button class="row tstrip" type="button" data-go2="tiers">${medal('Gold')}<span class="ts-t"><b>Tiers</b><small>What each tier gets, and who's in it</small></span><span class="ts-c">${I.chev}</span></button>`;
    const t = tierOf(s.last), n = S.tiers.find(x => x.rank === t.rank + 1), c = s.cur || blank;
    const left = n ? parts(n, c).filter(x => x[1] < x[2]) : [];
    const sub = !n ? 'You\'re at the top. Tap to see your perks' : left.length ? `${left.map(x => x[3](x[2] - x[1]) + ' ' + x[0].toLowerCase().replace('live', 'LIVE')).slice(0, 2).join(' + ')} to ${n.name}` : `On track for ${n.name} next month`;
    return `<button class="row tstrip ${esc(t.name)}" type="button" data-go2="tiers">${medal(t.name)}<span class="ts-t"><b>${esc(t.name)} tier</b><small>${esc(sub)}</small>${n ? `<span class="prog"><i style="width:${Math.round(pctOf(n, c) * 100)}%"></i></span>` : ''}</span><span class="ts-c">${I.chev}</span></button>`;
  };

  /* ---------- the page ---------- */
  let pick = 0;
  P.tiers = async () => {
    css(); pick = 0;
    const [s, store, team] = await Promise.all([myStats(), sb.from('rewards').select('name,cost,min_tier').eq('active', true).order('cost'), isStaff() ? roster() : null]);
    if (String(S.route).split('/')[0] !== 'tiers') return;
    const mine = own(s), cur = tierOf(s.last), c = s.cur || blank, next = S.tiers.find(t => t.rank === cur.rank + 1), m = monthName(monthKey(0)), m2 = monthName(monthKey(1));
    const rw = store.data || [];
    pick = mine ? (next || cur).rank : 3;
    const bars = t => parts(t, c).map(([l, a, b, f]) => `<div class="tb ${a >= b ? 'ok' : ''}"><div class="row between"><span>${l}</span><span><b>${f(a)}</b> / ${f(b)}${a >= b ? ` <i>${I.check}</i>` : ''}</span></div><div class="prog ${a >= b ? 'green' : ''}"><i style="width:${Math.min(100, a / b * 100)}%"></i></div></div>`).join('');
    const keep = needs(cur), day = dayOfMonth(), dIn = daysIn(monthKey(0));
    const pace = day >= 5 ? tierOf({ diamonds: Math.round((c.diamonds || 0) / day * dIn), valid_days: Math.min(dIn, Math.round((c.valid_days || 0) / day * dIn)), live_minutes: Math.round((c.live_minutes || 0) / day * dIn) }) : null;
    const hero = !mine ? '' : `<div class="hero thero ${esc(cur.name)}">
        <div class="th-top">${medal(cur.name, 'xl')}<div><div class="cap">Your tier for ${m}</div><div class="th-n">${esc(cur.name)}</div><div class="lbl">${mult(cur)} points bonus</div></div></div>
        ${next ? `<div class="th-nx"><div class="th-h">Finish ${m} with this and you're ${esc(next.name)} in ${m2}</div>${bars(next)}</div>` : `<div class="th-nx"><div class="th-h">Finish ${m} with this to stay ${esc(cur.name)}</div>${bars(cur)}</div>`}
        ${next && keep.length ? `<p class="th-k">To stay ${esc(cur.name)} you need ${esc(keep.join(' and '))} this month.</p>` : ''}
        ${pace ? `<p class="th-k">At the pace you're on, you'd be <b>${esc(pace.name)}</b> in ${m2}.</p>` : ''}
      </div>`;
    const ladder = `<div class="tlad" role="tablist" aria-label="Tiers">${S.tiers.map(t => `<button type="button" role="tab" data-tk="${t.rank}">${medal(t.name)}<b>${esc(t.name)}</b>${mine && t.rank === cur.rank ? '<small>You</small>' : team ? `<small>${team.by[t.name].length}</small>` : '<small>&nbsp;</small>'}</button>`).join('')}</div>`;
    $('view').innerHTML = `<div class="fade tpage">${hero}
      <div class="card tpick"><h2>${mine ? 'All tiers' : 'Tiers'}</h2><p class="lbl">${mine ? 'Tap one to see what it takes and what you get.' : `Based on ${monthName(monthKey(-1))}. The numbers are how many ${isAdmin() ? '' : 'of your '}creators are in each one.`}</p>
        ${ladder}<div id="tDet"></div></div>
      <div class="card"><h3>How tiers work</h3><ul class="thow"><li>Your tier comes from last month's numbers and stays the same all month.</li><li>A new month starts at 7 PM ET on the last day of the month, and everyone's tier updates then.</li><li>A higher tier gives you more points for the same goals, plus everything below.</li></ul></div>
    </div>`;
    const v = $('view');
    const show = () => {
      const t = S.tiers.find(x => x.rank === pick); if (!t || !$('tDet')) return;
      v.querySelectorAll('[data-tk]').forEach(b => { const on = +b.dataset.tk === pick; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      const below = S.tiers.filter(x => x.rank < t.rank), perks = (t.benefits || []).filter(b => !/^all (previous|silver)/i.test(b));
      const st = !mine ? '' : t.rank === cur.rank ? '<span class="chip blue">You\'re here</span>' : next && t.rank === next.rank ? '<span class="chip gold">Next up</span>' : t.rank < cur.rank ? '<span class="chip">Unlocked</span>' : '';
      const gifts = rw.filter(r => (r.min_tier || 1) === t.rank && t.rank > 1);
      const list = team ? team.by[t.name] : [];
      $('tDet').innerHTML = `<div class="tdet"><div class="row between"><h3>${esc(t.name)}</h3>${st}</div>
        <div class="tneed">${needs(t).length ? needs(t).map(x => `<span>${esc(x)}</span>`).join('') + '<em>in one month</em>' : '<span>Everyone starts here</span>'}</div>
        <ul class="tperk"><li>${I.check}<span><b>${mult(t)}</b> points bonus</span></li>${below.length > 1 || (below.length && t.rank > 2) ? `<li>${I.check}<span>Everything in ${esc(below[below.length - 1].name)} and below</span></li>` : ''}${perks.map(b => `<li>${I.check}<span>${esc(b)}</span></li>`).join('')}${gifts.length ? `<li>${I.check}<span>Opens up ${gifts.length === 1 ? 'the ' + esc(gifts[0].name) : gifts.length + ' more rewards'} in Rewards</span></li>` : ''}</ul>
        ${team ? `<div class="tteam"><div class="cap">${list.length ? `${list.length} creator${list.length === 1 ? '' : 's'}` : 'Nobody here this month'}</div>${list.slice(0, 40).map(r => `<button type="button" class="tc" data-cr="${esc(r.handle)}">${avatar(r.handle, 34)}<span class="tc-n"><b>@${esc(r.handle)}</b><small>${short(r.diamonds)} diamonds · ${r.valid_days} day${r.valid_days === 1 ? '' : 's'}</small></span>${I.chev}</button>`).join('')}${list.length > 40 ? `<p class="lbl mt">+${list.length - 40} more</p>` : ''}</div>` : ''}</div>`;
      $('tDet').querySelectorAll('[data-cr]').forEach(b => b.onclick = () => go('creator/' + b.dataset.cr));
    };
    v.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => { pick = +b.dataset.tk; show(); });
    show();
  };

  async function roster() {
    const last = monthKey(-1);
    const [ro, sm] = await Promise.all([sb.from('roster').select('handle,group_name,in_backstage').limit(3000), sb.from('stats_month').select('handle,diamonds,valid_days,live_minutes').eq('month', last).limit(3000)]);
    const st = Object.fromEntries((sm.data || []).map(r => [String(r.handle).toLowerCase(), r])), by = Object.fromEntries(S.tiers.map(t => [t.name, []]));
    (ro.data || []).filter(r => r.in_backstage !== false && (isAdmin() || r.group_name === S.me.manager_group)).forEach(r => { const x = Object.assign({}, blank, st[String(r.handle).toLowerCase()], { handle: r.handle }); const t = tierOf(x); if (t) by[t.name].push(x); });
    Object.values(by).forEach(a => a.sort((p, q) => q.diamonds - p.diamonds || p.handle.localeCompare(q.handle)));
    return { by };
  }

  function css() {
    if (document.getElementById('tiersCss')) return;
    const e = document.createElement('style'); e.id = 'tiersCss';
    e.textContent = `
.tm{--a:#E8A56B;--b:#9C5A2A;--k:#1F0F04;flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.55),transparent 42%),linear-gradient(145deg,var(--a),var(--b));color:var(--k);box-shadow:inset 0 0 0 2px rgba(255,255,255,.22)}
.tm svg{width:20px;height:20px;fill:currentColor;stroke:none}
.tm.Silver{--a:#F1F4FA;--b:#8F9BB0;--k:#10141D}.tm.Gold{--a:#FFDD86;--b:#C98A1C;--k:#1A1203}.tm.Platinum{--a:#F2F7FF;--b:#7C9BD6;--k:#0B1226}.tm.Elite{--a:#DCC6FF;--b:#7340F0;--k:#160A33}
.tm.xl{width:76px;height:76px}.tm.xl svg{width:34px;height:34px}
.tstrip{--t:232,165,107;display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:13px 14px;margin:0 0 12px;border-radius:20px;border:1px solid rgba(var(--t),.38);background:linear-gradient(90deg,rgba(var(--t),.17),rgba(var(--t),.03));color:var(--ink)}
.tstrip.Silver{--t:214,222,236}.tstrip.Gold{--t:245,196,81}.tstrip.Platinum{--t:170,198,246}.tstrip.Elite{--t:169,139,255}
.tstrip:active{transform:scale(.99)}
.ts-t{flex:1;display:flex;flex-direction:column}.ts-t b{font:700 16px/1.25 var(--hd)}.ts-t small{font-size:13px;color:var(--ink2);overflow-wrap:anywhere}.ts-t .prog{display:block;margin:8px 0 2px;height:6px;background:rgba(0,0,0,.35)}
.ts-c{color:var(--mute)}.ts-c svg{width:18px;height:18px}
.thero{--t:232,165,107;background:radial-gradient(120% 90% at 0% 0%,rgba(var(--t),.3),transparent 60%),linear-gradient(160deg,#17264E,#0B1226 70%);border-color:rgba(var(--t),.4)}
.thero.Silver{--t:214,222,236}.thero.Gold{--t:245,196,81}.thero.Platinum{--t:170,198,246}.thero.Elite{--t:169,139,255}
.th-top{display:flex;align-items:center;gap:16px}.th-n{font:700 38px/1.1 var(--hd);letter-spacing:-.02em;margin:2px 0}.th-top .lbl{color:var(--ink2)}
.th-nx{margin-top:18px;padding-top:16px;border-top:1px solid rgba(255,255,255,.1)}.th-h{font-weight:700;font-size:15px;margin-bottom:12px;text-wrap:balance}
.tb{margin-top:10px;font-size:14px;color:var(--ink2)}.tb b{color:var(--ink);font-variant-numeric:tabular-nums}.tb .prog{background:rgba(0,0,0,.35)}.tb i{font-style:normal;color:var(--green)}.tb span i svg{width:14px;height:14px;display:inline;vertical-align:-2px}
.th-k{margin:14px 0 0;font-size:13.5px;color:var(--ink2)}.th-k+.th-k{margin-top:4px}
.tpick h2{font-size:20px}.tpick>.lbl{margin:2px 0 14px}
.tlad{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.tlad button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 0 8px;border-radius:16px;border:1px solid transparent;background:none;color:var(--ink2);transition:background .15s,border-color .15s}
.tlad b{font-size:12px;font-weight:700;letter-spacing:-.01em}.tlad small{font-size:11.5px;line-height:1;color:var(--blue2);font-weight:700;font-variant-numeric:tabular-nums}
.tlad button.on{background:rgba(61,139,255,.15);border-color:rgba(61,139,255,.5);color:var(--ink)}
.tdet{margin-top:12px;padding-top:16px;border-top:1px solid var(--line)}.tdet h3{font-size:22px}
.tneed{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:10px 0 4px}.tneed span{padding:6px 11px;border-radius:10px;background:var(--s3);font-weight:700;font-size:13.5px}.tneed em{font-style:normal;font-size:13px;color:var(--mute);margin-left:2px}
.tperk,.thow{list-style:none;margin:12px 0 0;padding:0}.tperk li{display:flex;gap:10px;align-items:flex-start;padding:7px 0;font-size:15px}.tperk svg{width:18px;height:18px;margin-top:2px;color:var(--green)}
.thow li{position:relative;padding:6px 0 6px 18px;color:var(--ink2);font-size:14.5px}.thow li::before{content:"";position:absolute;left:3px;top:15px;width:6px;height:6px;border-radius:50%;background:var(--blue2)}
.tteam{margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}
.tc{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 2px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink)}.tc:last-child{border-bottom:0}.tc svg{width:16px;height:16px;color:var(--dim)}
.tc-n{flex:1;display:flex;flex-direction:column}.tc-n b{font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tc-n small{font-size:13px;color:var(--mute)}
@media(min-width:700px){.tlad b{font-size:14px}}
`;
    document.head.appendChild(e);
  }
})();

/* SPORTS AI ELITE - pantallas */
'use strict';
const $view = document.getElementById('view');
const $top = document.getElementById('topbar');
const REG = {legs: [], evs: {}, an: {}};
// descarga en segundo plano las estadísticas de córners/tarjetas y repinta una vez
let CCBUSY = false;
function ccKick(evs){
  if(CCBUSY || typeof prefetchCC !== 'function') return; CCBUSY = true;
  const route = location.hash;
  setTimeout(() => prefetchCC(evs.filter(e => e.sp === 'soccer'), 30).then(n => { CCBUSY = false; if(n > 0 && location.hash === route && typeof render === 'function') render(true); }).catch(() => { CCBUSY = false; }), 50);
}
let FAVS = LS.get('favs', {});
let ALERTS = LS.get('alerts', {});
let USER = LS.get('user', null);
let CMP = [];

function toast(msg){ const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400); }
function sheet(html){ const s = document.getElementById('sheet'); s.innerHTML = '<div class="pane">'+html+'</div>'; s.classList.remove('hidden'); }
function closeSheet(){ document.getElementById('sheet').classList.add('hidden'); }
document.getElementById('sheet').addEventListener('click', e => { if(e.target.id === 'sheet') closeSheet(); });

function setTop(o){
  if(!o){ $top.innerHTML = ''; return; }
  $top.innerHTML = (o.back ? `<button class="back" data-a="back">‹</button>` : (o.icon ? `<div class="tb-ic">${o.icon}</div>` : '')) +
    `<div class="grow"><h1 class="ell">${o.title}</h1>${o.sub ? `<div class="sub ell">${o.sub}</div>` : ''}</div>` + (o.right || '');
}
const loading = (t='Cargando datos en tiempo real…') => `<div class="center-load"><div class="spinner"></div><p>${t}</p></div>`;
const empty = (ic, t, s='') => `<div class="empty"><div class="ic">${ic}</div><div class="b">${t}</div>${s ? `<div class="sm" style="margin-top:6px">${s}</div>` : ''}</div>`;
const updLine = (t, stale) => `<div class="upd">${stale ? '<span class="gold-t">⚠ Datos en caché · </span>' : ''}Actualizado ${hms(new Date(t||Date.now()))} · auto cada ${S.refresh}s</div>`;
function errBox(errors){ return errors && errors.length ? `<div class="err">No se pudo actualizar: ${errors.map(esc).join(', ')}. Se muestran los últimos datos disponibles; nunca se inventan datos.</div>` : ''; }
const logo = (src, cls='') => src ? `<img class="logo ${cls}" src="${esc(src)}" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="logo ${cls}"></span>`;
const lgName = k => (LG[k] ? LG[k].f+' '+LG[k].n : k);

function statusBadge(ev){
  if(ev.state === 'in') return `<span class="badge red"><span class="live-dot"></span> ${esc(ev.status || 'EN VIVO')}</span>`;
  if(ev.done || ev.state === 'post') return `<span class="badge gray">${esc(ev.status || 'Final')}</span>`;
  if(/postp|cancel|susp/i.test(ev.desc)) return `<span class="badge gold">${esc(ev.desc)}</span>`;
  return `<span class="badge blue">${fmtWhen(ev.date)}</span>`;
}
function oddsMini(ev){
  const o = (ev.odds||[])[0]; if(!o || !o.h) return `<span class="xs mut">Cuotas n/d</span>`;
  const cell = (l, v) => `<div class="odd"><span class="l">${l}</span>${f2(v)}</div>`;
  return `<div class="row" style="gap:5px">${cell('1', o.h)}${o.d ? cell('X', o.d) : ''}${cell('2', o.a)}</div>`;
}
function matchRow(ev, opt={}){
  REG.evs[ev.lg+':'+ev.id] = ev;
  const fav = FAVS[ev.lg+':'+ev.id];
  const sc = ev.state !== 'pre' && ev.home.score != null;
  return `<div class="card" style="padding:12px" data-go="#/match/${ev.lg}/${ev.id}">
    <div class="row sb xs mut" style="margin-bottom:8px"><span class="ell">${lgName(ev.lg)}${ev.round ? ' · '+esc(ev.round) : ''}</span>
      <span class="row" style="gap:8px">${statusBadge(ev)}<button data-a="fav" data-k="${ev.lg}:${ev.id}" style="font-size:18px;color:${fav ? 'var(--gold)' : 'var(--mut)'}">${fav ? '★' : '☆'}</button></span></div>
    <div class="match">
      <div class="teams col" style="gap:7px">
        <div class="row">${logo(ev.home.logo,'sm')}<span class="tn ell grow">${esc(ev.home.name)}</span>${sc ? `<b>${esc(ev.home.score)}</b>` : ''}</div>
        <div class="row">${logo(ev.away.logo,'sm')}<span class="tn ell grow">${esc(ev.away.name)}</span>${sc ? `<b>${esc(ev.away.score)}</b>` : ''}</div>
      </div>
      ${opt.noOdds ? '' : `<div>${oddsMini(ev)}</div>`}
    </div>${ev.state === 'pre' ? safeStrip(opt.an || REG.an[ev.lg+':'+ev.id]) : outcomeStrip(ev)}</div>`;
}
const resIc = r => r === true ? '<span class="res-ic w">✓</span>' : r === false ? '<span class="res-ic l">✗</span>' : '<span class="res-ic p">⏳</span>';
function safeStrip(a){
  if(!S.safeOn || !a) return '';
  const top = safest(a, 3);
  if(!top.length) return a.mod ? '' : `<div class="safe"><span class="xs mut">👑 Más probables: dato no disponible (sin estadísticas suficientes)</span></div>`;
  return `<div class="safe"><div class="safe-h"><span class="badge gold">👑 Premium</span><span class="xs mut">Opciones más probables</span></div>
    <div class="safe-c">${top.map(m => `<div class="chip"><span class="ft">${FAMS[m.fam]}</span><span class="lb">${esc(m.label)}</span><b class="${m.p >= .75 ? 'em-t' : 'gold-t'}">${pct(m.p)}</b></div>`).join('')}</div></div>`;
}
function outcomeStrip(ev){
  const r = PLOG[ev.lg+':'+ev.id]; if(!r) return '';
  const items = [].concat(r.picks.slice(0,1).map(p => Object.assign({tag:'Valor'}, p)), (r.safe || []).slice(0,3).map(p => Object.assign({tag: FAMS[p.fam] || ''}, p)));
  if(!items.length) return '';
  return `<div class="safe"><div class="safe-h"><span class="xs mut">Pronóstico dado${r.settled ? ' · final '+r.score.join('-') : ''}</span></div>
    <div class="safe-c">${items.map(p => `<div class="chip">${resIc(r.settled ? p.res : undefined)}<span class="lb">${esc(p.label)}</span><span class="xs mut">${pct(p.p)}</span></div>`).join('')}</div></div>`;
}
function pickCard(a, m){
  const k = REG.legs.push(legFrom(a, m)) - 1;
  const ev = a.ev;
  return `<div class="card" style="padding:12px" data-go="#/match/${ev.lg}/${ev.id}">
    <div class="match">
      ${logo(ev.home.logo)}
      <div class="teams"><div class="tn ell">${esc(ev.home.name)} vs ${esc(ev.away.name)}</div>
        <div class="xs mut ell">${lgName(ev.lg)} · ${fmtWhen(ev.date)}</div>
        <div class="sm b" style="margin-top:5px">${esc(m.label)}</div>
        <div class="xs mut">EV estimado <span class="${m.ev>0?'em-t':'red-t'} b">${m.ev>0?'+':''}${pct(m.ev,1)}</span> · incertidumbre ±${pct(a.unc,0)} · ${esc(m.prov||'')}</div></div>
      ${logo(ev.away.logo)}
    </div>
    <div class="row sb" style="margin-top:10px">
      <div class="row" style="gap:6px"><div class="odd v"><span class="l">Cuota</span>${f2(m.odds)}</div><div class="odd"><span class="l">Prob.</span><span class="prob">${pct(m.p)}</span></div><div class="odd"><span class="l">Implícita</span>${pct(m.implied)}</div></div>
      <button class="btn sm" data-a="addleg" data-k="${k}">+ Combinada</button>
    </div></div>`;
}

/* ---------- gráficos SVG ---------- */
function lineChart(series, o={}){
  const W = 340, H = o.h || 150, P = 26;
  const all = series.flatMap(s => s.vals.filter(v => v != null));
  if(all.length < 2) return `<div class="empty sm">Histórico insuficiente para dibujar el gráfico.</div>`;
  let mn = Math.min(...all), mx = Math.max(...all); if(mn === mx){ mn -= 1; mx += 1; }
  const pd = (mx-mn)*0.12; mn -= pd; mx += pd;
  const n = Math.max(...series.map(s => s.vals.length));
  const X = i => P + (n<=1 ? 0 : i*(W-P-8)/(n-1)), Y = v => 8 + (H-26)*(1-(v-mn)/(mx-mn));
  let g = '';
  for(let i=0;i<4;i++){ const v = mn + (mx-mn)*i/3; g += `<line x1="${P}" x2="${W-4}" y1="${Y(v)}" y2="${Y(v)}" stroke="#ffffff14"/><text x="2" y="${Y(v)+4}" fill="#8ea0c4" font-size="9">${o.yfmt ? o.yfmt(v) : v.toFixed(1)}</text>`; }
  series.forEach(s => {
    const pts = s.vals.map((v,i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
    const d = pts.map((p,i) => (i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
    if(s.fill){ g += `<path d="${d} L${pts[pts.length-1][0]},${H-18} L${pts[0][0]},${H-18} Z" fill="${s.color}22"/>`; }
    g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
    pts.forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="${s.color}"/>`);
  });
  if(o.labels){ const step = Math.ceil(o.labels.length/6); o.labels.forEach((l,i) => { if(i%step===0 || i===o.labels.length-1) g += `<text x="${X(i)}" y="${H-4}" fill="#8ea0c4" font-size="9" text-anchor="${i===0?'start':i===o.labels.length-1?'end':'middle'}">${esc(l)}</text>`; }); }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
function statRow(label, a, b, ca='var(--blue)', cb='var(--red)'){
  const x = parseFloat(a)||0, y = parseFloat(b)||0, s = x+y || 1;
  return `<div class="statrow"><div class="n">${esc(a)}</div><div><div class="c sm mut">${label}</div><div class="dual"><i style="width:${x/s*100}%;background:${ca}"></i><i style="width:${y/s*100}%;background:${cb}"></i></div></div><div class="n">${esc(b)}</div></div>`;
}

/* ================= INICIO ================= */
async function vHome(q){
  setTop(null);
  const sp = q.sp || 'all';
  const day = await loadDay(0);
  let evs = day.evs;
  let tom = null;
  if(evs.filter(e => e.state !== 'post').length < 6){ tom = await loadDay(1); evs = evs.concat(tom.evs); }
  const pk = await buildPicks(evs);
  REG.legs = []; pk.analyses.forEach(a => REG.an[a.ev.lg+':'+a.ev.id] = a);
  ccKick(evs.filter(e => e.state === 'pre').slice(0, 25));
  const live = evs.filter(e => e.state === 'in');
  const shown = evs.filter(e => sp === 'all' ? true : sp === 'fav' ? FAVS[e.lg+':'+e.id] : e.sp === sp).filter(e => e.state !== 'post' || sp === 'fav').slice(0, 25);
  const sports = [...new Set(evs.map(e => e.sp))];
  const health = Object.values(HEALTH);
  return `
  <div class="hero" style="background-image:url(img/hero.jpg)"><div class="in">
    <div class="crown">👑</div><div class="brand">SPORTS AI<br>ELITE</div><div class="brand-sub">La Inteligencia Deportiva Premium</div>
    <div style="flex:1"></div>
    <div class="card gold" style="width:100%;margin:0;background:linear-gradient(160deg,#1a2c5ccc,#0b1630ee)">
      <div class="gold-t b" style="font-size:17px">Pronósticos Premium</div>
      <div class="sm" style="margin:4px 0 10px">con IA estadística auditada y redes de tipsters verificados</div>
      <button class="btn gold" data-go="#/picks">Descubrir ahora ›</button></div>
  </div></div>
  <div class="search-fake" data-go="#/leagues">🔎 <span>Buscar liga, país o equipo…</span></div>
  <div class="grid3">
    <a class="tile" href="#/picks?sp=soccer"><span class="ic">⚽</span>Fútbol</a>
    <a class="tile" href="#/picks?sp=basketball"><span class="ic">🏀</span>Baloncesto</a>
    <a class="tile" href="#/live?sp=tennis"><span class="ic">🎾</span>Tenis</a>
    <a class="tile" href="#/picks?sp=hockey"><span class="ic">🏒</span>Hockey</a>
    <a class="tile" href="#/combos"><span class="ic">🏆</span>Combinadas</a>
    <a class="tile" href="#/stats"><span class="ic">📊</span>Estadísticas</a>
  </div>
  ${errBox(day.errors)}
  ${live.length ? `<div class="card red" data-go="#/live"><div class="row"><span class="live-dot"></span><b>${live.length} partido${live.length>1?'s':''} en directo ahora</b><span class="grow"></span><span class="chev">›</span></div></div>` : ''}
  <div class="sec-t"><h2>Picks publicados 🔥</h2><a href="#/picks">Ver todos ›</a></div>
  ${pk.picks.length ? pk.picks.slice(0,3).map(x => pickCard(x.a, x.m)).join('') : `<div class="card">${empty('🧠','Sin picks de valor por ahora','El modelo no fuerza recomendaciones: ninguna cuota disponible supera el umbral de valor esperado.')}</div>`}
  <div class="sec-t"><h2>Partidos</h2><span class="xs mut">${evs.length} en cartelera</span></div>
  <div class="pills">
    <button class="pill ${sp==='all'?'on':''}" data-go="#/home">Todos</button>
    <button class="pill ${sp==='fav'?'on':''}" data-go="#/home?sp=fav">★ Guardados</button>
    ${sports.map(s => `<button class="pill ${sp===s?'on':''}" data-go="#/home?sp=${s}">${SPORTS[s].ic} ${SPORTS[s].n}</button>`).join('')}
  </div>
  ${updLine(day.t, day.stale)}
  ${shown.length ? shown.map(e => matchRow(e)).join('') : empty('📅', sp === 'fav' ? 'No tienes partidos guardados' : 'No hay partidos programados', sp === 'fav' ? 'Pulsa ☆ en cualquier partido para guardarlo.' : 'La fuente no publica partidos para este filtro hoy ni mañana.')}
  <div class="sec-t"><h2>Avisos</h2></div>
  <div class="card">
    <div class="list-i"><span class="dot" style="background:${day.errors.length ? 'var(--red)' : 'var(--em)'}"></span><div class="grow sm">Feeds deportivos: ${day.errors.length ? 'incidencias en '+day.errors.length+' liga(s)' : 'operativos'} · ${ago(day.t)}</div><a class="chev" href="#/sources">›</a></div>
    <div class="list-i"><span class="dot" style="background:var(--gold)"></span><div class="grow sm">Modelo activo ${MODEL().v} · ${Object.keys(PLOG).length} predicciones registradas</div><a class="chev" href="#/audit">›</a></div>
    <div class="list-i"><span class="dot" style="background:var(--blue)"></span><div class="grow sm">Juego responsable: contenido informativo +18. Ningún pronóstico es seguro.</div><a class="chev" href="#/legal">›</a></div>
  </div>`;
}

/* ================= PRONÓSTICOS ================= */
async function vPicks(q){
  const d = q.d || '0', sp = q.sp || 'all', mf = q.m || 'all';
  setTop({title:'Pronósticos IA', sub:'Análisis estadístico en tiempo real', icon:'🤖'});
  const data = d === '7' ? await loadDays(0, 6) : await loadDay(+d);
  const evs = data.evs.filter(e => sp === 'all' || e.sp === sp);
  const pk = await buildPicks(evs);
  REG.legs = [];
  const mOk = m => mf === 'all' || (mf === '1x2' && ['1','X','2'].includes(m.mk)) || (mf === 'goals' && /^[OU]/.test(m.mk)) || (mf === 'dc' && ['1X','X2','12'].includes(m.mk)) || (mf === 'btts' && /^BTTS/.test(m.mk));
  const picks = [];
  pk.analyses.forEach(a => a.picks.filter(mOk).slice(0,1).forEach(m => picks.push({a, m})));
  picks.sort((x,y) => y.m.ev - x.m.ev);
  const au = auditStats();
  const evAvg = picks.length ? picks.reduce((s,x) => s + x.m.ev, 0)/picks.length : null;
  const cAvg = picks.length ? picks.reduce((s,x) => s + x.a.conf, 0)/picks.length : null;
  const qs = (o) => '#/picks?' + new URLSearchParams(Object.assign({d, sp, m: mf}, o)).toString();
  const sports = [...new Set(data.evs.map(e => e.sp))];
  const others = pk.analyses.filter(a => !a.picks.length && a.mod).slice(0, 15);
  pk.analyses.forEach(a => REG.an[a.ev.lg+':'+a.ev.id] = a);
  ccKick(pk.analyses.map(a => a.ev).filter(e => e.sp === 'soccer').slice(0, 30));
  const fam = q.f || 'all';
  const safeAll = pk.analyses.flatMap(a => safest(a, 6).map(m => ({a, m}))).filter(x => fam === 'all' ? true : x.m.fam === fam);
  const seenM = new Set(); const safeList = safeAll.sort((x, y) => y.m.p - x.m.p).filter(x => { const k = x.a.ev.lg+x.a.ev.id; if(fam === 'all' && seenM.has(k)) return false; seenM.add(k); return true; }).slice(0, 25);
  const hs = historyStats();
  return `
  <div class="banner" style="background-image:url(img/ai_brain.jpg);height:130px"><div class="in"><div class="b" style="font-size:18px">Motor ${MODEL().v}</div><div class="xs">Poisson / pitagórico + mercado sin margen · auditado</div></div></div>
  <div class="seg"><button class="${d==='0'?'on':''}" data-go="${qs({d:'0'})}">Hoy</button><button class="${d==='1'?'on':''}" data-go="${qs({d:'1'})}">Mañana</button><button class="${d==='7'?'on':''}" data-go="${qs({d:'7'})}">7 Días</button></div>
  <div class="card"><div class="kpis">
    <div class="kpi"><div class="v em-t">${au.n >= 10 ? pct(au.hit) : '—'}</div><div class="l">Acierto auditado${au.n < 10 ? ` (n=${au.n})` : ''}</div></div>
    <div class="kpi"><div class="v gold-t">${evAvg != null ? (evAvg>0?'+':'')+pct(evAvg,1) : '—'}</div><div class="l">Valor esperado medio</div></div>
    <div class="kpi"><div class="v">${cAvg != null ? cAvg.toFixed(1)+'/10' : '—'}</div><div class="l">Confianza media</div></div>
  </div></div>
  <div class="pills"><button class="pill ${sp==='all'?'on':''}" data-go="${qs({sp:'all'})}">Todos</button>${sports.map(s => `<button class="pill ${sp===s?'on':''}" data-go="${qs({sp:s})}">${SPORTS[s].ic} ${SPORTS[s].n}</button>`).join('')}</div>
  <div class="pills">${[['all','Todos los mercados'],['1x2','1X2'],['dc','Doble oportunidad'],['goals','Más/Menos'],['btts','Ambos marcan']].map(([k,l]) => `<button class="pill ${mf===k?'on':''}" data-go="${qs({m:k})}">${l}</button>`).join('')}</div>
  ${errBox(data.errors)}
  <div class="search-fake" data-go="#/leagues">🔎 <span>Buscar liga, país o equipo…</span></div>
  ${historyCard(hs)}
  ${S.safeOn ? `<div class="sec-t"><h2>👑 Lo más probable</h2><span class="xs mut">${safeList.length} opciones</span></div>
  <div class="pills">${[['all','Todas']].concat(Object.entries(FAMS)).map(([k,l]) => `<button class="pill ${fam===k?'on':''}" data-go="${qs({f:k})}">${l}</button>`).join('')}</div>
  <div class="card gold">${safeList.length ? safeList.map(({a, m}) => `<div class="list-i" data-go="#/match/${a.ev.lg}/${a.ev.id}"><div class="grow"><div class="sm b ell">${esc(a.ev.home.name)} vs ${esc(a.ev.away.name)}</div>
      <div class="xs mut ell">${lgName(a.ev.lg)} · ${fmtWhen(a.ev.date)}</div><div class="sm" style="margin-top:3px"><span class="badge gray">${FAMS[m.fam]}</span> ${esc(m.label)}</div></div>
      <div style="text-align:right"><b class="${m.p >= .75 ? 'em-t' : 'gold-t'}" style="font-size:16px">${pct(m.p)}</b><div class="xs mut">${m.odds ? 'cuota '+f2(m.odds) : 'justa '+f2(1/m.p)}</div></div></div>`).join('')
    : empty('👑', 'Sin opciones para este filtro', fam === 'corners' || fam === 'cards' ? 'Las estadísticas de córners y tarjetas se están descargando o no existen para estas ligas. Vuelve en unos segundos.' : 'No hay mercados con probabilidad estimada entre 55% y 90% para estos partidos.')}
    <div class="xs mut" style="margin-top:8px">Probabilidad estimada por el modelo combinada con el mercado cuando hay cuota. “Justa” = 1/probabilidad. Más probable no significa seguro.</div></div>` : ''}
  <div class="sec-t"><h2>Mejores picks</h2><span class="xs mut">${picks.length} de ${pk.analyses.length} analizados</span></div>
  ${updLine(data.t, data.stale)}
  ${picks.length ? picks.slice(0, 20).map(x => pickCard(x.a, x.m)).join('') : `<div class="card">${empty('🧠','No hay recomendaciones que superen los filtros', `Se han analizado ${pk.analyses.length} partidos. Ninguna cuota disponible ofrece un valor esperado ≥ ${pct(S.evMin,0)} con incertidumbre aceptable. El sistema no fuerza picks diarios.`)}</div>`}
  ${others.length ? `<div class="sec-t"><h2>Probabilidades del modelo</h2><span class="xs mut">sin recomendación</span></div>
  <div class="card">${others.map(a => { const m1 = a.markets.find(m=>m.mk==='1'), mx = a.markets.find(m=>m.mk==='X'), m2 = a.markets.find(m=>m.mk==='2');
    return `<div class="list-i" data-go="#/match/${a.ev.lg}/${a.ev.id}"><div class="grow"><div class="sm b ell">${esc(a.ev.home.name)} vs ${esc(a.ev.away.name)}</div><div class="xs mut">${lgName(a.ev.lg)} · ${fmtWhen(a.ev.date)}</div></div>
    <div class="xs" style="text-align:right">1 <b>${pct(m1&&m1.p)}</b>${mx ? ` · X <b>${pct(mx.p)}</b>` : ''} · 2 <b>${pct(m2&&m2.p)}</b></div><span class="chev">›</span></div>`; }).join('')}</div>` : ''}
  <div class="foot-note">Probabilidades estimadas, no garantías. Una cuota alta no implica valor. Contenido informativo para mayores de 18 años.</div>`;
}

function historyCard(hs){
  const last = Object.values(PLOG).filter(r => r.settled).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);
  return `<div class="card" data-go="#/history"><div class="row sb"><b>📒 Acierto y pérdida</b><span class="chev">›</span></div>
    <div class="kpis" style="margin-top:8px">
      <div class="kpi"><div class="v em-t">${hs.saf ? pct(hs.safW/hs.saf) : '—'}</div><div class="l">Acierto “más probables” (${hs.safW}/${hs.saf})</div></div>
      <div class="kpi"><div class="v gold-t">${hs.val ? pct(hs.valW/hs.val) : '—'}</div><div class="l">Acierto picks de valor (${hs.valW}/${hs.val})</div></div>
      <div class="kpi"><div class="v ${hs.units > 0 ? 'em-t' : hs.units < 0 ? 'red-t' : ''}">${hs.val ? (hs.units > 0 ? '+' : '')+hs.units.toFixed(2)+' u' : '—'}</div><div class="l">Beneficio / pérdida (1 u por pick)</div></div></div>
    ${last.length ? last.map(r => `<div class="list-i"><div class="grow"><div class="sm b ell">${esc(r.n)} <span class="mut">${r.score.join('-')}</span></div><div class="xs mut ell">${(r.safe||[]).slice(0,2).map(p => (p.res === true ? '✓ ' : p.res === false ? '✗ ' : '⏳ ') + p.label).join(' · ')}</div></div></div>`).join('')
      : '<div class="xs mut" style="margin-top:8px">Todavía no hay partidos terminados con pronóstico registrado. Cada pronóstico se guarda antes del inicio y se corrige solo al terminar.</div>'}</div>`;
}
async function vHistory(q){
  setTop({title:'Acierto y pérdida', sub:'Pronóstico dado y cómo terminó', back:true});
  const f = q.f || 'all', lim = +(q.n || 40);
  const hs = historyStats();
  const res = r => { const all = [].concat(r.picks, r.safe || []).filter(p => p.res === true || p.res === false); return all; };
  let rows = Object.values(PLOG).filter(r => new Date(r.date).getTime() < Date.now() + 3*86400e3);
  if(f === 'win') rows = rows.filter(r => r.settled && res(r).some(p => p.res === true));
  if(f === 'loss') rows = rows.filter(r => r.settled && res(r).some(p => p.res === false));
  if(f === 'pend') rows = rows.filter(r => !r.settled);
  if(f === 'all') rows = rows.filter(r => r.settled || new Date(r.date).getTime() < Date.now());
  rows.sort((a, b) => new Date(b.date) - new Date(a.date));
  const seg = [['all','Terminados'],['win','Con aciertos'],['loss','Con fallos'],['pend','Pendientes']];
  const famRows = Object.entries(hs.byFam).map(([k, v]) => `<tr><td class="l">${FAMS[k] || k}</td><td>${v.n}</td><td>${pct(v.w/v.n)}</td><td>${pct(v.p/v.n)}</td></tr>`).join('');
  return `<div class="info">Cada pronóstico se guarda antes de empezar el partido y no se modifica después. Al terminar se corrige automáticamente con el resultado oficial (ESPN). Los córners y tarjetas se corrigen con las estadísticas finales del partido.</div>
  ${historyCard(hs).replace('data-go="#/history"', '')}
  ${famRows ? `<div class="card"><b>Por tipo de pronóstico</b><table class="tbl" style="margin-top:8px"><tr><th class="l">Tipo</th><th>n</th><th>Acierto real</th><th>Prob. media</th></tr>${famRows}</table>
    <div class="xs mut" style="margin-top:6px">Si el acierto real se parece a la probabilidad media, el modelo está bien calibrado.</div></div>` : ''}
  <div class="pills">${seg.map(([k, l]) => `<button class="pill ${f===k?'on':''}" data-go="#/history?f=${k}">${l}</button>`).join('')}</div>
  ${rows.length ? rows.slice(0, lim).map(r => { const L = LG[r.lg];
    const line = (p, tag) => `<div class="list-i" style="padding:7px 0">${resIc(r.settled ? p.res : undefined)}<div class="grow"><div class="sm">${esc(p.label)}</div><div class="xs mut">${tag} · prob. ${pct(p.p)}${p.odds ? ' · cuota '+f2(p.odds) : ''}</div></div>
      <span class="xs b ${p.res === true ? 'em-t' : p.res === false ? 'red-t' : 'mut'}">${!r.settled ? 'Pendiente' : p.res === true ? (p.odds ? '+'+(p.odds-1).toFixed(2)+' u' : 'Acertado') : p.res === false ? (p.odds ? '-1 u' : 'Fallado') : (/^[CK]/.test(p.mk) && p.fam !== 'res' ? 'Esperando estadísticas' : 'Nulo')}</span></div>`;
    return `<div class="card" data-go="#/match/${r.lg}/${r.id}"><div class="row sb"><div class="grow"><div class="b sm ell">${esc(r.n)}</div><div class="xs mut">${L ? L.f+' '+esc(L.n) : ''} · ${fmtWhen(r.date)}</div></div>
      <span class="badge ${r.settled ? 'gray' : 'gold'}">${r.settled ? 'Final '+r.score.join('-') + (r.cc && r.cc.ch != null ? ' · '+(r.cc.ch + r.cc.ca)+' córners' : '') + (r.cc && r.cc.k != null ? ' · '+r.cc.k+' tarjetas' : '') : 'Pendiente'}</span></div>
      ${r.picks.map(p => line(p, 'Pick de valor')).join('')}${(r.safe || []).map(p => line(p, '👑 '+(FAMS[p.fam] || ''))).join('')}
      ${!r.picks.length && !(r.safe || []).length ? '<div class="xs mut" style="margin-top:6px">Sin pronóstico publicado para este partido (no había valor ni opciones con probabilidad suficiente).</div>' : ''}</div>`; }).join('')
    + (rows.length > lim ? `<button class="btn ghost block" data-go="#/history?f=${f}&n=${lim + 40}">Ver más (${rows.length - lim})</button>` : '')
    : `<div class="card">${empty('📒', f === 'pend' ? 'No hay pronósticos pendientes' : 'Todavía no hay resultados', 'Abre Pronósticos o Inicio: la app registra automáticamente el pronóstico de cada partido antes de que empiece.')}</div>`}`;
}

/* ================= LIGAS Y BUSCADOR ================= */
const COUNTRY = {esp:'España', eng:'Inglaterra', ita:'Italia', ger:'Alemania', fra:'Francia', por:'Portugal', ned:'Países Bajos|Holanda', bel:'Bélgica', tur:'Turquía', sco:'Escocia', gre:'Grecia', aut:'Austria', sui:'Suiza', den:'Dinamarca', nor:'Noruega', swe:'Suecia', cze:'Chequia|República Checa', rus:'Rusia', rou:'Rumanía', cyp:'Chipre', isr:'Israel', irl:'Irlanda', wal:'Gales', fin:'Finlandia', usa:'Estados Unidos|EEUU', mex:'México', arg:'Argentina', bra:'Brasil', col:'Colombia', chi:'Chile', uru:'Uruguay', ecu:'Ecuador', per:'Perú', par:'Paraguay', ksa:'Arabia Saudí', jpn:'Japón', chn:'China', aus:'Australia', ind:'India', rsa:'Sudáfrica', uefa:'Europa|UEFA', fifa:'Mundial|FIFA selecciones', conmebol:'Sudamérica|Conmebol', concacaf:'Concacaf|Norteamérica', caf:'África', nba:'Estados Unidos|Baloncesto', nhl:'Estados Unidos|Hockey', nfl:'Estados Unidos|Fútbol americano', atp:'Tenis|ATP', wta:'Tenis|WTA femenino'};
const nrm = x => String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
async function vLeagues(q){
  setTop({title:'Ligas', sub:LEAGUES.length+' competiciones · buscador', icon:'🔎'});
  const data = await loadDays(0, 1);
  const cnt = {}; data.evs.filter(e => e.state !== 'post').forEach(e => cnt[e.lg] = (cnt[e.lg] || 0) + 1);
  const live = {}; data.evs.filter(e => e.state === 'in').forEach(e => live[e.lg] = (live[e.lg] || 0) + 1);
  const qv = window.LGQ || '';
  const lgItem = l => `<div class="list-i lgi" data-s="${esc(nrm(l.n+' '+(COUNTRY[l.k.split('.')[0]]||'').replace(/\|/g,' ')+' '+REGIONS[l.r]+' '+l.k))}" data-go="#/league/${l.k}"><span class="ic">${l.f}</span><div class="grow"><div class="sm b">${esc(l.n)}</div><div class="xs mut">${esc((COUNTRY[l.k.split('.')[0]]||'').split('|')[0])}${!S.leagues.includes(l.k) ? ' · desactivada' : ''}</div></div>
    ${live[l.k] ? `<span class="badge red">${live[l.k]} en vivo</span>` : ''}${cnt[l.k] ? `<span class="badge">${cnt[l.k]} partidos</span>` : '<span class="xs mut">sin partidos hoy/mañana</span>'}<span class="chev">›</span></div>`;
  const teams = data.evs.filter(e => e.state !== 'post' || sameDay(new Date(e.date), new Date()));
  return `<input id="lgsearch" type="search" autocomplete="off" placeholder="Buscar liga, país o equipo…" value="${esc(qv)}" style="margin-bottom:12px">
  ${errBox(data.errors)}
  <div id="teamres" style="display:none"><div class="sec-t"><h2>Partidos encontrados</h2></div>${teams.map(e => `<div class="tmi" data-s="${esc(nrm(e.home.name+' '+e.away.name+' '+(e.home.full||'')+' '+(e.away.full||'')))}">${matchRow(e)}</div>`).join('')}<div id="teamnone" class="xs mut" style="display:none;margin-bottom:10px">Ningún partido hoy ni mañana para ese equipo.</div></div>
  <div class="sec-t lg-h"><h2>Con partidos hoy y mañana</h2></div>
  <div class="card lgc">${LEAGUES.filter(l => cnt[l.k]).sort((a, b) => (live[b.k]||0) - (live[a.k]||0) || cnt[b.k] - cnt[a.k]).map(lgItem).join('') || '<div class="sm mut">Sin partidos.</div>'}</div>
  ${Object.entries(REGIONS).map(([r, rn]) => `<div class="sec-t lg-h"><h2>${rn}</h2></div><div class="card lgc">${LEAGUES.filter(l => l.r === r).map(lgItem).join('')}</div>`).join('')}`;
}
function applyLgFilter(){
  const inp = document.getElementById('lgsearch'); if(!inp) return;
  const v = nrm(inp.value.trim()); window.LGQ = inp.value;
  const words = v.split(/\s+/).filter(Boolean);
  const hit = el => { const t = ' '+el.dataset.s.replace(/[^a-z0-9]+/g,' '); return words.every(w => t.includes(' '+w)); };
  let nLg = 0;
  document.querySelectorAll('.lgi').forEach(el => { const ok = !words.length || hit(el); el.style.display = ok ? '' : 'none'; if(ok) nLg++; });
  // ocultar duplicados en el bloque "con partidos" mientras se busca y las cabeceras vacías
  document.querySelectorAll('.lgc').forEach(c => { const any = [...c.querySelectorAll('.lgi')].some(x => x.style.display !== 'none'); c.style.display = any ? '' : 'none'; if(c.previousElementSibling) c.previousElementSibling.style.display = any ? '' : 'none'; });
  const tr = document.getElementById('teamres'); let nT = 0;
  document.querySelectorAll('.tmi').forEach(el => { const ok = words.length && v.length >= 3 && hit(el); el.style.display = ok ? '' : 'none'; if(ok) nT++; });
  if(tr){ tr.style.display = v.length >= 3 ? '' : 'none'; document.getElementById('teamnone').style.display = nT ? 'none' : ''; }
}
async function vLeague(parts, q){
  const k = parts[1], L = LG[k]; if(!L) return empty('⚠', 'Liga desconocida');
  const t = q.t || 'next';
  setTop({title: L.f+' '+L.n, sub: REGIONS[L.r], back:true});
  const offs = t === 'next' ? [0,1,2,3,4,5,6] : [-1,-2,-3,-4,-5,-6,-7];
  const res = await pool(offs.map(o => ymd(addDays(new Date(), o))), 4, d => loadScoreboard(k, d, t === 'next' ? 60 : 900));
  const seen = new Set(); let evs = res.flatMap(r => (r && r.evs) || []).filter(e => { if(seen.has(e.id)) return false; seen.add(e.id); return true; });
  const errs = res.some(r => r && r.error);
  evs = t === 'next' ? evs.filter(e => e.state !== 'post').sort((a, b) => new Date(a.date) - new Date(b.date)) : evs.filter(e => e.state === 'post').sort((a, b) => new Date(b.date) - new Date(a.date));
  if(t === 'next'){ const pk = await buildPicks(evs); pk.analyses.forEach(a => REG.an[a.ev.lg+':'+a.ev.id] = a); ccKick(evs.slice(0, 20)); }
  const days = {}; evs.forEach(e => { const d = new Date(e.date); const key = d.toDateString(); (days[key] = days[key] || {d, evs: []}).evs.push(e); });
  const fmtDay = d => sameDay(d, new Date()) ? 'Hoy' : sameDay(d, addDays(new Date(), 1)) ? 'Mañana' : sameDay(d, addDays(new Date(), -1)) ? 'Ayer' : d.toLocaleDateString('es-ES', {weekday:'long', day:'numeric', month:'long'});
  return `<div class="seg"><button class="${t==='next'?'on':''}" data-go="#/league/${k}">Próximos 7 días</button><button class="${t==='res'?'on':''}" data-go="#/league/${k}?t=res">Resultados</button>${L.s !== 'tennis' ? `<button data-go="#/stats?lg=${k}">Clasificación</button>` : ''}</div>
  ${errs ? '<div class="err">Parte de los datos no se pudo actualizar; se muestran los disponibles.</div>' : ''}
  ${!S.leagues.includes(k) ? '<div class="warn">Esta liga está desactivada en Configuración: no aparece en Inicio ni en Pronósticos, pero puedes consultarla aquí.</div>' : ''}
  ${evs.length ? Object.values(days).map(g => `<div class="sec-t"><h2 style="text-transform:capitalize">${fmtDay(g.d)}</h2><span class="xs mut">${g.evs.length}</span></div>${g.evs.map(e => matchRow(e)).join('')}`).join('')
    : `<div class="card">${empty('📅', t === 'next' ? 'Sin partidos en los próximos 7 días' : 'Sin resultados en los últimos 7 días', 'La fuente no publica partidos de esta competición en estas fechas.')}</div>`}`;
}

/* ================= PARTIDO ================= */
async function vMatch(parts, q){
  const [ , lg, id] = parts; const tab = q.t || 'ai';
  const L = LG[lg]; if(!L) return empty('⚠','Liga desconocida');
  let sum = null, sumErr = null;
  const cachedEv = REG.evs[lg+':'+id];
  try{ sum = await loadSummary(lg, id, !cachedEv || cachedEv.state !== 'post'); }catch(e){ sumErr = e.message; }
  let ev = cachedEv;
  if(sum && sum.header && sum.header.competitions){ const c = sum.header.competitions[0]; const e2 = normComp(c, {id, name:'', date:c.date}, L);
    e2.odds = parseOdds(sum.pickcenter && sum.pickcenter.length ? sum.pickcenter : (cachedEv ? [] : []));
    if(!e2.odds.length && cachedEv) e2.odds = cachedEv.odds;
    ev = Object.assign({}, cachedEv || {}, e2); ev.odds.length && recordOdds(ev); REG.evs[lg+':'+id] = ev; }
  if(!ev){ setTop({title:'Partido', back:true}); return `<div class="err">No se pudo cargar el partido${sumErr ? ': '+esc(sumErr) : ''}. Comprueba la conexión.</div>`; }
  const k = lg+':'+id;
  setTop({title: esc(ev.home.name)+' vs '+esc(ev.away.name), sub: lgName(lg), back:true,
    right:`<button class="act" data-a="alert" data-k="${k}" title="Alertas">${ALERTS[k] ? '🔔' : '🔕'}</button><button class="act" data-a="fav" data-k="${k}" style="color:${FAVS[k]?'var(--gold)':'var(--mut)'}">${FAVS[k] ? '★' : '☆'}</button>`});
  const st = await loadStandings(lg);
  if(ev.sp === 'soccer') await Promise.race([prefetchCC([ev], 1), new Promise(r => setTimeout(r, 4000))]).catch(()=>{});
  const a = analyze(ev, st);
  REG.an[k] = a; REG.legs = [];
  const sc = ev.state !== 'pre';
  const head = `<div class="card ${ev.state==='in'?'red':''}" style="text-align:center">
    <div class="row sb xs mut"><span>${esc(ev.venue || '')}</span>${statusBadge(ev)}</div>
    <div class="row" style="justify-content:space-around;margin-top:10px">
      <div class="col" style="align-items:center;width:34%">${logo(ev.home.logo,'lg')}<b class="sm">${esc(ev.home.name)}</b><span class="xs mut">${esc(ev.home.rec||'')}</span></div>
      <div class="score">${sc ? esc(ev.home.score)+' - '+esc(ev.away.score) : '<span style="font-size:22px">VS</span>'}</div>
      <div class="col" style="align-items:center;width:34%">${logo(ev.away.logo,'lg')}<b class="sm">${esc(ev.away.name)}</b><span class="xs mut">${esc(ev.away.rec||'')}</span></div>
    </div>${ev.state==='in' ? `<div class="xs mut" style="margin-top:6px">Actualizado ${hms(new Date())}</div>` : `<div class="xs mut" style="margin-top:6px">${fmtWhen(ev.date)}</div>`}</div>`;
  const tabs = [['ai','Análisis IA'],['stats','Estadísticas'],['line','Alineaciones'],['odds','Cuotas'],['news','Noticias']];
  const seg = `<div class="pills">${tabs.map(([t,l]) => `<button class="pill ${tab===t?'on':''}" data-go="#/match/${lg}/${id}?t=${t}">${l}</button>`).join('')}</div>`;
  let body = '';
  if(tab === 'ai') body = matchAI(a, sum);
  if(tab === 'stats') body = matchStats(ev, sum, st);
  if(tab === 'line') body = matchLineups(ev, sum);
  if(tab === 'odds') body = matchOdds(ev, a, sum);
  if(tab === 'news') body = await matchNews(ev, sum);
  if(tab === 'ai' && ev.lg === 'ger.1' && ev.state !== 'pre'){ try{ const c = await olgCheck(ev);
    if(c) body = `<div class="card"><b>Verificación cruzada · OpenLigaDB</b><div class="chk">${!c.found ? '<i style="background:var(--gold)">!</i><span class="sm">Partido no localizado en la segunda fuente</span>' : c.match ? `<i>✓</i><span class="sm">Marcador coincidente con ESPN (${c.h}-${c.a})${c.finished ? ' · final' : ' · en curso'}</span>` : `<i style="background:var(--red);color:#fff">×</i><span class="sm">Discrepancia: OpenLigaDB ${c.h}-${c.a} frente a ESPN ${esc(ev.home.score)}-${esc(ev.away.score)}. Puede ser un retraso de actualización.</span>`}</div></div>` + body; }catch(e){} }
  if(tab === 'stats' && TSDB_SP[ev.sp]){ try{ const [H, A] = await Promise.all([tsdbTeam(ev.home, ev.sp), tsdbTeam(ev.away, ev.sp)]);
    const card = (t, T) => `<div class="card"><div class="row">${logo(t.logo || (T && T.badge),'sm')}<b class="grow">${esc(t.name)}</b><span class="badge gray">TheSportsDB</span></div>${T ? `
      <table class="tbl" style="margin-top:8px"><tr><th>Fundación</th><th>Estadio</th>${T.cap && +T.cap ? '<th>Aforo</th>' : ''}</tr><tr><td>${esc(T.formed || '—')}</td><td class="xs">${esc(T.stadium || '—')}</td>${T.cap && +T.cap ? `<td>${(+T.cap).toLocaleString('es-ES')}</td>` : ''}</tr></table>
      ${T.desc ? `<div class="xs mut" style="margin-top:8px">${esc(T.desc.slice(0, 420))}${T.desc.length > 420 ? '…' : ''}</div>` : ''}` : '<div class="xs mut" style="margin-top:6px">Dato no disponible en TheSportsDB para este equipo.</div>'}</div>`;
    body += `<div class="sec-t"><h2>Ficha de los equipos</h2></div>` + card(ev.home, H) + card(ev.away, A); }catch(e){} }
  return head + seg + body;
}
function verification(a, sum){
  const ev = a.ev, items = [];
  const ros = sum && sum.rosters || [];
  const hasLine = ros.some(r => (r.roster||[]).some(p => p.starter));
  const hrs = (new Date(ev.date) - Date.now())/3600e3;
  items.push([hasLine ? 'ok' : (hrs < 1.5 ? 'bad' : 'wait'), hasLine ? 'Alineaciones publicadas por la fuente' : 'Alineación no confirmada' + (hrs < 1.5 ? ' (confianza reducida)' : ' (se publica ~1 h antes)')]);
  const arts = sum && sum.news && sum.news.articles || [];
  const fresh = arts.filter(x => Date.now() - new Date(x.published) < 72*3600e3);
  items.push([fresh.length ? 'ok' : 'wait', `${fresh.length} noticia(s) recientes revisadas (≤72 h)`]);
  items.push([a.odds && Object.keys(a.odds).length ? 'ok' : 'bad', Object.keys(a.odds||{}).length ? `Cuotas disponibles (${[...new Set(Object.values(a.odds).map(o=>o.prov))].join(', ')})` : 'Cuotas no disponibles']);
  items.push([a.mod ? 'ok' : 'bad', a.mod ? `Datos de clasificación: ${a.mod.gpMin}+ partidos por equipo` : 'Datos estadísticos insuficientes']);
  const lf = sum && sum.lastFiveGames;
  if(lf && lf.length) items.push(['ok', 'Forma reciente: ' + lf.map(t => esc((t.team && t.team.abbreviation) || '') + ' ' + (t.events||[]).map(e => e.gameResult || '').join('')).join(' · ')]);
  const ic = {ok:'<i>✓</i>', wait:'<i style="background:var(--gold)">!</i>', bad:'<i style="background:var(--red);color:#fff">×</i>'};
  return {html: items.map(([s,t]) => `<div class="chk">${ic[s]}<span class="sm">${t}</span></div>`).join(''), penal: !hasLine && hrs < 1.5};
}
function matchAI(a, sum){
  const ev = a.ev;
  const ver = verification(a, sum);
  if(ev.sp === 'tennis' && !a.markets.length) return `<div class="card">${empty('🎾','Dato no disponible','La fuente pública no ofrece estadísticas ni cuotas suficientes para este partido de tenis. No se genera pronóstico.')}</div><div class="card"><b>Verificación previa</b>${ver.html}</div>`;
  const three = ev.sp === 'soccer';
  const bars = ['1', three ? 'X' : null, '2'].filter(Boolean).map(mk => a.markets.find(m => m.mk === mk)).filter(Boolean);
  const colors = {'1':'var(--blue)','X':'var(--mut)','2':'var(--red)'};
  const mkRows = a.markets.map(m => { const k = REG.legs.push(legFrom(a, m)) - 1; const inSlip = SLIP.some(l => l.lg===ev.lg && l.id===ev.id && l.mk===m.mk);
    return `<div class="mk"><div><div class="b">${esc(m.label)}</div><div class="xs mut">Modelo ${pct(m.pm)} · Mercado ${pct(m.pf)}${m.ev!=null ? ` · EV <span class="${m.ev>0?'em-t':'red-t'}">${m.ev>0?'+':''}${pct(m.ev,1)}</span>` : ''}</div></div>
      <span class="prob">${pct(m.p)}</span><span class="odd ${m.ev>=S.evMin?'v':''}" style="min-width:48px">${m.odds ? f2(m.odds) : '<span class="xs mut">n/d</span>'}</span>
      ${ev.state === 'post' ? '<span></span>' : `<button class="addb ${inSlip?'on':''} ${m.odds?'':'na'}" data-a="addleg" data-k="${k}" title="${m.odds?'Añadir a combinada':'Sin cuota disponible'}">${inSlip?'✓':'+'}</button>`}</div>`; }).join('\u0001');
  const best = a.picks[0];
  const byFam = {}; a.markets.forEach((m, i) => { const f = mkFam(m.mk); (byFam[f] = byFam[f] || []).push(i); });
  const rowsArr = mkRows.split('\u0001');
  const famBlocks = Object.keys(FAMS).filter(f => byFam[f]).map(f => `<details ${f === 'res' || f === 'goals' ? 'open' : ''} class="famd"><summary><b>${FAMS[f]}</b><span class="xs mut"> · ${byFam[f].length} mercados</span></summary>${byFam[f].map(i => rowsArr[i]).join('')}</details>`).join('');
  const top = safest(a, 6);
  const plog = PLOG[ev.lg+':'+ev.id];
  const resCard = plog && ev.state !== 'pre' ? `<div class="card ${plog.settled ? '' : 'gold'}"><b>📒 Pronóstico dado y resultado</b><div class="xs mut" style="margin:4px 0 6px">Registrado antes del inicio (${MODEL().v}). ${plog.settled ? 'Final '+plog.score.join('-') : 'Se corrige automáticamente al terminar.'}</div>
    ${[].concat(plog.picks.map(p => Object.assign({tag:'Pick de valor'}, p)), (plog.safe || []).map(p => Object.assign({tag:'👑 '+(FAMS[p.fam]||'')}, p))).map(p => `<div class="list-i" style="padding:7px 0">${resIc(plog.settled ? p.res : undefined)}<div class="grow"><div class="sm">${esc(p.label)}</div><div class="xs mut">${p.tag} · prob. ${pct(p.p)}</div></div></div>`).join('') || '<div class="sm mut">Sin pronóstico publicado para este partido.</div>'}</div>` : '';
  return `${resCard}
  ${top.length ? `<div class="card gold"><div class="row sb"><b>👑 Opciones más probables</b><span class="badge gold">Premium</span></div>
    ${top.map(m => `<div class="list-i" style="padding:8px 0"><span class="badge gray" style="min-width:86px;text-align:center">${FAMS[m.fam]}</span><div class="grow sm">${esc(m.label)}</div><b class="${m.p >= .75 ? 'em-t' : 'gold-t'}">${pct(m.p)}</b><span class="xs mut" style="min-width:58px;text-align:right">${m.odds ? 'cuota '+f2(m.odds) : 'justa '+f2(1/m.p)}</span></div>`).join('')}
    <div class="xs mut" style="margin-top:6px">La opción de mayor probabilidad en cada tipo (entre 55% y 90%). ${a.cc ? '' : ev.sp === 'soccer' ? 'Córners y tarjetas: cargando estadísticas de temporada o no disponibles para esta liga. ' : ''}Más probable no significa seguro.</div></div>` : ''}
  
  ${ver.penal ? '<div class="warn">Alineación no confirmada a menos de 90 minutos del inicio: la confianza se reduce y no se publica recomendación hasta confirmarla.</div>' : ''}
  ${ev.state !== 'pre' ? '<div class="info">El partido ya ha comenzado o finalizado: las probabilidades mostradas son las previas al partido y no se publican nuevas recomendaciones.</div>' : ''}
  <div class="card gold">
    <div class="row sb"><b>Pronóstico ${MODEL().v}</b><span class="badge gold">Confianza ${a.conf.toFixed(1)}/10</span></div>
    ${best && !ver.penal ? `<div style="margin:10px 0"><div class="xs mut">Selección con mayor valor estimado</div><div class="b" style="font-size:17px">${esc(best.label)}</div>
      <div class="sm">Prob. ${pct(best.p)} ±${pct(a.unc,0)} · Cuota ${f2(best.odds)} (${esc(best.prov)}) · Implícita ${pct(best.implied)} · EV <span class="em-t b">+${pct(best.ev,1)}</span></div></div>
      <button class="btn sm gold" data-a="savepick" data-k="${REG.legs.push(legFrom(a,best))-1}">Guardar en Mis apuestas</button>`
      : `<div class="sm mut" style="margin:10px 0">Sin recomendación: ninguna selección supera el umbral de valor (${pct(S.evMin,0)}) con incertidumbre aceptable. Se muestran las probabilidades informativas.</div>`}
  </div>
  <div class="card"><b>Probabilidades 1${three?'X':''}2</b>
    <div class="bar" style="height:14px;margin:12px 0 8px">${bars.map(m => `<i style="width:${m.p*100}%;background:${colors[m.mk]}"></i>`).join('')}</div>
    <div class="row sb sm">${bars.map(m => `<span><b style="color:${colors[m.mk]}">${pct(m.p)}</b> ${m.mk==='1'?esc(ev.home.name):m.mk==='2'?esc(ev.away.name):'Empate'}</span>`).join('')}</div>
    ${a.margin != null ? `<div class="xs mut" style="margin-top:8px">Margen estimado de la casa: ${pct(a.margin,1)} (retirado para calcular la probabilidad justa).</div>` : ''}
  </div>
  <div class="card"><b>Mercados</b><div class="xs mut" style="margin-bottom:6px">Prob. final · cuota disponible · añadir a combinada. Mixto, córners y tarjetas sin cuota en la fuente: solo probabilidad.</div>${famBlocks || '<div class="sm mut">Dato no disponible.</div>'}</div>
  <div class="card"><b>Razones y datos utilizados</b>${a.reasons.map(r => `<div class="chk"><i style="background:var(--blue);color:#fff">i</i><span class="sm">${esc(r)}</span></div>`).join('')}
    <div class="xs mut" style="margin-top:8px">Fuentes: ESPN (resultados, clasificaciones, alineaciones, noticias) · cuotas de ${esc([...new Set((ev.odds||[]).map(o=>o.prov))].join(', ') || 'no disponibles')} vía ESPN. Consulta ${hms(new Date())}.</div></div>
  <div class="card"><b>Verificación previa</b>${ver.html}</div>
  <div class="foot-note">El modelo puede fallar. Las probabilidades son estimaciones y no garantizan resultados.</div>`;
}
function matchStats(ev, sum, st){
  let h = '';
  const ke = (sum && sum.keyEvents) || [];
  const bt = sum && sum.boxscore && sum.boxscore.teams || [];
  if(bt.length === 2 && bt[0].statistics && bt[0].statistics.length){
    const g = (t, n) => { const s = (t.statistics||[]).find(x => x.name === n); return s ? s.displayValue : null; };
    const [A, B] = (bt[0].homeAway === 'home' || (bt[0].team && String(bt[0].team.id) === String(ev.home.id))) ? [bt[0], bt[1]] : [bt[1], bt[0]];
    const names = ev.sp === 'soccer' ? [['possessionPct','Posesión %'],['totalShots','Tiros'],['shotsOnTarget','Tiros a puerta'],['wonCorners','Córners'],['foulsCommitted','Faltas'],['yellowCards','Amarillas'],['redCards','Rojas'],['offsides','Fueras de juego'],['saves','Paradas'],['accuratePasses','Pases buenos']]
      : (A.statistics||[]).slice(0, 12).map(s => [s.name, s.label || s.displayName || s.name]);
    h += `<div class="card"><div class="row sb sm b"><span>${esc(ev.home.name)}</span><span>${esc(ev.away.name)}</span></div>${names.map(([n,l]) => { const x = g(A,n), y = g(B,n); return x != null ? statRow(l, x, y) : ''; }).join('')}
      ${ev.sp === 'soccer' ? `<div class="pitch"><div class="cc"></div></div>` : ''}<div class="xs mut" style="margin-top:8px">Fuente: ESPN · ${hms(new Date())}</div></div>`;
  } else h += `<div class="card">${empty('📊','Estadísticas del partido no disponibles', ev.state === 'pre' ? 'Se publican cuando comienza el partido.' : 'La fuente no ofrece estadísticas para este evento.')}</div>`;
  if(ke.length){ h += `<div class="card"><b>Eventos clave</b>${ke.slice().reverse().slice(0, 30).map(k => `<div class="list-i"><span class="badge gray">${esc(k.clock && k.clock.displayValue || '')}</span><div class="grow sm">${esc(k.text || (k.type && k.type.text) || '')}</div></div>`).join('')}</div>`; }
  if(st && st.map){ const H = st.map[String(ev.home.id)], A = st.map[String(ev.away.id)];
    if(H && A) h += `<div class="card"><b>Comparativa de temporada</b>${statRow('Posición', H.rank||'—', A.rank||'—')}${statRow('Partidos', H.gp, A.gp)}${statRow('Victorias', H.w, A.w)}${statRow(ev.sp==='soccer'?'Goles a favor':'Puntos a favor', H.gf, A.gf)}${statRow(ev.sp==='soccer'?'Goles en contra':'Puntos en contra', H.ga, A.ga)}</div>`; }
  return h;
}
function matchLineups(ev, sum){
  const ros = sum && sum.rosters || [];
  if(!ros.length || !ros.some(r => (r.roster||[]).length)) return `<div class="card">${empty('👥','Alineación no confirmada','La fuente aún no ha publicado las alineaciones de este partido.')}</div>`;
  return ros.map(r => { const pl = r.roster || []; const st = pl.filter(p => p.starter), sb = pl.filter(p => !p.starter);
    const row = p => `<div class="list-i" style="padding:8px 2px"><span class="rank-n" style="width:26px;height:26px;font-size:12px">${esc(p.jersey||'')}</span><div class="grow sm">${esc(p.athlete && p.athlete.displayName || '')}</div><span class="xs mut">${esc(p.position && p.position.abbreviation || '')}</span></div>`;
    return `<div class="card"><div class="row">${logo(r.team && r.team.logo || (r.team && r.team.logos && r.team.logos[0] && r.team.logos[0].href),'sm')}<b>${esc(r.team && r.team.displayName || '')}</b><span class="grow"></span><span class="xs mut">${esc(r.formation || '')}</span></div>
      ${st.length ? `<div class="xs gold-t b" style="margin-top:8px">Titulares</div>${st.map(row).join('')}` : '<div class="sm mut" style="margin-top:8px">Titulares no confirmados.</div>'}
      ${sb.length ? `<div class="xs mut b" style="margin-top:8px">Suplentes / convocados</div>${sb.map(row).join('')}` : ''}</div>`; }).join('');
}
function oddsHistoryChart(rec){
  if(!rec) return `<div class="sm mut">Aún no hay snapshots registrados para este partido.</div>`;
  const sn = rec.snaps.filter(s => s.h);
  const pts = []; if(rec.open && rec.open.h) pts.push({lab:'Apert.', h: rec.open.h, d: rec.open.d, a: rec.open.a});
  sn.forEach(s => pts.push({lab: hm(new Date(s.t)), h: s.h, d: s.d, a: s.a}));
  if(pts.length < 2) return `<div class="sm mut">Periodo disponible: desde ${sn[0] ? hm(new Date(sn[0].t)) : '—'}. Se necesitan al menos dos lecturas para dibujar el historial; la app registra cada cambio de cuota automáticamente.</div>`;
  const ser = [{vals: pts.map(p => p.h), color:'#3d8bff'}, {vals: pts.map(p => p.a), color:'#ff4d5e'}]; if(pts.some(p => p.d)) ser.splice(1, 0, {vals: pts.map(p => p.d), color:'#8ea0c4'});
  return lineChart(ser, {labels: pts.map(p => p.lab), yfmt: v => v.toFixed(2)}) + `<div class="legend"><span><i style="background:#3d8bff"></i>Local</span>${pts.some(p=>p.d)?'<span><i style="background:#8ea0c4"></i>Empate</span>':''}<span><i style="background:#ff4d5e"></i>Visitante</span></div>
    <div class="xs mut" style="margin-top:6px">Periodo realmente disponible: ${rec.open ? 'apertura del proveedor + ' : ''}${sn.length} lectura(s) desde ${sn[0] ? fmtWhen(new Date(sn[0].t).toISOString()) : '—'}.</div>`;
}
function matchOdds(ev, a, sum){
  const rec = ODDS[ev.lg+':'+ev.id];
  const os = ev.odds || [];
  if(!os.length) return `<div class="card">${empty('📉','Cuotas no disponibles','La fuente no publica cuotas para este partido. No se muestran datos inventados.')}</div>`;
  return os.map(o => `<div class="card"><div class="row sb"><b>${esc(o.prov)}</b><span class="xs mut">consulta ${hms(new Date())} · ${ev.state==='in'?'en directo':'pre-partido'}</span></div>
    <table class="tbl" style="margin-top:8px"><tr><th class="l">Mercado</th><th>Apertura</th><th>Actual</th><th>Impl.</th></tr>
    <tr><td class="l">1 · ${esc(ev.home.name)}</td><td>${f2(o.open && o.open.h)}</td><td class="b">${f2(o.h)}</td><td>${o.h ? pct(1/o.h) : '—'}</td></tr>
    ${o.d ? `<tr><td class="l">X · Empate</td><td>${f2(o.open && o.open.d)}</td><td class="b">${f2(o.d)}</td><td>${pct(1/o.d)}</td></tr>` : ''}
    <tr><td class="l">2 · ${esc(ev.away.name)}</td><td>${f2(o.open && o.open.a)}</td><td class="b">${f2(o.a)}</td><td>${o.a ? pct(1/o.a) : '—'}</td></tr>
    ${o.ou ? `<tr><td class="l">Más de ${o.ou}</td><td>${o.openTot ? f2(o.openTot.over)+' <span class="xs mut">('+o.openTot.ou+')</span>' : '—'}</td><td class="b">${f2(o.over)}</td><td>${o.over ? pct(1/o.over) : '—'}</td></tr>
    <tr><td class="l">Menos de ${o.ou}</td><td>${o.openTot ? f2(o.openTot.under) : '—'}</td><td class="b">${f2(o.under)}</td><td>${o.under ? pct(1/o.under) : '—'}</td></tr>` : ''}
    ${o.spread && o.spread.h ? `<tr><td class="l">Hándicap ${esc(ev.home.abbr)} ${o.spread.hl>0?'+':''}${o.spread.hl}</td><td>—</td><td class="b">${f2(o.spread.h)}</td><td>${pct(1/o.spread.h)}</td></tr>` : ''}
    </table>${a.margin != null ? `<div class="xs mut" style="margin-top:6px">Margen 1X2: ${pct(a.margin,1)}${a.marginOU != null ? ' · Margen totales: '+pct(a.marginOU,1) : ''}</div>` : ''}</div>`).join('')
    + `<div class="card"><b>Historial de cuotas</b>${oddsHistoryChart(rec)}</div>`;
}
async function matchNews(ev, sum){
  let arts = (sum && sum.news && sum.news.articles) || [];
  if(!arts.length){ try{ const n = await loadNews(ev.lg); const names = [ev.home.name, ev.away.name, ev.home.full, ev.away.full].filter(Boolean).map(x => x.toLowerCase());
    arts = (n.articles||[]).filter(x => names.some(nm => (x.headline + ' ' + (x.description||'')).toLowerCase().includes(nm))); }catch(e){} }
  if(!arts.length) return `<div class="card">${empty('📰','Sin noticias relacionadas','La fuente no publica noticias recientes de este partido.')}</div>`;
  const now = new Date();
  return `<div class="card">${arts.slice(0, 15).map(x => { const pub = new Date(x.published); const old = now - pub > 72*3600e3; const url = x.links && x.links.web && x.links.web.href;
    return `<div class="news-i"><div class="sm b">${esc(x.headline)}</div>${x.description ? `<div class="xs mut" style="margin-top:3px">${esc(x.description)}</div>` : ''}
    <div class="row wrap xs mut" style="margin-top:6px;gap:6px"><span class="badge gray">ESPN</span><span>Publicada ${fmtWhen(x.published)}</span><span>· Consultada ${hm(now)}</span>${old ? '<span class="badge gold">Caducada (>72 h)</span>' : ''}
    ${url ? `<button class="badge blue" data-a="ext" data-u="${esc(url)}">Abrir fuente ↗</button>` : ''}</div></div>`; }).join('')}</div>`;
}

/* ================= EN DIRECTO ================= */
async function vLive(q){
  const sp = q.sp || 'all';
  setTop({title:'En Directo', sub:'Partidos y estadísticas al momento', icon:'📡'});
  const day = await loadDay(0);
  const all = day.evs.filter(e => sp === 'all' || e.sp === sp);
  const live = all.filter(e => e.state === 'in');
  const next = all.filter(e => e.state === 'pre').slice(0, 8);
  const fin = all.filter(e => e.state === 'post').slice(-10).reverse();
  let feat = '';
  const f = live.find(e => e.sp === 'soccer') || live[0];
  if(f){
    let sum = null; try{ sum = await loadSummary(f.lg, f.id, true); }catch(e){}
    const bt = sum && sum.boxscore && sum.boxscore.teams || [];
    let stats = '';
    if(bt.length === 2 && f.sp === 'soccer'){
      const g = (t, n) => { const s = (t.statistics||[]).find(x => x.name === n); return s ? s.displayValue : '0'; };
      const [A, B] = String(bt[0].team && bt[0].team.id) === String(f.home.id) ? [bt[0], bt[1]] : [bt[1], bt[0]];
      const pa = parseFloat(g(A,'possessionPct'))||50, pb = parseFloat(g(B,'possessionPct'))||50;
      stats = `<div class="row sb sm b" style="margin-top:10px"><span class="blue-t">${pa}%</span><span class="mut">Posesión</span><span class="red-t">${pb}%</span></div><div class="bar" style="margin:4px 0 6px"><i style="width:${pa}%;background:var(--blue)"></i><i style="width:${pb}%;background:var(--red)"></i></div>
        ${statRow('Tiros', g(A,'totalShots'), g(B,'totalShots'))}${statRow('Tiros a puerta', g(A,'shotsOnTarget'), g(B,'shotsOnTarget'))}${statRow('Córners', g(A,'wonCorners'), g(B,'wonCorners'))}${statRow('Faltas', g(A,'foulsCommitted'), g(B,'foulsCommitted'))}${statRow('Tarjetas', (+g(A,'yellowCards'))+(+g(A,'redCards')), (+g(B,'yellowCards'))+(+g(B,'redCards')))}<div class="pitch"><div class="cc"></div></div>`;
    }
    feat = `<div class="card red" data-go="#/match/${f.lg}/${f.id}?t=stats">
      <div class="row sb"><span class="badge red"><span class="live-dot"></span> LIVE</span><span class="badge gray">${esc(f.status)}</span></div>
      <div class="row" style="justify-content:space-around;margin-top:8px"><div class="col" style="align-items:center;width:33%">${logo(f.home.logo,'lg')}<b class="sm">${esc(f.home.name)}</b></div>
      <div class="score">${esc(f.home.score)} - ${esc(f.away.score)}</div><div class="col" style="align-items:center;width:33%">${logo(f.away.logo,'lg')}<b class="sm">${esc(f.away.name)}</b></div></div>
      ${stats}<button class="btn block" style="margin-top:12px">Ver detalles ›</button></div>`;
  }
  const sports = [...new Set(day.evs.map(e => e.sp))];
  return `${errBox(day.errors)}
  <div class="pills"><button class="pill ${sp==='all'?'on':''}" data-go="#/live">Todos</button>${sports.map(s => `<button class="pill ${sp===s?'on':''}" data-go="#/live?sp=${s}">${SPORTS[s].ic} ${SPORTS[s].n}</button>`).join('')}</div>
  ${updLine(day.t, day.stale)}
  ${feat}
  ${live.length > 1 ? `<div class="sec-t"><h2>En juego (${live.length})</h2></div>${live.filter(e => e !== f).map(e => matchRow(e, {noOdds:true})).join('')}` : ''}
  ${!live.length ? `<div class="card">${empty('📡','No hay partidos en directo ahora', 'Esta pantalla se actualiza sola. Activa 🔔 en un partido para recibir avisos de goles y del inicio.')}</div>` : ''}
  ${next.length ? `<div class="sec-t"><h2>Próximos hoy</h2></div>${next.map(e => matchRow(e)).join('')}` : ''}
  ${fin.length ? `<div class="sec-t"><h2>Resultados de hoy</h2></div>${fin.map(e => matchRow(e, {noOdds:true})).join('')}` : ''}`;
}

/* ================= COMBINADAS ================= */
/* ---------- combinadas profesionales ---------- */
const mkOf = (a, k) => a && a.markets ? a.markets.find(m => m.mk === k) : null;
function legInsight(a){
  if(!a || !a.markets) return '<div class="xs mut">Análisis no disponible para este partido (sin datos suficientes en la fuente).</div>';
  const ev = a.ev, soc = ev.sp === 'soccer';
  const p1 = mkOf(a,'1'), px = mkOf(a,'X'), p2 = mkOf(a,'2');
  const bar = (p1 && p2) ? (() => { const v1 = p1.p, vx = px ? px.p : 0, v2 = p2.p, t = v1+vx+v2 || 1;
    const fav = v1 >= v2 && v1 >= vx ? ev.home.name : v2 >= vx ? ev.away.name : 'Empate';
    return `<div class="ins-h">Quién gana <span class="xs mut">· favorito: <b class="em-t">${esc(fav)}</b></span></div>
    <div class="pbar"><span style="width:${v1/t*100}%" class="b1"></span>${px ? `<span style="width:${vx/t*100}%" class="bx"></span>` : ''}<span style="width:${v2/t*100}%" class="b2"></span></div>
    <div class="row sb xs" style="margin-top:4px"><span><b>${pct(v1)}</b> ${esc(ev.home.name)}</span>${px ? `<span><b>${pct(vx)}</b> Empate</span>` : ''}<span>${esc(ev.away.name)} <b>${pct(v2)}</b></span></div>`; })() : '<div class="xs mut">Probabilidad de ganador: dato no disponible.</div>';
  const fams = {}; safest(a, 6).forEach(m => fams[m.fam] = m);
  const cell = (t, m, extra) => `<div class="ins-c"><div class="xs mut">${t}</div>${m ? `<div class="sm b">${esc(m.label)}</div><div class="xs"><b class="${m.p >= .7 ? 'em-t' : 'gold-t'}">${pct(m.p)}</b> · ${m.odds ? 'cuota '+f2(m.odds) : 'justa '+f2(1/m.p)}</div>` : `<div class="xs mut">${extra || 'Dato no disponible'}</div>`}</div>`;
  const btts = mkOf(a,'BTTS'), o25 = mkOf(a,'O2.5');
  const bttsBest = btts ? (btts.p >= .5 ? btts : mkOf(a,'BTTSN')) : null;
  const goalsBest = fams.goals || (o25 ? (o25.p >= .5 ? o25 : mkOf(a,'U2.5')) : null);
  const ccNote = soc ? 'Sin estadísticas de temporada en la fuente' : 'No aplica en este deporte';
  const best = safest(a, 1)[0], val = a.picks && a.picks[0];
  return `${bar}
  <div class="ins-g">${soc ? cell('Ambos marcan', bttsBest) : ''}${cell(soc ? 'Goles' : 'Total', goalsBest)}${soc ? cell('Córners', fams.corners, ccNote) + cell('Tarjetas', fams.cards, ccNote) : ''}${fams.mixed ? cell('Mixto', fams.mixed) : ''}</div>
  ${best ? `<div class="ins-best"><span class="badge gold">👑 Mejor opción</span> <b class="sm">${esc(best.label)}</b> <span class="xs">${pct(best.p)} · ${best.odds ? 'cuota '+f2(best.odds) : 'justa '+f2(1/best.p)}</span></div>` : ''}
  ${val ? `<div class="ins-best"><span class="badge">Pick de valor</span> <b class="sm">${esc(val.label)}</b> <span class="xs">@ ${f2(val.odds)} · EV ${val.ev > 0 ? '+' : ''}${pct(val.ev,1)}</span></div>` : ''}`;
}
function tkLeg(l, i, opt={}){
  const a = REG.an[l.lg+':'+l.id], ev = REG.evs[l.lg+':'+l.id] || (a && a.ev);
  const d = new Date(l.date), L = LG[l.lg];
  const st = ev && ev.state === 'in' ? `<span class="badge red">EN VIVO ${ev.home.score}-${ev.away.score}</span>` : ev && ev.state === 'post' ? `<span class="badge gray">Final ${ev.home.score}-${ev.away.score}</span>` : '';
  return `<details class="tk-leg" ${opt.open ? 'open' : ''}><summary>
    <div class="tk-time"><b>${pad(d.getHours())}:${pad(d.getMinutes())}</b><span>${sameDay(d, new Date()) ? 'Hoy' : sameDay(d, addDays(new Date(),1)) ? 'Mañana' : d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})}</span></div>
    <div class="grow" style="min-width:0"><div class="xs mut ell">${L ? L.f+' '+esc(L.n) : ''} ${st}</div><div class="sm b ell">${esc(l.home || l.n.split(' vs ')[0])} <span class="mut">vs</span> ${esc(l.away || l.n.split(' vs ')[1] || '')}</div>
      <div class="tk-mk">${esc(l.label)}</div><div class="xs mut">Prob. ${pct(l.p)}${l.pm != null ? ' · consenso casas '+pct(l.pm) : ''}${l.prov ? ' · '+esc(l.prov) : ''}</div></div>
    <div class="tk-odd">${l.odds ? f2(l.odds) : 'n/d'}</div>${opt.rm != null ? `<button class="x" data-a="rmleg" data-i="${opt.rm}">×</button>` : ''}</summary>
    <div class="tk-ins">${legInsight(a)}<button class="btn ghost block sm" style="margin-top:8px" data-go="#/match/${l.lg}/${l.id}">Abrir análisis completo del partido ›</button></div></details>`;
}
function tkSummary(c, opt={}){
  const st = +S.stake || 10;
  return `<div class="tk-sum">
    <div><span class="l">Cuota total</span><b class="gold-t">${f2(c.odds)}</b></div>
    <div><span class="l">Prob. conjunta</span><b class="em-t">${pct(c.p,1)}</b></div>
    <div><span class="l">Valor (EV)</span><b class="${c.ev > 0 ? 'em-t' : 'red-t'}">${c.ev != null ? (c.ev > 0 ? '+' : '')+pct(c.ev,1) : '—'}</b></div></div>
  <div class="row sb xs" style="margin-top:8px;gap:6px;flex-wrap:wrap"><span><span class="badge ${c.risk.c}">${c.risk.t}</span> ${c.corrNote ? '<span class="badge blue">Correlación aplicada</span>' : ''} ${c.highVar ? '<span class="badge red">Muy alta varianza (≥120)</span>' : ''}</span>
    <span class="mut">${f2(st)} € → posible retorno <b style="color:var(--txt)">${f2(st*c.odds)} €</b></span></div>
  <div class="xs mut" style="margin-top:4px">Cuota justa del modelo ${c.p > 0 ? f2(1/c.p) : '—'} · implícita de la casa ${pct(1/c.odds,1)}</div>`;
}
async function comboData(q){
  const data = await loadDays(0, 2);
  const pk = await buildPicks(data.evs);
  pk.analyses.forEach(a => REG.an[a.ev.lg+':'+a.ev.id] = a);
  const m = q.m || 'value', sf = q.s || 'all', o = q.o || (m === 'safe' ? 'p' : 'ev');
  let props = autoCombos(pk.analyses, sf === 'all' ? null : sf, m);
  if(o === 'p') props.sort((x,y) => y.c.p - x.c.p); else if(o === 'odds') props.sort((x,y) => x.c.odds - y.c.odds); else props.sort((x,y) => (y.c.ev||0) - (x.c.ev||0));
  return {data, pk, props, m, sf, o};
}
async function vCombos(q){
  setTop({title:'Combinadas', sub:'Boleto profesional con probabilidad conjunta real', icon:'👑'});
  const {data, pk, props, m, sf, o} = await comboData(q);
  { const seen = new Set(), evs_ = []; [...SLIP, ...props.flatMap(p => p.legs)].forEach(l => { const e = REG.evs[l.lg+':'+l.id] || (REG.an[l.lg+':'+l.id] || {}).ev; if(e && !seen.has(e.lg+e.id)){ seen.add(e.lg+e.id); evs_.push(e); } }); ccKick(evs_.slice(0, 30)); }
  REG.legs = []; REG.combos = [];
  const c = comboCalc(SLIP);
  const tiers = ['Élite','Premium','VIP'];
  const Q = x => '#/combos?' + new URLSearchParams(Object.assign({m, s:sf, o}, x)).toString();
  return `
  <div class="sec-t"><h2>Mi boleto <span class="mut">(${SLIP.length})</span></h2>${SLIP.length ? '<button data-a="clearslip">Vaciar</button>' : ''}</div>
  <div class="tk ${SLIP.length ? 'tk-on' : ''}">
    ${SLIP.length ? `<div class="tk-hd"><span class="b">Combinada personal · ${SLIP.length} selecciones</span><span class="xs mut">Toca una selección para ver su análisis</span></div>
      ${SLIP.map((l, i) => tkLeg(l, i, {rm: i})).join('')}${tkSummary(c)}
      ${c.odds < S.minOdds ? `<div class="warn" style="margin-top:8px">Cuota total por debajo de tu mínimo (${f2(S.minOdds)}).</div>` : ''}
      ${c.corrNote ? '<div class="xs mut" style="margin-top:6px">Selecciones del mismo partido: la probabilidad conjunta se calcula sobre la matriz de marcadores, no multiplicando como si fueran independientes.</div>' : ''}
      <div class="row" style="margin-top:12px;gap:8px"><button class="btn ghost" data-a="stakeset">Importe ${f2(+S.stake||10)} €</button><button class="btn gold grow" data-a="saveslip">Guardar en Mis apuestas</button></div>`
      : `<div style="padding:6px 4px">${empty('🧾','Tu boleto está vacío','Carga una propuesta de abajo o añade selecciones con “+” desde Pronósticos o el análisis de cada partido.')}</div>`}
  </div>

  <div class="sec-t"><h2>Propuestas automáticas</h2><span class="xs mut">${props.length} de máx. ${S.maxProps}</span></div>
  <div class="seg"><button class="${m==='value'?'on':''}" data-go="${Q({m:'value', o:'ev'})}">💎 Valor</button><button class="${m==='safe'?'on':''}" data-go="${Q({m:'safe', o:'p'})}">🛡️ Más probable</button></div>
  <div class="pills">${[['all','Todos'],['soccer','⚽ Fútbol'],['other','Otros deportes']].map(([k,l]) => `<button class="pill ${sf===k?'on':''}" data-go="${Q({s:k})}">${l}</button>`).join('')}
    <span class="pill-sep"></span>${[['ev','Ordenar: valor'],['p','Ordenar: probabilidad'],['odds','Ordenar: cuota']].map(([k,l]) => `<button class="pill ${o===k?'on':''}" data-go="${Q({o:k})}">${l}</button>`).join('')}</div>
  <div class="row sb card" style="padding:10px 14px" data-a="minodds"><span class="sm">Cuota total mínima <b class="gold-t">${f2(m === 'safe' ? (S.minOddsSafe || 2) : S.minOdds)}</b> · por selección ≥ <b class="gold-t">${f2(Math.max(1.2,S.minPick||1.2))}</b></span><span class="xs mut">Cambiar ✎</span></div>
  ${updLine(data.t, data.stale)}
  <div class="xs mut" style="margin:-4px 0 10px">${m === 'safe' ? 'Más probable: cada selección es la opción con mayor probabilidad del partido que tiene cuota real ≥ '+f2(Math.max(1.2,S.minPick||1.2))+'.' : 'Valor: selecciones donde la probabilidad del modelo supera a la implícita de la casa.'} Toca una selección para ver quién gana, ambos marcan, goles, córners y tarjetas.</div>
  ${props.length ? props.map((p, i) => { const k = REG.combos.push(p.legs) - 1;
    return `<div class="tk ${i<3?'tk-gold':''}">
      <div class="tk-hd"><div><span class="tk-tier">${i<3 ? tiers[i] : '#'+(i+1)}</span> <b>${p.legs.length} selecciones</b></div><span class="badge ${p.c.risk.c}">${p.c.risk.t}</span></div>
      ${p.legs.map((l, j) => tkLeg(l, j)).join('')}
      ${tkSummary(p.c)}
      <div class="row" style="margin-top:12px;gap:8px"><button class="btn ghost grow" data-go="#/combo/${i}?${new URLSearchParams({m, s:sf, o}).toString()}">Ver análisis</button><button class="btn grow" data-a="loadcombo" data-k="${k}">Cargar en mi boleto</button></div></div>`; }).join('')
    : `<div class="card">${empty('🏆','No hay combinadas que superen los filtros', `Con las cuotas de los próximos 3 días no se alcanza una cuota total de ${f2(m === 'safe' ? (S.minOddsSafe || 2) : S.minOdds)} usando selecciones con cuota ≥ ${f2(Math.max(1.2,S.minPick||1.2))} y probabilidad razonable. Baja la cuota mínima o cambia de estrategia.`)}</div>`}
  <div class="foot-note">Una combinada multiplica el riesgo: basta con fallar una selección. Una cuota alta no implica valor. +18 · Juega con responsabilidad.</div>`;
}
async function vCombo(parts, q){
  const i = +parts[1] || 0;
  const {props, m} = await comboData(q);
  const p = props[i];
  setTop({title: p ? (i < 3 ? ['Élite','Premium','VIP'][i] : 'Combinada #'+(i+1)) : 'Combinada', sub: m === 'safe' ? 'Estrategia más probable' : 'Estrategia de valor', back:true});
  REG.combos = [];
  if(!p) return `<div class="card">${empty('🔄','Esta propuesta ya no está disponible','Las cuotas y partidos se actualizan en tiempo real; la lista ha cambiado.')}<button class="btn block" data-go="#/combos">Volver a combinadas</button></div>`;
  const k = REG.combos.push(p.legs) - 1;
  const rows = p.legs.map(l => { const edge = l.odds ? l.p - 1/l.odds : null;
    return `<tr><td class="l">${esc(l.label)}<div class="xs mut">${esc(l.n)}</div></td><td>${f2(l.odds)}</td><td>${pct(1/l.odds)}</td><td class="em-t">${pct(l.p)}</td><td class="${edge > 0 ? 'em-t' : 'red-t'}">${edge != null ? (edge > 0 ? '+' : '')+pct(edge,1) : '—'}</td></tr>`; }).join('');
  const indep = p.legs.reduce((s_, l) => s_ * l.p, 1);
  return `<div class="tk tk-gold"><div class="tk-hd"><b>${p.legs.length} selecciones</b><span class="badge ${p.c.risk.c}">${p.c.risk.t}</span></div>${tkSummary(p.c)}
    <div class="row" style="margin-top:12px;gap:8px"><button class="btn ghost" data-a="stakeset">Importe ${f2(+S.stake||10)} €</button><button class="btn grow" data-a="loadcombo" data-k="${k}">Cargar en mi boleto</button></div></div>
  <div class="card"><b>Desglose</b><table class="tbl" style="margin-top:8px"><tr><th class="l">Selección</th><th>Cuota</th><th>Implícita</th><th>Modelo</th><th>Ventaja</th></tr>${rows}</table>
    <div class="xs mut" style="margin-top:8px">Probabilidad si fueran independientes: ${pct(indep,1)} · probabilidad conjunta usada: ${pct(p.c.p,1)}${p.c.corrNote ? ' (ajustada por correlación del mismo partido)' : ''}.</div></div>
  <div class="sec-t"><h2>Partido a partido</h2></div>
  ${p.legs.map((l, j) => `<div class="tk">${tkLeg(l, j, {open: true})}</div>`).join('')}
  <div class="foot-note">Probabilidades estimadas por el modelo; no son garantía de resultado. +18 · Juega con responsabilidad.</div>`;
}

/* ================= MÁS ================= */
function vMore(){
  setTop({title:'Más', sub:'Herramientas y cuenta', icon:'⚙️'});
  const it = (go, ic, t, s) => `<div class="list-i" data-go="${go}"><span class="ic">${ic}</span><div class="grow"><div class="b sm">${t}</div><div class="xs mut">${s}</div></div><span class="chev">›</span></div>`;
  return `<div class="card">${it('#/profile','👤','Mi perfil','Cuenta, nivel y estadísticas')}${it('#/tipsters','🌍','Global Tipster Intelligence','Redes de tipsters verificados del mundo')}${it('#/leagues','🔎','Ligas y buscador',LEAGUES.length+' competiciones, busca por liga, país o equipo')}${it('#/history','📒','Acierto y pérdida','Pronóstico dado y cómo terminó')}${it('#/bots','🤖','Bots y escáneres','Escáneres en vivo, value bets, exchange y Telegram')}${it('#/stats','📊','Estadísticas avanzadas','Clasificaciones, equipos y tendencias')}${it('#/radar','🎯','Odds Radar','Movimientos de cuotas y alertas')}${it('#/audit','🧪','Private AI · Auditoría','Aciertos, Brier, log loss, versiones')}${it('#/mybets','🧾','Mis apuestas','Registro y liquidación automática')}</div>
  <div class="card">${it('#/plans','💎','Planes Premium','Estado de tu plan')}${it('#/sources','🛰️','Fuentes y estado','Salud de los feeds en tiempo real')}${it('#/settings','🔧','Configuración','Ligas, filtros, notificaciones')}${it('#/legal','⚖️','Juego responsable y legal','+18, privacidad, términos')}${it('#/help','💬','Ayuda y soporte','Preguntas frecuentes')}</div>
  <div class="foot-note">SPORTS AI ELITE ${APP_VERSION} · app ${esc(Native.version())} · interfaz online con actualización automática</div>`;
}

/* ================= TIPSTERS ================= */
const TIPSTERS = [
  {n:'Blogabet', r:'Internacional', g:'global', u:'https://blogabet.com', s:'Todos', d:'La mayor base de datos del mundo de pronosticadores independientes con historiales bloqueados y verificados.', v:'Historial bloqueado por la plataforma', m:'Gratis + premium'},
  {n:'Pyckio', r:'España / Global', g:'global', u:'https://pyckio.com', s:'Todos', d:'Evaluación automática con unidades virtuales que clasifica a los analistas según su rentabilidad real a largo plazo.', v:'Cuotas verificadas contra mercado', m:'Gratis + premium'},
  {n:'Tipstrr', r:'Reino Unido / Global', g:'global', u:'https://tipstrr.com', s:'Todos', d:'Plataforma profesional con estadísticas avanzadas por deporte, mercado y racha.', v:'Registro automático de picks', m:'Gratis + premium'},
  {n:'Betrush', r:'Europa', g:'global', u:'https://www.betrush.com', s:'Fútbol', d:'Comunidad veterana enfocada en fútbol europeo y ligas menores con seguimiento estricto de cuotas.', v:'Seguimiento de cuotas', m:'Gratis'},
  {n:'Bettingexpert', r:'Europa / Global', g:'global', u:'https://www.bettingexpert.com', s:'Todos', d:'Una de las comunidades más grandes, con concursos mensuales y rankings públicos por deporte.', v:'Ranking público de la comunidad', m:'Gratis'},
  {n:'Oddspedia', r:'Global', g:'global', u:'https://oddspedia.com', s:'Todos', d:'Gran comunidad de pronosticadores gratuitos con filtros por torneo y rentabilidad.', v:'Estadísticas de la comunidad', m:'Gratis'},
  {n:'ProTipster', r:'Global', g:'global', u:'https://www.protipster.com', s:'Todos', d:'Red internacional que evalúa cada consejo con una puntuación de confianza basada en el historial del autor.', v:'Puntuación por historial', m:'Gratis'},
  {n:'ApuestasDeportivas.com', r:'España', g:'es', u:'https://www.apuestasdeportivas.com', s:'Todos', d:'Portal histórico en español con sistema de ascensos por méritos (Aspirante, Oro, Diamante).', v:'Niveles por méritos', m:'Gratis'},
  {n:'Pensador de Apuestas', r:'España', g:'es', u:'https://www.pensadordeapuestas.com', s:'Fútbol, tenis', d:'Equipo de analistas seleccionados que publican previas detalladas y gratuitas.', v:'Equipo editorial', m:'Gratis'},
  {n:'TodoApuestas (Tap)', r:'España', g:'es', u:'https://www.todoapuestas.org', s:'Todos', d:'Red veterana de tipsters en español con seguimiento estadístico de sus especialistas.', v:'Seguimiento estadístico', m:'Gratis'},
  {n:'Legalbet', r:'España / Europa del Este', g:'es', u:'https://legalbet.es', s:'Todos', d:'Equipo editorial de analistas y exdeportistas con estadísticas auditadas.', v:'Estadísticas auditadas', m:'Gratis'},
  {n:'OLBG', r:'Reino Unido', g:'ukus', u:'https://www.olbg.com', s:'Fútbol, tenis, golf, caballos', d:'Comunidad consolidada con miles de analistas especializados en fútbol británico, tenis, golf y carreras.', v:'Ranking por rendimiento', m:'Gratis'},
  {n:'Action Network', r:'Estados Unidos', g:'ukus', u:'https://www.actionnetwork.com', s:'NFL, NBA, MLB, NHL', d:'Referente en deportes americanos; periodistas y analistas con pronósticos registrados en la app.', v:'Picks registrados', m:'Gratis + premium'},
  {n:'Covers', r:'Norteamérica', g:'ukus', u:'https://www.covers.com', s:'Deportes USA', d:'Foro y portal histórico de deportes americanos con seguimiento de rachas y consensos.', v:'Consensos y rachas', m:'Gratis'},
  {n:'PicksWise', r:'Estados Unidos', g:'ukus', u:'https://www.pickswise.com', s:'Deportes USA', d:'Analistas expertos que cubren a diario las grandes ligas norteamericanas de forma gratuita.', v:'Equipo editorial', m:'Gratis'},
  {n:'SportyTrader', r:'Francia / Global', g:'ukus', u:'https://www.sportytrader.es', s:'Todos', d:'Presente en decenas de idiomas; redactores especializados que argumentan cada pronóstico.', v:'Equipo editorial', m:'Gratis'},
  {n:'WinDrawWin', r:'Europa', g:'ukus', u:'https://www.windrawwin.com', s:'Fútbol', d:'Comunidad internacional con concursos de pronosticadores y estadísticas de fútbol.', v:'Concursos y ligas', m:'Gratis'},
  {n:'JohnnyBet', r:'Europa', g:'ukus', u:'https://www.johnnybet.com', s:'Todos', d:'Comunidad internacional con concursos y ligas de tipsters verificados.', v:'Ligas de tipsters', m:'Gratis'},
  {n:'Betting Gods', r:'Reino Unido', g:'prem', u:'https://www.bettinggods.com', s:'Varios', d:'Agrupa tipsters que han superado un periodo de prueba auditado de varios meses.', v:'Prueba auditada de varios meses', m:'Premium + sección gratis'},
  {n:'Smart Betting Club', r:'Reino Unido', g:'prem', u:'https://www.smartbettingclub.com', s:'Varios', d:'Servicio independiente que audita y califica a los mejores pronosticadores humanos.', v:'Auditoría independiente', m:'Premium + sección gratis'},
  {n:'InBetsment', r:'España', g:'prem', u:'https://www.inbetsment.com', s:'Varios', d:'Plataforma de tipsters profesionales con app móvil y estadísticas verificadas.', v:'Estadísticas verificadas', m:'Premium + sección gratis'},
  {n:'TipsterChat', r:'España', g:'prem', u:'https://www.tipsterchat.com', s:'Varios', d:'Plataforma de tipsters profesionales con aplicación móvil y estadísticas verificadas.', v:'Estadísticas verificadas', m:'Premium + sección gratis'},
];
function vTipsters(q){
  const tab = q.t || 'net', g = q.g || 'all';
  setTop({title:'Global Tipster Intelligence', sub:'Redes de tipsters verificados del mundo', back:true});
  const au = auditStats();
  const bets = myBetStats();
  if(tab === 'rank'){
    const rows = [{n:'SAI · IA propia ('+MODEL().v+')', src:'Verificación interna: predicción registrada antes del evento y liquidada con resultado oficial', picks: au.picks, roi: au.roi, units: au.units, dd: au.dd, hit: au.picks ? au.won/au.picks : null},
                  {n:(USER && USER.name || 'Tú')+' · Mis apuestas', src:'Registro personal liquidado automáticamente', picks: bets.n, roi: bets.roi, units: bets.units, dd: bets.dd, hit: bets.n ? bets.won/bets.n : null}];
    return seg3(tab) + `<div class="info">Ranking propio: solo se incluyen historiales que esta app puede verificar. Las plataformas externas no ofrecen API pública autorizada, por eso no se copian ni se inventan sus porcentajes.</div>`
      + rows.map((r,i) => `<div class="card ${i===0?'gold':''}"><div class="row"><span class="rank-n ${i===0?'g':''}">${i+1}</span><div class="grow"><div class="b">${esc(r.n)}</div><div class="xs mut">${esc(r.src)}</div></div><b class="${r.roi>0?'em-t':r.roi<0?'red-t':''}">${r.roi!=null ? (r.roi>0?'+':'')+pct(r.roi,1) : '—'}</b></div>
      <table class="tbl" style="margin-top:8px"><tr><th>Picks</th><th>Acierto</th><th>Unidades</th><th>Yield</th><th>Drawdown</th></tr><tr><td>${r.picks}</td><td>${pct(r.hit)}</td><td>${r.picks ? (r.units>0?'+':'')+r.units.toFixed(2) : '—'}</td><td>${r.roi!=null?pct(r.roi,1):'—'}</td><td>${r.picks ? r.dd.toFixed(2)+' u' : '—'}</td></tr></table>
      ${!r.picks ? '<div class="xs mut" style="margin-top:6px">Sin picks liquidados todavía: el historial se construye automáticamente.</div>' : ''}</div>`).join('');
  }
  if(tab === 'cmp'){
    const sel = TIPSTERS.filter(t => CMP.includes(t.n));
    if(sel.length < 2) return seg3(tab) + `<div class="card">${empty('⚖️','Selecciona 2 o 3 plataformas','En la pestaña Plataformas pulsa “Comparar” en cada una.')}</div>`;
    const f = [['Región','r'],['Deportes','s'],['Verificación','v'],['Modelo','m']];
    return seg3(tab) + `<div class="card" style="overflow-x:auto"><table class="tbl"><tr><th class="l"></th>${sel.map(t => `<th>${esc(t.n)}</th>`).join('')}</tr>${f.map(([l,k]) => `<tr><td class="l mut">${l}</td>${sel.map(t => `<td class="xs">${esc(t[k])}</td>`).join('')}</tr>`).join('')}
      <tr><td class="l mut">Integración</td>${sel.map(() => '<td class="xs">Enlace externo</td>').join('')}</tr></table></div><button class="btn ghost block" data-a="cmpclear">Limpiar comparación</button>`;
  }
  const list = TIPSTERS.filter(t => g === 'all' || t.g === g);
  return seg3(tab) + `<div class="pills">${[['all','Todas'],['global','Redes globales'],['es','España y LatAm'],['ukus','UK, EE. UU. y Europa'],['prem','Premium']].map(([k,l]) => `<button class="pill ${g===k?'on':''}" data-go="#/tipsters?g=${k}">${l}</button>`).join('')}</div>
    <div class="warn">Ninguna de estas plataformas ofrece una API pública autorizada para importar sus picks. Por eso se enlaza a la fuente oficial sin copiar contenido ni mostrar estadísticas no verificadas.</div>
    ${list.map((t,i) => `<div class="card"><div class="row"><span class="rank-n ${t.g==='prem'?'g':''}">${t.n[0]}</span><div class="grow"><div class="b">${esc(t.n)}</div><div class="xs mut">${esc(t.r)} · ${esc(t.s)}</div></div><span class="badge ${t.g==='prem'?'gold':'gray'}">${esc(t.m)}</span></div>
      <div class="sm" style="margin:8px 0">${esc(t.d)}</div><div class="xs mut">Método de verificación declarado: ${esc(t.v)} · Integración: enlace externo (sin API autorizada)</div>
      <div class="row" style="margin-top:10px;gap:8px"><button class="btn sm" data-a="ext" data-u="${t.u}">Abrir fuente ↗</button><button class="btn sm ghost" data-a="cmp" data-n="${esc(t.n)}">${CMP.includes(t.n) ? '✓ En comparación' : 'Comparar'}</button></div></div>`).join('')}`;
}
const seg3 = t => `<div class="seg"><button class="${t==='net'?'on':''}" data-go="#/tipsters">Plataformas</button><button class="${t==='rank'?'on':''}" data-go="#/tipsters?t=rank">Ranking verificado</button><button class="${t==='cmp'?'on':''}" data-go="#/tipsters?t=cmp">Comparar (${CMP.length})</button></div>`;


/* ================= BOTS Y ESCÁNERES ================= */
const BOT_CATS = {live:['Escáneres en vivo','Monitorizan partidos minuto a minuto y avisan cuando se cumplen condiciones de tiros, córners, presión o goles.','#/live','En Directo'],
  value:['Value bets y surebets','Comparan muchas casas a la vez para detectar cuotas con valor esperado positivo o diferencias de arbitraje.','#/radar','Odds Radar'],
  exec:['Ejecución automática (exchange)','Programas que se conectan a Betfair Exchange para lanzar órdenes sin intervención manual. Requieren cuenta y software propio.',null,null],
  chat:['Bots de Telegram y Discord','Bots conversacionales y de señales dentro de apps de mensajería.','#/picks','Pronósticos']};
const BOTS = [
  {n:'InPlayGuru', c:'live', u:'https://inplayguru.com', d:'Escáner en vivo con creador visual de estrategias y alertas instantáneas a Telegram.', p:'Web + Telegram'},
  {n:'Footy Amigo', c:'live', u:'https://footyamigo.com', d:'Combina datos históricos prepartido con estadísticas en directo para lanzar bots personalizados.', p:'Web + app Android'},
  {n:'InPlay Scanner', c:'live', u:null, d:'Radar clásico para filtrar partidos en directo por ataques peligrosos, posesión y remates.', p:'Web oficial no confirmada'},
  {n:'TotalCorner', c:'live', u:'https://www.totalcorner.com', d:'Estadísticas en tiempo real, presión de ataque y mercados de córners.', p:'Web'},
  {n:'CornerProBet', c:'live', u:'https://cornerprobet.com/en', d:'Análisis y alertas automáticas de saques de esquina y goles en vivo.', p:'Web'},
  {n:'OddAlerts', c:'live', u:'https://www.oddalerts.com', d:'Escáner de cuotas y eventos en vivo con alertas automatizadas por probabilidad.', p:'Web + Telegram'},
  {n:'LivePick', c:'live', u:'https://livepick.eu/en/', d:'Radar de partidos en directo enfocado en rachas de presión y goles tardíos.', p:'Web'},
  {n:'ScoreTrend', c:'live', u:'https://scoretrend.net', d:'Gráficos de impulso (momentum) en vivo con notificaciones configurables.', p:'Web + app Android'},
  {n:'FootyMonitor', c:'live', u:'https://footymonitor.com', d:'Escáner con disparadores según minuto, marcador y estadísticas.', p:'Web'},
  {n:'Betpractice Studio', c:'live', u:'https://studio.betpractice.com', d:'Calcula cuotas reales a partir de datos históricos y envía alertas de valor.', p:'Web + app Android'},
  {n:'BetBurger', c:'value', u:'https://www.betburger.com', d:'Escáner muy rápido de arbitraje y valor prepartido y en vivo, con bot propio en Telegram.', p:'Web + Telegram'},
  {n:'RebelBetting', c:'value', u:'https://www.rebelbetting.com', d:'Detección de apuestas con valor esperado positivo (+EV) y surebets.', p:'Web'},
  {n:'OddStorm', c:'value', u:'https://www.oddstorm.com/es/', d:'Escáner de alta velocidad centrado en arbitraje y movimientos bruscos de cuota.', p:'Web'},
  {n:'Value Radars', c:'value', u:'https://valueradars.com', d:'Software orientado a filtrar cuotas con valor matemático.', p:'Web'},
  {n:'OddsJam', c:'value', u:'https://oddsjam.com', d:'Detección de +EV, arbitraje y caídas de línea, fuerte en mercados americanos.', p:'Web + app'},
  {n:'BreakingBet', c:'value', u:'https://breaking-bet.com', d:'Escáner de diferencias de cuotas prepartido y en directo, middles y value bets.', p:'Web'},
  {n:'SureBet.com', c:'value', u:'https://en.surebet.com', d:'Buscador clásico de arbitraje, value bets y middles.', p:'Web'},
  {n:'Trademate Sports', c:'value', u:'https://www.tradematesports.com', d:'Análisis de valor en mercados líquidos y cierre de línea (CLV).', p:'Web'},
  {n:'BetSlayer', c:'value', u:'https://betslayer.com', d:'Escáner automatizado de surebets con alertas en tiempo real.', p:'Web'},
  {n:'BetWasp', c:'value', u:'https://www.betwasp.com', d:'Detección de valor y arbitraje con actualización rápida.', p:'Web'},
  {n:'Bf Bot Manager', c:'exec', u:'https://www.bfbotmanager.com/en/bots/bf_bot_manager_v3', d:'Bot muy completo para automatizar estrategias complejas en Betfair.', p:'Windows + Betfair'},
  {n:'Bet Angel', c:'exec', u:'https://www.betangel.com', d:'Software profesional de trading deportivo con automatización (Guardian).', p:'Windows + Betfair'},
  {n:'Cymatic Trader', c:'exec', u:'http://www.cymatic.co.uk', d:'Trading en Betfair con reglas automáticas mediante Excel.', p:'Windows + Betfair'},
  {n:"Geek's Toy", c:'exec', u:'https://www.geekstoy.com', d:'Interfaz de trading ultrarrápida para mercados de intercambio.', p:'Windows + Betfair'},
  {n:'Soccer Supervisor 2 Pro', c:'exec', u:'https://www.bettingdev.com/product/soccer-supervisor-2-pro-automated-in-play-betting-football-bot/', d:'Ejecuta entradas en vivo en Betfair según estadísticas de partido.', p:'Windows + Betfair'},
  {n:'BetOven', c:'exec', u:'https://www.betoven.io', d:'Busca y ejecuta apuestas de valor y arbitraje de forma desatendida.', p:'Web'},
  {n:'Octosport', c:'chat', u:'https://t.me/octosport_bot', d:'Bot de Telegram (@octosport_bot) con modelos de machine learning y datos de Sportmonks.', p:'Telegram'},
  {n:'ClawSportBot', c:'chat', u:'https://www.clawsportbot.io', d:'Bot de Telegram (@Oddsflowteam_bot) que monitoriza el hándicap asiático y filtra señales por valor esperado.', p:'Telegram'},
  {n:'BettorEdge', c:'chat', u:'https://www.bettoredge.com/discord', d:'Bot de Discord y Telegram para consultar cuotas en vivo y gestionar pronósticos en grupo.', p:'Discord + Telegram'},
  {n:'Bet Hero', c:'chat', u:'https://discordbotlist.com/bots/bet-hero', d:'Bot personalizable para comunidades de Discord con alertas de arbitraje y +EV.', p:'Discord'},
];
function vBots(q){
  const c = q.c || 'all';
  setTop({title:'Bots y escáneres', sub:'30 herramientas reales agrupadas por función', back:true});
  const pills = `<div class="pills">${[['all','Todas']].concat(Object.entries(BOT_CATS).map(([k,v]) => [k, v[0]])).map(([k,l]) => `<button class="pill ${c===k?'on':''}" data-go="#/bots${k==='all'?'':'?c='+k}">${esc(l)}</button>`).join('')}</div>`;
  const warn = `<div class="warn"><b>Antes de usar cualquier bot</b><br>Ningún bot garantiza ganancias. Abundan los “bots milagro” con historiales manipulados. El uso intensivo de escáneres de value bets o surebets suele provocar limitaciones de cuenta en las casas. La mayoría son radares informativos, no sistemas que acierten solos. No existe un ranking oficial: esta lista no ordena por rendimiento y no muestra estadísticas que la app no pueda verificar.</div>`;
  const cats = Object.keys(BOT_CATS).filter(k => c === 'all' || c === k);
  return pills + warn + cats.map(k => { const [t, d, route, rl] = BOT_CATS[k];
    return `<div class="sec-t"><h2>${esc(t)}</h2></div><div class="xs mut" style="margin:-4px 0 8px">${esc(d)}${route ? ` <a class="em-t" data-go="${route}">Función equivalente en esta app: ${rl} ›</a>` : ' Esta app no ejecuta apuestas automáticas.'}</div>`
      + BOTS.filter(b => b.c === k).map(b => `<div class="card"><div class="row"><span class="rank-n ${k==='exec'?'g':''}">${esc(b.n[0])}</span><div class="grow"><div class="b">${esc(b.n)}</div><div class="xs mut">${esc(b.p)} · ${k==='exec'?'Ejecución automática':'Alerta informativa'}</div></div></div>
        <div class="sm" style="margin:8px 0">${esc(b.d)}</div><div class="xs mut">Integración: enlace externo, sin API autorizada; no se copian sus señales ni resultados.</div>
        <div class="row" style="margin-top:10px">${b.u ? `<button class="btn sm" data-a="ext" data-u="${b.u}">Abrir web oficial ↗</button>` : `<button class="btn sm ghost" disabled title="No se ha podido confirmar una web oficial">Web oficial no confirmada</button>`}</div></div>`).join(''); }).join('');
}

/* ================= ESTADÍSTICAS ================= */
async function vStats(q){
  const lg = q.lg || 'esp.1', per = q.p || '10', loc = q.loc || 'all';
  setTop({title:'Estadísticas Avanzadas', sub:'Datos reales, análisis profundo', back:true});
  const L = LG[lg];
  const sel = `<select data-a="lgsel" style="margin-bottom:10px">${Object.entries(REGIONS).filter(([r]) => r !== 'ten').map(([r, rn]) => `<optgroup label="${rn}">${LEAGUES.filter(l => l.r === r).map(l => `<option value="${l.k}" ${lg===l.k?'selected':''}>${l.f} ${esc(l.n)}</option>`).join('')}</optgroup>`).join('')}</select><div class="pills"><button class="pill" data-a="tennisinfo">🎾 Tenis</button></div>`;
  const st = await loadStandings(lg);
  if(!st || !st.tables.length) return sel + `<div class="err">Clasificación no disponible ahora para ${esc(L.n)}. Se reintentará automáticamente.</div>`;
  const rows = st.tables.flatMap(t => t.rows);
  const tA = q.a || (rows[0] && rows[0].id), tB = q.b || (rows[1] && rows[1].id);
  const qs = o => '#/stats?' + new URLSearchParams(Object.assign({lg, p:per, loc, a:tA, b:tB}, o)).toString();
  let chart = '', key = '';
  try{
    const [sa, sb] = await Promise.all([loadTeamSchedule(lg, tA), loadTeamSchedule(lg, tB)]);
    const filt = s => { let x = s.filter(m => loc === 'all' || (loc === 'home' ? m.home : !m.home)); return per === 'all' ? x : x.slice(-(+per)); };
    const A = filt(sa), B = filt(sb);
    const nA = rows.find(r => r.id === tA), nB = rows.find(r => r.id === tB);
    const n = Math.max(A.length, B.length);
    chart = `<div class="card"><div class="row sb"><b>Rendimiento de equipos</b><div class="seg" style="margin:0;padding:3px">${[['all','Todos'],['home','Local'],['away','Visitante']].map(([k,l]) => `<button class="${loc===k?'on':''}" style="padding:5px 9px;font-size:11.5px" data-go="${qs({loc:k})}">${l}</button>`).join('')}</div></div>
      <div class="xs mut" style="margin:6px 0">${L.s==='soccer'?'Goles':'Puntos'} a favor por partido (últimos ${A.length}/${B.length})</div>
      ${lineChart([{vals: A.map(m => m.gf), color:'#3d8bff', fill:true}, {vals: B.map(m => m.gf), color:'#f5c542', fill:true}], {labels: Array.from({length:n}, (_,i) => 'J'+(i+1))})}
      <div class="legend"><span><i style="background:#3d8bff"></i>${esc(nA && nA.name)}</span><span><i style="background:#f5c542"></i>${esc(nB && nB.name)}</span></div>
      <div class="seg" style="margin-top:10px">${['5','10','20','all'].map(p => `<button class="${per===p?'on':''}" data-go="${qs({p})}">${p==='all'?'Temp.':p+'P'}</button>`).join('')}</div></div>`;
    const m = (arr, f) => arr.length ? arr.filter(f).length/arr.length : null;
    const av = (arr, f) => arr.length ? arr.reduce((s,x) => s + f(x), 0)/arr.length : null;
    const krow = (l, a, b, fmt=pct) => `<div style="margin:9px 0"><div class="row sb sm"><span>${l}</span><span><b class="blue-t">${fmt(a)}</b> · <b class="gold-t">${fmt(b)}</b></span></div><div class="dual"><i style="width:${(a||0)*100/(fmt===pct?1:Math.max(a||0,b||0,1))}%;background:var(--blue)"></i></div><div class="dual" style="margin-top:3px"><i style="width:${(b||0)*100/(fmt===pct?1:Math.max(a||0,b||0,1))}%;background:var(--gold)"></i></div></div>`;
    const num = x => x == null ? '—' : x.toFixed(2);
    key = `<div class="card"><b>Datos clave</b><div class="xs mut">calculados sobre los partidos reales del periodo</div>
      ${krow('% Victorias', m(A, x=>x.win), m(B, x=>x.win))}
      ${krow(L.s==='soccer'?'Goles a favor / partido':'Puntos a favor / partido', av(A, x=>x.gf), av(B, x=>x.gf), num)}
      ${krow(L.s==='soccer'?'Goles en contra / partido':'Puntos en contra / partido', av(A, x=>x.ga), av(B, x=>x.ga), num)}
      ${L.s==='soccer' ? krow('Más de 2.5 goles', m(A, x=>x.gf+x.ga>2.5), m(B, x=>x.gf+x.ga>2.5)) + krow('Ambos marcan', m(A, x=>x.gf>0&&x.ga>0), m(B, x=>x.gf>0&&x.ga>0)) + krow('Portería a cero', m(A, x=>x.ga===0), m(B, x=>x.ga===0)) : ''}
      <div class="xs mut" style="margin-top:6px">Remates, córners y tarjetas por equipo: dato no disponible en el calendario público; consulta cada partido para sus estadísticas.</div></div>`;
  }catch(e){ chart = `<div class="err">No se pudo cargar el calendario de los equipos (${esc(e.message)}).</div>`; }
  const teamSel = (k, v) => `<select data-a="teamsel" data-k="${k}">${rows.map(r => `<option value="${r.id}" ${r.id===v?'selected':''}>${esc(r.name)}</option>`).join('')}</select>`;
  const soccer = L.s === 'soccer';
  return sel + `<div class="grid2" style="margin-bottom:12px"><div><label class="f">Equipo A</label>${teamSel('a', tA)}</div><div><label class="f">Equipo B</label>${teamSel('b', tB)}</div></div>`
    + chart + key + st.tables.map(t => `<div class="card" style="overflow-x:auto"><div class="row sb"><b>${esc(t.name || 'Clasificación')}</b><span class="xs mut">${ago(st.t)}</span></div><table class="tbl" style="margin-top:6px">
      <tr><th>#</th><th class="l">Equipo</th><th>PJ</th><th>G</th>${soccer?'<th>E</th>':''}<th>P</th><th>${soccer?'GF:GC':'PF/PC'}</th><th>${soccer?'Pts':'%'}</th></tr>
      ${t.rows.map((r,i) => `<tr class="${r.id===tA||r.id===tB?'sel':''}" data-go="${qs({a:r.id})}"><td>${soccer ? (r.rank||i+1) : i+1}</td><td class="l"><div class="row" style="gap:6px">${logo(r.logo,'sm')}<span class="ell" style="max-width:110px">${esc(r.name)}</span></div></td><td>${r.gp}</td><td>${r.w}</td>${soccer?`<td>${r.d}</td>`:''}<td>${r.l}</td><td>${soccer ? r.gf+':'+r.ga : (r.gf/(r.gp||1)).toFixed(0)+'/'+(r.ga/(r.gp||1)).toFixed(0)}</td><td class="b">${soccer ? r.pts : pct(r.wp,0)}</td></tr>`).join('')}</table></div>`).join('');
}

/* ================= ODDS RADAR ================= */
async function vRadar(){
  setTop({title:'Odds Radar', sub:'Detecta movimientos y valor', back:true});
  const data = await loadDays(0, 2);
  const mov = [];
  data.evs.forEach(ev => {
    const o = (ev.odds||[])[0]; if(!o || !o.h || ev.done) return;
    const rec = ODDS[ev.lg+':'+ev.id];
    const first = rec && rec.open && rec.open.h ? rec.open : (rec && rec.snaps.find(s => s.h));
    if(!first) return;
    const ch = ['h','d','a'].map(k => first[k] && o[k] ? (1/o[k] - 1/first[k]) : 0);
    const mx = ch.reduce((m, x, i) => Math.abs(x) > Math.abs(m.v) ? {v:x, i} : m, {v:0, i:0});
    mov.push({ev, o, first, mx, src: rec && rec.open ? 'apertura '+(rec.open.prov||'') : 'primera lectura '+hm(new Date(rec.snaps[0].t))});
  });
  mov.sort((a,b) => Math.abs(b.mx.v) - Math.abs(a.mx.v));
  const atyp = mov.filter(m => Math.abs(m.mx.v) >= 0.07);
  const blips = mov.slice(0, 14).map((m, i) => { const ang = i*2.4, r = 20 + (i*37 % 80); return `<span class="blip ${Math.abs(m.mx.v)>=.07?'r':''}" style="left:${115+r*Math.cos(ang)-5}px;top:${115+r*Math.sin(ang)-5}px"></span>`; }).join('');
  const top1 = atyp[0] || mov[0];
  const side = i => ['local','empate','visitante'][i];
  return `<div class="radar"><div class="ring" style="width:76px;height:76px"></div><div class="ring" style="width:152px;height:152px"></div><div class="ring" style="width:226px;height:226px"></div><div class="sweep"></div>${blips}</div>
    <div class="row sb xs mut" style="margin-bottom:10px"><span>${mov.length} mercados vigilados</span><span>${atyp.length} movimiento(s) atípico(s)</span></div>
    ${atyp[0] ? `<div class="card red" data-go="#/match/${atyp[0].ev.lg}/${atyp[0].ev.id}?t=odds"><div class="row"><span style="font-size:28px">⚠️</span><div class="grow"><div class="b">Movimiento atípico en la cuota</div><div class="sm">${esc(atyp[0].ev.home.name)} vs ${esc(atyp[0].ev.away.name)} · prob. implícita ${side(atyp[0].mx.i)} ${atyp[0].mx.v>0?'+':''}${(atyp[0].mx.v*100).toFixed(1)} pp</div><div class="xs mut">Sin afirmar causas: puede deberse a noticias, alineaciones o volumen de apuestas.</div></div></div></div>` : ''}
    ${top1 ? `<div class="card"><div class="row sb"><b>Historial de cuotas</b><span class="badge ${top1.mx.v>0?'':'red'}">${top1.mx.v>0?'+':''}${(top1.mx.v*100).toFixed(1)} pp</span></div><div class="xs mut" style="margin-bottom:6px">${esc(top1.ev.home.name)} vs ${esc(top1.ev.away.name)}</div>${oddsHistoryChart(ODDS[top1.ev.lg+':'+top1.ev.id])}
      <button class="btn block" style="margin-top:10px" data-go="#/match/${top1.ev.lg}/${top1.ev.id}?t=odds">Ver análisis completo ›</button></div>` : `<div class="card">${empty('🎯','Sin cuotas para vigilar','La fuente no publica cuotas de los partidos de los próximos 3 días todavía.')}</div>`}
    ${updLine(data.t, data.stale)}
    ${mov.length ? `<div class="card"><b>Movimientos (desde apertura o primera lectura)</b>${mov.slice(0, 30).map(m => `<div class="list-i" data-go="#/match/${m.ev.lg}/${m.ev.id}?t=odds"><div class="grow"><div class="sm b ell">${esc(m.ev.home.name)} vs ${esc(m.ev.away.name)}</div><div class="xs mut ell">${esc(m.o.prov)} · ${esc(m.src)} · ${fmtWhen(m.ev.date)}</div>
      <div class="xs">1: ${f2(m.first.h)}→<b>${f2(m.o.h)}</b>${m.o.d ? ` · X: ${f2(m.first.d)}→<b>${f2(m.o.d)}</b>` : ''} · 2: ${f2(m.first.a)}→<b>${f2(m.o.a)}</b></div></div>
      <span class="badge ${Math.abs(m.mx.v)>=.07?'red':Math.abs(m.mx.v)>=.02?'gold':'gray'}">${m.mx.v>0?'+':''}${(m.mx.v*100).toFixed(1)}pp</span></div>`).join('')}</div>` : ''}
    <div class="foot-note">“Movimiento atípico” = cambio ≥ 7 puntos en la probabilidad implícita. Nunca se acusa de fraude sin pruebas.</div>`;
}

/* ================= PERFIL ================= */
function myBetStats(){
  const s = BETS.filter(b => b.res);
  let units = 0, peak = 0, dd = 0, won = 0;
  s.sort((a,b) => a.t - b.t).forEach(b => { const odds = b.legs.filter(l => l.res !== 'void').reduce((x,l) => x*l.odds, 1); if(b.res === 'win'){ units += odds - 1; won++; } else units -= 1; peak = Math.max(peak, units); dd = Math.max(dd, peak-units); });
  return {n: s.length, won, units, dd, roi: s.length ? units/s.length : null, open: BETS.filter(b => !b.res).length};
}
function vProfile(){
  setTop({title:'Mi Perfil', back:true});
  const b = myBetStats();
  const lvl = b.n >= 100 ? 'Nivel Diamante' : b.n >= 40 ? 'Nivel Oro' : b.n >= 10 ? 'Nivel Plata' : 'Nivel Bronce';
  const it = (go, ic, t, extra='') => `<div class="list-i" data-go="${go}"><span class="ic">${ic}</span><div class="grow b sm">${t}</div>${extra}<span class="chev">›</span></div>`;
  return `<div style="text-align:center;margin:8px 0 14px"><div class="avatar">${esc((USER.name||'?')[0].toUpperCase())}</div><div class="b" style="font-size:20px;margin-top:10px">${esc(USER.name)}</div><div class="sm" style="color:var(--cyan)">💎 ${lvl}</div><div class="xs mut">Miembro desde ${new Date(USER.t).toLocaleDateString('es-ES')}</div></div>
    <div class="card"><div class="kpis"><div class="kpi"><div class="v em-t">${b.n ? pct(b.won/b.n,1) : '—'}</div><div class="l">Aciertos</div></div><div class="kpi"><div class="v ${b.roi>0?'em-t':b.roi<0?'red-t':''}">${b.roi!=null ? (b.roi>0?'+':'')+pct(b.roi,1) : '—'}</div><div class="l">ROI</div></div><div class="kpi"><div class="v gold-t">${b.n + b.open}</div><div class="l">Apuestas</div></div></div></div>
    <div class="card">${it('#/audit','📈','Mis estadísticas e IA')}${it('#/mybets','🧾','Mis apuestas', b.open ? `<span class="badge gold">${b.open}</span>` : '')}${it('#/settings','🔔','Notificaciones', `<span class="badge ${S.notif?'':'gray'}">${S.notif?'Activadas':'Off'}</span>`)}${it('#/settings','⚙️','Configuración')}${it('#/help','❓','Ayuda y soporte')}</div>
    <div class="card gold" data-go="#/plans"><div class="row"><span style="font-size:26px">👑</span><div class="grow"><div class="b gold-t">Acceso Elite activo</div><div class="xs mut">Todas las funciones desbloqueadas en esta versión</div></div><span class="chev">›</span></div></div>
    <div class="card"><b>Editar perfil</b><label class="f">Nombre visible</label><input id="pname" value="${esc(USER.name)}" maxlength="24"><button class="btn block" style="margin-top:10px" data-a="savename">Guardar</button>
    <button class="btn ghost block" style="margin-top:8px" data-a="logout">Cerrar sesión en este dispositivo</button></div>`;
}
function vMyBets(){
  setTop({title:'Mis apuestas', sub:'Registro personal con liquidación automática', back:true});
  if(!BETS.length) return `<div class="card">${empty('🧾','Aún no has guardado apuestas','Guarda un pick desde el análisis de un partido o tu combinada. Se liquidan solas con el resultado oficial.')}<button class="btn block" data-go="#/picks">Ir a pronósticos</button></div>`;
  return BETS.slice().reverse().map((b, ri) => { const i = BETS.length - 1 - ri; const odds = b.legs.reduce((x,l) => x*l.odds, 1);
    return `<div class="card ${b.res==='win'?'em':b.res==='loss'?'red':''}"><div class="row sb"><b>${b.legs.length > 1 ? 'Combinada de '+b.legs.length : 'Simple'}</b><span class="badge ${b.res==='win'?'':b.res==='loss'?'red':'gold'}">${b.res==='win'?'Ganada':b.res==='loss'?'Perdida':'Pendiente'}</span></div>
    ${b.legs.map(l => `<div class="xs" style="padding:4px 0">${l.res==='win'?'✅':l.res==='loss'?'❌':l.res==='void'?'↩️':'⏳'} <b>${esc(l.label)}</b> <span class="mut">${esc(l.n)} @ ${f2(l.odds)}${l.score?' · '+l.score:''}</span></div>`).join('')}
    <div class="row sb sm" style="margin-top:6px"><span>Cuota <b class="gold-t">${f2(odds)}</b> · 1 u</span><span class="xs mut">${new Date(b.t).toLocaleString('es-ES')}</span><button class="x" data-a="rmbet" data-i="${i}">×</button></div></div>`; }).join('');
}

/* ================= AUDITORÍA IA ================= */
function vAudit(){
  setTop({title:'Private AI · Auditoría', sub:'Aprendizaje y trazabilidad', back:true});
  const a = auditStats();
  const byLg = {}; a.rows.forEach(r => { (byLg[r.lg] = byLg[r.lg] || []).push(r); });
  const recent = Object.values(PLOG).sort((x,y) => new Date(y.date) - new Date(x.date)).slice(0, 25);
  return `<div class="card gold"><div class="row sb"><b>Modelo activo: ${MODEL().v}</b><span class="badge gold">peso modelo ${Math.round(MODEL().w*100)}%</span></div><div class="xs mut" style="margin-top:6px">${esc(MODEL().note)}</div>
    <div class="xs mut" style="margin-top:6px">Metodología: fútbol = Poisson con fuerzas de ataque/defensa de la temporada (regularizadas) y ventaja local; NBA/NHL/NFL = expectativa pitagórica + log5; mezcla con probabilidades de mercado sin margen. Cada predicción se registra antes del evento con versión, entradas y cuotas.</div></div>
    <div class="card"><div class="kpis"><div class="kpi"><div class="v">${a.registered}</div><div class="l">Registradas</div></div><div class="kpi"><div class="v">${a.n}</div><div class="l">Liquidadas</div></div><div class="kpi"><div class="v em-t">${pct(a.hit,1)}</div><div class="l">Acierto 1X2</div></div></div>
    <div class="kpis" style="margin-top:12px"><div class="kpi"><div class="v">${a.brier!=null?a.brier.toFixed(3):'—'}</div><div class="l">Brier score</div></div><div class="kpi"><div class="v">${a.ll!=null?a.ll.toFixed(3):'—'}</div><div class="l">Log loss</div></div><div class="kpi"><div class="v ${a.roi>0?'em-t':a.roi<0?'red-t':''}">${a.roi!=null?(a.roi>0?'+':'')+pct(a.roi,1):'—'}</div><div class="l">ROI simulado (${a.picks})</div></div></div>
    <div class="xs mut" style="margin-top:8px">Drawdown máx.: ${a.picks ? a.dd.toFixed(2)+' u' : '—'} · Tamaño de muestra ${a.n < 30 ? 'insuficiente para conclusiones (n<30)' : 'n='+a.n}</div></div>
    <div class="card"><b>Calibración</b><table class="tbl" style="margin-top:6px"><tr><th>Prob. predicha</th><th>n</th><th>Media pred.</th><th>Frecuencia real</th></tr>${a.cal.map((c,i) => c.n ? `<tr><td>${i*10}-${i*10+10}%</td><td>${c.n}</td><td>${pct(c.p/c.n)}</td><td class="b">${pct(c.y/c.n)}</td></tr>` : '').join('') || '<tr><td colspan="4" class="mut">Sin datos liquidados todavía</td></tr>'}</table></div>
    <div class="card"><b>Por liga</b><table class="tbl" style="margin-top:6px"><tr><th class="l">Liga</th><th>n</th><th>Acierto</th><th>Brier</th></tr>${Object.keys(byLg).map(k => { const s = auditStats(r => r.lg === k); return `<tr><td class="l">${lgName(k)}</td><td>${s.n}</td><td>${pct(s.hit)}</td><td>${s.brier!=null?s.brier.toFixed(3):'—'}</td></tr>`; }).join('') || '<tr><td colspan="4" class="mut">Sin datos</td></tr>'}</table></div>
    <div class="card"><b>Ciclo de mejora</b><div class="xs mut" style="margin:6px 0">Recalibración por lotes con separación temporal (70% entrenamiento / 30% validación fuera de muestra). Nunca cambia por un único resultado.</div>
      <button class="btn block" data-a="recal">Ejecutar recalibración</button>
      <div style="margin-top:10px">${MODELS.list.map((m,i) => `<div class="list-i"><span class="badge ${i===MODELS.active?'':'gray'}">${esc(m.v)}</span><div class="grow xs">${esc(m.note)}<div class="mut">${new Date(m.t).toLocaleString('es-ES')}</div></div>${i===MODELS.active ? '<span class="xs em-t b">Activo</span>' : `<button class="btn sm ghost" data-a="rollback" data-i="${i}">Activar</button>`}</div>`).join('')}</div></div>
    <div class="card"><b>Registro de predicciones</b>${recent.length ? recent.map(r => `<div class="list-i"><div class="grow"><div class="sm b ell">${esc(r.n)}</div><div class="xs mut">${lgName(r.lg)} · ${fmtWhen(r.date)} · ${esc(r.v)} · registrada ${new Date(r.t).toLocaleString('es-ES')}</div>
      <div class="xs">1 ${pct(r.probs['1']&&r.probs['1'].p)}${r.probs.X ? ' · X '+pct(r.probs.X.p) : ''} · 2 ${pct(r.probs['2']&&r.probs['2'].p)}${r.picks.length ? ' · Pick: '+esc(r.picks[0].label)+' @'+f2(r.picks[0].odds) : ''}</div></div>
      ${r.settled ? `<span class="badge ${r.picks[0] ? (r.picks[0].res ? '' : 'red') : 'gray'}">${r.score.join('-')}</span>` : '<span class="badge gold">Pendiente</span>'}</div>`).join('') : '<div class="sm mut" style="margin-top:6px">Las predicciones se registran automáticamente al consultar los pronósticos.</div>'}</div>
    <div class="foot-note">El aprendizaje automático puede mejorar métricas, pero no elimina la incertidumbre ni garantiza que no haya fallos.</div>`;
}

/* ================= PLANES ================= */
function vPlans(){
  setTop({title:'Planes Premium', sub:'Accede a todo el poder de la IA', back:true});
  return `<div class="banner" style="background-image:url(img/crown.jpg);height:170px"><div class="in" style="text-align:center"><div class="b gold-t" style="font-size:20px">Acceso Elite incluido</div></div></div>
    <div class="info">En esta versión todas las funciones Elite están desbloqueadas sin coste. Los pagos con Google Play Billing solo pueden activarse cuando la app se publique en Google Play; hasta entonces los botones de compra están desactivados.</div>
    <div class="grid3">${[['Semanal','7 días','6,99 €'],['Mensual','30 días','14,99 €'],['Anual','365 días','49,99 €']].map(([n,d,p],i) => `<div class="plan ${i===1?'pop':''}">${i===1?'<span class="badge gold">Más popular</span>':''}<div class="b" style="margin-top:4px">${n}</div><div class="xs mut">${d}</div><div class="b gold-t" style="font-size:18px;margin:8px 0">${p}</div><button class="btn sm gold" disabled data-a="nopay">Activar</button></div>`).join('')}</div>
    <div class="xs mut" style="text-align:center;margin-top:6px">Precios previstos para la publicación en Google Play.</div>
    <div class="card" style="margin-top:12px">${['Pronósticos con IA auditada','Combinadas con probabilidad conjunta','Odds Radar con historial','Estadísticas avanzadas','Sin anuncios'].map(t => `<div class="chk"><i>✓</i><span class="sm">${t}</span></div>`).join('')}</div>
    <button class="btn gold block" data-go="#/picks">Usar funciones Elite ahora ›</button>`;
}

/* ================= FUENTES ================= */
function vSources(){
  setTop({title:'Fuentes y estado', sub:'Salud de los proveedores', back:true});
  const nm = {'espn':'ESPN · marcadores, partidos y resúmenes', 'espn-standings':'ESPN · clasificaciones', 'espn-news':'ESPN · noticias', 'tsdb':'TheSportsDB · fichas de equipos (clave pública)', 'openligadb':'OpenLigaDB · verificación cruzada Bundesliga'};
  const keys = Object.keys(nm);
  return `<div class="info">Datos públicos de ESPN (sin clave), complementados con TheSportsDB y OpenLigaDB, también sin registro. Cuotas de DraftKings y Bet365 tal como las publica ESPN. Cobertura real: ${LEAGUES.length} competiciones (${Object.entries(REGIONS).map(([r, rn]) => rn + ' ' + LEAGUES.filter(l => l.r === r).length).join(' · ')}). Si un feed cae se muestra aviso y los últimos datos, nunca datos inventados.</div>
    ${keys.map(k => { const h = HEALTH[k] || {}; const ok = h.lastOk && (!h.lastFail || h.lastOk > h.lastFail);
      return `<div class="card"><div class="row"><span class="dot" style="background:${!h.lastOk && !h.lastFail ? 'var(--mut)' : ok ? 'var(--em)' : 'var(--red)'}"></span><b class="grow sm">${nm[k]}</b><span class="badge ${ok?'':'red'}">${!h.lastOk && !h.lastFail ? 'Sin uso aún' : ok ? 'Operativo' : 'Incidencia'}</span></div>
      <div class="xs mut" style="margin-top:6px">Última respuesta correcta: ${ago(h.lastOk)}${h.ms ? ' · latencia '+h.ms+' ms' : ''} · OK ${h.ok||0} · errores ${h.fail||0}${h.err ? ' · último error: '+esc(h.err) : ''}</div></div>`; }).join('')}
    <div class="card"><b>Tipsters externos</b><div class="xs mut" style="margin-top:6px">22 plataformas documentadas. Ninguna ofrece API pública autorizada: integración mediante enlace externo, sin copiar contenido.</div></div>
    <div class="card"><b>Interfaz</b><div class="xs mut" style="margin-top:6px">La aplicación carga su interfaz online y se actualiza automáticamente sin reinstalar. Sin conexión usa la copia integrada en la APK.</div></div>`;
}

/* ================= CONFIGURACIÓN ================= */
function vSettings(){
  setTop({title:'Configuración', back:true});
  const sw = (k, on) => `<button class="switch ${on?'on':''}" data-a="toggle" data-k="${k}"></button>`;
  const opt = (k, vals, fmt) => `<select data-a="setsel" data-k="${k}">${vals.map(v => `<option value="${v}" ${S[k]==v?'selected':''}>${fmt(v)}</option>`).join('')}</select>`;
  return `<div class="card"><b>General</b>
    <div class="list-i"><div class="grow sm">Notificaciones de alertas</div>${sw('notif', S.notif)}</div>
    <label class="f">Actualización automática</label>${opt('refresh', [15,30,60,120], v => 'Cada '+v+' segundos')}
    <label class="f">Idioma</label><select disabled><option>Español</option></select><div class="xs mut" style="margin-top:4px">Solo español disponible en esta versión.</div></div>
    <div class="card"><b>Pronósticos y combinadas</b>
    <div class="list-i"><div class="grow sm">👑 Mostrar opciones más probables bajo cada partido</div>${sw('safeOn', S.safeOn)}</div>
    <label class="f">Valor esperado mínimo para recomendar</label>${opt('evMin', [0, 0.02, 0.05, 0.08], v => '≥ '+(v*100)+'%')}
    <label class="f">Cuota mínima total de combinadas</label>${opt('minOdds', [1.5, 2, 3, 5, 10, 20, 50, 120], v => f2(v))}
    <label class="f">Cuota mínima por selección (picks, más probables y combinadas)</label>${opt('minPick', [1.2, 1.3, 1.4, 1.5], v => f2(v))}
    <label class="f">Máximo de selecciones del mismo partido</label>${opt('maxSameMatch', [1,2,3,4], v => v)}
    <label class="f">Máximo de propuestas visibles</label>${opt('maxProps', [5,10,20], v => v)}</div>
    <div class="card"><b>Ligas y deportes</b><div class="xs mut" style="margin-top:4px">${S.leagues.length} de ${LEAGUES.length} competiciones activas</div>${Object.entries(REGIONS).map(([r, rn]) => { const ls = LEAGUES.filter(l => l.r === r); const n = ls.filter(l => S.leagues.includes(l.k)).length;
      return `<details style="margin-top:8px" ${window.OPENREG === r ? 'open' : ''}><summary class="sm b" style="padding:8px 0;cursor:pointer">${rn} <span class="xs mut">(${n}/${ls.length})</span></summary>${ls.map(l => `<div class="list-i"><div class="grow sm">${l.f} ${esc(l.n)}</div>${sw('lg:'+l.k, S.leagues.includes(l.k))}</div>`).join('')}</details>`; }).join('')}</div>
    <div class="card"><b>Datos locales</b><div class="xs mut" style="margin:6px 0">Historial de cuotas: ${Object.keys(ODDS).length} partidos · predicciones: ${Object.keys(PLOG).length} · apuestas: ${BETS.length}</div><button class="btn ghost block" data-a="wipe">Borrar caché de datos</button></div>`;
}
function vLegal(){
  setTop({title:'Juego responsable y legal', back:true});
  return `<div class="card"><b>Solo mayores de 18 años</b><div class="sm" style="margin-top:6px">SPORTS AI ELITE es una herramienta de análisis deportivo y estadístico con fines informativos. No acepta apuestas, no gestiona dinero y no garantiza resultados ni beneficios. Ningún pronóstico es seguro.</div></div>
    <div class="card"><b>Ayuda</b><div class="sm" style="margin-top:6px">Si el juego deja de ser un entretenimiento, pide ayuda.</div><button class="btn sm" style="margin-top:8px" data-a="ext" data-u="https://www.jugarbien.es">Jugarbien.es ↗</button></div>
    <div class="card"><b>Privacidad (RGPD)</b><div class="sm" style="margin-top:6px">Tus datos (perfil, apuestas guardadas, ajustes) se almacenan solo en este dispositivo. La app no tiene servidores propios que recojan datos personales; solo consulta datos deportivos públicos de ESPN. Puedes borrarlos en Configuración o cerrando sesión.</div></div>
    <div class="card"><b>Fuentes y marcas</b><div class="sm" style="margin-top:6px">Datos deportivos y cuotas: ESPN (DraftKings, Bet365). Fichas de equipos: TheSportsDB. Verificación Bundesliga: OpenLigaDB. Las marcas de tipsters y casas pertenecen a sus propietarios; se enlazan sin afiliación.</div></div>`;
}
function vHelp(){
  setTop({title:'Ayuda y soporte', back:true});
  const f = (q, a) => `<div class="card"><b class="sm">${q}</b><div class="sm mut" style="margin-top:6px">${a}</div></div>`;
  return f('¿Necesito claves API o configurar algo?','No. Todo funciona al abrir la app: los datos se obtienen de fuentes públicas sin clave.')
    + f('¿Cada cuánto se actualiza?', `Los datos se refrescan solos cada ${S.refresh} s (configurable). La interfaz se actualiza online sin reinstalar la APK.`)
    + f('¿Por qué a veces no hay picks?','El modelo solo recomienda si la cuota ofrece valor esperado positivo con incertidumbre aceptable. No fuerza picks diarios.')
    + f('¿Cómo se calcula una combinada?','Partidos distintos se multiplican; selecciones del mismo partido se calculan juntas sobre la matriz de marcadores Poisson para tener en cuenta la correlación.')
    + f('¿Las alertas funcionan con la app cerrada?','Las alertas de goles e inicio se comprueban mientras la app está abierta o en segundo plano reciente.')
    + f('¿De dónde salen los tipsters?','Son enlaces a las plataformas oficiales. Sin API autorizada no se copian sus datos ni se inventan estadísticas.');
}
function vOnboard(){
  setTop(null);
  document.getElementById('tabbar').style.display = 'none';
  return `<div class="hero" style="background-image:url(img/hero.jpg);min-height:330px"><div class="in"><div class="crown">👑</div><div class="brand">SPORTS AI<br>ELITE</div><div class="brand-sub">La Inteligencia Deportiva Premium</div></div></div>
  <div class="card gold"><b style="font-size:17px">Crea tu perfil</b><div class="xs mut" style="margin-top:4px">Sin claves ni configuración. Tus datos se guardan en este dispositivo.</div>
    <label class="f">Nombre o alias</label><input id="oname" maxlength="24" placeholder="SportFan_Elite">
    <label class="row sm" style="margin-top:12px;gap:10px"><input type="checkbox" id="o18" style="width:20px;height:20px"> Soy mayor de 18 años</label>
    <label class="row sm" style="margin-top:8px;gap:10px"><input type="checkbox" id="oterms" style="width:20px;height:20px"> Acepto que es contenido informativo sin garantías y la política de privacidad</label>
    <button class="btn gold block" style="margin-top:14px" data-a="onboard">Entrar ›</button></div>`;
}

/* SPORTS AI ELITE - router, acciones y actualización automática */
'use strict';
let RT = 0, CUR = '';
const SCROLL = {};
if('scrollRestoration' in history) history.scrollRestoration = 'manual';
const ROUTES = {
  home:{f:vHome, tab:'home', live:true}, picks:{f:vPicks, tab:'picks', live:true}, live:{f:vLive, tab:'live', live:true},
  combos:{f:vCombos, tab:'combos', live:true}, more:{f:vMore, tab:'more'}, match:{f:vMatch, tab:null, live:true, parts:true},
  tipsters:{f:vTipsters, tab:'more'}, bots:{f:vBots, tab:'more'}, stats:{f:vStats, tab:'more'}, radar:{f:vRadar, tab:'more', live:true}, profile:{f:vProfile, tab:'more'},
  mybets:{f:vMyBets, tab:'more'}, audit:{f:vAudit, tab:'more'}, plans:{f:vPlans, tab:'more'}, sources:{f:vSources, tab:'more', live:true},
  settings:{f:vSettings, tab:'more'}, leagues:{f:vLeagues, tab:'picks', live:true}, league:{f:vLeague, tab:'picks', live:true, parts:true}, combo:{f:vCombo, tab:'combos', live:true, parts:true}, history:{f:vHistory, tab:'picks', live:true}, legal:{f:vLegal, tab:'more'}, help:{f:vHelp, tab:'more'},
};
function parseHash(){
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [path, qs] = h.split('?');
  return {parts: path.split('/'), q: Object.fromEntries(new URLSearchParams(qs || ''))};
}
async function render(soft){
  const my = ++RT;
  if(!USER){ $view.innerHTML = vOnboard(); return; }
  document.getElementById('tabbar').style.display = '';
  const {parts, q} = parseHash();
  const r = ROUTES[parts[0]] || ROUTES.home;
  const key = location.hash;
  const changed = key !== CUR; if(changed && CUR) SCROLL[CUR] = LASTY; CUR = key;
  document.querySelectorAll('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === r.tab));
  if(changed && !soft){ $view.innerHTML = loading(); window.scrollTo(0, 0); }
  try{
    const html = await (r.parts ? r.f(parts, q) : r.f(q));
    if(my !== RT) return;
    const y = window.scrollY;
    if(soft){
      // no re-renderizar si el usuario está escribiendo
      if(document.activeElement && ['INPUT','SELECT'].includes(document.activeElement.tagName)) return;
      if($view.innerHTML !== html){ $view.innerHTML = html; window.scrollTo(0, y); }
    } else {
      $view.innerHTML = html;
      const ty = SCROLL[key];
      if(ty){ const go = () => { if(CUR === key) window.scrollTo(0, ty); }; requestAnimationFrame(go); setTimeout(go, 120); setTimeout(go, 400); }
    }
    if(parts[0] === 'leagues') applyLgFilter();
  }catch(e){
    console.error(e);
    if(my !== RT) return;
    if(!soft) $view.innerHTML = `<div class="err">Error cargando la pantalla: ${esc(e.message)}. Comprueba tu conexión; se reintentará automáticamente.</div><button class="btn block" data-a="reload">Reintentar</button>`;
  }
}
let LASTY = 0;
window.addEventListener('scroll', () => { LASTY = window.scrollY; }, {passive:true});
window.addEventListener('hashchange', () => render(false));
document.addEventListener('input', e => { if(e.target.id === 'lgsearch') applyLgFilter(); });

/* ---------- acciones ---------- */
const ACT = {
  back(){ if(history.length > 1) history.back(); else location.hash = '#/home'; },
  reload(){ render(false); },
  ext(el){ Native.open(el.dataset.u); },
  fav(el){ const k = el.dataset.k; if(FAVS[k]) delete FAVS[k]; else FAVS[k] = Date.now(); LS.set('favs', FAVS); toast(FAVS[k] ? 'Partido guardado ★' : 'Eliminado de guardados'); render(true); },
  alert(el){ const k = el.dataset.k; if(ALERTS[k]) delete ALERTS[k]; else { ALERTS[k] = Date.now(); if(!S.notif){ S.notif = true; saveSettings(); } } LS.set('alerts', ALERTS); syncNativeAlerts(); toast(ALERTS[k] ? '🔔 Alertas activadas: inicio, goles y final' : 'Alertas desactivadas'); render(true); },
  addleg(el){
    const leg = REG.legs[+el.dataset.k]; if(!leg) return;
    if(!leg.odds){ toast('Sin cuota disponible para esta selección'); return; }
    const i = SLIP.findIndex(l => l.lg === leg.lg && l.id === leg.id && l.mk === leg.mk);
    if(i >= 0){ SLIP.splice(i, 1); saveSlip(); toast('Quitada de la combinada'); render(true); return; }
    const c = legConflict(SLIP, leg); if(c){ toast(c); return; }
    SLIP.push(leg); saveSlip(); const cc = comboCalc(SLIP); toast(`Añadida · ${SLIP.length} sel. · cuota ${f2(cc.odds)}`); render(true);
  },
  rmleg(el){ SLIP.splice(+el.dataset.i, 1); saveSlip(); render(true); },
  clearslip(){ SLIP = []; saveSlip(); render(true); },
  loadcombo(el){ const legs = REG.combos[+el.dataset.k]; if(!legs) return; SLIP = legs.map(l => Object.assign({}, l)); saveSlip(); toast('Combinada cargada en tu boleto'); render(true); window.scrollTo(0, 0); },
  saveslip(){ if(!SLIP.length) return; BETS.push({t: Date.now(), legs: SLIP.map(l => ({lg:l.lg, id:l.id, date:l.date, n:l.n, mk:l.mk, label:l.label, odds:l.odds, p:l.p, res:null}))}); saveBets(); SLIP = []; saveSlip(); toast('Guardada en Mis apuestas ✓'); render(true); },
  savepick(el){ const l = REG.legs[+el.dataset.k]; if(!l) return; BETS.push({t: Date.now(), legs:[{lg:l.lg, id:l.id, date:l.date, n:l.n, mk:l.mk, label:l.label, odds:l.odds, p:l.p, res:null}]}); saveBets(); toast('Guardado en Mis apuestas ✓'); },
  rmbet(el){ if(!confirm('¿Eliminar esta apuesta del registro?')) return; BETS.splice(+el.dataset.i, 1); saveBets(); render(true); },
  minodds(){ sheet(`<b style="font-size:17px">Cuota total mínima · estrategia de valor</b><div class="xs mut" style="margin:4px 0 12px">Las propuestas automáticas solo mostrarán combinadas con cuota total igual o superior. Cuotas ≥ 120 se marcan como muy alta varianza.</div>
    <div class="grid3">${[1.5,2,3,5,10,20,50,120,250].map(v => `<button class="btn ${S.minOdds==v?'gold':'ghost'}" data-a="setmin" data-v="${v}">${f2(v)}</button>`).join('')}</div>
    <b style="display:block;margin-top:16px">Cuota total mínima · estrategia más probable</b><div class="grid3" style="margin-top:8px">${[1.5,2,2.5,3,4,5].map(v => `<button class="btn ${(S.minOddsSafe||2)==v?'gold':'ghost'}" data-a="setminsafe" data-v="${v}">${f2(v)}</button>`).join('')}</div>
    <b style="display:block;margin-top:16px">Cuota mínima por selección</b><div class="xs mut" style="margin:4px 0 10px">No se proponen selecciones por debajo de esta cuota (mínimo 1.20).</div><div class="grid3">${[1.2,1.3,1.4,1.5].map(v => `<button class="btn ${(S.minPick||1.2)==v?'gold':'ghost'}" data-a="setminpick" data-v="${v}">${f2(v)}</button>`).join('')}</div>`); },
  setminsafe(el){ S.minOddsSafe = +el.dataset.v; saveSettings(); closeSheet(); render(true); },
  setminpick(el){ S.minPick = +el.dataset.v; saveSettings(); closeSheet(); render(true); },
  stakeset(){ sheet(`<b style="font-size:17px">Importe de referencia</b><div class="xs mut" style="margin:4px 0 12px">Solo sirve para calcular el posible retorno. La app no realiza apuestas.</div><div class="grid3">${[1,2,5,10,20,50].map(v => `<button class="btn ${(+S.stake||10)==v?'gold':'ghost'}" data-a="setstake" data-v="${v}">${v} €</button>`).join('')}</div>`); },
  setstake(el){ S.stake = +el.dataset.v; saveSettings(); closeSheet(); render(true); },
  setmin(el){ S.minOdds = +el.dataset.v; saveSettings(); closeSheet(); render(true); },
  cmp(el){ const n = el.dataset.n; const i = CMP.indexOf(n); if(i >= 0) CMP.splice(i, 1); else { if(CMP.length >= 3){ toast('Máximo 3 plataformas'); return; } CMP.push(n); } render(true); if(CMP.length >= 2) toast('Abre la pestaña Comparar'); },
  cmpclear(){ CMP = []; render(true); },
  tennisinfo(){ sheet(`<b>Tenis</b><div class="sm mut" style="margin-top:8px">La fuente pública ofrece cuadros y resultados de partidos ATP/WTA (en Directo e Inicio), pero no clasificaciones por equipos ni estadísticas por jugador suficientes. Dato no disponible: no se muestran datos inventados.</div><button class="btn block" style="margin-top:12px" data-a="closesheet">Entendido</button>`); },
  closesheet(){ closeSheet(); },
  nopay(){ toast('Pagos disponibles al publicar en Google Play. Elite ya está activo.'); },
  savename(){ const v = document.getElementById('pname').value.trim(); if(!v){ toast('Escribe un nombre'); return; } USER.name = v; LS.set('user', USER); toast('Perfil actualizado'); render(false); },
  logout(){ if(!confirm('¿Cerrar sesión? Se borrará el perfil de este dispositivo (tus apuestas guardadas se conservan).')) return; USER = null; LS.del('user'); render(false); },
  onboard(){
    const n = document.getElementById('oname').value.trim();
    if(!n){ toast('Escribe tu nombre o alias'); return; }
    if(!document.getElementById('o18').checked){ toast('Debes ser mayor de 18 años'); return; }
    if(!document.getElementById('oterms').checked){ toast('Debes aceptar las condiciones'); return; }
    USER = {name: n, t: Date.now()}; LS.set('user', USER); location.hash = '#/home'; render(false);
  },
  toggle(el){
    const k = el.dataset.k;
    if(k.startsWith('lg:')){ const l = k.slice(3); window.OPENREG = LG[l] && LG[l].r; const i = S.leagues.indexOf(l); if(i >= 0){ if(S.leagues.length === 1){ toast('Debe quedar al menos una liga'); return; } S.leagues.splice(i, 1); } else S.leagues.push(l); }
    else S[k] = !S[k];
    saveSettings(); render(true);
  },
  recal(){
    const r = recalibrate();
    if(!r.ok){ sheet(`<b>Recalibración</b><div class="sm mut" style="margin-top:8px">${esc(r.msg)}</div><button class="btn block" style="margin-top:12px" data-a="closesheet">Entendido</button>`); return; }
    sheet(`<b>Resultado de validación</b><table class="tbl" style="margin-top:10px"><tr><th></th><th>Activo</th><th>Candidato</th></tr><tr><td class="l">Peso modelo</td><td>${Math.round(r.wCur*100)}%</td><td>${Math.round(r.wNew*100)}%</td></tr><tr><td class="l">Log loss (fuera de muestra)</td><td>${r.llCur.toFixed(4)}</td><td class="b">${r.llNew.toFixed(4)}</td></tr></table>
      <div class="xs mut" style="margin-top:8px">Entrenamiento: ${r.train} partidos · Validación: ${r.test} partidos posteriores.</div>
      ${r.better ? `<button class="btn block" style="margin-top:12px" data-a="deploy" data-w="${r.wNew}">Desplegar candidato</button>` : '<div class="info" style="margin-top:12px">El candidato no mejora al modelo activo fuera de muestra. Se mantiene el modelo actual.</div>'}
      <button class="btn ghost block" style="margin-top:8px" data-a="closesheet">Cerrar</button>`);
  },
  deploy(el){ deployModel(+el.dataset.w); closeSheet(); toast('Nuevo modelo desplegado. Puedes hacer rollback.'); render(false); },
  rollback(el){ rollbackModel(+el.dataset.i); toast('Modelo activado: '+MODEL().v); render(false); },
  wipe(){ if(!confirm('¿Borrar caché de datos deportivos? (Perfil, apuestas y predicciones se conservan)')) return; LS.prune(); Object.keys(localStorage).filter(k => k.startsWith('sai_st:')).forEach(k => localStorage.removeItem(k)); MEM.clear(); toast('Caché borrada'); render(false); },
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-a]');
  if(a && a.tagName !== 'SELECT'){ e.preventDefault(); e.stopPropagation(); if(a.disabled) return; const f = ACT[a.dataset.a]; if(f) f(a, e); return; }
  const g = e.target.closest('[data-go]');
  if(g){ e.preventDefault(); location.hash = g.dataset.go; }
});
document.addEventListener('change', e => {
  const el = e.target;
  if(el.dataset.a === 'setsel'){ const k = el.dataset.k; S[k] = isNaN(+el.value) ? el.value : +el.value; saveSettings(); toast('Guardado'); if(k === 'refresh') startTimers(); }
  if(el.dataset.a === 'lgsel'){ location.hash = '#/stats?lg=' + el.value; }
  if(el.dataset.a === 'teamsel'){ const {q} = parseHash(); q[el.dataset.k] = el.value; location.hash = '#/stats?' + new URLSearchParams(q).toString(); }
});

/* ---------- actualización automática y alertas ---------- */
let T1 = null, T2 = null;
const LAST = LS.get('alertstate', {});
async function checkAlerts(){
  if(!S.notif || !Object.keys(ALERTS).length) return;
  try{
    const d = await loadDay(0);
    d.evs.forEach(e => {
      const k = e.lg+':'+e.id; if(!ALERTS[k]) return;
      const cur = {s: e.state, h: e.home.score, a: e.away.score};
      const prev = LAST[k];
      const name = e.home.name+' vs '+e.away.name;
      if(prev){
        if(prev.s === 'pre' && cur.s === 'in') Native.notify('▶ Empieza '+name, lgName(e.lg));
        if(cur.s === 'in' && (prev.h !== cur.h || prev.a !== cur.a)) Native.notify('⚽ '+e.home.name+' '+cur.h+' - '+cur.a+' '+e.away.name, e.status);
        if(prev.s !== 'post' && cur.s === 'post') Native.notify('🏁 Final: '+e.home.name+' '+cur.h+' - '+cur.a+' '+e.away.name, lgName(e.lg));
      }
      LAST[k] = cur;
    });
    LS.set('alertstate', LAST);
  }catch(e){}
}
function startTimers(){
  clearInterval(T1); clearInterval(T2);
  T1 = setInterval(() => {
    if(document.hidden || !USER) return;
    const {parts} = parseHash(); const r = ROUTES[parts[0]] || ROUTES.home;
    if(r.live && document.getElementById('sheet').classList.contains('hidden')) render(true);
  }, S.refresh*1000);
  T2 = setInterval(() => { checkAlerts(); settleAll().catch(()=>{}); }, 30000);
}
document.addEventListener('visibilitychange', () => { if(!document.hidden && USER) render(true); });
window.addEventListener('online', () => { toast('Conexión recuperada'); render(true); });
window.addEventListener('offline', () => toast('Sin conexión: se muestran los últimos datos'));

function syncNativeAlerts(){
  const list = Object.keys(ALERTS).map(k => { const [lg, id] = k.split(':'); const L = LG[lg]; const e = REG.evs[k]; if(!L) return null;
    return {k, lg, id, sp: L.s, n: e ? e.home.name+' vs '+e.away.name : lgName(lg)}; }).filter(Boolean);
  Native.syncAlerts(list);
}
/* deslizar hacia abajo en la parte superior para actualizar */
(function(){
  let y0 = null, pulled = 0; const ind = document.createElement('div'); ind.id = 'ptr'; ind.textContent = '↻ Suelta para actualizar'; document.body.appendChild(ind);
  addEventListener('touchstart', e => { y0 = window.scrollY <= 0 && document.getElementById('sheet').classList.contains('hidden') ? e.touches[0].clientY : null; pulled = 0; }, {passive:true});
  addEventListener('touchmove', e => { if(y0 == null) return; pulled = e.touches[0].clientY - y0; ind.style.transform = `translate(-50%, ${Math.min(Math.max(pulled - 40, -60), 50)}px)`; ind.style.opacity = pulled > 30 ? 1 : 0; ind.textContent = pulled > 90 ? '↻ Suelta para actualizar' : '↓ Desliza para actualizar'; }, {passive:true});
  addEventListener('touchend', () => { if(y0 != null && pulled > 90){ ind.textContent = 'Actualizando…'; MEM.clear && MEM.clear(); render(true).finally(() => { ind.style.opacity = 0; ind.style.transform = 'translate(-50%,-60px)'; toast('Datos actualizados'); }); } else { ind.style.opacity = 0; ind.style.transform = 'translate(-50%,-60px)'; } y0 = null; });
})();
startTimers();
render(false);
setTimeout(syncNativeAlerts, 6000);
setTimeout(() => { settleAll().then(n => { if(n) toast(n+' resultado(s) liquidado(s) automáticamente'); }).catch(()=>{}); checkAlerts(); }, 4000);

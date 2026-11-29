/* SPORTS AI ELITE - motor de pronósticos SAI (Poisson + mercado), auditoría y combinadas */
'use strict';

/* ---------- versiones del modelo (con rollback) ---------- */
const DEF_MODEL = {v:'SAI-1.0', w:0.35, hadv:1.10, t: Date.parse('2026-11-29T00:00:00Z'), note:'Versión inicial: 35% modelo estadístico, 65% mercado sin margen.'};
let MODELS = LS.get('models', {list:[DEF_MODEL], active:0});
const MODEL = () => MODELS.list[MODELS.active] || DEF_MODEL;
function saveModels(){ LS.set('models', MODELS); }

/* ---------- matemáticas ---------- */
const fact = [1]; for(let i=1;i<=15;i++) fact[i] = fact[i-1]*i;
const pois = (l, k) => Math.exp(-l) * Math.pow(l, k) / fact[k];
function matrix(lh, la, n=10){ const M = []; for(let i=0;i<=n;i++){ M[i] = []; for(let j=0;j<=n;j++) M[i][j] = pois(lh,i)*pois(la,j); } return M; }
function normCdf(x){ const t = 1/(1+0.2316419*Math.abs(x)); const d = 0.3989423*Math.exp(-x*x/2); const p = d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274)))); return x > 0 ? 1-p : p; }

/* predicados de mercado sobre marcador final (i local, j visitante) */
function mkPred(mk){
  if(mk === '1') return (i,j) => i > j;
  if(mk === 'X') return (i,j) => i === j;
  if(mk === '2') return (i,j) => i < j;
  if(mk === '1X') return (i,j) => i >= j;
  if(mk === 'X2') return (i,j) => i <= j;
  if(mk === '12') return (i,j) => i !== j;
  if(mk === 'BTTS') return (i,j) => i > 0 && j > 0;
  if(mk === 'BTTSN') return (i,j) => !(i > 0 && j > 0);
  let m;
  if((m = mk.match(/^O(\d+(\.\d+)?)$/))) { const l = +m[1]; return (i,j) => i + j > l; }
  if((m = mk.match(/^U(\d+(\.\d+)?)$/))) { const l = +m[1]; return (i,j) => i + j < l; }
  if((m = mk.match(/^HO(\d+(\.\d+)?)$/))) { const l = +m[1]; return (i,j) => i > l; }
  if((m = mk.match(/^AO(\d+(\.\d+)?)$/))) { const l = +m[1]; return (i,j) => j > l; }
  return null;
}
function matP(M, preds){ let p = 0; for(let i=0;i<M.length;i++) for(let j=0;j<M[i].length;j++) if(preds.every(f => f(i,j))) p += M[i][j]; return p; }
function mkLabel(mk, ev){
  const u = ev.sp === 'soccer' ? 'goles' : ev.sp === 'hockey' ? 'goles' : 'puntos';
  const H = ev.home.name, A = ev.away.name;
  const m = mk.match(/^([OU]|HO|AO)(\d+(\.\d+)?)$/);
  if(m){ const l = m[2]; if(m[1]==='O') return 'Más de '+l+' '+u; if(m[1]==='U') return 'Menos de '+l+' '+u; if(m[1]==='HO') return H+' más de '+l+' '+u; return A+' más de '+l+' '+u; }
  return ({'1':'Gana '+H, 'X':'Empate', '2':'Gana '+A, '1X':H+' o empate', 'X2':A+' o empate', '12':'No hay empate', 'BTTS':'Ambos marcan: Sí', 'BTTSN':'Ambos marcan: No', 'DNB1':H+' (empate no válido)', 'DNB2':A+' (empate no válido)'})[mk] || mk;
}
const mkShort = mk => ({'1':'1','X':'X','2':'2','1X':'1X','X2':'X2','12':'12','BTTS':'AM Sí','BTTSN':'AM No'})[mk] || mk.replace(/^O/,'+').replace(/^U/,'-');

/* ---------- evaluación de mercado: probabilidades sin margen ---------- */
function bestOdds(ev){
  const b = {};
  (ev.odds||[]).forEach(o => {
    const set = (mk, v) => { if(v && v > 1 && (!b[mk] || v > b[mk].v)) b[mk] = {v, prov: o.prov}; };
    set('1', o.h); set('X', o.d); set('2', o.a);
    if(o.ou){ set('O'+o.ou, o.over); set('U'+o.ou, o.under); }
  });
  return b;
}
function fairFrom(odds){ // odds: array de cuotas
  const inv = odds.map(x => x ? 1/x : 0); const s = inv.reduce((a,b)=>a+b, 0);
  if(!s || inv.some(x => !x)) return null;
  return {p: inv.map(x => x/s), margin: s - 1};
}

/* ---------- modelo por deporte ---------- */
function teamModel(ev, st){
  if(!st || !st.map) return null;
  const H = st.map[String(ev.home.id)], A = st.map[String(ev.away.id)];
  if(!H || !A || !H.gp || !A.gp) return null;
  const gpMin = Math.min(H.gp, A.gp);
  const m = MODEL();
  if(ev.sp === 'soccer'){
    const avg = st.avg || 1.35;
    const sh = (x, gp) => (x*gp + 6) / (gp + 6);
    const attH = sh((H.gf/H.gp)/avg, H.gp), defH = sh((H.ga/H.gp)/avg, H.gp);
    const attA = sh((A.gf/A.gp)/avg, A.gp), defA = sh((A.ga/A.gp)/avg, A.gp);
    const lh = clamp(avg*attH*defA*m.hadv, 0.15, 4.5), la = clamp(avg*attA*defH*(2 - m.hadv)*0.98, 0.15, 4.5);
    const M = matrix(lh, la);
    return {kind:'poisson', lh, la, M, H, A, gpMin,
      p: mk => { const f = mkPred(mk); return f ? matP(M, [f]) : null; },
      joint: mks => matP(M, mks.map(mkPred))};
  }
  // deportes de dos resultados: expectativa pitagórica + log5 + ventaja local
  const ex = {basketball:14, hockey:2.15, football:2.37}[ev.sp] || 2;
  const pyth = r => { const pf = r.gf/r.gp, pa = r.ga/r.gp; return pf && pa ? Math.pow(pf,ex)/(Math.pow(pf,ex)+Math.pow(pa,ex)) : (r.wp || .5); };
  const sh = (p, gp) => (p*gp + .5*5)/(gp+5);
  const a = sh(.5*pyth(H) + .5*(H.wp||.5), H.gp), b = sh(.5*pyth(A) + .5*(A.wp||.5), A.gp);
  let pH = (a - a*b) / (a + b - 2*a*b);
  pH = clamp(pH + ({basketball:.035, hockey:.025, football:.03}[ev.sp] || .03), .03, .97);
  const muH = (H.gf/H.gp + A.ga/A.gp)/2, muA = (A.gf/A.gp + H.ga/H.gp)/2, tot = muH + muA;
  const sd = {basketball:18, football:13.5}[ev.sp];
  const pOver = l => ev.sp === 'hockey' ? (() => { const M = matrix(muH, muA, 14); return matP(M, [(i,j)=>i+j>l]); })() : (sd ? 1 - normCdf((l - tot)/sd) : null);
  return {kind:'2way', pH, tot, H, A, gpMin,
    p: mk => { if(mk==='1') return pH; if(mk==='2') return 1-pH; let r = mk.match(/^O(.+)$/); if(r) return pOver(+r[1]); r = mk.match(/^U(.+)$/); if(r){ const o = pOver(+r[1]); return o==null?null:1-o; } return null; },
    joint: null};
}

/* ---------- análisis de un partido ---------- */
function analyze(ev, st){
  const mod = teamModel(ev, st);
  const odds = bestOdds(ev);
  const w = MODEL().w;
  const res = {ev, mod, odds, markets: [], fair: null, margin: null, reasons: [], unc: null};
  const three = ev.sp === 'soccer';
  // probabilidades de mercado sin margen
  const mfair = {};
  const o = (ev.odds||[])[0];
  if(o){
    const f = three ? fairFrom([o.h, o.d, o.a]) : fairFrom([o.h, o.a]);
    if(f){ res.margin = f.margin; if(three){ mfair['1']=f.p[0]; mfair['X']=f.p[1]; mfair['2']=f.p[2]; } else { mfair['1']=f.p[0]; mfair['2']=f.p[1]; } }
    if(o.ou && o.over && o.under){ const g = fairFrom([o.over, o.under]); if(g){ mfair['O'+o.ou] = g.p[0]; mfair['U'+o.ou] = g.p[1]; res.marginOU = g.margin; } }
  }
  res.fair = mfair;
  const list = three ? ['1','X','2','1X','X2','12','O1.5','O2.5','U2.5','O3.5','U3.5','BTTS','BTTSN'] : ['1','2'];
  Object.keys(odds).forEach(k => { if(!list.includes(k)) list.push(k); });
  if(!three && mod && mod.tot && o && o.ou && !list.includes('O'+o.ou)) list.push('O'+o.ou, 'U'+o.ou);
  // derivar mercado de 1X/X2/12 desde 1X2 justo
  if(mfair['1'] != null && three){ mfair['1X'] = mfair['1'] + mfair['X']; mfair['X2'] = mfair['X'] + mfair['2']; mfair['12'] = mfair['1'] + mfair['2']; }
  const diffs = [];
  list.forEach(mk => {
    const pm = mod ? mod.p(mk) : null;
    const pf = mfair[mk];
    if(pm == null && pf == null) return;
    let p = pm != null && pf != null ? w*pm + (1-w)*pf : (pm != null ? pm : pf);
    if(pm != null && pf != null) diffs.push(Math.abs(pm - pf));
    const od = odds[mk];
    const ev_ = od ? p*od.v - 1 : null;
    res.markets.push({mk, label: mkLabel(mk, ev), pm, pf, p, odds: od ? od.v : null, prov: od ? od.prov : null, implied: od ? 1/od.v : null, ev: ev_});
  });
  // incertidumbre
  const gp = mod ? mod.gpMin : 0;
  const dis = diffs.length ? diffs.reduce((a,b)=>a+b,0)/diffs.length : .1;
  res.unc = clamp(0.025 + (gp ? 0.14/Math.sqrt(gp) : 0.12) + 0.5*dis, 0.03, 0.3);
  res.conf = clamp(10 - res.unc*33, 1, 9.8);
  // razones basadas en datos
  if(mod && mod.kind === 'poisson'){
    res.reasons.push(`Goles esperados (modelo Poisson): ${ev.home.name} ${mod.lh.toFixed(2)} · ${ev.away.name} ${mod.la.toFixed(2)}.`);
    res.reasons.push(`${ev.home.name}: ${(mod.H.gf/mod.H.gp).toFixed(2)} goles a favor y ${(mod.H.ga/mod.H.gp).toFixed(2)} en contra por partido (${mod.H.gp} PJ, ${mod.H.rank ? mod.H.rank+'º' : ''}).`);
    res.reasons.push(`${ev.away.name}: ${(mod.A.gf/mod.A.gp).toFixed(2)} a favor y ${(mod.A.ga/mod.A.gp).toFixed(2)} en contra por partido (${mod.A.gp} PJ, ${mod.A.rank ? mod.A.rank+'º' : ''}).`);
  } else if(mod){
    res.reasons.push(`${ev.home.name}: ${mod.H.w}-${mod.H.l} (${pct(mod.H.wp,0)}), ${(mod.H.gf/mod.H.gp).toFixed(1)} a favor / ${(mod.H.ga/mod.H.gp).toFixed(1)} en contra por partido.`);
    res.reasons.push(`${ev.away.name}: ${mod.A.w}-${mod.A.l} (${pct(mod.A.wp,0)}), ${(mod.A.gf/mod.A.gp).toFixed(1)} a favor / ${(mod.A.ga/mod.A.gp).toFixed(1)} en contra por partido.`);
    if(mod.tot) res.reasons.push(`Total esperado por el modelo: ${mod.tot.toFixed(1)}.`);
  } else res.reasons.push('Sin clasificación suficiente para el modelo estadístico: solo se usa el mercado.');
  if(o) res.reasons.push(`Cuotas ${o.prov} consultadas a las ${hm(new Date())}; margen de la casa ${res.margin != null ? pct(res.margin,1) : 'no calculable'}.`);
  else res.reasons.push('Cuotas no disponibles en la fuente para este partido: no se calcula valor esperado.');
  res.reasons.push(`Mezcla ${MODEL().v}: ${Math.round(w*100)}% modelo estadístico + ${Math.round((1-w)*100)}% mercado sin margen.`);
  // recomendaciones de valor
  res.picks = res.markets.filter(m => m.odds && m.ev != null && m.ev >= S.evMin && (m.p - m.implied) >= 0.015 && m.p >= 0.25 && m.odds >= 1.25 && m.odds <= 6 && m.pm != null && m.pf != null && Math.abs(m.pm - m.pf) <= 0.15 && res.unc <= 0.15 && ev.state === 'pre')
    .sort((a,b) => b.ev - a.ev);
  return res;
}

/* ---------- picks del día ---------- */
async function standingsFor(evs){
  const lks = [...new Set(evs.map(e => e.lg))].filter(k => LG[k].s !== 'tennis');
  const out = {};
  await pool(lks, 8, async k => { out[k] = await loadStandings(k); });
  return out;
}
async function buildPicks(evs){
  const st = await standingsFor(evs);
  const A = evs.filter(e => e.state === 'pre').map(e => analyze(e, st[e.lg]));
  A.forEach(logPrediction);
  const picks = [];
  A.forEach(a => { if(a.picks.length) picks.push({a, m: a.picks[0]}); });
  picks.sort((x,y) => y.m.ev - x.m.ev);
  return {analyses: A, picks, st};
}

/* ---------- registro de predicciones (antes del evento) y auditoría ---------- */
let PLOG = LS.get('plog', {});
(function prunePlog(){ const now = Date.now(); let ch = false;
  Object.entries(PLOG).forEach(([k, r]) => { if(!r.settled && now - new Date(r.date).getTime() > 7*86400e3){ delete PLOG[k]; ch = true; } });
  const ks = Object.keys(PLOG).sort((a, b) => new Date(PLOG[b].date) - new Date(PLOG[a].date));
  ks.slice(3000).forEach(k => { delete PLOG[k]; ch = true; });
  if(ch) LS.set('plog', PLOG); })();
function logPrediction(a){
  const ev = a.ev; if(ev.state !== 'pre' || !a.mod) return;
  if(new Date(ev.date).getTime() < Date.now()) return;
  const k = ev.lg+':'+ev.id;
  const prev = PLOG[k];
  const probs = {}; ['1','X','2'].forEach(mk => { const m = a.markets.find(x => x.mk === mk); if(m) probs[mk] = {p:+m.p.toFixed(4), pm: m.pm!=null?+m.pm.toFixed(4):null, pf: m.pf!=null?+m.pf.toFixed(4):null}; });
  const pk = a.picks.slice(0,3).map(m => ({mk:m.mk, label:m.label, p:+m.p.toFixed(4), odds:m.odds, prov:m.prov, ev:+m.ev.toFixed(4)}));
  PLOG[k] = {lg: ev.lg, sp: ev.sp, id: ev.id, date: ev.date, n: ev.home.name+' vs '+ev.away.name, t: prev ? prev.t : Date.now(), up: Date.now(), v: MODEL().v, w: MODEL().w,
    probs, picks: pk, inputs: a.mod.kind === 'poisson' ? {lh:+a.mod.lh.toFixed(3), la:+a.mod.la.toFixed(3), gp:a.mod.gpMin} : {pH:+a.mod.pH.toFixed(3), gp:a.mod.gpMin}, settled: false};
  clearTimeout(logPrediction._t); logPrediction._t = setTimeout(() => LS.set('plog', PLOG), 1200);
}
function evalMk(mk, gh, ga){
  if(mk === 'DNB1') return gh === ga ? null : gh > ga;
  if(mk === 'DNB2') return gh === ga ? null : ga > gh;
  const f = mkPred(mk); if(!f) return null;
  const m = mk.match(/^[OU](\d+(\.\d+)?)$/); if(m && gh + ga === +m[1]) return null; // push
  return f(gh, ga);
}
async function settleAll(){
  const pend = [];
  Object.entries(PLOG).forEach(([k, r]) => { if(!r.settled && new Date(r.date).getTime() < Date.now() - 2.5*3600e3) pend.push(r); });
  BETS.forEach(b => b.legs.forEach(l => { if(l.res == null && new Date(l.date).getTime() < Date.now() - 2.5*3600e3) pend.push(l); }));
  if(!pend.length) return 0;
  const days = {}; pend.forEach(r => { const L = LG[r.lg]; const d = new Date(r.date);
    const ds = L.s === 'soccer' ? [d] : [addDays(d,-1), d]; ds.forEach(x => days[r.lg+'|'+ymd(x)] = 1); });
  const found = {};
  await pool(Object.keys(days), 4, async key => { const [lg, ds] = key.split('|'); const r = await loadScoreboard(lg, ds, 600); (r.evs||[]).forEach(e => found[lg+':'+e.id] = e); });
  let n = 0;
  Object.entries(PLOG).forEach(([k, r]) => {
    if(r.settled) return; const e = found[k]; if(!e || !e.done) return;
    const gh = parseFloat(e.home.score), ga = parseFloat(e.away.score); if(isNaN(gh) || isNaN(ga)) return;
    r.settled = true; r.score = [gh, ga]; r.out = gh > ga ? '1' : gh < ga ? '2' : 'X';
    r.picks.forEach(p => { p.res = evalMk(p.mk, gh, ga); }); n++;
  });
  BETS.forEach(b => { b.legs.forEach(l => { if(l.res != null) return; const e = found[l.lg+':'+l.id]; if(!e || !e.done) return;
    const gh = parseFloat(e.home.score), ga = parseFloat(e.away.score); if(isNaN(gh)) return; const r = evalMk(l.mk, gh, ga); l.res = r === null ? 'void' : r ? 'win' : 'loss'; l.score = gh+'-'+ga; n++; });
    if(b.legs.every(l => l.res != null)) b.res = b.legs.some(l => l.res === 'loss') ? 'loss' : 'win'; });
  LS.set('plog', PLOG); saveBets();
  return n;
}
function auditStats(filter){
  const rows = Object.values(PLOG).filter(r => r.settled && r.probs && r.probs['1'] && (!filter || filter(r)));
  let brier = 0, ll = 0, hit = 0, nB = 0, nTw = 0;
  const cal = Array.from({length:10}, () => ({n:0, p:0, y:0}));
  rows.forEach(r => {
    const keys = r.probs['X'] ? ['1','X','2'] : ['1','2'];
    const ps = keys.map(k => r.probs[k].p);
    if(!r.probs['X'] && r.out === 'X') return;
    keys.forEach((k, i) => { const y = r.out === k ? 1 : 0; brier += Math.pow(ps[i]-y, 2); const b = Math.min(9, Math.floor(ps[i]*10)); cal[b].n++; cal[b].p += ps[i]; cal[b].y += y; });
    const pOut = r.probs[r.out] ? r.probs[r.out].p : 1e-6; ll += -Math.log(Math.max(pOut, 1e-6));
    const best = keys[ps.indexOf(Math.max(...ps))]; if(best === r.out) hit++;
    nB++;
  });
  const picks = rows.flatMap(r => r.picks.filter(p => p.res != null).map(p => ({...p, date: r.date, lg: r.lg, n: r.n})));
  picks.sort((a,b) => new Date(a.date) - new Date(b.date));
  let units = 0, peak = 0, dd = 0, won = 0;
  picks.forEach(p => { units += p.res ? (p.odds - 1) : -1; if(p.res) won++; peak = Math.max(peak, units); dd = Math.max(dd, peak - units); });
  return {n: nB, hit: nB ? hit/nB : null, brier: nB ? brier/nB : null, ll: nB ? ll/nB : null, cal,
    picks: picks.length, won, roi: picks.length ? units/picks.length : null, units, dd, registered: Object.keys(PLOG).length, rows};
}
/* recalibración por lotes con validación temporal fuera de muestra */
function recalibrate(){
  const rows = Object.values(PLOG).filter(r => r.settled && r.probs && r.probs['1'] && r.probs['1'].pm != null && r.probs['1'].pf != null)
    .sort((a,b) => new Date(a.date) - new Date(b.date));
  if(rows.length < 30) return {ok:false, msg:`Se necesitan al menos 30 predicciones liquidadas con modelo y mercado (hay ${rows.length}).`};
  const cut = Math.floor(rows.length*0.7), train = rows.slice(0, cut), test = rows.slice(cut);
  const loss = (set, w) => set.reduce((s, r) => { const k = r.out; const x = r.probs[k]; if(!x) return s; const p = w*x.pm + (1-w)*x.pf; return s - Math.log(Math.max(p, 1e-6)); }, 0) / set.length;
  let best = MODEL().w, bl = Infinity;
  for(let w=0; w<=1.0001; w+=0.05){ const l = loss(train, w); if(l < bl){ bl = l; best = +w.toFixed(2); } }
  const cur = loss(test, MODEL().w), cand = loss(test, best);
  return {ok:true, train: train.length, test: test.length, wCur: MODEL().w, wNew: best, llCur: cur, llNew: cand, better: cand < cur - 0.002};
}
function deployModel(w){
  const n = MODELS.list.length;
  MODELS.list.push({v:'SAI-1.'+n, w, hadv: MODEL().hadv, t: Date.now(), note:`Recalibrado por lotes: peso del modelo ${Math.round(w*100)}%.`});
  MODELS.active = MODELS.list.length - 1; saveModels();
}
function rollbackModel(i){ MODELS.active = i; saveModels(); }

/* ---------- combinadas ---------- */
let SLIP = LS.get('slip', []);
function saveSlip(){ LS.set('slip', SLIP); }
let BETS = LS.get('bets', []);
function saveBets(){ LS.set('bets', BETS); }
// leg: {lg,id,sp,date,n,mk,label,p,pm,odds,prov,lh,la}
function legFrom(a, m){
  return {lg: a.ev.lg, id: a.ev.id, sp: a.ev.sp, date: a.ev.date, n: a.ev.home.name+' vs '+a.ev.away.name, home:a.ev.home.name, away:a.ev.away.name, logoH:a.ev.home.logo, logoA:a.ev.away.logo,
    mk: m.mk, label: m.label, p: m.p, pm: m.pm, odds: m.odds, prov: m.prov, lh: a.mod && a.mod.lh, la: a.mod && a.mod.la, ev: m.ev};
}
function comboCalc(legs){
  const groups = {};
  legs.forEach(l => (groups[l.lg+':'+l.id] = groups[l.lg+':'+l.id] || []).push(l));
  let p = 1, odds = 1, corrNote = false, missing = false;
  Object.values(groups).forEach(g => {
    g.forEach(l => { if(l.odds) odds *= l.odds; else missing = true; });
    if(g.length === 1){ p *= g[0].p; return; }
    corrNote = true;
    const ind = g.reduce((s,l) => s*l.p, 1);
    if(g[0].lh != null && g.every(l => mkPred(l.mk))){
      const M = matrix(g[0].lh, g[0].la);
      const joint = matP(M, g.map(l => mkPred(l.mk)));
      const indM = g.reduce((s,l) => s * matP(M, [mkPred(l.mk)]), 1);
      const ratio = indM > 0 ? joint/indM : 1;
      p *= Math.min(ind*ratio, Math.min(...g.map(l => l.p)));
    } else p *= Math.min(ind*1.0, Math.min(...g.map(l => l.p)));
  });
  odds = Math.round(odds*100)/100;
  const ev = missing ? null : p*odds - 1;
  const risk = p >= .35 ? {t:'Riesgo moderado', c:'em'} : p >= .15 ? {t:'Riesgo alto', c:'gold'} : p >= .04 ? {t:'Riesgo muy alto', c:'red'} : {t:'Riesgo extremo', c:'red'};
  return {p, odds, ev, risk, corrNote, n: legs.length, highVar: odds >= 120, missing};
}
function legConflict(legs, leg){
  const same = legs.filter(l => l.lg === leg.lg && l.id === leg.id);
  if(same.some(l => l.mk === leg.mk)) return 'Esa selección ya está en la combinada.';
  if(same.length >= S.maxSameMatch) return `Máximo ${S.maxSameMatch} selecciones del mismo partido.`;
  if(same.length && leg.lh == null) return 'En este deporte solo se permite una selección por partido (no hay modelo de correlación).';
  const f = mkPred(leg.mk);
  if(same.length && leg.lh != null){ const M = matrix(leg.lh, leg.la); if(matP(M, [...same.map(l => mkPred(l.mk)), f]) < 0.001) return 'Selecciones incompatibles entre sí en el mismo partido.'; }
  return null;
}
function autoCombos(analyses, sportFilter){
  let pool_ = [];
  analyses.forEach(a => {
    if(sportFilter === 'soccer' && a.ev.sp !== 'soccer') return;
    if(sportFilter === 'other' && a.ev.sp === 'soccer') return;
    if(a.unc > 0.18) return;
    const c = a.markets.filter(m => m.odds && m.pm != null && m.pf != null && Math.abs(m.pm - m.pf) <= 0.10 && m.ev != null && m.ev > -0.03 && m.p >= 0.42).sort((x,y) => (y.ev + y.p*0.1) - (x.ev + x.p*0.1))[0];
    if(c) pool_.push(legFrom(a, c));
  });
  pool_.sort((a,b) => b.ev - a.ev);
  const out = [], keys = new Set();
  const minO = S.minOdds;
  for(let start=0; start<pool_.length && out.length<S.maxProps; start++){
    for(const strat of ['ev','p']){
      const order = [...pool_.slice(start), ...pool_.slice(0,start)].sort((a,b) => strat==='p' ? b.p - a.p : 0);
      const legs = [];
      for(const l of order){ if(legs.length >= 12) break; legs.push(l); const c = comboCalc(legs); if(c.odds >= minO) break; }
      const c = comboCalc(legs);
      if(legs.length < 2 || c.odds < minO) continue;
      const key = legs.map(l => l.lg+l.id+l.mk).sort().join('|'); if(keys.has(key)) continue; keys.add(key);
      out.push({legs, c});
      if(out.length >= S.maxProps) break;
    }
  }
  out.sort((a,b) => b.c.ev - a.c.ev);
  return out;
}

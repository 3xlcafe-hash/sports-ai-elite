/* SPORTS AI ELITE - núcleo de datos (fuentes públicas sin clave) */
'use strict';
const APP_VERSION = '1.5.0';
const BASE = 'https://site.api.espn.com/apis/site/v2/sports/';
const BASE2 = 'https://site.api.espn.com/apis/v2/sports/';

const LEAGUES = [
  {k:'esp.1', s:'soccer', n:'LaLiga', f:'🇪🇸', id:'740', r:'top'},
  {k:'eng.1', s:'soccer', n:'Premier League', f:'🏴', id:'700', r:'top'},
  {k:'ita.1', s:'soccer', n:'Serie A', f:'🇮🇹', id:'730', r:'top'},
  {k:'ger.1', s:'soccer', n:'Bundesliga', f:'🇩🇪', id:'720', r:'top'},
  {k:'fra.1', s:'soccer', n:'Ligue 1', f:'🇫🇷', id:'710', r:'top'},
  {k:'uefa.champions', s:'soccer', n:'Champions League', f:'⭐', id:'775', r:'uefa'},
  {k:'uefa.europa', s:'soccer', n:'Europa League', f:'🟠', id:'776', r:'uefa'},
  {k:'uefa.europa.conf', s:'soccer', n:'Conference League', f:'🟢', id:'20296', r:'uefa'},
  {k:'uefa.champions_qual', s:'soccer', n:'Champions (previa)', f:'⭐', id:'19874', r:'uefa'},
  {k:'uefa.europa_qual', s:'soccer', n:'Europa League (previa)', f:'🟠', id:'19887', r:'uefa'},
  {k:'uefa.super_cup', s:'soccer', n:'Supercopa de Europa', f:'🏆', id:'5462', r:'uefa'},
  {k:'por.1', s:'soccer', n:'Liga Portugal', f:'🇵🇹', id:'715', r:'eur'},
  {k:'ned.1', s:'soccer', n:'Eredivisie', f:'🇳🇱', id:'725', r:'eur'},
  {k:'bel.1', s:'soccer', n:'Pro League', f:'🇧🇪', id:'3901', r:'eur'},
  {k:'tur.1', s:'soccer', n:'Süper Lig', f:'🇹🇷', id:'3946', r:'eur'},
  {k:'sco.1', s:'soccer', n:'Premiership', f:'🏴', id:'735', r:'eur'},
  {k:'gre.1', s:'soccer', n:'Super League', f:'🇬🇷', id:'3955', r:'eur'},
  {k:'aut.1', s:'soccer', n:'Bundesliga Austria', f:'🇦🇹', id:'3907', r:'eur'},
  {k:'sui.1', s:'soccer', n:'Super League Suiza', f:'🇨🇭', id:'3944', r:'eur'},
  {k:'den.1', s:'soccer', n:'Superliga', f:'🇩🇰', id:'3913', r:'eur'},
  {k:'nor.1', s:'soccer', n:'Eliteserien', f:'🇳🇴', id:'3960', r:'eur'},
  {k:'swe.1', s:'soccer', n:'Allsvenskan', f:'🇸🇪', id:'3945', r:'eur'},
  {k:'cze.1', s:'soccer', n:'Liga checa', f:'🇨🇿', id:'5347', r:'eur'},
  {k:'rus.1', s:'soccer', n:'Premier rusa', f:'🇷🇺', id:'3939', r:'eur'},
  {k:'rou.1', s:'soccer', n:'Liga 1 Rumanía', f:'🇷🇴', id:'10747', r:'eur'},
  {k:'cyp.1', s:'soccer', n:'Primera Chipre', f:'🇨🇾', id:'5346', r:'eur'},
  {k:'isr.1', s:'soccer', n:'Premier Israel', f:'🇮🇱', id:'10750', r:'eur'},
  {k:'irl.1', s:'soccer', n:'Premier Irlanda', f:'🇮🇪', id:'3930', r:'eur'},
  {k:'wal.1', s:'soccer', n:'Premier Gales', f:'🏴', id:'3963', r:'eur'},
  {k:'fin.1', s:'soccer', n:'Veikkausliiga', f:'🇫🇮', id:'5315', r:'eur'},
  {k:'esp.2', s:'soccer', n:'LaLiga Hypermotion', f:'🇪🇸', id:'3921', r:'eur2'},
  {k:'eng.2', s:'soccer', n:'Championship', f:'🏴', id:'3914', r:'eur2'},
  {k:'eng.3', s:'soccer', n:'League One', f:'🏴', id:'3915', r:'eur2'},
  {k:'eng.4', s:'soccer', n:'League Two', f:'🏴', id:'3916', r:'eur2'},
  {k:'eng.5', s:'soccer', n:'National League', f:'🏴', id:'3917', r:'eur2'},
  {k:'ita.2', s:'soccer', n:'Serie B', f:'🇮🇹', id:'3931', r:'eur2'},
  {k:'ger.2', s:'soccer', n:'2. Bundesliga', f:'🇩🇪', id:'3927', r:'eur2'},
  {k:'fra.2', s:'soccer', n:'Ligue 2', f:'🇫🇷', id:'3926', r:'eur2'},
  {k:'ned.2', s:'soccer', n:'Eerste Divisie', f:'🇳🇱', id:'3933', r:'eur2'},
  {k:'sco.2', s:'soccer', n:'Championship Escocia', f:'🏴', id:'3940', r:'eur2'},
  {k:'sco.3', s:'soccer', n:'League One Escocia', f:'🏴', id:'3941', r:'eur2'},
  {k:'sco.4', s:'soccer', n:'League Two Escocia', f:'🏴', id:'3942', r:'eur2'},
  {k:'aut.2', s:'soccer', n:'2. Liga Austria', f:'🇦🇹', id:'5345', r:'eur2'},
  {k:'sui.2', s:'soccer', n:'Challenge League', f:'🇨🇭', id:'5363', r:'eur2'},
  {k:'den.2', s:'soccer', n:'1. Division Dinamarca', f:'🇩🇰', id:'5348', r:'eur2'},
  {k:'swe.2', s:'soccer', n:'Superettan', f:'🇸🇪', id:'5362', r:'eur2'},
  {k:'nor.2', s:'soccer', n:'1. Divisjon', f:'🇳🇴', id:'5360', r:'eur2'},
  {k:'esp.copa_del_rey', s:'soccer', n:'Copa del Rey', f:'🇪🇸', id:'3951', r:'cup'},
  {k:'esp.super_cup', s:'soccer', n:'Supercopa de España', f:'🇪🇸', id:'8102', r:'cup'},
  {k:'eng.fa', s:'soccer', n:'FA Cup', f:'🏴', id:'3918', r:'cup'},
  {k:'eng.league_cup', s:'soccer', n:'Carabao Cup', f:'🏴', id:'3920', r:'cup'},
  {k:'eng.charity', s:'soccer', n:'Community Shield', f:'🏴', id:'5329', r:'cup'},
  {k:'ita.coppa_italia', s:'soccer', n:'Coppa Italia', f:'🇮🇹', id:'3956', r:'cup'},
  {k:'ita.super_cup', s:'soccer', n:'Supercoppa Italiana', f:'🇮🇹', id:'8103', r:'cup'},
  {k:'ger.dfb_pokal', s:'soccer', n:'DFB-Pokal', f:'🇩🇪', id:'3954', r:'cup'},
  {k:'ger.super_cup', s:'soccer', n:'Supercopa Alemania', f:'🇩🇪', id:'8101', r:'cup'},
  {k:'fra.coupe_de_france', s:'soccer', n:'Copa de Francia', f:'🇫🇷', id:'3952', r:'cup'},
  {k:'fra.super_cup', s:'soccer', n:'Trofeo de Campeones', f:'🇫🇷', id:'8357', r:'cup'},
  {k:'ned.cup', s:'soccer', n:'Copa KNVB', f:'🇳🇱', id:'3957', r:'cup'},
  {k:'por.taca.portugal', s:'soccer', n:'Taça de Portugal', f:'🇵🇹', id:'20922', r:'cup'},
  {k:'sco.tennents', s:'soccer', n:'Copa de Escocia', f:'🏴', id:'3959', r:'cup'},
  {k:'uefa.nations', s:'soccer', n:'Nations League', f:'🇪🇺', id:'2395', r:'int'},
  {k:'fifa.worldq.uefa', s:'soccer', n:'Clasificación Mundial UEFA', f:'🌍', id:'786', r:'int'},
  {k:'fifa.world', s:'soccer', n:'Mundial', f:'🏆', id:'606', r:'int'},
  {k:'fifa.friendly', s:'soccer', n:'Amistosos internacionales', f:'🤝', id:'3922', r:'int'},
  {k:'caf.nations', s:'soccer', n:'Copa África', f:'🌍', id:'3908', r:'int'},
  {k:'conmebol.libertadores', s:'soccer', n:'Copa Libertadores', f:'🏆', id:'783', r:'ame'},
  {k:'conmebol.sudamericana', s:'soccer', n:'Copa Sudamericana', f:'🏆', id:'5454', r:'ame'},
  {k:'concacaf.champions', s:'soccer', n:'Concacaf Champions Cup', f:'🏆', id:'5699', r:'ame'},
  {k:'usa.1', s:'soccer', n:'MLS', f:'🇺🇸', id:'770', r:'ame'},
  {k:'mex.1', s:'soccer', n:'Liga MX', f:'🇲🇽', id:'760', r:'ame'},
  {k:'arg.1', s:'soccer', n:'Liga Profesional', f:'🇦🇷', id:'745', r:'ame'},
  {k:'bra.1', s:'soccer', n:'Brasileirão', f:'🇧🇷', id:'630', r:'ame'},
  {k:'bra.2', s:'soccer', n:'Brasileirão Serie B', f:'🇧🇷', id:'4007', r:'ame'},
  {k:'col.1', s:'soccer', n:'Primera A', f:'🇨🇴', id:'650', r:'ame'},
  {k:'chi.1', s:'soccer', n:'Primera Chile', f:'🇨🇱', id:'640', r:'ame'},
  {k:'uru.1', s:'soccer', n:'Liga AUF', f:'🇺🇾', id:'680', r:'ame'},
  {k:'ecu.1', s:'soccer', n:'LigaPro', f:'🇪🇨', id:'660', r:'ame'},
  {k:'per.1', s:'soccer', n:'Liga 1 Perú', f:'🇵🇪', id:'670', r:'ame'},
  {k:'par.1', s:'soccer', n:'Primera Paraguay', f:'🇵🇾', id:'3934', r:'ame'},
  {k:'ksa.1', s:'soccer', n:'Saudi Pro League', f:'🇸🇦', id:'21231', r:'world'},
  {k:'jpn.1', s:'soccer', n:'J1 League', f:'🇯🇵', id:'750', r:'world'},
  {k:'chn.1', s:'soccer', n:'Superliga china', f:'🇨🇳', id:'8376', r:'world'},
  {k:'aus.1', s:'soccer', n:'A-League', f:'🇦🇺', id:'3906', r:'world'},
  {k:'ind.1', s:'soccer', n:'Indian Super League', f:'🇮🇳', id:'8316', r:'world'},
  {k:'rsa.1', s:'soccer', n:'Premiership Sudáfrica', f:'🇿🇦', id:'3937', r:'world'},
  {k:'uefa.wchampions', s:'soccer', n:'Champions femenina', f:'⭐', id:'19483', r:'fem'},
  {k:'esp.w.1', s:'soccer', n:'Liga F', f:'🇪🇸', id:'20956', r:'fem'},
  {k:'eng.w.1', s:'soccer', n:'Women\'s Super League', f:'🏴', id:'8097', r:'fem'},
  {k:'usa.nwsl', s:'soccer', n:'NWSL', f:'🇺🇸', id:'8301', r:'fem'},
  {k:'nba', s:'basketball', n:'NBA', f:'🏀', r:'us'},
  {k:'nhl', s:'hockey', n:'NHL', f:'🏒', r:'us'},
  {k:'nfl', s:'football', n:'NFL', f:'🏈', r:'us'},
  {k:'atp', s:'tennis', n:'ATP', f:'🎾', r:'ten'},
  {k:'wta', s:'tennis', n:'WTA', f:'🎾', r:'ten'},
];
const REGIONS = {top:'Top 5 Europa', uefa:'Competiciones UEFA', eur:'Europa · primeras divisiones', eur2:'Europa · segundas divisiones', cup:'Copas nacionales', int:'Selecciones', ame:'América', world:'Asia, África y Oceanía', fem:'Fútbol femenino', us:'EE. UU. (NBA, NHL, NFL)', ten:'Tenis'};
const LGID = Object.fromEntries(LEAGUES.filter(l => l.id).map(l => [l.id, l]));
const LG = Object.fromEntries(LEAGUES.map(l => [l.k, l]));
const SPORTS = {soccer:{n:'Fútbol', ic:'⚽'}, basketball:{n:'Baloncesto', ic:'🏀'}, tennis:{n:'Tenis', ic:'🎾'}, hockey:{n:'Hockey', ic:'🏒'}, football:{n:'NFL', ic:'🏈'}};

/* ---------- almacenamiento local ---------- */
const LS = {
  get(k, d){ try{ const v = localStorage.getItem('sai_'+k); return v==null ? d : JSON.parse(v);}catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('sai_'+k, JSON.stringify(v)); }catch(e){ LS.prune(); try{ localStorage.setItem('sai_'+k, JSON.stringify(v)); }catch(_){} } },
  del(k){ localStorage.removeItem('sai_'+k); },
  prune(){ // libera caché de marcadores antigua
    Object.keys(localStorage).filter(k => k.startsWith('sai_sb:') || k.startsWith('sai_st:') || k.startsWith('sai_tsdb')).forEach(k => localStorage.removeItem(k));
  }
};
const DEF_SETTINGS = {refresh:30, minOdds:5, maxSameMatch:4, evMin:0.02, maxProps:20, notif:true, safeOn:true, minPick:1.2, minOddsSafe:2, stake:10, leagues:LEAGUES.map(l=>l.k)};
let S = Object.assign({}, DEF_SETTINGS, LS.get('settings', {}));
(function(){ const known = new Set(S.lgKnown || ['esp.1','eng.1','uefa.champions','ita.1','ger.1','fra.1','uefa.europa','esp.2','por.1','ned.1','nba','nhl','nfl','atp','wta']);
  LEAGUES.forEach(l => { if(!known.has(l.k) && !S.leagues.includes(l.k)) S.leagues.push(l.k); });
  S.leagues = S.leagues.filter(k => LG[k]); S.lgKnown = LEAGUES.map(l => l.k); LS.set('settings', S); })();
function saveSettings(){ LS.set('settings', S); }

/* ---------- salud de proveedores ---------- */
const HEALTH = LS.get('health', {});
function markHealth(key, ok, ms, err){
  const h = HEALTH[key] || {ok:0, fail:0};
  if(ok){ h.ok++; h.lastOk = Date.now(); h.ms = ms; h.err = null; } else { h.fail++; h.lastFail = Date.now(); h.err = String(err||'error'); }
  HEALTH[key] = h;
  clearTimeout(markHealth._t); markHealth._t = setTimeout(()=>LS.set('health', HEALTH), 2000);
}

/* ---------- red ---------- */
const MEM = new Map();
const INFLIGHT = new Map();
async function getJSON(url, ttl=60, hkey='espn'){
  const c = MEM.get(url);
  if(c && Date.now() - c.t < ttl*1000) return c.d;
  if(INFLIGHT.has(url)) return INFLIGHT.get(url);
  const p = (async () => {
    const t0 = performance.now();
    const ctl = new AbortController(); const to = setTimeout(()=>ctl.abort(), 15000);
    try{
      const r = await fetch(url, {signal: ctl.signal, cache:'no-store'});
      if(!r.ok) throw new Error('HTTP '+r.status);
      const d = await r.json();
      MEM.set(url, {t: Date.now(), d});
      markHealth(hkey, true, Math.round(performance.now()-t0));
      return d;
    }catch(e){
      markHealth(hkey, false, 0, e.name==='AbortError' ? 'Tiempo de espera agotado' : e.message);
      if(c) { c.stale = true; return c.d; }
      throw e;
    }finally{ clearTimeout(to); INFLIGHT.delete(url); }
  })();
  INFLIGHT.set(url, p);
  return p;
}
async function pool(items, n, fn){
  const out = new Array(items.length); let i = 0;
  async function w(){ while(i < items.length){ const j = i++; try{ out[j] = await fn(items[j]); }catch(e){ out[j] = {error:e}; } } }
  await Promise.all(Array.from({length:Math.min(n, items.length)}, w));
  return out;
}

/* ---------- utilidades ---------- */
const pad = n => String(n).padStart(2,'0');
const ymd = d => d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const sameDay = (a, b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
const hm = d => pad(d.getHours())+':'+pad(d.getMinutes());
const hms = d => hm(d)+':'+pad(d.getSeconds());
const DIAS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
function fmtWhen(iso){
  const d = new Date(iso), now = new Date();
  if(sameDay(d, now)) return 'Hoy '+hm(d);
  if(sameDay(d, addDays(now,1))) return 'Mañana '+hm(d);
  if(sameDay(d, addDays(now,-1))) return 'Ayer '+hm(d);
  return DIAS[d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1)+' '+hm(d);
}
function ago(ts){
  if(!ts) return 'nunca';
  const s = Math.round((Date.now()-ts)/1000);
  if(s < 60) return 'hace '+s+' s'; if(s < 3600) return 'hace '+Math.round(s/60)+' min';
  if(s < 86400) return 'hace '+Math.round(s/3600)+' h'; return 'hace '+Math.round(s/86400)+' d';
}
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct = (p, d=0) => p==null || isNaN(p) ? '—' : (p*100).toFixed(d)+'%';
const f2 = x => x==null || isNaN(x) ? '—' : Number(x).toFixed(2);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function am2dec(s){
  if(s==null || s==='') return null;
  s = String(s).trim().toUpperCase(); if(s==='EVEN' || s==='EV') return 2;
  const n = parseFloat(s); if(isNaN(n) || n===0) return null;
  const d = n > 0 ? 1 + n/100 : 1 + 100/Math.abs(n);
  return Math.round(d*100)/100;
}
const lineNum = s => { if(s==null) return null; const n = parseFloat(String(s).replace(/[a-z]/gi,'')); return isNaN(n) ? null : n; };

/* ---------- normalización de cuotas ---------- */
function parseOddsOne(o){
  const r = {prov: (o.provider && (o.provider.displayName || o.provider.name)) || 'Casa', h:null, d:null, a:null};
  if(o.homeTeamOdds && o.homeTeamOdds.value){ r.h = o.homeTeamOdds.value; r.a = o.awayTeamOdds && o.awayTeamOdds.value; r.d = o.drawOdds && o.drawOdds.value || null; }
  if(!r.h && o.moneyline){
    const m = o.moneyline;
    r.h = am2dec(m.home && m.home.close && m.home.close.odds); r.a = am2dec(m.away && m.away.close && m.away.close.odds);
    r.d = am2dec(m.draw && m.draw.close && m.draw.close.odds);
    const oh = am2dec(m.home && m.home.open && m.home.open.odds);
    if(oh) r.open = {h: oh, a: am2dec(m.away && m.away.open && m.away.open.odds), d: am2dec(m.draw && m.draw.open && m.draw.open.odds)};
  }
  if(!r.h && o.homeTeamOdds && o.homeTeamOdds.moneyLine != null){
    r.h = am2dec(o.homeTeamOdds.moneyLine); r.a = am2dec(o.awayTeamOdds && o.awayTeamOdds.moneyLine);
  }
  if(!r.d && o.drawOdds && o.drawOdds.moneyLine != null) r.d = am2dec(o.drawOdds.moneyLine);
  if(o.total && o.total.over){
    const t = o.total;
    r.ou = lineNum(t.over.close && t.over.close.line) || o.overUnder || null;
    r.over = am2dec(t.over.close && t.over.close.odds); r.under = am2dec(t.under && t.under.close && t.under.close.odds);
    if(t.over.open && t.over.open.odds) r.openTot = {ou: lineNum(t.over.open.line), over: am2dec(t.over.open.odds), under: am2dec(t.under && t.under.open && t.under.open.odds)};
  } else if(o.overUnder){
    r.ou = o.overUnder; r.over = am2dec(o.overOdds); r.under = am2dec(o.underOdds);
  }
  if(o.pointSpread && o.pointSpread.home){
    const p = o.pointSpread;
    r.spread = {hl: lineNum(p.home.close && p.home.close.line), h: am2dec(p.home.close && p.home.close.odds), al: lineNum(p.away && p.away.close && p.away.close.line), a: am2dec(p.away && p.away.close && p.away.close.odds)};
  }
  if(!r.h && !r.over) return null;
  return r;
}
function parseOdds(arr){ return (arr||[]).filter(o => o && typeof o === 'object').map(parseOddsOne).filter(Boolean); }

/* ---------- normalización de eventos ---------- */
function teamOf(x){
  if(!x) return {name:'—'};
  const t = x.team || {}, a = x.athlete || {};
  return {
    id: t.id || x.id, name: t.shortDisplayName || t.displayName || a.shortName || a.displayName || '—', full: t.displayName || a.displayName || '',
    abbr: t.abbreviation || '', logo: t.logo || (t.logos && t.logos[0] && t.logos[0].href) || (a.flag && a.flag.href) || '',
    score: x.score != null ? (typeof x.score === 'object' ? x.score.displayValue : x.score) : null,
    sets: x.linescores ? x.linescores.map(l => l.value).join(' ') : '',
    form: x.form || '', rec: x.records && x.records[0] && x.records[0].summary || '', winner: !!x.winner
  };
}
function normComp(c, e, L){
  const st = (c.status || e.status || {}).type || {};
  const comp = c.competitors || [];
  const H = comp.find(x => x.homeAway === 'home') || comp[0];
  const A = comp.find(x => x.homeAway === 'away') || comp[1];
  return {
    id: String(c.id || e.id), eid: String(e.id), lg: L.k, sp: L.s, date: c.date || e.date, name: e.name || '',
    state: st.state || 'pre', done: !!st.completed, status: st.shortDetail || st.detail || '', desc: st.description || '',
    clock: (c.status && c.status.displayClock) || '', home: teamOf(H), away: teamOf(A),
    odds: parseOdds(c.odds), venue: c.venue && c.venue.fullName || '', round: (c.round && c.round.displayName) || (e.groupings ? '' : ''),
  };
}
function normScoreboard(d, L){
  const out = [];
  (d.events || []).forEach(e => {
    if(L.s === 'tennis'){
      (e.groupings || []).forEach(g => (g.competitions || []).forEach(c => {
        const ev = normComp(c, e, L); ev.tour = e.name; ev.round = g.grouping && g.grouping.displayName || ''; out.push(ev);
      }));
    } else if(e.competitions && e.competitions[0]) out.push(normComp(e.competitions[0], e, L));
  });
  return out;
}

/* ---------- carga de marcadores ---------- */
async function loadScoreboard(lk, dstr, ttl){
  const L = LG[lk];
  const url = BASE + L.s + '/' + L.k + '/scoreboard?dates=' + dstr;
  const key = 'sb:'+lk+':'+dstr;
  try{
    const d = await getJSON(url, ttl, 'espn');
    const evs = normScoreboard(d, L);
    evs.forEach(recordOdds);
    return {evs, t: Date.now()};
  }catch(e){
    const cached = LS.get(key, null);
    if(cached) return {evs: cached.evs, t: cached.t, stale: true};
    return {evs: [], error: e.message || 'sin conexión'};
  }
}
async function loadSoccerAll(dstr, ttl){
  const url = BASE + 'soccer/all/scoreboard?limit=1000&dates=' + dstr;
  const key = 'sball:' + dstr;
  try{
    const d = await getJSON(url, ttl, 'espn');
    const evs = [];
    (d.events || []).forEach(e => { const m = /~l:(\d+)~/.exec(e.uid || ''); const L = m && LGID[m[1]]; if(!L) return;
      try{ normScoreboard({events:[e]}, L).forEach(x => evs.push(x)); }catch(err){} });
    evs.forEach(recordOdds);
    return {evs, t: Date.now()};
  }catch(e){
    return {evs: [], error: e.message || 'sin conexión', all: true};
  }
}
// días: offset desde hoy. Devuelve eventos cuya fecha local coincide.
async function loadDay(off, opt={}){
  const day = addDays(new Date(), off);
  const tasks = [];
  const on = new Set(S.leagues);
  if((!opt.sport || opt.sport === 'soccer') && S.leagues.some(k => LG[k] && LG[k].s === 'soccer'))
    [addDays(day,-1), day].forEach(d => tasks.push({k: '*soccer', ds: ymd(d)}));
  S.leagues.forEach(k => {
    const L = LG[k]; if(!L || L.s === 'soccer') return;
    if(opt.sport && L.s !== opt.sport) return;
    [addDays(day,-1), day].forEach(d => tasks.push({k, ds: ymd(d)}));
  });
  const ttl = off === 0 ? 25 : off === 1 ? 120 : 600;
  const res = await pool(tasks, 6, t => t.k === '*soccer' ? loadSoccerAll(t.ds, ttl) : loadScoreboard(t.k, t.ds, ttl));
  const seen = new Set(), evs = []; const errors = []; let stale = false, newest = 0;
  res.forEach((r, i) => {
    if(!r) return;
    if(r.error) errors.push(tasks[i].k === '*soccer' ? 'Fútbol' : LG[tasks[i].k].n);
    if(r.stale) stale = true;
    if(r.t) newest = Math.max(newest, r.t);
    (r.evs||[]).forEach(e => {
      if(seen.has(e.lg+e.id) || !on.has(e.lg)) return;
      const d = new Date(e.date);
      if(!sameDay(d, day) && !(off === 0 && e.state === 'in')) return;
      seen.add(e.lg+e.id); evs.push(e);
    });
  });
  evs.sort((a,b) => new Date(a.date) - new Date(b.date));
  return {evs, errors: [...new Set(errors)], stale, t: newest || Date.now(), day};
}
async function loadDays(from, to, opt){
  const parts = [];
  for(let i=from; i<=to; i++) parts.push(await loadDay(i, opt));
  return {evs: parts.flatMap(p => p.evs), errors: [...new Set(parts.flatMap(p => p.errors))], t: Math.max(...parts.map(p=>p.t)), stale: parts.some(p=>p.stale)};
}
async function loadSummary(lk, id, live){
  const L = LG[lk];
  return getJSON(BASE + L.s + '/' + L.k + '/summary?event=' + id, live ? 20 : 300, 'espn');
}
async function loadNews(lk){
  const L = LG[lk];
  return getJSON(BASE + L.s + '/' + L.k + '/news?limit=30', 900, 'espn-news');
}

/* ---------- clasificaciones ---------- */
function statVal(stats, ...names){
  for(const n of names){ const s = stats.find(x => x.name === n || x.type === n); if(s){ const v = s.value != null ? s.value : parseFloat(s.displayValue); if(!isNaN(v)) return v; } }
  return null;
}
async function loadStandings(lk){
  const L = LG[lk]; if(!L || L.s === 'tennis') return null;
  const key = 'st:'+lk;
  const cached = LS.get(key, null);
  if(cached && Date.now() - cached.t < 3600e3) return cached;
  try{
    const d = await getJSON(BASE2 + L.s + '/' + L.k + '/standings', 3600, 'espn-standings');
    const groups = [];
    const walk = n => { if(n.standings && n.standings.entries) groups.push({name: n.name || n.abbreviation || '', entries: n.standings.entries}); (n.children||[]).forEach(walk); };
    walk(d);
    const map = {}; const tables = [];
    groups.forEach(g => {
      const rows = g.entries.map(e => {
        const st = e.stats || [];
        const t = e.team || {};
        const r = {
          id: String(t.id), name: t.shortDisplayName || t.displayName, full: t.displayName, abbr: t.abbreviation,
          logo: (t.logos && t.logos[0] && t.logos[0].href) || '',
          gp: statVal(st,'gamesPlayed') || ((statVal(st,'wins')||0)+(statVal(st,'losses')||0)+(statVal(st,'ties')||0)+(statVal(st,'otLosses')||0)),
          w: statVal(st,'wins') || 0, d: statVal(st,'ties') || 0, l: statVal(st,'losses') || 0, otl: statVal(st,'otLosses'),
          gf: statVal(st,'pointsFor') || 0, ga: statVal(st,'pointsAgainst') || 0, pts: statVal(st,'points'),
          rank: statVal(st,'rank','playoffSeed'), wp: statVal(st,'winPercent'), streak: (st.find(x=>x.name==='streak')||{}).displayValue || '',
          l10: (st.find(x=>x.name==='Last Ten Games' || x.type==='lasttengames')||{}).displayValue || '',
        };
        if(r.wp == null && r.gp) r.wp = (r.w + r.d/2) / r.gp;
        map[r.id] = r; return r;
      });
      if(L.s === 'soccer') rows.sort((a,b) => (a.rank||99) - (b.rank||99));
      else rows.sort((a,b) => (b.wp||0) - (a.wp||0));
      tables.push({name: g.name, rows});
    });
    let gpS = 0, gfS = 0; Object.values(map).forEach(r => { gpS += r.gp||0; gfS += r.gf||0; });
    const out = {t: Date.now(), map, tables, avg: gpS ? gfS/gpS : null};
    LS.set(key, out);
    return out;
  }catch(e){ return cached || null; }
}
async function loadTeamSchedule(lk, teamId){
  const L = LG[lk];
  const d = await getJSON(BASE + L.s + '/' + L.k + '/teams/' + teamId + '/schedule', 1800, 'espn');
  return (d.events || []).map(e => {
    const c = e.competitions && e.competitions[0]; if(!c) return null;
    const st = c.status && c.status.type || {};
    if(!st.completed) return null;
    const me = c.competitors.find(x => String(x.team && x.team.id || x.id) === String(teamId));
    const op = c.competitors.find(x => x !== me);
    if(!me || !op) return null;
    const sc = x => x.score && typeof x.score === 'object' ? x.score.value : parseFloat(x.score);
    return {date: e.date, home: me.homeAway === 'home', gf: sc(me), ga: sc(op), opp: (op.team && (op.team.shortDisplayName || op.team.displayName)) || '', win: !!me.winner, loss: !!op.winner};
  }).filter(Boolean).sort((a,b) => new Date(a.date) - new Date(b.date));
}

/* ---------- histórico de cuotas (snapshots reales registrados) ---------- */
let ODDS = LS.get('odds', {});
function recordOdds(ev){
  if(!ev.odds || !ev.odds.length || ev.done) return;
  const k = ev.lg + ':' + ev.id;
  const rec = ODDS[k] || (ODDS[k] = {n: ev.home.name + ' vs ' + ev.away.name, lg: ev.lg, date: ev.date, snaps: [], open: null});
  rec.date = ev.date;
  ev.odds.forEach(o => {
    if(!rec.open && (o.open || o.openTot)) rec.open = {prov: o.prov, h: o.open && o.open.h, d: o.open && o.open.d, a: o.open && o.open.a, ou: o.openTot && o.openTot.ou, over: o.openTot && o.openTot.over, under: o.openTot && o.openTot.under};
    const last = [...rec.snaps].reverse().find(s => s.p === o.prov);
    const snap = {t: Date.now(), p: o.prov, h: o.h, d: o.d, a: o.a, ou: o.ou, o: o.over, u: o.under, live: ev.state === 'in'};
    const changed = !last || ['h','d','a','ou','o','u'].some(x => last[x] !== snap[x]);
    if(changed || Date.now() - last.t > 30*60e3){ rec.snaps.push(snap); if(rec.snaps.length > 120) rec.snaps.splice(1, 1); }
  });
  clearTimeout(recordOdds._t); recordOdds._t = setTimeout(saveOdds, 1500);
}
function saveOdds(){
  const lim = Date.now() - 4*86400e3;
  Object.keys(ODDS).forEach(k => { if(new Date(ODDS[k].date).getTime() < lim) delete ODDS[k]; });
  LS.set('odds', ODDS);
}

/* ---------- puente nativo ---------- */
const Native = {
  notify(title, body){ try{ if(window.Android && Android.notify) return Android.notify(title, body); }catch(e){} try{ if('Notification' in window && Notification.permission === 'granted') new Notification(title, {body}); }catch(e){} },
  open(url){ try{ if(window.Android && Android.openUrl) return Android.openUrl(url); }catch(e){} window.open(url, '_blank'); },
  syncAlerts(list){ try{ if(window.Android && Android.syncAlerts) Android.syncAlerts(JSON.stringify(list)); }catch(e){} },
  version(){ try{ return window.Android && Android.appVersion ? Android.appVersion() : 'web'; }catch(e){ return 'web'; } },
};

/* ===== Fuentes complementarias sin clave: TheSportsDB (clave pública) y OpenLigaDB ===== */
const TSDB = 'https://www.thesportsdb.com/api/v1/json/123/';
const TSDB_SP = {soccer:'Soccer', basketball:'Basketball', hockey:'Ice Hockey', football:'American Football'};
const normName = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(fc|cf|afc|sc|ac|club|de|the)\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
async function tsdbTeam(team, sp){
  const key = 'tsdb2_' + sp + '_' + team.id;
  const cached = LS.get(key, null);
  if(cached && Date.now() - cached.t < 7*86400e3) return cached.d;
  const want = TSDB_SP[sp]; if(!want) return null;
  const d = await getJSON(TSDB + 'searchteams.php?t=' + encodeURIComponent(team.full || team.name), 86400, 'tsdb');
  const list = (d && d.teams || []).filter(t => t.strSport === want);
  const hit = list.find(t => String(t.idESPN) === String(team.id)) || list.find(t => { const ns = [t.strTeam].concat(String(t.strTeamAlternate||'').split(',')).map(normName); return ns.includes(normName(team.full)) || ns.includes(normName(team.name)); }) || null;
  const out = hit ? {name: hit.strTeam, formed: hit.intFormedYear, stadium: hit.strStadium, cap: hit.intStadiumCapacity, loc: hit.strLocation,
    badge: hit.strBadge, desc: hit.strDescriptionES || hit.strDescriptionEN || '', web: hit.strWebsite, league: hit.strLeague} : null;
  LS.set(key, {t: Date.now(), d: out});
  return out;
}
async function olgCheck(ev){
  if(ev.lg !== 'ger.1' || ev.state === 'pre') return null;
  const dt = new Date(ev.date), season = dt.getUTCMonth() >= 6 ? dt.getUTCFullYear() : dt.getUTCFullYear() - 1;
  const d = await getJSON('https://api.openligadb.de/getmatchdata/bl1/' + season, ev.state === 'in' ? 60 : 900, 'openligadb');
  const tok = s => new Set(normName(s).split(' ').filter(w => w.length > 2));
  const sim = (a, b) => { const A = [...tok(a)].map(w => w.slice(0,5)), B = [...tok(b)].map(w => w.slice(0,5)); return A.some(w => B.includes(w)); };
  const m = (d || []).find(x => Math.abs(new Date(x.matchDateTimeUTC) - dt) < 3*3600e3 && sim(x.team1.teamName, ev.home.name) && sim(x.team2.teamName, ev.away.name));
  if(!m) return {found: false};
  const fin = (m.matchResults || []).find(r => r.resultTypeID === 2);
  const g = m.goals && m.goals.length ? m.goals[m.goals.length-1] : null;
  const h = fin ? fin.pointsTeam1 : g ? g.scoreTeam1 : 0, a = fin ? fin.pointsTeam2 : g ? g.scoreTeam2 : 0;
  return {found: true, finished: m.matchIsFinished, h, a, match: String(h) === String(ev.home.score) && String(a) === String(ev.away.score), upd: m.lastUpdateDateTime};
}

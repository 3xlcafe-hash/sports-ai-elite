/* SPORTS AI ELITE - núcleo de datos (fuentes públicas sin clave) */
'use strict';
const APP_VERSION = '1.0.0';
const BASE = 'https://site.api.espn.com/apis/site/v2/sports/';
const BASE2 = 'https://site.api.espn.com/apis/v2/sports/';

const LEAGUES = [
  {k:'esp.1', s:'soccer', n:'LaLiga', f:'🇪🇸'},
  {k:'eng.1', s:'soccer', n:'Premier League', f:'🏴'},
  {k:'uefa.champions', s:'soccer', n:'Champions League', f:'⭐'},
  {k:'ita.1', s:'soccer', n:'Serie A', f:'🇮🇹'},
  {k:'ger.1', s:'soccer', n:'Bundesliga', f:'🇩🇪'},
  {k:'fra.1', s:'soccer', n:'Ligue 1', f:'🇫🇷'},
  {k:'uefa.europa', s:'soccer', n:'Europa League', f:'🟠'},
  {k:'esp.2', s:'soccer', n:'LaLiga Hypermotion', f:'🇪🇸'},
  {k:'por.1', s:'soccer', n:'Liga Portugal', f:'🇵🇹'},
  {k:'ned.1', s:'soccer', n:'Eredivisie', f:'🇳🇱'},
  {k:'nba', s:'basketball', n:'NBA', f:'🏀'},
  {k:'nhl', s:'hockey', n:'NHL', f:'🏒'},
  {k:'nfl', s:'football', n:'NFL', f:'🏈'},
  {k:'atp', s:'tennis', n:'ATP', f:'🎾'},
  {k:'wta', s:'tennis', n:'WTA', f:'🎾'},
];
const LG = Object.fromEntries(LEAGUES.map(l => [l.k, l]));
const SPORTS = {soccer:{n:'Fútbol', ic:'⚽'}, basketball:{n:'Baloncesto', ic:'🏀'}, tennis:{n:'Tenis', ic:'🎾'}, hockey:{n:'Hockey', ic:'🏒'}, football:{n:'NFL', ic:'🏈'}};

/* ---------- almacenamiento local ---------- */
const LS = {
  get(k, d){ try{ const v = localStorage.getItem('sai_'+k); return v==null ? d : JSON.parse(v);}catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('sai_'+k, JSON.stringify(v)); }catch(e){ LS.prune(); try{ localStorage.setItem('sai_'+k, JSON.stringify(v)); }catch(_){} } },
  del(k){ localStorage.removeItem('sai_'+k); },
  prune(){ // libera caché de marcadores antigua
    Object.keys(localStorage).filter(k => k.startsWith('sai_sb:')).forEach(k => localStorage.removeItem(k));
  }
};
const DEF_SETTINGS = {refresh:30, minOdds:5, maxSameMatch:4, evMin:0.02, maxProps:20, notif:true, leagues:LEAGUES.map(l=>l.k)};
let S = Object.assign({}, DEF_SETTINGS, LS.get('settings', {}));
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
function parseOdds(arr){ return (arr||[]).map(parseOddsOne).filter(Boolean); }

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
// días: offset desde hoy. Devuelve eventos cuya fecha local coincide.
async function loadDay(off, opt={}){
  const day = addDays(new Date(), off);
  const tasks = [];
  S.leagues.forEach(k => {
    const L = LG[k]; if(!L) return;
    if(opt.sport && L.s !== opt.sport) return;
    const ds = L.s === 'soccer' ? [day] : [addDays(day,-1), day];
    ds.forEach(d => tasks.push({k, ds: ymd(d)}));
  });
  const ttl = off === 0 ? 25 : off === 1 ? 120 : 600;
  const res = await pool(tasks, 6, t => loadScoreboard(t.k, t.ds, ttl));
  const seen = new Set(), evs = []; const errors = []; let stale = false, newest = 0;
  res.forEach((r, i) => {
    if(!r) return;
    if(r.error) errors.push(LG[tasks[i].k].n);
    if(r.stale) stale = true;
    if(r.t) newest = Math.max(newest, r.t);
    (r.evs||[]).forEach(e => {
      if(seen.has(e.lg+e.id)) return;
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

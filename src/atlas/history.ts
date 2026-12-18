/** Public notice publication history. Never use these snapshots as an open-opportunity feed. */
import { createHash, createHmac } from "node:crypto";
export type HistoryRow = { id: string; buyer: string; area: string; published: string; kind: string };
type Point = { id:string; buyer:string; area:string; date:string };
type Sample = { day:string; points:Point[] };
type WindowCount = { current:number; previous:number; changePct:number|null };
export type AtlasHistory = {
  state:"ready"|"partial"|"unavailable"|"collecting";
  note:string; asOf:string|null; days:number;
  areas: Array<WindowCount & { area:string; notices:number; buyers:number; topBuyerShare:number|null; withoutTop:number }>;
  series:Array<{date:string; count:number}>;
  windows:Array<WindowCount & {days:number}>;
};
const DAY = 86400000, MAX_ROWS = 120, MAX_TERMS_PER_DAY = 100;
const iso = (ms:number) => new Date(ms).toISOString().slice(0,10);
function digest(value:string) {
  const key = process.env.ATLAS_HISTORY_SECRET || process.env.JWT_SECRET;
  return (key ? createHmac("sha256",key) : createHash("sha256")).update(value).digest("hex").slice(0,32);
}
function sample(rows:HistoryRow[], now:number) {
  const out = new Map<string, Point>();
  let valid = rows.length <= MAX_ROWS;
  for (const r of rows.slice(0,MAX_ROWS)) {
    if (typeof r.published !== "string") { valid=false; continue; }
    const date = Date.parse(r.published);
    if (!r.id?.trim() || !Number.isFinite(date) || date > now || !Number.isFinite(Date.parse(r.published.slice(0,10))) || !/^\d{4}-\d{2}-\d{2}/.test(r.published) ||
        iso(Date.parse(r.published.slice(0,10))) !== r.published.slice(0,10)) { valid=false; continue; }
    const id = digest("notice:"+r.id.trim());
    const buyer = r.buyer?.trim().toLowerCase().replace(/\s+/g," ");
    const area = r.area?.trim().slice(0,96) || "Unmapped";
    const p = {id, area, date:iso(date), buyer: !buyer || /^(not stated|unknown|n\/a|unspecified)$/.test(buyer) ? "" : digest("buyer:"+buyer)};
    // The caller resolves amendments first. Conflicting duplicates invalidate coverage.
    const was=out.get(id);
    if (was && (was.area!==area || was.date!==p.date || was.buyer!==p.buyer)) valid=false;
    else out.set(id,p);
  }
  return { valid, points:Array.from(out.values()) };
}
function summarise(samples:Sample[], today:string, partial:boolean, stored:boolean):AtlasHistory {
  const end = Date.parse(today);
  const byDay = new Set(samples.map(s=>s.day));
  const points = new Map<string,Point>();
  for (const s of samples.slice().sort((a,b)=>a.day.localeCompare(b.day))) {
    for (const p of s.points) points.set(p.id,p);
  }
  const inScope = [...points.values()].filter(p=>p.date<today && p.date>=iso(end-180*DAY));
  const daily = new Map<string,number>();
  for (const p of inScope) daily.set(p.date,(daily.get(p.date)||0)+1);
  const series = [...daily].sort(([a],[b])=>a.localeCompare(b)).map(([date,count])=>({date,count}));
  let days=0;
  while (days<180 && byDay.has(iso(end-(days+1)*DAY))) days++;
  function stats(list:Point[], n:number):WindowCount {
    const since=iso(end-n*DAY), prev=iso(end-2*n*DAY);
    const current=list.filter(p=>p.date>=since).length;
    const previous=list.filter(p=>p.date<since && p.date>=prev).length;
    const ok=stored && !partial && days>=n*2 && previous>=10 && current>=10;
    return {current,previous,changePct:ok?Math.round(1000*(current-previous)/previous)/10:null};
  }
  const windows=[7,30,90].map(n=>({days:n,...stats(inScope,n)}));
  const groups=new Map<string,Point[]>();
  for (const p of inScope) {
    if (p.date<iso(end-60*DAY)) continue;
    const list=groups.get(p.area) || []; list.push(p); groups.set(p.area,list);
  }
  const areas=[...groups].map(([area,list])=>{
    const buyers=new Map<string,number>();
    for(const p of list) if (p.buyer) buyers.set(p.buyer,1+(buyers.get(p.buyer)||0));
    const counts=[...buyers.values()], largest=Math.max(0,...counts);
    const named=counts.reduce((a,b)=>a+b,0);
    const st=stats(list,30);
    if(area==="Unmapped") st.changePct=null;
    return {area,notices:list.length,buyers:buyers.size,
      topBuyerShare:named===list.length?Math.round(1000*largest/named)/10:null,
      withoutTop:named-largest,...st};
  }).sort((a,b)=>b.notices-a.notices || a.area.localeCompare(b.area));
  const state=!stored ? "unavailable" : partial ? "partial" : windows.some(w=>w.days===30 && w.changePct!==null) ? "ready" : "collecting";
  const note = (state==="unavailable"?"History storage unavailable or at capacity. Current response only. ":
    state==="partial"?"Partial coverage. Current sample included in counts only, excluded from storage and growth rates. ":
    state==="collecting"?"Building coverage. ":"")+
    "Observed notice publications, all stages, not live jobs. Excludes today (UTC). Areas cover 60 days, latest 30 vs prior 30. Buyers use normalised names. Without top excludes unnamed buyers. Missing dates are not evidence of zero activity. Growth requires daily full snapshots and at least 10 notices per period.";
  return {state,note,asOf:samples.map(s=>s.day).sort().pop()||null,days,areas,series,windows};
}

// One row per keyed term per UTC date, bounded daily inserts, no account or raw search data.
const schema = `CREATE TABLE IF NOT EXISTS atlas_public_history_v1 (
 day date NOT NULL, topic char(32) NOT NULL, points jsonb NOT NULL,
 PRIMARY KEY(day,topic))`;
const upsert = `INSERT INTO atlas_public_history_v1(day,topic,points)
 SELECT $1::date,$2::char(32),$3::jsonb
 WHERE EXISTS (SELECT 1 FROM atlas_public_history_v1 WHERE day=$1::date AND topic=$2::char(32))
 OR (SELECT count(*) FROM atlas_public_history_v1 WHERE day=$1::date)<$4::int
 ON CONFLICT(day,topic) DO UPDATE SET points=EXCLUDED.points
 WHERE atlas_public_history_v1.points IS DISTINCT FROM EXCLUDED.points`;
const select = `SELECT to_char(day,'YYYY-MM-DD') AS day,points FROM atlas_public_history_v1
 WHERE topic=$2::char(32) AND day BETWEEN $1::date - 180 AND $1::date ORDER BY day LIMIT 181`;
let init:Promise<void>|undefined, cleanupAt=0, active=0, retryAt=0;
const recent = new Map<string,number>();

export async function history(pool:any, term:string, rows:HistoryRow[], complete:boolean):Promise<AtlasHistory>{
  const now=Date.now(),today=iso(now);
  const {points,valid}=sample(rows,now);
  const canSave=valid && complete;
  const fallback=()=>summarise([{day:today,points}],today,!canSave,false);
  const query=term.trim().toLowerCase().replace(/\s+/g," ");
  if(!pool || process.env.ATLAS_HISTORY_DISABLED==="1" || active>=2 || now<retryAt || query.length<2 || query.length>160) return fallback();
  const topic=digest("atlas:publications:v1:"+query);
  active++;
  const read = async (): Promise<AtlasHistory> => {
    try {
      if(!init) init=Promise.resolve(pool.query(schema)).then(()=>{});
      await init;
      if(now>=cleanupAt) {
        cleanupAt=now+3600000;
        await pool.query(`DELETE FROM atlas_public_history_v1 WHERE ctid IN
          (SELECT ctid FROM atlas_public_history_v1 WHERE day<$1::date-180 LIMIT 250)`,[today]);
      }
      const key=today+topic;
      if(canSave && now>=(recent.get(key)||0)) {
        await pool.query(upsert,[today,topic,JSON.stringify(points),MAX_TERMS_PER_DAY]);
        if(recent.size>=256) recent.clear();
        recent.set(key,now+1800000);
      }
      const res=await pool.query(select,[today,topic]);
      const samples:Sample[]=[...res.rows];
      if (canSave && !samples.some(s=>s.day===today)) return fallback();
      if (!canSave && points.length) samples.push({day:today,points});
      return summarise(samples,today,!canSave,true);
    } catch {
      init=undefined; retryAt=now+60000;
      return fallback();
    } finally {active--;}
  };
  // Slow DB work may finish later, but cannot hold up the map or pile up unboundedly.
  let timer: ReturnType<typeof setTimeout>|undefined;
  const budget = new Promise<AtlasHistory>(resolve=>{
    timer=setTimeout(()=>resolve(fallback()),850);
  });
  try { return await Promise.race([read(),budget]); }
  finally { if(timer) clearTimeout(timer); }
}

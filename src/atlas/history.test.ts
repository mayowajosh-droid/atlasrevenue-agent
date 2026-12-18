import {it,expect} from "vitest";
import {history, type HistoryRow} from "./history.js";

const daysAgo=(n:number)=>new Date(Date.now()-86400000*n).toISOString().slice(0,10);
const row=(id:string,n:number,buyer="Alpha"): HistoryRow=>({id,buyer,published:daysAgo(n),area:"York",kind:"open"});
function fake(days:number){
  const calls:any[]=[];
  let points:any[]=[];
  return { calls, async query(sql:string,args:any[]){
    calls.push([sql,args]);
    if(sql.startsWith("INSERT")) points=JSON.parse(args[2]);
    if(sql.startsWith("SELECT")) return {rows:Array.from({length:days+1},(_,i)=>({day:daysAgo(i),points}))};
    return {rows:[]};
  }};
}
it("stores neither a raw search phrase nor a named buyer, deduplicates repeated notices and suppresses trend across gaps", async ()=>{
  const db=fake(0);
  const result=await history(db,"Local roofing enquiry",[row("1",3),row("1",3),row("2",6,"Beta"),row("3",31)],true);
  expect(JSON.stringify(db.calls)).not.toMatch(/roofing|Alpha|Beta/i);
  expect(result.state).toBe("collecting");
  expect(result.areas[0]).toMatchObject({notices:3,buyers:2,withoutTop:1,current:2,previous:1,changePct:null,topBuyerShare:66.7});
});
it("requires every day of coverage and at least ten observations per period",async ()=>{
  const rows=Array.from({length:25},(_,i)=>row(String(i),i<15?2:32));
  const trend=await history(fake(60),"electric cars",rows,true);
  expect(trend.days).toBe(60);
  expect(trend.areas[0].changePct).toBe(50);
  expect(trend.windows.map(w=>w.changePct)).toEqual([null,50,null]);
  const gaps=await history(fake(59),"outside catering",rows,true);
  expect(gaps.areas[0].changePct).toBeNull();
});
it("drops incomplete or future-dated snapshots and never claims complete coverage", async ()=>{
  const db=fake(60);
  for (const [term,rows,complete] of [
    ["photo",[row("1",2)],false],
    ["housing",[row("1",-1)],true],
    ["office",[row("",1)],true],
    ["property",Array.from({length:121},(_,i)=>row(String(i),2)),true]
  ] as const){
    const result=await history(db,term,[...rows],complete);
    expect(result.state).toBe("partial");
    expect(result.windows.every(w=>w.changePct===null)).toBe(true);
  }
  expect(db.calls.some(([sql])=>sql.startsWith("INSERT"))).toBe(false);
});
it("isolates storage failure and omits unknown buyer concentration and the unfinished UTC day",async ()=>{
  const r=await history(null,"cleaning",[row("A",0),row("B",1,"Not stated")],true);
  expect(r.state).toBe("unavailable");
  expect(r.areas[0]).toMatchObject({notices:1,buyers:0,topBuyerShare:null});
});

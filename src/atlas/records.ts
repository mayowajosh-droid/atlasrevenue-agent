type Notice={id:string,processId?:string,source:string,title:string,buyer:string,description:string,status:string,region:string,delivery?:string,publishedDate:string|null,deadlineDate:string|null,awardedDate:string|null,valueLow?:number|null,valueHigh?:number|null,currency?:string,contractEnd?:string|null,url:string,awardedSupplier:string,suitableForSme:boolean|null}
type Pull<T>={at:string|null,notices:T[],partial:boolean,state:"ok"|"loading"|"failed"}
const cache=new Map<string,Pull<any>>(), running=new Map<string,Promise<Pull<any>>>()
export async function sharedPull<T>(key:string,load:()=>Promise<{notices:T[],total:number,partial?:boolean}>):Promise<Pull<T>>{
 const hit=cache.get(key)
 if(hit?.at&&Date.now()-Date.parse(hit.at)<(hit.state==="failed"?45000:1800000))return hit
 let pending=running.get(key)
 const failed:Pull<T>={at:null,state:"failed",notices:[],partial:true}
 if(!pending){
  if(running.size>=12)return failed
  pending=Promise.resolve().then(load).then(r=>({state:"ok" as const,at:new Date().toISOString(),partial:!!r.partial||r.total>r.notices.length,notices:r.notices})).catch(()=>({...failed,at:new Date().toISOString()})).then(r=>{
   running.delete(key);if(cache.size>=100)cache.delete(cache.keys().next().value!);cache.set(key,r);return r
  })
  running.set(key,pending)
 }
 let timer:ReturnType<typeof setTimeout>|undefined
 try{return await Promise.race([pending,new Promise<Pull<T>>(resolve=>{timer=setTimeout(()=>resolve({...failed,state:"loading"}),2200)})])}finally{clearTimeout(timer)}
}
const clean=(s:string)=>String(s||"").toLowerCase().replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim()
const lookup=new WeakMap<string[],[string,string][]>()
export function geoMatch(s:string,names:string[]):string|null{
 const v=" "+clean(s)+" "
 if(!lookup.has(names))lookup.set(names,names.map(n=>[n," "+clean(n)+" "]))
 const matches=lookup.get(names)!.filter(([,n])=>v.includes(n))
 const best=matches.filter(([,n])=>!matches.some(([,other])=>other!==n&&other.includes(n)))
 return best.length===1?best[0][0]:null
}
export function planningStage(r:{decision?:string;status?:string}){
 const s=r.decision||r.status||""
 if(/refus|withdraw|reject|cancel|declin|invalid|dismiss|not approved/i.test(s))return "excluded"
 if(/grant|approv|permit/i.test(s))return "Consent reported · verify start"
 return "Application · verify decision"
}
export function opportunity(n:Notice,kind:string,match:(s:string)=>string|null,amount:number|null,terms:string[]){
 const site=match(n.delivery||""),region=match(n.region),buyer=match(n.buyer)
 const area=site||region||buyer||""
 const geo=site?"Delivery area":region?"Notice region":buyer?"Buyer area":"Unmapped"
 const titleMatch=terms.some(t=>clean(n.title).includes(clean(t)))
 const end=n.contractEnd||""
 return {id:n.processId||n.source+":"+n.id,source:n.source,url:n.url,title:n.title,buyer:n.buyer,description:n.description.slice(0,480),kind,
 published:n.publishedDate||"",deadline:n.deadlineDate||"",awarded:n.awardedDate||"",end,amount,supplier:n.awardedSupplier||"",area,geo,region:n.region,
 estimate:kind==="open"&&n.currency==="GBP"&&n.valueHigh&&n.valueHigh>0&&n.valueHigh<2e9&&!/framework|call.off|dynamic market/i.test(n.title+" "+n.description)?n.valueHigh:null,
 titleMatch,sme:n.suitableForSme,review:/framework|dynamic market|call.off/i.test(n.title+" "+n.description)?"Check framework access before pursuing.":!titleMatch?"Description match only. Confirm the scope.":"Check lot eligibility, budget and delivery site."}
}

import { plannerHtml } from "./planner.js";
import { deskHtml } from "./desk.js";

export function atlasWorkbench(query:string,css:string,header:string,foot:string,centres:Record<string,[number,number]>){
 const encode=(v:unknown)=>JSON.stringify(v).replace(/</g,"\\u003c")
 return String.raw`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atlas | Explore UK buyers, tenders and local markets · AtlasRevenue</title>
<meta name="description" content="Find UK contract notices, check where the work is, compare local markets and plan your next commercial move.">
<link rel="canonical" href="https://atlasrevenue.io/atlas">${query?'<meta name="robots" content="noindex">':''}
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>${css}
#ax{--ink:#102d22;--paper:#fffdf7;--line:#dedbd1;max-width:100%;overflow-wrap:anywhere}
#ax [hidden]{display:none!important}
#ax .shell{max-width:1260px;padding:0 clamp(13px,3vw,42px);margin:auto}
#ax .hero{background:radial-gradient(ellipse at 95% 90%,#244638,transparent 68%),#0b2319;color:#fffaf0;padding:30px 0 27px}
#ax h1,#ax h2,#ax h3{font:500 32px/1.13 var(--serif);letter-spacing:-.025em;margin:8px 0}
#ax h1{font-size:clamp(36px,5vw,62px);margin:18px 0}
#ax h3{font-size:23px}
#ax .ey{font:600 11px/1.55 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:#77551d}
#ax .hero .ey{color:#e6c887}
#ax .row{display:flex;flex-wrap:wrap;align-items:center;gap:9px}
#ax :is(button,input,select){font:inherit;min-height:43px;max-width:100%;min-width:0;padding:9px 13px;border-radius:8px;color:var(--ink);background:var(--paper);border:1px solid #d1d3c9}
#ax :is(button,select,summary){cursor:pointer}
#ax :is(button,input,a,select,summary):focus-visible{outline:3px solid #bd8332;outline-offset:3px}
#ax button:hover,#ax button[aria-pressed=true],#ax .primary{background:#164f3a;border-color:#164f3a;color:white}
#ax .hero button{border:1px solid #ffffff49;background:transparent;color:#fffaf0}
#ax .hero button[aria-pressed=true],#ax .hero button:hover,#ax .hero .gold{background:#ebcf91;color:#142b20}
#ax .hero form{display:flex;gap:8px;max-width:960px}
#ax #query{flex:1;font-size:16px;padding:15px}
#ax .hero .examples button{border:0;padding:3px 9px;min-height:32px;font-size:13px}
#ax .examples{margin-top:12px}
#ax .card{background:var(--paper);padding:clamp(15px,2vw,26px);border-radius:14px;margin:15px 0;border:1px solid var(--line)}
#ax .grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(255px,1fr);gap:16px}
#ax .pairs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(235px,100%),1fr));gap:16px}
#ax .grid>*{min-width:0}
#ax p{margin:7px 0}#ax .sub{font-size:13px;color:#485850;line-height:1.6}
#ax .tag{background:#ebf1e7;color:#1b523c;padding:4px 9px;border-radius:5px;font:600 11px/1.6 var(--mono)}
#ax label{display:grid;gap:4px;font-size:13px;font-weight:600}
#ax .filters{align-items:end;margin-top:15px}
#ax .filters input{width:165px}
#ax #map{height:400px;border-radius:10px;background:#e2e9df;isolation:isolate;margin:10px 0}
#ax #ranks{max-height:400px;overflow:auto;margin:10px 0}
#ax #ranks button{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);border-radius:0}
#ax article{padding:18px 0;border-top:1px solid var(--line)}
#ax article a,#ax details a{color:#146345;font-weight:600;text-decoration:underline}
#ax article .row{margin-top:10px}
#ax details{margin:12px 0}#ax summary{font-weight:600}
#ax #state{padding:12px 0;font-weight:500}
#ax .big{font:500 35px/1.2 var(--serif)}
#ax .accent{border-left:4px solid #b58e44;padding-left:14px}
#ax #toast{position:fixed;right:8px;bottom:10px;z-index:2000}
.pg-foot,.pg-foot *{min-width:0;overflow-wrap:anywhere;flex-wrap:wrap}
@media(max-width:740px){#ax .grid{grid-template-columns:1fr}#ax #map{height:300px}#ax #ranks{max-height:185px}#ax .hero form{flex-wrap:wrap}#ax #query{flex:1 0 100%}#ax .hero form button{flex:1}#ax .row{gap:6px}#ax .filters label{flex:1 1 120px}#ax .filters input{width:100%}#ax .hero button{font-size:13px;padding:8px}#ax .hero{padding:20px 0}.pg-foot>*{max-width:100%}}
</style></head><body>${header}
<main id="ax"><section class="hero"><div class="shell">
<nav class="row" aria-label="Atlas tools"><button data-tab="explore" aria-pressed="true">Explore</button><button data-tab="plan">Revenue planner</button><button data-tab="desk">My desk</button></nav>
<div id="searchbox"><h1>Where should you sell next?</h1>
<form id="search"><input type="search" id="query" maxlength="180" required minlength="2" aria-label="What do you sell?" placeholder="Try commercial cleaning within 30 miles of Birmingham">
<button class="gold" type="submit">Explore UK markets →</button></form>
<div class="row examples"><span class="ey">Try</span>${["Photography","Roofing materials","Office cleaning","IT support","Catering"].map(q=>'<button data-query="'+q+'">'+q+'</button>').join("")}</div></div></div></section>
<div id="explore" class="shell">
<div role="status" aria-live="polite" id="state"></div>
<div id="intro" class="card"><div class="ey">Field guide / United Kingdom</div><h2>Start with what you can deliver.</h2>
<div class="pairs"><div><h3>01 &nbsp; Find buyers</h3>Inspect public notices, deadlines and buyer history. Open the original before committing time.</div>
<div><h3>02 &nbsp; Compare places</h3>See which areas have relevant evidence and what changes when you widen your radius.</div>
<div><h3>03 &nbsp; Plan the work</h3>Enter your costs, test a monthly target or discover new uses for equipment you own. <button data-tab="plan">Open planner</button></div></div></div>
<div id="results" hidden>
<section class="card" id="profile"></section>
<section class="card">
<div class="row" id="layers"></div>
<div class="row filters">
<label>Base district<input list="towns" id="base" placeholder="UK district"></label><datalist id="towns"></datalist>
<label>Radius in miles<input id="radius" type="number" min="1" max="999" placeholder="All UK"></label>
<label>Location evidence<select id="geo"><option value="">All locations</option><option>Delivery area</option><option>Notice region</option><option>Buyer area</option><option>Unmapped</option></select></label>
<label>Match<select id="fit"><option value="">All matches</option><option value="title">Title only</option></select></label>
<label>Published<select id="when"><option value="0">All sampled</option><option>7</option><option>30</option><option>90</option><option>365</option></select></label>
<label>Minimum ceiling (£)<input id="floor" type="number" min="0" placeholder="Any budget"></label>
<label>Bid time needed (days)<input id="days" type="number" min="0" max="360" placeholder="Any"></label>
<label>Access<select id="access"><option value="">All routes</option><option value="sme">Marked SME suitable</option><option value="direct">Hide framework mentions</option></select></label>
<button id="clear">Reset filters</button></div>
<div id="summary"></div>
<div class="grid"><div><div id="map" aria-label="Area markers, also listed in the ranking"></div><div id="legend" class="sub"></div></div><div><div class="ey">Select up to two to compare</div><div id="ranks"></div></div></div>
<div id="compare"></div><div id="evidence"></div></section>
<section class="card" id="signals"></section><section class="card" id="method"></section>
</div>
<details class="card"><summary>How Atlas reads the evidence</summary>
<p>Open means a recognised open status and a valid upcoming deadline in the retrieved sample. The original notice takes precedence. A framework may restrict access. Grade A marks a current notice in the sample, C an indirect trigger, D background evidence and E an unavailable or unreliable indicator. A notice can be real and still unsuitable. An award is historical and does not establish a future purchase.</p>
<p>Area pins represent approximate centres, never exact sites. Buyer names can point to headquarters. Radius uses straight-line miles between centres. Registrations, vehicles, planning and completed sales are separate context measures. They cannot establish a shortage of suppliers or a purchase.</p>
<p>We use recent samples from <a href="https://www.contractsfinder.service.gov.uk/">Contracts Finder</a> and <a href="https://www.find-tender.service.gov.uk/">Find a Tender</a>. A single process may have multiple publications. We merge known shared IDs, but independent duplicates may remain. Counts are records in this sample. We withhold ambiguous award figures and avoid adding unrelated budgets.</p></details>
</div>
<div id="plan" hidden>${plannerHtml()}</div><div id="desk" hidden>${deskHtml()}</div></main>
${foot}
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function(){
const centres=${encode(centres)},init=${encode(query)}, $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),date=x=>x&&Number.isFinite(Date.parse(x))?new Date(x).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'Unknown',money=x=>Number.isFinite(x)?x.toLocaleString('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0}):'Withheld';
let map,marks,seq=0,controller,data,layer='open',picked=[],query='',limit=10,rows=[],leadRows=null;
const tabs=['explore','plan','desk'],layers={open:'Open notices',awarded:'Past awards',planning:'Planning',demand:'Market context',competitors:'Businesses',unknown:'Check status',closed:'Closed'};
function tab(v){
 tabs.forEach(x=>$(x).hidden=x!==v);$('searchbox').hidden=v!=='explore';
 document.querySelectorAll('#ax nav [data-tab]').forEach(n=>n.setAttribute('aria-pressed',n.dataset.tab===v));
 if(v==='explore'&&map)map.invalidateSize()
}
const qbtn=q=>'<button data-query="'+esc(q)+'">'+esc(q)+'</button>';
$('towns').innerHTML=Object.keys(centres).sort().map(n=>'<option value="'+esc(n)+'"></option>').join('');
function reset(){['geo','fit','when'].forEach(k=>$(k).selectedIndex=0);$('base').value='';$('radius').value='';$('floor').value='';$('days').value='';$('access').value='';picked=[];limit=10}
function hav(a,b){const d=Math.PI/180;return 7918*Math.asin(Math.sqrt(Math.sin((a[0]-b[0])*d/2)**2+Math.cos(a[0]*d)*Math.cos(b[0]*d)*Math.sin((a[1]-b[1])*d/2)**2))}
function areaButton(n,v){return '<button data-area="'+esc(n)+'" aria-pressed="'+picked.includes(n)+'"><span>'+esc(n)+'</span><b>'+v+'</b></button>'}
function select(n){picked=picked.includes(n)?picked.filter(k=>k!==n):picked.slice(-1).concat(n);limit=10;draw()}
function draw(){
 const context=layer==='demand',planning=layer==='planning',firms=layer==='competitors',proc=!context&&!planning&&!firms;
 const active=data.layers.find(l=>l.key===({open:'procurement_open',awarded:'procurement_awarded'}[layer]||layer));
 const blocked=active&&['stale','failed'].includes(active.state);
 const keys=Object.keys(centres),base=centres[keys.find(k=>k.toLowerCase()===$('base').value.trim().toLowerCase())],radius=Number($('radius').value),bad=radius&&(!base||radius<1||radius>999);
 const point=new Map(),count=new Map(),metric=new Map();
 const geo=$('geo').value,days=+$('when').value;
 ['geo','fit','when'].forEach(k=>$(k).disabled=!proc);
 for(const k of ['base','radius'])$(k).disabled=firms;
 $('layers').innerHTML=Object.keys(layers).map(k=>'<button data-layer="'+k+'" aria-pressed="'+(layer===k)+'">'+layers[k]+'</button>').join('');
 const inside=(loc,extra=0)=>!radius||(!bad&&loc&&hav(base,loc)<=radius+extra);
 let matches=context||firms?[]:planning?data.planningRows.map(x=>({area:x.area,title:x.reference,buyer:x.local_authority,description:x.description,kind:'planning',published:x.received_date,stage:x.stage,id:'plan:'+x.local_authority+':'+x.reference,url:/^https:\/\/[a-z0-9.-]+\.gov\.uk\//i.test(x.url)?x.url:''})):data.records.filter(x=>x.kind===layer&&(!geo||x.geo===geo)&&(!$('fit').value||x.titleMatch)&&(!days||Date.parse(x.published)>=Date.now()-days*86400000));
 const floor=Math.max(0,+$('floor').value),prep=Math.max(0,+$('days').value),access=$('access').value;
 ['floor','days','access'].forEach(k=>$(k).disabled=layer!=='open');
 const allMatches=matches.length;
 if(layer==='open')matches=matches.filter(x=>(!floor||x.estimate>=floor)&&(!prep||Date.parse(x.deadline)>=Date.now()+prep*86400000)&&(!access||(access==='sme'?x.sme===true:!x.review.startsWith('Check framework'))));
 const filtered=matches.filter(x=>inside(centres[x.area]));
 if(context)for(const p of data.places){const m=p.metrics.demand,loc=[p.lat,p.lon];if(m&&m.value>0&&inside(loc)&&!blocked){point.set(p.name,loc);count.set(p.name,m.value);metric.set(p.name,m.detail)}}
 for(const x of filtered)if(x.area&&centres[x.area]){point.set(x.area,centres[x.area]);count.set(x.area,(count.get(x.area)||0)+1)}
 const sorted=[...count].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 picked=picked.filter(x=>count.has(x));
 rows=filtered.filter(x=>!picked.length||picked.includes(x.area)).sort((a,b)=>layer==='open'?Date.parse(a.deadline)-Date.parse(b.deadline):Date.parse(b.published)-Date.parse(a.published));
 const unmapped=matches.filter(x=>!x.area).length,plus=matches.filter(x=>inside(centres[x.area],15)&&!inside(centres[x.area])).length;
 const unit=context?active.unit:layers[layer].toLowerCase();
 const noSource=proc&&!data.sources.some(s=>s.state==='ok')||blocked;
 $('summary').innerHTML=firms?'':('<h2>'+(bad?'Choose a valid base and radius':noSource?'Evidence unavailable':context?sorted.length+' areas with '+esc(unit):rows.length+' '+(rows.length===1?unit.replace(/s$/,''):unit)+(picked.length?' in selection':' in view'))+'</h2><p class="sub">'+(active?'Grade '+esc(active.grade)+' · ':'')+esc(active?.note||'Review the original source before acting.')+'</p>'+
 (!context?'<p class="sub">'+matches.length+' in this sample after evidence filters · '+unmapped+' without a mapped area.'+(allMatches>matches.length?' '+(allMatches-matches.length)+' excluded by bid requirements.':'')+(floor&&layer==='open'?' Unknown budgets excluded. A notice ceiling is not your fee.':'')+(radius&&!bad?' An extra 15 miles adds '+plus+' records.':'')+'</p>':'')+
 (data.sources.some(s=>s.state!=='ok'||s.partial)&&proc?'<p class="accent">Partial coverage. Missing records do not establish zero demand.</p>':''));
 $('map').parentElement.parentElement.hidden=firms;
 $('legend').textContent='Circle area reflects '+unit+' with a minimum marker size. Distances are approximate. '+(proc?'Locations may be inferred from buyer names.':'');
 $('ranks').innerHTML=sorted.map(([n,v])=>areaButton(n,v)).join('')||'No mapped matches. See source coverage below.';
 if(!firms&&window.L){
 if(!map){map=L.map('map',{scrollWheelZoom:false}).setView([54.4,-3],5);L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',{attribution:'© OpenStreetMap © CARTO',maxZoom:18}).addTo(map);marks=L.layerGroup().addTo(map)}
 map.invalidateSize();marks.clearLayers();
 if(radius&&!bad)L.circle(base,{radius:radius*1609.34,color:'#89651a',weight:1,fillOpacity:.05}).addTo(marks);
 for(const [n,v] of sorted){
 const loc=point.get(n),chosen=picked.includes(n);
 L.circleMarker(loc,{radius:5+20*Math.sqrt(v/sorted[0][1]),color:chosen?'#793716':'#12563f',fillColor:chosen?'#d99f50':'#21815f',weight:1.5,fillOpacity:.7}).bindTooltip(esc(n)+' · '+v+' '+esc(unit)).on('click',()=>select(n)).addTo(marks)}
 if(sorted.length)map.fitBounds([...point.values()],{padding:[32,32],maxZoom:9});else map.setView(base||[54.4,-3],base?8:5)
 }else if(!window.L)$('map').textContent='Map unavailable. All locations remain accessible in the list.';
 $('compare').innerHTML='<div class="pairs">'+picked.map(n=>{
 const here=filtered.filter(x=>x.area===n), buyers=new Map();here.forEach(x=>buyers.set(x.buyer,(buyers.get(x.buyer)||0)+1));
 const largest=Math.max(0,...buyers.values());
 return '<div class="accent"><h3>'+esc(n)+'</h3><p>'+count.get(n)+' '+esc(unit)+(base?' · ~'+Math.round(hav(base,point.get(n)))+' miles':'')+'</p><p class="sub">'+(context?esc(metric.get(n)):planning?'Verify with the local authority.':buyers.size+' buyer names · '+(here.length-largest)+' notices remain without the largest buyer. '+(here.length<10?'Small sample.':''))+'</p></div>'}).join('')+'</div>';
 if(context)$('evidence').innerHTML='<p>Choose an area to inspect its measurement. Use open notices for current purchasing evidence.</p>';
 else if(firms)businesses();
 else cards()
}
function businesses(){
 $('evidence').innerHTML=!leadRows?'<p>Checking business register…</p>':leadRows.error?'<p>Company lookup unavailable.</p>':
 '<h3>'+esc(leadRows.heading||'No mapped sector')+'</h3><p>National registration sample · no radius filter. Registration alone gives no evidence of buying or trading activity.</p>'+
 leadRows.businesses.map(r=>'<article><a target="_blank" rel="noopener noreferrer" href="'+esc(r.chUrl)+'">'+esc(r.name)+' ↗</a> · '+esc(r.county)+' · '+date(r.incorporatedOn)+'</article>').join('')
}
function cards(){
 const action={open:'Read the brief. Check eligibility, lot access, delivery address and deadline on the original notice.',awarded:'Historical only. Check extensions and replacement notices before assuming a renewal.',unknown:'Verify status and date before acting. Excluded from open work.',closed:'Excluded from open work. Check for a successor notice.',planning:'Check the council register for the decision, developer and stage before considering a supplier route.'};
 $('evidence').innerHTML='<p class="sub">Ordered by '+(layer==='open'?'nearest deadline':'publication date')+' · '+esc(action[layer])+'</p>'+rows.slice(0,limit).map((x,i)=>
 '<article><span class="tag">'+esc(x.stage||x.kind.toUpperCase())+'</span> '+esc(x.buyer)+'<h3>'+esc(x.title)+'</h3><p class="sub">'+esc(x.source||'PlanIt')+' · '+date(x.published)+' · '+esc(x.area||'Unmapped')+' '+esc(x.geo||'')+(x.deadline?' · Deadline '+date(x.deadline):'')+'</p>'+
 (layer==='open'?'<p class="sub">Published maximum · '+(x.estimate?money(x.estimate):'Unknown or withheld')+' · SME suitability '+(x.sme===true?'indicated':x.sme===false?'not indicated':'unknown')+'</p>':'')+
 (layer==='awarded'?'<p>Reported amount · '+money(x.amount)+(x.supplier?' · '+esc(x.supplier):'')+(x.end?' · Listed end '+date(x.end):'')+'</p>':'')+
 '<p>'+esc(x.review)+'</p><details><summary>Evidence and limitations</summary>'+esc(x.description||'See original record.')+'<p>Record '+esc(x.id)+' · '+esc(x.region||'No region supplied')+'</p></details><div class="row">'+
 (x.url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(x.url)+'">Original record ↗</a>':'Use the reference on the council register.')+'<button data-save="'+i+'">Save to desk</button></div></article>').join('')+(rows.length>limit?'<button id="more">Show more records</button>':'');
 if($('more'))$('more').onclick=()=>{limit+=10;cards()}
}
function profile(){
 const p=data.profile;
 $('profile').innerHTML='<div class="ey">Searching for · '+esc(data.query)+'</div><h2>'+esc(p.trade)+'</h2><p>'+esc(p.advice)+'</p>'+
 (p.known?'<div class="pairs">'+[['Potential buyers',p.buyers],['Events to check',p.triggers],['Reasons to pass',p.exclude]].map(([h,list])=>'<div><h3>'+h+'</h3>'+list.map(esc).join(' · ')+'</div>').join('')+'</div><p class="sub">Research suggestions based on your service. These are hypotheses until supported by a record.</p>':'')+
 '<div class="row">'+p.related.map(qbtn).join('')+'<button class="primary" id="watch">Watch search locally</button></div><p class="sub">Manually refresh in My desk. This saves your search on this browser, including on a shared device.</p>';
 $('watch').onclick=()=>window.atlasDesk.watch(query);
 const h=data.trend;
 $('signals').innerHTML='<div class="ey">Contracts Finder · publication history · UK sample</div><h2>Is activity changing?</h2><p>'+esc(h?.note||'History unavailable.')+'</p>'+
 (h?'<div class="pairs">'+h.windows.map(w=>'<div><div class="big">'+(w.changePct==null?'—':w.changePct+'%')+'</div>'+w.days+' days · '+w.current+' vs '+w.previous+' records</div>').join('')+'</div><details><summary>Recent publication dates and areas</summary><p>'+h.areas.slice(0,30).map(a=>esc(a.area)+' · '+a.notices+' notices · '+a.buyers+' buyers').join('<br>')+'</p>'+h.series.filter(s=>s.count).slice(-30).map(s=>date(s.date)+' · '+s.count).join('<br>')+'</details>':'');
 $('method').innerHTML='<h3>Coverage and refresh times</h3>'+data.sources.map(x=>'<p>'+esc(x.name)+' · '+esc(x.state)+(x.partial?' · partial':'')+' · '+(x.at?esc(new Date(x.at).toLocaleString('en-GB')):'No result yet')+'</p>').join('')+
 data.layers.slice(2).map(l=>'<p>'+esc(l.source)+' · '+esc(l.state)+' · '+date(l.asOf)+'</p>').join('')+'<p class="sub">Up to 100 records per Contracts Finder term and 300 recent national releases from Find a Tender. Responses can be reused for 30 minutes. Always confirm availability at source.</p>';
}
async function search(input){
 const q=input.trim().slice(0,180);if(q.length<2)return;
 tab('explore');$('query').value=query=q;const id=++seq;controller?.abort();controller=new AbortController();const signal=controller.signal;
 $('intro').hidden=true;$('results').hidden=true;$('state').textContent='Checking sources for “'+q+'”…';leadRows=null;data=null;reset();marks?.clearLayers();
 const path='/api/map/data?q='+encodeURIComponent(q);
 let changed=false;
 for(let attempt=0;attempt<6;attempt++){
  try{
   const res=await fetch(path,{signal});const next=await res.json();
   if(seq!==id)return;
   if(!res.ok||!next.profile)throw Error('Search unavailable');
   data=next;
   if(!attempt){
    $('base').value=data.profile.location||'';$('radius').value=data.profile.miles||'';
    fetch('/api/leads?limit=25&q='+encodeURIComponent(data.query),{signal}).then(r=>r.json()).then(x=>{if(id===seq){leadRows=Array.isArray(x.businesses)?x:{error:true};if(layer==='competitors')businesses()}}).catch(()=>{if(id===seq){leadRows={error:true};if(layer==='competitors')businesses()}});
   }
   const busy=next.sources.some(x=>x.state==='loading');
   if(!attempt)layer='open';
   
   $('results').hidden=false;
   $('state').textContent=busy?(attempt<5?'Checking slower sources automatically…':'Some sources are still unavailable. Retry this search.'):(next.openCount===null?'Procurement unavailable. Other evidence may still be useful.':next.openCount+' open notices across the retrieved UK sample · '+next.records.filter(x=>x.kind==='open'&&!x.area).length+' unmapped. '+(next.openCount?'':'Review other evidence with care.'));
   profile();draw();window.atlasDesk.observe(query,next.records,next.sources.every(x=>x.state==='ok'));
   if(!busy)return;
   await new Promise(resolve=>setTimeout(resolve,4000));if(seq!==id)return;
   changed=changed||layer!=='open'||picked.length>0;
  }catch(err){if(seq===id)$('state').textContent='Search interrupted. Please retry with a short product or service name.';return}
 }
}
window.atlasSearch=q=>{search(q);$('ax').scrollIntoView({block:'start'})};
$('search').onsubmit=e=>{e.preventDefault();search($('query').value)};
$('ax').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab)tab(d.tab);else if(d.query)window.atlasSearch(d.query);else if(d.layer){layer=d.layer;picked=[];limit=10;draw()}else if(d.area)select(d.area);else if(d.save!==undefined)window.atlasDesk.save(rows[+d.save]);
});
$('clear').onclick=()=>{reset();draw()};
for(const k of ['base','radius','geo','fit','when','floor','days','access'])$(k).onchange=()=>{limit=10;draw()};
if(init)search(init)
})();
</script></body></html>`
}

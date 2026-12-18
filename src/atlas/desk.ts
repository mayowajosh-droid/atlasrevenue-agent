// This public page deliberately keeps its optional workspace on this browser.
// Only explicit saves, watches and their refreshed results go to localStorage.
export function deskHtml(): string {
  return String.raw`
<style>
#atlas-desk{max-width:1170px;margin:24px auto;padding:clamp(14px,3vw,32px);background:#f8f6ee;color:#172b41;border-radius:18px;font:15px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}
#atlas-desk *{box-sizing:border-box;min-width:0}
#atlas-desk h2,#atlas-desk h3,#atlas-desk p{margin:0 0 12px}
#atlas-desk h2{font:normal clamp(27px,4vw,39px)/1.1 Georgia,serif}
#atlas-desk h3{font:600 18px/1.35 system-ui;margin-top:14px}
#atlas-desk .ad-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:12px 0}
#atlas-desk article,#atlas-desk .ad-metric{padding:16px;background:white;border:1px solid #dddcd5;border-radius:13px;margin:10px 0}
#atlas-desk .ad-metric{flex:1 1 128px;margin:0}
#atlas-desk .ad-metric b{display:block;font:normal 27px/1.2 Georgia}
#atlas-desk :is(button,a,select,input,textarea){display:inline-block;color:#183248;font:inherit;border-radius:8px;background:white;padding:10px;border:1px solid #bcc6c8;max-width:100%;min-height:44px}
#atlas-desk :is(button,a,summary){cursor:pointer}
#atlas-desk :is(button,a):hover,#atlas-desk button.ad-main{background:#183248;color:white}
#atlas-desk .ad-small{font:14px/1.45 system-ui;color:#435d6c}
#atlas-desk .ad-warn{color:#904612;font-weight:650}
#atlas-desk label{font-size:14px}
#atlas-desk :is(select,input,textarea){display:block;width:100%;font-size:16px}
#atlas-desk textarea{height:210px}
#atlas-desk :focus-visible{outline:3px solid #187671;outline-offset:2px}
#atlas-desk details{padding:12px 0;border-top:1px solid #dddcd5}
#atlas-desk li{margin:8px 0}
#atlas-desk-toast{position:fixed;bottom:25px;left:50%;transform:translateX(-50%);background:#112c40;color:#fff;border-radius:12px;padding:13px 19px;z-index:10005;max-width:min(90%,540px);font:15px/1.4 system-ui;pointer-events:none}
#atlas-desk-toast:empty{display:none}
</style>
<section id="atlas-desk" aria-label="Saved opportunities and searches">
<h2>Your commercial desk</h2>
<p class="ad-small">Saved only in this browser, visible to anyone using this browser profile, even after sign-out. Clearing site data removes your entries. Avoid shared devices and sensitive information. No emails or background alerts.</p>
<p id="ad-storage" role="status" class="ad-warn"></p>
<div id="ad-metrics" class="ad-row"></div>
<div id="ad-watches"></div>
<div id="ad-list"></div>
<div class="ad-row"><button type="button" data-act="csv">Download CSV</button><button type="button" data-act="clear">Clear local desk</button></div>
</section>
<script>
(function(){
'use strict';
const root=document.getElementById('atlas-desk');
const live=document.createElement('div');
live.id='atlas-desk-toast';live.setAttribute('role','status');document.body.appendChild(live);
let timer;
function say(s){live.textContent=s;clearTimeout(timer);timer=setTimeout(()=>live.textContent='',4200)}
const key='atlas.local.desk.v1', el=id=>document.getElementById('ad-'+id);
const trim=(x,n=350)=>String(x==null?'':x).trim().slice(0,n);
const esc=x=>trim(x,3000).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=x=>{try{const u=new URL(x);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}return ''};
const norm=x=>trim(x).toLowerCase().replace(/\s+/g,' ');
const now=()=>new Date().toISOString();
const when=x=>Number.isFinite(Date.parse(x))?new Date(x).toLocaleDateString('en-GB'):'Unknown';
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const stages=['Saved','Investigating','Relevant','Irrelevant','Contacted','Responded','Meeting secured','Quotation provided','Bid submitted','Won','Lost','Expired','Ineligible'];
const reasons=['','Wrong buyer','Wrong area','Low budget','Too competitive','Already awarded','Wrong service','Qualifications','Timing','Duplicate','Weak evidence'];
const blank=()=>({saved:[],watches:[]});
let data=blank(),last=null,storageFailed=false;
function warn(){storageFailed=true;el('storage').textContent='Storage unavailable or full. Changes are temporary. Export before closing.'}
try{
 const raw=localStorage.getItem(key);
 if(raw){const d=JSON.parse(raw);if(!Array.isArray(d.saved)||!Array.isArray(d.watches))throw Error();data=d}
}catch{warn()}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(data));el('storage').textContent='';storageFailed=false}catch{warn()}
}
function clean(r){
 return {id:trim(r.id),title:trim(r.title),buyer:trim(r.buyer),url:url(r.url),area:trim(r.area),kind:trim(r.kind,20),deadline:trim(r.deadline,60),description:trim(r.description,600),amount:Number.isFinite(r.amount)?r.amount:null}
}
const identity=r=>r.id||r.url||[r.title,r.buyer].join('|');
const signature=r=>JSON.stringify([r.kind,r.deadline,r.amount,r.title,r.buyer,r.area,r.description]);
const link=r=>url(r.url)?'<a href="'+esc(url(r.url))+'" target="_blank" rel="noopener noreferrer">Check source ↗</a>':'';
function compare(w,rows){
 const prior=new Map(w.snapshot.map(r=>[identity(r),signature(r)]));
 const changes=[];
 const seen=new Map();
 for(const r of rows){
   const id=identity(r);
   if(seen.has(id))continue;
   seen.set(id,r);
   if(w.at && prior.get(id)!==signature(r))changes.push({label:prior.has(id)?'Changed':'New to this sample',r});
 }
 w.snapshot=Array.from(seen.values()).slice(0,250);
 w.changes=changes.slice(0,15);
 w.count=changes.length;w.at=now();w.partial=false;
}
function notify(msg){say(storageFailed?'Storage unavailable. Changes are temporary.':msg)}
function save(record){
 if(!record||!record.title)return;
 const r=clean(record),prev=data.saved.find(x=>identity(x.r)===identity(r));
 if(prev){prev.r=r;prev.at=now()}
 else if(data.saved.length>=150){say('Desk full. Export and remove an entry first.');return}
 else data.saved.unshift({r,stage:'Saved',reason:'',follow:'',at:now(),won:'',replied:false,meeting:false});
 persist();render();notify(prev?'Saved evidence refreshed.':'Saved in this browser only. Open your desk to review.');
}
function watch(query){
 const q=trim(query);if(!q)return;
 if(data.watches.some(w=>norm(w.q)===norm(q))){say('Already watching this search.');return}
 if(data.watches.length>=12){say('Twelve searches saved. Remove one to watch another.');return}
 const w={q,at:'',snapshot:[],changes:[],count:0,partial:false};
 if(last&&last.key===norm(q)&&last.complete)compare(w,last.rows);
 data.watches.unshift(w);persist();render();notify('Watching on this browser. Run the search again to check for changes.');
}
function observe(query,records,complete){
 if(!Array.isArray(records))return;
 const k=norm(query),rows=records.slice(0,250).map(clean);
 last={key:k,rows,complete:!!complete};
 const w=data.watches.find(x=>norm(x.q)===k);
 const byId=new Map(rows.map(r=>[identity(r),r]));
 let changed=false;
 for(const x of data.saved){
   const next=byId.get(identity(x.r));
   if(next&&signature(next)!==signature(x.r)){x.r=next;x.at=now();x.updated=true;changed=true}
 }
 if(w){
   if(complete){
     compare(w,rows);
     if(w.count)say(w.count+' new or changed records in this watched sample. Review your desk.');
   }else w.partial=true;
 }
 if(w||changed){persist();render()}
}
const button=(action,label,i,main=false)=>'<button type="button" data-act="'+action+'" data-i="'+i+'"'+(main?' class="ad-main"':'')+'>'+label+'</button>';
const due=x=>x.follow&&x.follow<=today()&&!['Won','Lost','Expired','Irrelevant','Ineligible'].includes(x.stage);
function metrics(){
 const xs=data.saved,wins=xs.filter(x=>x.stage==='Won');
 el('metrics').innerHTML=[['Saved',xs.length],['Due',xs.filter(due).length],['Replies logged',xs.filter(x=>x.replied).length],['Meetings logged',xs.filter(x=>x.meeting).length],['Won',wins.length],['Won fees entered','£'+wins.reduce((s,x)=>s+(Number(x.won)||0),0).toLocaleString('en-GB')]].map(([k,v])=>'<div class="ad-metric"><b>'+esc(v)+'</b>'+k+'</div>').join('');
}
function field(label,name,i,value,options){
 return '<label>'+label+'<select data-i="'+i+'" data-key="'+name+'">'+options.map(v=>'<option value="'+v+'"'+(value===v?' selected':'')+'>'+(v||'None')+'</option>').join('')+'</select></label>';
}
function draft(r){
 return 'Hello [team],\n\nI saw the published information about '+r.title+'. My business provides [service] for [customer type]. We recently [specific, verifiable result]. Could you point me to the appropriate supplier process for future work in this area?\n\nThank you,\n[Name]';
}
function render(){
 metrics();
 el('watches').innerHTML='<h3>Watched searches</h3><p class="ad-small">Re-run a search to compare its first 250 returned records with your last complete sample. No change does not guarantee full coverage. A missing record does not mean a contract closed.</p>'+data.watches.map((w,i)=>
 '<article><b>'+esc(w.q)+'</b><p>'+(w.partial?'Latest refresh incomplete. ':'')+(w.at?'Compared sample as of '+when(w.at)+' · '+Number(w.count)+' new or changed':'Run a complete search to set a baseline.')+'</p><div class="ad-row">'+button('run','Run search',i,true)+button('unwatch','Stop watching',i)+'</div>'+
 (w.changes.length?'<details><summary>Review changes · newest comparison, up to 15</summary><ul>'+w.changes.map((c,j)=>'<li>'+esc(c.label)+' · '+esc(c.r.title)+' · '+esc(c.r.kind)+' '+link(c.r)+' '+button('savechange','Save',i+'-'+j)+'</li>').join('')+'</ul></details>':'')+'</article>').join('');
 el('list').innerHTML='<h3>Saved opportunities</h3>'+(data.saved.length?'':'<p>Save a result to track follow-ups and record outcomes here.</p>')+data.saved.map((x,i)=>{
 const r=x.r,passed=Date.parse(r.deadline)<Date.now();
 return '<article><div class="ad-small">'+esc(r.buyer)+' · '+esc(r.area||'Location unknown')+' · Saved evidence as of '+when(x.at)+'</div><h3>'+esc(r.title)+'</h3>'+
 '<p>'+esc(passed&&r.kind==='open'?'Deadline passed':r.kind)+' · Deadline '+when(r.deadline)+(x.updated?' · Evidence changed since save':'')+'</p>'+
 '<div class="ad-row">'+field('Stage','stage',i,x.stage,stages)+field('Reason','reason',i,x.reason,reasons)+
 '<label>Follow up<input data-i="'+i+'" data-key="follow" type="date" value="'+esc(x.follow)+'"></label>'+
 (x.stage==='Won'?'<label>Won fee (£)<input data-i="'+i+'" data-key="won" type="number" min="0" step=".01" value="'+esc(x.won)+'"></label>':'')+'</div>'+
 (due(x)?'<p class="ad-warn">Follow-up due</p>':'')+
 '<div class="ad-row">'+link(r)+button('handoff','Veyra draft (JSON)',i)+button('remove','Remove',i)+'</div>'+
 '<details><summary>Prepare a supplier enquiry</summary><p>Use the published route for live procurement. Verify the buyer, terms and deadline. Use this general draft only where permitted. Edits are temporary and nothing is sent.</p><textarea aria-label="Supplier enquiry draft">'+esc(draft(r))+'</textarea></details></article>';
 }).join('');
}
function download(name,mime,text){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function csv(){
 const rows=[['Buyer','Title','Area','Type','Deadline','Source','Stage','Reason','Follow up','Won GBP','Updated'],...data.saved.map(x=>[x.r.buyer,x.r.title,x.r.area,x.r.kind,x.r.deadline,x.r.url,x.stage,x.reason,x.follow,x.stage==='Won'?x.won:'',x.at])];
 const cell=v=>{const s=String(v||'');return '"'+(/^[\s\u0000-\u001f]*[=+@-]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"'};
 download('atlas-opportunities.csv','text/csv;charset=utf-8','\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n'))
}
root.addEventListener('change',ev=>{
 const e=ev.target,k=e.dataset.key,i=Number(e.dataset.i),x=data.saved[i];
 if(!x||!['stage','reason','follow','won'].includes(k))return;
 if(k==='won'&&!e.checkValidity()){e.reportValidity();return}
 x[k]=e.value;
 if(x.stage==='Responded')x.replied=true;if(x.stage==='Meeting secured')x.meeting=true;
 persist();metrics();
 if(k==='stage'||k==='follow'){render();root.querySelector('[data-key="'+k+'"][data-i="'+i+'"]')?.focus({preventScroll:true})}
});
root.addEventListener('click',ev=>{
 const e=ev.target.closest('button[data-act]');if(!e)return;
 const [i,j]=String(e.dataset.i).split('-').map(Number),x=data.saved[i],w=data.watches[i];
 switch(e.dataset.act){
 case 'csv':return csv();
 case 'run':return window.atlasSearch(w.q);
 case 'savechange':return save(w.changes[j].r);
 case 'handoff':return download('atlas-veyra-draft.json','application/json',JSON.stringify({format:'atlas.enquiry-draft.v1',manualReview:true,buyer:x.r.buyer,subject:x.r.title,source:x.r.url,recordId:x.r.id,stage:x.r.kind,deadline:x.r.deadline,area:x.r.area},null,2));
 case 'clear':if(!confirm('Remove all saved searches and outcomes on this browser?'))return;data=blank();last=null;break;
 case 'unwatch':data.watches.splice(i,1);break;
 case 'remove':if(!confirm('Remove this opportunity and its outcome?'))return;data.saved.splice(i,1);break;
 default:return;
 }
 persist();render()
});
window.atlasDesk={save,watch,observe};render();
})();
</script>`;
}

// Atlas planning tools. All inputs are assumptions. No paid requests, forecasts or leads are generated.
export type PlanInputs = {
  target: number; fee: number; direct: number; work: number; travel: number; hours: number;
  rate: number; budget: number; cost: number; minutes: number; conversion: number;
};

// Self-contained so the browser and unit tests run the same maths. Money rounded once per job.
export function atlasScenario(a: PlanInputs, multiplier = 1) {
  if (!Number.isFinite(multiplier) || multiplier <= 0 || a.work <= 0 || a.fee < 1 || a.target <= 0 || a.conversion <= 0 || a.conversion > 100 || Object.values(a).some(v => !Number.isFinite(v) || v < 0)) throw new RangeError("Invalid planning assumptions");
  const win = Math.min(100, a.conversion * multiplier);
  const duration = a.work + a.travel / 60;
  const unit = Math.round((a.fee - a.direct - a.rate * duration) * 100) / 100;
  const required = Math.ceil(Math.round(a.target * 100) / Math.round(a.fee * 100));
  const need = Math.ceil(required * 100 / win - 1e-10);
  const outlay = need * a.cost, effort = required * duration + need * a.minutes / 60;
  let low = 0, high = Math.floor(a.hours / duration + 1e-9);
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const leads = Math.ceil(mid * 100 / win - 1e-10);
    if (mid * duration + leads * a.minutes / 60 <= a.hours + 1e-8 && leads * a.cost <= a.budget + 1e-8) low = mid;
    else high = mid - 1;
  }
  const jobs = Math.min(required, low);
  const reach = Math.ceil(jobs * 100 / win - 1e-10);
  const contribution = jobs * unit - reach * a.cost - reach * a.minutes / 60 * a.rate;
  const targetCost = outlay + required * a.direct + effort * a.rate;
  return { win, required, jobs, revenue: jobs * a.fee, unit, contribution, targetCost,
    need, reach, outlay, effort,
    missingHours: Math.max(0, effort - a.hours), missingSpend: Math.max(0, outlay - a.budget) };
}

export function plannerHtml(): string {
  return String.raw`
<style>
#atlas-planner{max-width:1200px;margin:0 auto;padding:26px clamp(12px,3vw,32px);color:var(--text,#23251d);font:15px/1.55 var(--sans,system-ui);overflow-wrap:anywhere}
#atlas-planner *{box-sizing:border-box;min-width:0}
#atlas-planner h2,#atlas-planner h3{font-family:var(--serif,Georgia);font-weight:500;letter-spacing:-.02em;line-height:1.15;margin:0 0 10px}
#atlas-planner h2{font-size:clamp(27px,4vw,36px)}#atlas-planner h3{font-size:23px}
#atlas-planner p{margin:7px 0 15px}
#atlas-planner .ap-kicker{font:600 11px var(--mono,monospace);text-transform:uppercase;letter-spacing:.1em;color:#856325;margin-bottom:11px}
#atlas-planner .ap-small{font-size:13px;color:var(--text-mid,#46493d)}
#atlas-planner :is(input,select,button){font:inherit;padding:10px;min-height:44px;border:1px solid var(--border-2,#b4b5a8);border-radius:5px;background:var(--surface,#fff);color:inherit}
#atlas-planner :is(input,select){width:100%;font-size:16px;margin-top:4px}
#atlas-planner label{font-weight:550;font-size:13px;display:block}
#atlas-planner :is(input,select,button,summary):focus-visible{outline:3px solid #ac822a;outline-offset:3px}
#atlas-planner input:invalid{border-color:#b44a26}
#atlas-planner button,#atlas-planner summary{cursor:pointer;font-weight:600;font-size:14px}
#atlas-planner button:hover{border-color:#836222;background:#f7f1e2;color:#29291e}
#atlas-planner button:disabled{opacity:.5;cursor:default}
#atlas-planner .ap-go{background:#263828;color:#fff}
#atlas-planner .ap-go:hover{background:#45543b;color:#fff}
#atlas-planner .ap-box{padding:clamp(14px,2vw,24px);border:1px solid var(--border,#deded2);border-radius:10px;background:var(--surface,#fff)}
#atlas-planner .ap-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);gap:18px;align-items:start;margin:16px 0}
#atlas-planner .ap-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:12px}
#atlas-planner .ap-ideas{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:14px;margin:16px 0}
#atlas-planner article{padding-top:12px;border-top:2px solid var(--brand,#b4924e);display:flex;flex-direction:column;align-items:start}
#atlas-planner article p{flex:1}
#atlas-planner .ap-hero{background:#1b2d22;color:#fdf9ed;padding:18px;border-radius:8px;font-size:14px}
#atlas-planner .ap-hero b{display:block;font:normal 28px/1.15 var(--serif,Georgia);margin-bottom:8px}
#atlas-planner .ap-row{padding:12px 0;border-bottom:1px solid var(--border,#deded2);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:14px}
#atlas-planner .ap-row span{flex:1 1 170px}#atlas-planner .ap-row small{display:block;font-size:13px}
#atlas-planner .ap-bar{height:4px;background:#e5e5d7;border-radius:2px;margin:7px 0}
#atlas-planner .ap-bar i{display:block;height:100%;background:#377254}
#atlas-planner details{margin:14px 0}
@media(max-width:800px){#atlas-planner .ap-cols{grid-template-columns:minmax(0,1fr)}}
</style>
<section id="atlas-planner" aria-labelledby="ap-title">
<div class="ap-kicker">Business planner · UK</div>
<h2 id="ap-title">What could you sell with what you own?</h2>
<p>Start with spare capacity. Explore a possible market, then check whether the work would pay.</p>
<div class="ap-box">
<label for="ap-asset">Your equipment, space or skills</label>
<input id="ap-asset" maxlength="200" type="text" autocomplete="off" placeholder="Try “I have two vans and a warehouse”">
<label for="ap-pick" style="margin-top:10px">Or choose a resource</label><select id="ap-pick"></select>
<div class="ap-small" id="ap-note" role="status"></div>
<div id="ap-ideas" class="ap-ideas"></div>
<div class="ap-small">These are ideas from a fixed catalogue. Check the map for supporting evidence. Confirm suitability, permissions, insurance and qualifications before quoting.</div>
</div>
<div style="margin-top:32px" class="ap-kicker">Monthly scenario · editable assumptions</div>
<h2>Can the work meet your target?</h2>
<p>Replace these example figures with your own. The calculator assumes you can find enough qualified enquiries. It does not estimate local demand.</p>
<div class="ap-cols">
<div class="ap-box">
<h3>Your limits</h3>
<div class="ap-fields" id="ap-limits"></div>
<h3 style="margin-top:22px">One job</h3><div class="ap-fields" id="ap-job"></div>
<p class="ap-small">Direct costs include materials, travel expenses and crew. Price your own time separately to avoid counting it twice.</p>
<h3>Winning work</h3><div class="ap-fields" id="ap-sales"></div>
<p class="ap-small">Use blended costs across all enquiries, including those you lose. For organic leads, enter zero cash cost.</p>
<button id="ap-reset" type="button">Reset example</button>
</div>
<div class="ap-box">
<div id="ap-out" aria-live="polite" aria-atomic="true"></div>
<details><summary>How the model works</summary><p class="ap-small">The target is additional monthly sales excluding VAT. The calculator rounds up jobs and enquiries to whole numbers. It caps the jobs at your target or the maximum your hours and acquisition budget allow, whichever is lower. Each scenario changes the win rate by a factor of 0.5, 1 or 1.5, capped at 100%. Contribution deducts direct costs, acquisition spend and the value of all delivery, travel and sales time, before fixed overheads and tax. The break-even fee uses the workload required for the full target. Assume similar jobs and same-month conversion and delivery. Delayed payment, seasonality and uncertain outcomes can reduce realised results.</p></details>
<button class="ap-go" id="ap-save" type="button">Save scenario for comparison</button>
<p class="ap-small" id="ap-status" role="status">Up to four scenarios in this tab. Clear them before sharing your device.</p>
<div id="ap-saved"></div>
</div>
</div>
</section>
<script>
(function(){
'use strict';
var calc=(${atlasScenario.toString()});
var el=function(id){return document.getElementById('ap-'+id)};
var catalog=[
['Photography studio',/photograph|camera|portrait|photo studio|headshot|videograph|film studio/i,
 ['Staff portraits','Research organisations recruiting in batches. Ask when the team directory will be refreshed.','photography'],
 ['Product imagery','Look for retailers launching new collections. Check existing image rights and how often the catalogue changes.','product photography']],
['Vans or delivery vehicles',/\b(vans?|lorr(y|ies)|trucks?|delivery vehicles?|couriers?)\b/i,
 ['Scheduled deliveries','Investigate recurring routes for local suppliers. Confirm load, insurance and return mileage.','courier services'],
 ['Office relocations','Check relocation briefs for access requirements, lifting capacity and delivery windows.','removal services']],
['Cleaning team',/cleaner|cleaning|janitor/i,
 ['Office cleaning','Check site size, out-of-hours access, staffing and any compulsory site visit.','commercial cleaning'],
 ['Handover cleans','Look for sites approaching handover and identify the contractor managing the final clean.','builders clean']],
['Drone',/drone|aerial|\buav\b/i,
 ['Aerial inspection imagery','Ask roofing or estate teams about access surveys. Confirm flight restrictions, consent and technical scope.','drone survey'],
 ['Construction progress records','Investigate phased developments. Check if the contractor commissions recurring imagery.','aerial photography']],
['Commercial kitchen',/kitchen|chef|catering/i,
 ['Event catering','Look for venue supplier lists and event schedules. Check food safety, allergen and delivery requirements.','event catering'],
 ['Contract meal preparation','Check whether local organisations outsource meals. Verify quantities, storage and distribution needs.','meal delivery']],
['Warehouse or storage',/warehouse|storage|industrial space/i,
 ['Overflow storage','Look for short-term stock needs. Confirm lease terms, handling equipment and security.','storage services'],
 ['Order fulfilment','Investigate suppliers that outsource packing and returns. Check integrations and labour costs.','fulfilment']],
['Software development',/software|developer|programmer|coding|web design/i,
 ['Systems integration','Investigate buyers replacing older systems. Confirm API access and security requirements.','systems integration'],
 ['Website accessibility','Review published website improvement briefs. Establish required audit and remediation skills.','website accessibility']],
['Support workers',/support worker|care worker|carer|care staff|staffing/i,
 ['Temporary staffing','Check authorised staffing frameworks and credential requirements before pursuing any shifts.','temporary staffing'],
 ['Provider partnerships','Identify commissioned providers and check whether subcontracting is permitted. Confirm safeguarding requirements.','supported living']]
];
var picker=el('pick'), asset=el('asset');
picker.add(new Option('Choose a resource',''));
catalog.forEach(function(c,i){picker.add(new Option(c[0],String(i)))});
function ideas(records){
 var list=el('ideas');list.replaceChildren();
 el('note').textContent=records.length?'Explore possible uses for '+records.map(function(c){return c[0]}).join(', ')+'.':asset.value.trim()?'No resource matched. Select one above or search a service directly on the map.':'Choose a resource to see possible buyers and checks.';
 records.forEach(function(c){c.slice(2).forEach(function(v){
  var card=document.createElement('article'),title=document.createElement('strong'),body=document.createElement('p'),go=document.createElement('button');
  title.textContent=v[0];body.textContent=v[1];body.className='ap-small';go.type='button';go.textContent='Search '+v[2]+' →';
  go.onclick=function(){if(typeof window.atlasSearch==='function')window.atlasSearch(v[2]);else el('note').textContent='Search the map for '+v[2]+'.'};
  card.append(title,body,go);list.appendChild(card);
 })});
}
asset.oninput=function(){picker.value='';ideas(catalog.filter(function(c){return c[1].test(asset.value)}))};
picker.onchange=function(){asset.value='';ideas(picker.value===''?[]:[catalog[+picker.value]])};
picker.value='0';picker.onchange();
var fields=[
 ['limits','target','Sales target (£)',3000,1,100000000,0.01],
 ['limits','hours','Available hours',80,0,750,0.25],
 ['limits','budget','Acquisition budget (£)',500,0,10000000,0.01],
 ['job','fee','Fee (£)',750,1,10000000,0.01],
 ['job','direct','Direct costs (£)',120,0,10000000,0.01],
 ['job','work','Delivery hours',6,0.25,750,0.25],
 ['job','travel','Return trip (min)',60,0,4320,1],
 ['job','rate','Your time (£/h)',25,0,100000,0.01],
 ['sales','cost','Cost per enquiry (£)',20,0,100000,0.01],
 ['sales','minutes','Time per enquiry (min)',15,0,1440,1],
 ['sales','conversion','Win rate (%)',25,0.1,100,0.1]
];
fields.forEach(function(f){
 var l=document.createElement('label'),x=document.createElement('input');x.type='number';x.required=true;x.min=f[4];x.max=f[5];x.step=f[6];x.value=f[3];x.id='ap-'+f[1];l.textContent=f[2];l.appendChild(x);el(f[0]).appendChild(l);x.oninput=render;
});
var money=function(n){return n.toLocaleString('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:0,maximumFractionDigits:2})};
var key='atlas.scenarios.v1',saved=[],canStore=true;
function valid(a){return a&&fields.every(function(f){var n=a[f[1]];return Number.isFinite(n)&&n>=f[4]&&n<=f[5]&&Math.abs(n/f[6]-Math.round(n/f[6]))<0.00001})}
try{var existing=JSON.parse(sessionStorage.getItem(key)||'[]');if(Array.isArray(existing))saved=existing.filter(valid).slice(0,4)}catch(e){canStore=false}
function current(){var a={};fields.forEach(function(f){var x=el(f[1]);a[f[1]]=x.validity.valid?x.valueAsNumber:NaN});return a}
function restore(a){fields.forEach(function(f){el(f[1]).value=a?a[f[1]]:f[3]});render()}
function render(){
 var a=current(),out=el('out'),save=el('save');
 save.disabled=!valid(a)||saved.length>=4;
 if(!valid(a)){var f=fields.find(function(f){return !el(f[1]).validity.valid});out.textContent=f?'Check '+f[2]+'. Enter '+f[4]+' to '+f[5]+' in steps of '+f[6]+'.':'Check your inputs.';return}
 var x=calc(a),gaps=[];
 if(x.missingHours>1e-7)gaps.push((Math.ceil(x.missingHours*10)/10)+' more hours');
 if(x.missingSpend>0.0001)gaps.push(money(x.missingSpend)+' more for acquisition');
 var verdict=x.jobs===0?'No job fits these limits':x.contribution<=0?'Review your costs':x.jobs<x.required?'Target exceeds capacity':'Target fits the assumptions';
 out.innerHTML='<div class="ap-hero"><b>'+verdict+'</b>'+x.required+' jobs need '+x.need+' qualified enquiries, '+(Math.ceil(x.effort*10)/10)+' hours and '+money(x.outlay)+' for acquisition at your win rate.'+(gaps.length?' You need '+gaps.join(' and ')+'.':'')+'</div>'+
 '<p>Break-even fee for that workload <strong>'+money(Math.ceil(x.targetCost*100/x.required-1e-8)/100)+'</strong> per job before overheads.</p><h3>What your limits allow</h3>'+
 [0.5,1,1.5].map(function(m,i){var s=calc(a,m);return '<div class="ap-row"><span><strong>'+['Conservative','Base','Optimistic'][i]+' · '+Number(s.win.toFixed(2))+'% wins</strong><small>'+s.reach+' enquiries · '+s.jobs+' jobs</small><div class="ap-bar"><i style="width:'+Math.min(100,100*s.revenue/a.target)+'%"></i></div></span><span>'+money(s.revenue)+' sales<small>'+money(s.contribution)+' contribution</small></span></div>'}).join('')+
 '<p class="ap-small">Bars show progress to your sales target. Contribution includes the cost of your time.</p>';
}
function compare(){
 var box=el('saved');box.replaceChildren();
 saved.forEach(function(a,i){
  var div=document.createElement('div'),summary=document.createElement('span'),load=document.createElement('button'),del=document.createElement('button'),s=calc(a);
  div.className='ap-row';summary.textContent='Plan '+(i+1)+' · '+money(a.target)+' target · '+a.travel+' min travel · '+money(s.revenue)+' sales · '+money(s.contribution)+' base contribution';
  load.type=del.type='button';load.textContent='Load';del.textContent='Remove';
  load.setAttribute('aria-label','Load plan '+(i+1));del.setAttribute('aria-label','Remove plan '+(i+1));
  load.onclick=function(){restore(a);el('target').focus()};
  del.onclick=function(){saved.splice(i,1);persist();el('status').tabIndex=-1;el('status').focus()};
  div.append(summary,load,del);box.appendChild(div);
 });
}
function persist(){
 try{sessionStorage.setItem(key,JSON.stringify(saved));canStore=true}catch(e){canStore=false}
 el('status').textContent=saved.length+' of 4 saved. '+(canStore?'Stored in this tab. Clear before sharing your device.':'Storage unavailable. Changes apply only while this page stays open.');
 compare();render();
}
el('save').onclick=function(){var a=current();if(valid(a)&&saved.length<4){saved.push(a);persist()}};
el('reset').onclick=function(){restore(null)};
render();compare();
})();
</script>`;
}

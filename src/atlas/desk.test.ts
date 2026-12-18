import { expect, it } from "vitest";
import { runInNewContext } from "node:vm";
import { deskHtml } from "./desk.js";

function fixture() {
  let stored = "";
  const nodes: Record<string,any> = {};
  const target = () => ({setAttribute(){},addEventListener(){}});
  const document = {
    body:{appendChild(){}},createElement:target,
    getElementById:(id:string)=>nodes[id]??=target()
  };
  const window:any={};
  runInNewContext(deskHtml().split("<script>")[1].split("</script>")[0],{
    document,window,URL,setTimeout(){},clearTimeout(){},
    localStorage:{getItem:()=>stored,setItem:(_:string,s:string)=>{stored=s}}
  });
  return {desk:window.atlasDesk,nodes,state:()=>stored?JSON.parse(stored):null};
}
const sample={id:'123',buyer:'Acme',title:'<img onerror="bad()">',url:'javascript:alert(1)',kind:'open'};
it("keeps unsolicited searches ephemeral and preserves the watch baseline across failures",()=>{
  const {desk,state}=fixture();
  desk.observe("test",[sample],true);
  expect(state()).toBeNull();
  desk.watch("test");desk.watch("TEST");
  expect(state().watches).toHaveLength(1);
  desk.observe("test",[],false);
  expect(state().watches[0].snapshot).toHaveLength(1);
  desk.observe("test",[{...sample,kind:"awarded"},{...sample,id:"234"}],true);
  expect(state().watches[0].count).toBe(2);
});
it("deduplicates saved evidence and rejects executable markup or links",()=>{
  const {desk,state,nodes}=fixture();
  desk.save(sample);desk.save(sample);
  expect(state().saved).toHaveLength(1);
  expect(nodes["ad-list"].innerHTML).not.toContain("<img");
  expect(state().saved[0].r.url).toBe("");
});

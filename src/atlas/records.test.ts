import {it,expect} from "vitest"
import {geoMatch,planningStage,sharedPull} from "./records.js"
it("distinguishes delivery names from substrings and conflicts",()=>{
 const names=["York","Birmingham","Coventry","City of London","London"]
 expect(geoMatch("Yorkshire",names)).toBeNull()
 expect(geoMatch("York and Coventry",names)).toBeNull()
 expect(geoMatch("City of London Corporation",names)).toBe("City of London")
})
it("excludes failed projects",()=>expect(planningStage({decision:"Refused"})).toBe("excluded"))
it("shares work and reports incomplete pages",async()=>{
 let count=0;const get=()=>sharedPull("one",async()=>{count++;return {total:42,notices:[1]}})
 const both=await Promise.all([get(),get()]);expect(both[0].partial).toBe(true);expect(count).toBe(1)
})

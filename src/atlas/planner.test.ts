import { describe, expect, it } from "vitest";
import { atlasScenario, plannerHtml } from "./planner.js";

const sample = { target: 3000, fee: 750, direct: 120, work: 6, travel: 60, hours: 80, rate: 25, budget: 500, cost: 20, minutes: 15, conversion: 25 };
describe("Atlas monthly scenarios", () => {
  it("charges for lost enquiries and travel", () => {
    expect(atlasScenario(sample)).toMatchObject({jobs:4, effort:32, need:16, contribution:1400, targetCost:1600});
  });
  it("limits sales by acquisition budget", () => {
    expect(atlasScenario(sample, .5)).toMatchObject({jobs:3, need:32, reach:24, missingSpend:140});
  });
  it("respects labour limits even with free lead sourcing", () => {
    expect(atlasScenario({...sample,hours:7,cost:0})).toMatchObject({jobs:0, missingHours:25});
    expect(atlasScenario({...sample,hours:8,budget:0,cost:0}).jobs).toBe(1);
  });
  it("caps optimistic rates and handles penny rounding", () => {
    expect(atlasScenario({...sample,conversion:95,fee:1.1,target:3.3},1.5)).toMatchObject({win:100,need:3,required:3});
  });
  it("rejects invalid rates, prices or hours", () => {
    for(const bad of [{conversion:0},{fee:0},{hours:NaN},{travel:-1}]) expect(()=>atlasScenario({...sample,...bad})).toThrow();
  });
  it("embeds valid standalone JavaScript", () => {
    const code=plannerHtml().split("<script>")[1].split("</script>")[0];
    expect(()=>new Function(code)).not.toThrow();
    expect(new Function("a","return ("+atlasScenario.toString()+")(a)")(sample)).toEqual(atlasScenario(sample));
  });
});

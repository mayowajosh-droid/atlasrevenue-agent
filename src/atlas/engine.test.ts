import { describe, it, expect } from "vitest";
import {
  interpretQuery,
  detectDemandSource,
  isConsumerAutomotive,
  detectsSupplierDirection,
  isUniversalB2B,
  pickMagnitude,
  freshness,
  splitNoticesByLifecycle,
  sumAwardedValue,
  awardAmount,
  deduplicateNotices,
  assembleAtlas,
  type AtlasLayer,
} from "./engine.js";

// ── Query interpretation: direction awareness (directive finding B) ─────────────

describe("interpretQuery — buyer/supplier direction", () => {
  it("photography (selling to market) → same-sector list is competitors, not buyers", () => {
    const i = interpretQuery("photography", "buyers");
    expect(i.direction).toBe("sells_to_market");
    expect(i.leadRole).toBe("competitors");
    expect(i.leadHeading.toLowerCase()).toContain("competiti");
  });

  it("camera equipment for photographers (supplier) → photographers are prospects", () => {
    const i = interpretQuery("camera equipment for photographers", "buyers");
    expect(i.direction).toBe("supplies_trade");
    expect(i.leadRole).toBe("prospects");
  });

  it("roofing (trade selling to market) → roofers are competitors", () => {
    const i = interpretQuery("roofing", "buyers");
    expect(i.leadRole).toBe("competitors");
  });

  it("roofing materials (supplier to trade) → roofers are prospects", () => {
    const i = interpretQuery("roofing materials", "buyers");
    expect(i.direction).toBe("supplies_trade");
    expect(i.leadRole).toBe("prospects");
  });

  it("accountant (universal B2B) → cross-sector new incorporations are prospects", () => {
    const i = interpretQuery("accountant", "buyers");
    expect(i.universalB2B).toBe(true);
    expect(i.leadRole).toBe("prospects");
    expect(i.leadNote.toLowerCase()).toContain("not confirmed");
  });

  it("competitors mode always frames the list as competitors", () => {
    const i = interpretQuery("accountant", "competitors");
    expect(i.leadRole).toBe("competitors");
  });

  it("defaults to buyers mode on unknown mode input", () => {
    expect(interpretQuery("coffee", "nonsense").mode).toBe("buyers");
    expect(interpretQuery("coffee", null).mode).toBe("buyers");
  });
});

describe("detectDemandSource routing", () => {
  it("electric cars → vehicle (beats 'electric' in property terms)", () => {
    expect(detectDemandSource("electric cars")).toBe("vehicle");
  });
  it("roofing → property", () => {
    expect(detectDemandSource("roofing")).toBe("property");
  });
  it("perfumes → consumer catch-all", () => {
    expect(detectDemandSource("perfumes")).toBe("consumer");
  });
  it("short tokens are word-bounded: 'care' is not 'car'", () => {
    expect(detectDemandSource("care home services")).not.toBe("vehicle");
  });
  it("car diffuser → consumer automotive accessory", () => {
    expect(detectDemandSource("car diffuser")).toBe("vehicle");
    expect(isConsumerAutomotive("car diffuser")).toBe(true);
    expect(isConsumerAutomotive("fleet management")).toBe(false);
  });
});

describe("supplier/universal detection", () => {
  it("wholesale/distributor/materials terms flag supplies_trade", () => {
    expect(detectsSupplierDirection("beauty products wholesale")).toBe(true);
    expect(detectsSupplierDirection("salon equipment distributor")).toBe(true);
    expect(detectsSupplierDirection("wedding photography")).toBe(false);
  });
  it("universal B2B services recognised", () => {
    expect(isUniversalB2B("it support")).toBe(true);
    expect(isUniversalB2B("marketing agency")).toBe(true);
    expect(isUniversalB2B("roofing")).toBe(false);
  });
});

// ── Zero / unknown handling (directive finding C) ───────────────────────────────

describe("pickMagnitude — zero stays zero", () => {
  it("genuine 0 new-builds is reported as 0, never substituted", () => {
    const m = pickMagnitude(4200, 0, true);
    expect(m.value).toBe(0);
    expect(m.status).toBe("zero");
    expect(m.usedSecondary).toBe(true);
  });
  it("missing secondary is unknown (null), not the primary value", () => {
    const m = pickMagnitude(4200, undefined, true);
    expect(m.value).toBeNull();
    expect(m.status).toBe("unknown");
  });
  it("secondary used when present", () => {
    expect(pickMagnitude(4200, 310, true).value).toBe(310);
  });
  it("primary path unchanged", () => {
    expect(pickMagnitude(4200, 310, false).value).toBe(4200);
    expect(pickMagnitude(0, 310, false).status).toBe("zero");
  });
});

// ── Freshness (finding H/P) ─────────────────────────────────────────────────────

describe("freshness", () => {
  const now = new Date("2026-12-18T00:00:00Z");
  it("recent data is ok", () => {
    expect(freshness("2026-11-01T00:00:00Z", now)).toBe("ok");
  });
  it("data older than 120 days is stale", () => {
    expect(freshness("2026-06-01T00:00:00Z", now)).toBe("stale");
  });
  it("missing or invalid dates are unknown", () => {
    expect(freshness(null, now)).toBe("unknown");
    expect(freshness("not-a-date", now)).toBe("unknown");
  });
});

// ── Lifecycle split (finding H) ─────────────────────────────────────────────────

describe("splitNoticesByLifecycle", () => {
  const now = new Date("2026-12-18T00:00:00Z");
  it("expired tender is closed, never open", () => {
    const { open, closed } = splitNoticesByLifecycle(
      [{ title: "Old tender", status: "Open", deadlineDate: "2026-01-01" }], now,
    );
    expect(open).toHaveLength(0);
    expect(closed).toHaveLength(1);
  });
  it("future-deadline tender is open", () => {
    const { open } = splitNoticesByLifecycle(
      [{ title: "Live tender", status: "Open", deadlineDate: "2027-03-01" }], now,
    );
    expect(open).toHaveLength(1);
  });
  it("award status or corroborated date is historical, an isolated amount is insufficient", () => {
    const { awarded, open } = splitNoticesByLifecycle([
      { title: "a", status: "Awarded" },
      { title: "b", status: "", awardedDate: "2026-05-02", awardedSupplier: "A ltd" },
      { title: "c", status: "", awardedValue: 90_000 },
    ], now);
    expect(awarded).toHaveLength(2);
    expect(open).toHaveLength(0);
  });
  it("cancelled/withdrawn are closed", () => {
    const { closed } = splitNoticesByLifecycle([{ title: "x", status: "Cancelled" }], now);
    expect(closed).toHaveLength(1);
  });
  it("open status with no deadline goes to review", () => {
    const { open } = splitNoticesByLifecycle([{ title: "y", status: "Open", deadlineDate: null }], now);
    expect(open).toHaveLength(0);
  });
});

describe("sumAwardedValue", () => {
  it("sums only confirmed awarded values without inventing capped amounts", () => {
    expect(sumAwardedValue([
      { status:"Awarded", awardedValue: 100_000 },
      { status:"Awarded", awardedValue: 18_000_000_000 }, // bad data row
      { valueHigh: 500_000 },           // advertised estimate — ignored
    ])).toBe(100_000);
  });
});

// ── Assembly: no mixed-unit sums (finding A) ────────────────────────────────────

function layer(key: AtlasLayer["key"], grade: AtlasLayer["grade"], points: AtlasLayer["points"], state: AtlasLayer["state"] = "ok"): AtlasLayer {
  return { key, label: key, unit: "u", grade, source: "s", state, asOf: null, period: null, note: null, points };
}
const pt = (name: string, value: number | null, status: "observed" | "zero" | "unknown" = "observed"): AtlasLayer["points"][0] =>
  ({ name, lat: 52, lon: -1, value, status, detail: "", geo: "county" });

describe("assembleAtlas", () => {
  it("keeps per-layer metrics separate — no composite total exists", () => {
    const a = assembleAtlas(interpretQuery("roofing", "demand"), [
      layer("procurement_open", "A", [pt("Leeds", 3)]),
      layer("demand", "C", [pt("Leeds", 180), pt("Kent", 400)]),
    ]);
    const leeds = a.places.find(p => p.name === "Leeds")!;
    expect(leeds.metrics.procurement_open?.value).toBe(3);
    expect(leeds.metrics.demand?.value).toBe(180);
    expect((leeds as any).total).toBeUndefined();
  });

  it("demand mode ranks by the demand layer, not contracts", () => {
    const a = assembleAtlas(interpretQuery("roofing", "demand"), [
      layer("procurement_open", "A", [pt("Leeds", 50)]),
      layer("demand", "C", [pt("Leeds", 10), pt("Kent", 400)]),
    ]);
    expect(a.rankedBy).toBe("demand");
    expect(a.places[0].name).toBe("Kent");
  });

  it("buyers mode prefers open procurement when it has data", () => {
    const a = assembleAtlas(interpretQuery("cleaning services", "buyers"), [
      layer("procurement_open", "A", [pt("Birmingham", 4)]),
      layer("demand", "D", [pt("Kent", 900)]),
    ]);
    expect(a.rankedBy).toBe("procurement_open");
    expect(a.places[0].name).toBe("Birmingham");
  });

  it("place grade applies to ranked layer only", () => {
    const a = assembleAtlas(interpretQuery("cleaning services", "buyers"), [
      layer("procurement_open", "A", [pt("Birmingham", 4)]),
      layer("demand", "D", [pt("Birmingham", 900), pt("Kent", 100)]),
    ]);
    expect(a.places.find(p => p.name === "Birmingham")!.grade).toBe("A");
    expect(a.places.find(p => p.name === "Kent")!.grade).toBe("E");
    expect(a.places.find(p => p.name === "Kent")!.metrics.demand?.grade).toBe("D");
  });

  it("zero-status points do not earn a grade and rank below observed", () => {
    const a = assembleAtlas(interpretQuery("roofing", "demand"), [
      layer("demand", "C", [pt("Kent", 0, "zero"), pt("Devon", 12)]),
    ]);
    expect(a.places[0].name).toBe("Devon");
    expect(a.places.find(p => p.name === "Kent")!.grade).toBe("E");
  });

  it("no evidence at all → honest insufficient message, no fabricated map", () => {
    const a = assembleAtlas(interpretQuery("quantum unicorn polish", "buyers"), []);
    expect(a.insufficient).toBe(true);
    expect(a.places).toHaveLength(0);
    expect(a.message).toMatch(/sufficient evidence/i);
  });

  it("failed sources yield a coverage-gap message, not zero-demand claim", () => {
    const a = assembleAtlas(interpretQuery("roofing", "buyers"), [
      layer("procurement_open", "A", [], "failed"),
      layer("demand", "C", [], "failed"),
    ]);
    expect(a.insufficient).toBe(true);
    expect(a.message).toMatch(/coverage gap|did not respond/i);
  });

  it("a failed layer is never the ranking layer even if it has stale points", () => {
    const a = assembleAtlas(interpretQuery("roofing", "buyers"), [
      layer("procurement_open", "A", [pt("Leeds", 5)], "failed"),
      layer("demand", "C", [pt("Kent", 10)]),
    ]);
    expect(a.rankedBy).toBe("demand");
  });
});

describe("procurement certainty and revisions", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  const open = {status:"Open", deadlineDate:"2026-12-19", id:"1"};
  const award = {status:"Awarded", awardedValue:50_000, id:"2"};
  it("rejects drafts, missing status and unsupported assumptions", () => {
    const result = splitNoticesByLifecycle([
      {}, {status:"Draft"}, {status:"Published"}, {deadlineDate:open.deadlineDate},
      {status:"Open", type:"EarlyEngagement", deadlineDate:open.deadlineDate},
      {awardedValue:1200}, {status:"Open", deadlineDate:open.deadlineDate, awardedValue:100},
    ],now);
    expect(result.unknown).toHaveLength(7);
    expect(result.open).toHaveLength(0);
    expect(result.awarded).toHaveLength(0);
  });
  it("rejects impossible dates, blank deadlines and premature records", () => {
    for (const deadlineDate of ["", "invalid", "2027-02-29", "2027-04-31", "2027-01-01T42:57:00Z"]) {
      expect(splitNoticesByLifecycle([{...open, deadlineDate}],now).unknown).toHaveLength(1);
    }
    expect(splitNoticesByLifecycle([{...open, publishedDate:"2026-12-19"}],now).unknown).toHaveLength(1);
  });
  it("honours offset and exact deadline cutoffs", () => {
    expect(splitNoticesByLifecycle([{...open,deadlineDate:"2026-12-18T13:00:00+01:00"}],now).closed).toHaveLength(1);
    expect(splitNoticesByLifecycle([{...open,deadlineDate:"2026-12-18T13:00:01+01:00"}],now).open).toHaveLength(1);
  });
  it("negative statuses override positive metadata", () => {
    for (const status of ["Cancelled","Withdrawn","Not awarded","Unsuccessful","Expired","No award"]) {
      const result = splitNoticesByLifecycle([{...award,status}],now);
      expect(result.closed).toHaveLength(1);
      expect(awardAmount({...award,status},now)).toBeNull();
    }
  });
  it("newer amendments supersede open lots regardless of result order", () => {
    const original = {...open,processId:"ocds-test-1",lotId:"L1",publishedDate:"2026-10-10"};
    const replacement = {...original,id:"2",source:"second",status:"Withdrawn",publishedDate:"2026-11-01"};
    const result = splitNoticesByLifecycle([replacement, original, {...original,lotId:"L2"}],now);
    expect(result.closed).toHaveLength(1);
    expect(result.superseded).toHaveLength(1);
    expect(result.open).toHaveLength(1);
    expect(result.open[0].lotId).toBe("L2");
  });
  it("conservative ties and distinct source IDs", () => {
    expect(splitNoticesByLifecycle([open,{...open,status:"Cancelled"}],now).closed).toHaveLength(1);
    expect(deduplicateNotices([open,{...open,source:"other"}],now)).toHaveLength(2);
    expect(deduplicateNotices([open,open],now)).toHaveLength(1);
  });
  it("deduplicates amounts and withholds framework, invalid and non-GBP values", () => {
    expect(sumAwardedValue([award,award],now)).toBe(50_000);
    for (const awardedValue of [Infinity,NaN,-5,0,2_000_000_000,18_000_000_000]) {
      expect(awardAmount({...award,awardedValue},now)).toBeNull();
    }
    expect(awardAmount({...award,currency:"EUR"},now)).toBeNull();
    expect(awardAmount({...award,title:"Photography Framework"},now)).toBeNull();
    expect(awardAmount({...award,description:"dynamic purchasing system"},now)).toBeNull();
  });
});

describe("ranking integrity", () => {
  it("rejects stale, failed, cached and empty sources as current evidence", () => {
    for (const state of ["stale","cached","failed","empty"] as const) {
      const a = assembleAtlas(interpretQuery("photography"),[
        layer("procurement_open","A",[pt("York",4)],state),layer("demand","D",[pt("York",1)])
      ]);
      expect(a.rankedBy).toBe("demand");
      expect(a.places[0].grade).toBe("D");
      expect(a.places[0].metrics.procurement_open).toBeUndefined();
    }
  });
  it("does not upgrade contextual signals because of unrelated contracts", () => {
    const a = assembleAtlas(interpretQuery("roofing","demand"),[
      layer("procurement_open","A",[pt("York",4)]),layer("demand","D",[pt("York",1)])
    ]);
    expect(a.places[0].grade).toBe("D");
    expect(a.places[0].metrics.procurement_open?.grade).toBe("A");
  });
  it("does not imply explicit future procurement from a keyword in a planning record", () => {
    expect(assembleAtlas(interpretQuery("roofing"),[layer("planning","B",[pt("York",4)])]).places[0].grade).toBe("D");
  });
  it("separates identical names with distinct centroids", () => {
    const a = assembleAtlas(interpretQuery("roofing"),[
      layer("procurement_open","A",[pt("York",4)]),layer("demand","D",[{...pt("York",1),lat:53}])
    ]);
    expect(a.places).toHaveLength(2);
  });
  it("retains non-leading places for filtering", () => {
    const a = assembleAtlas(interpretQuery("roofing"),[
      layer("demand","D",Array.from({length:160},(_,i) => pt("Area "+i, i)))
    ]);
    expect(a.places).toHaveLength(160);
  });
  it("never promotes invalid magnitudes or future snapshots", () => {
    for (const value of [NaN,Infinity,-1]) {
      expect(pickMagnitude(value,null,false).value).toBeNull();
      expect(pickMagnitude(20,value,true).status).toBe("unknown");
    }
    expect(freshness("2027-01-01",new Date("2026-12-18"))).toBe("unknown");
  });
});

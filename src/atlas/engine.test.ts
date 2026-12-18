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
  it("awarded notices (by status, date, or value) are historical", () => {
    const { awarded, open } = splitNoticesByLifecycle([
      { title: "a", status: "Awarded" },
      { title: "b", status: "", awardedDate: "2026-05-02" },
      { title: "c", status: "", awardedValue: 90_000 },
    ], now);
    expect(awarded).toHaveLength(3);
    expect(open).toHaveLength(0);
  });
  it("cancelled/withdrawn are closed", () => {
    const { closed } = splitNoticesByLifecycle([{ title: "x", status: "Cancelled" }], now);
    expect(closed).toHaveLength(1);
  });
  it("open status with no deadline counts as open", () => {
    const { open } = splitNoticesByLifecycle([{ title: "y", status: "Open", deadlineDate: null }], now);
    expect(open).toHaveLength(1);
  });
});

describe("sumAwardedValue", () => {
  it("sums only awarded values and caps bad source rows at £2bn", () => {
    expect(sumAwardedValue([
      { awardedValue: 100_000 },
      { awardedValue: 18_000_000_000 }, // bad data row
      { valueHigh: 500_000 },           // advertised estimate — ignored
    ])).toBe(100_000 + 2_000_000_000);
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

  it("place grade is the best grade among observed layers", () => {
    const a = assembleAtlas(interpretQuery("cleaning services", "buyers"), [
      layer("procurement_open", "A", [pt("Birmingham", 4)]),
      layer("demand", "D", [pt("Birmingham", 900), pt("Kent", 100)]),
    ]);
    expect(a.places.find(p => p.name === "Birmingham")!.grade).toBe("A");
    expect(a.places.find(p => p.name === "Kent")!.grade).toBe("D");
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

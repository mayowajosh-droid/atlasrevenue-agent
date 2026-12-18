// Atlas Intelligence engine — pure, testable logic for the /atlas experience.
// No Express, no DB, no fetch. index.ts does IO and passes raw inputs in.
//
// Principles (docs/atlas-intelligence/DECISION_LOG.md):
//  - never sum different units into one score
//  - zero ≠ unknown ≠ stale
//  - same-sector businesses are competitors unless the user supplies that trade
//  - every layer carries its evidence grade, source state and as-of date

// ── Core types ─────────────────────────────────────────────────────────────────

export type EvidenceGrade = "A" | "B" | "C" | "D" | "E";
export type MetricStatus = "observed" | "zero" | "unknown";
export type SourceState = "ok" | "empty" | "failed" | "stale" | "cached";
export type AtlasMode = "buyers" | "demand" | "competitors";
export type DemandBasis = "property" | "vehicle" | "business" | "consumer";
export type Direction = "sells_to_market" | "supplies_trade";
export type LeadRole = "prospects" | "competitors" | "none";

export const GRADE_LABELS: Record<EvidenceGrade, string> = {
  A: "Verified open purchasing",
  B: "Explicit future requirement",
  C: "Observed commercial trigger",
  D: "Contextual market evidence",
  E: "Weak / insufficient evidence",
};

export type LayerPoint = {
  name: string;
  lat: number;
  lon: number;
  value: number | null;
  status: MetricStatus;
  detail: string;
  /** geographic confidence: how the point was placed */
  geo: "notice_region" | "buyer_name_inferred" | "registered_address" | "county" | "region";
};

export type AtlasLayer = {
  key: "procurement_open" | "procurement_awarded" | "planning" | "demand";
  label: string;
  unit: string;            // "open notices", "awarded contracts (18mo)", "applications", …
  grade: EvidenceGrade;
  source: string;          // "Contracts Finder", "Land Registry", …
  state: SourceState;
  asOf: string | null;     // ISO date of the underlying data, when known
  period: string | null;   // human period covered, when known
  note: string | null;     // methodology / caveat line shown in the UI
  points: LayerPoint[];
};

export type AtlasPlaceMetric = { value: number | null; status: MetricStatus; detail?: string };

export type AtlasPlace = {
  name: string;
  lat: number;
  lon: number;
  metrics: Partial<Record<AtlasLayer["key"], AtlasPlaceMetric>>;
  grade: EvidenceGrade;    // best grade with an observed metric at this place
  geo: LayerPoint["geo"];
};

export type AtlasAssembly = {
  places: AtlasPlace[];
  rankedBy: AtlasLayer["key"] | null;
  insufficient: boolean;
  message: string | null;
};

// ── Query interpretation ───────────────────────────────────────────────────────

export type QueryInterpretation = {
  query: string;
  mode: AtlasMode;
  direction: Direction;
  demandBasis: DemandBasis;
  consumerAuto: boolean;
  universalB2B: boolean;
  newBuildIntent: boolean;
  evIntent: boolean;
  leadRole: LeadRole;
  leadHeading: string;
  leadNote: string;
  summary: string;
};

// Keyword → which demand-signal source lights up the map.
// Checked in order: VEHICLE first (so "electric cars" beats the "electric" in the
// property list), then PROPERTY, then BUSINESS, then CONSUMER as the catch-all.
const DEMAND_KEYWORD_MAP: { source: DemandBasis; terms: string[]; word?: string[] }[] = [
  { source: "vehicle",
    terms: ["electric car", "electric vehicle", "vehicle", "fleet", "tyre", "valet", "automotive", "motor", "charge point", "charging", "haulage", "logistics", "dealership", "car dealer", "car park", "car wash", "minibus", "lorry", "hgv"],
    word: ["car", "cars", "ev", "evs", "van", "vans", "mot", "lease", "truck", "trucks"] },
  { source: "property",
    terms: ["roof", "construction", "building", "builder", "extension", "loft", "window", "door", "solar", "scaffold", "plumb", "electrician", "electrical", "heating", "boiler", "kitchen", "bathroom", "driveway", "landscap", "fencing", "render", "plaster", "insulation", "conservatory", "groundwork", "joinery", "carpentry", "brick", "flooring", "guttering", "cladding", "damp", "estate agent", "property", "home improvement", "new build", "house", "housing", "refurb", "fit out", "fit-out"],
    word: ["survey"] },
  { source: "business",
    terms: ["account", "legal", "solicitor", "consult", "marketing", "recruit", "it service", "software", "saas", "insurance", "bookkeep", "payroll", "advisory", "agency", "web design", "startup", "coworking", "co-working"],
    word: ["hr", "b2b", "finance"] },
];

export function detectDemandSource(q: string): DemandBasis {
  const ql = q.toLowerCase();
  for (const { source, terms, word } of DEMAND_KEYWORD_MAP) {
    if (terms.some(t => ql.includes(t))) return source;
    if (word && word.some(w => new RegExp(`\\b${w}\\b`).test(ql))) return source;
  }
  return "consumer";
}

// Consumer automotive ACCESSORIES (car diffuser, air freshener, mats, car care…) are
// sold to individual car owners, not fleets — consumer framing on the vehicle base.
const CONSUMER_AUTO_TERMS = ["diffuser", "air freshener", "freshener", "car scent", "car fragrance", "car perfume", "car air", "accessor", "car care", "car mat", "seat cover", "car cover", "valet", "car wax", "car polish", "car cleaning", "car charger", "phone holder", "phone mount", "dash cam", "car gadget", "car kit", "car interior", "car styling", "car detailing"];
export function isConsumerAutomotive(q: string): boolean {
  const ql = q.toLowerCase();
  return CONSUMER_AUTO_TERMS.some(t => ql.includes(t));
}

// The user SUPPLIES the trade (sells TO businesses of the searched kind) when the
// query carries supplier language. Then same-sector businesses ARE the prospects.
const SUPPLIER_TERMS = ["materials", "material", "supplies", "supplier to", "supply to", "wholesale", "wholesaler", "distributor", "distribution", "trade only", "to the trade", "equipment for", "equipment", "manufacturer", "merchant", "b2b sales to", "sell to"];
export function detectsSupplierDirection(q: string): boolean {
  const ql = q.toLowerCase();
  return SUPPLIER_TERMS.some(t => ql.includes(t));
}

// Universal-B2B sellers: nearly every newly incorporated company plausibly needs
// these services, so their prospect list is CROSS-SECTOR new incorporations
// (grade C trigger: incorporation), never new firms of the same kind.
const UNIVERSAL_B2B_TERMS = ["accountant", "accountancy", "bookkeep", "payroll", "it support", "it services", "managed it", "msp", "web design", "web agency", "website design", "marketing agency", "digital marketing", "seo", "advertising agency", "branding", "legal services", "solicitor", "law firm", "business insurance", "hr services", "recruitment", "virtual assistant", "business bank", "telecoms", "office cleaning", "commercial cleaning"];
export function isUniversalB2B(q: string): boolean {
  const ql = q.toLowerCase();
  return UNIVERSAL_B2B_TERMS.some(t => ql.includes(t));
}

export function hasNewBuildIntent(q: string): boolean {
  return /\broof|new build|construction|scaffold|cladding|guttering\b/i.test(q);
}
export function hasEvIntent(q: string): boolean {
  return /\bev\b|electric|charg|zero emission\b/i.test(q);
}

export function interpretQuery(rawQuery: string, modeInput?: string | null): QueryInterpretation {
  const query = rawQuery.trim();
  const mode: AtlasMode = modeInput === "demand" || modeInput === "competitors" ? modeInput : "buyers";
  const direction: Direction = detectsSupplierDirection(query) ? "supplies_trade" : "sells_to_market";
  const demandBasis = detectDemandSource(query);
  const consumerAuto = isConsumerAutomotive(query);
  const universalB2B = isUniversalB2B(query);
  const newBuildIntent = hasNewBuildIntent(query);
  const evIntent = hasEvIntent(query);

  let leadRole: LeadRole;
  let leadHeading: string;
  let leadNote: string;

  if (mode === "competitors") {
    leadRole = "competitors";
    leadHeading = "Competitive landscape — newly registered businesses in this market";
    leadNote = "These companies sell what you searched for. They are your competition, not your buyers.";
  } else if (direction === "supplies_trade") {
    leadRole = "prospects";
    leadHeading = "Potential trade customers — newly registered businesses in this trade";
    leadNote = "You supply this trade, so these newly registered businesses are plausible buyers. New firms are setting up supply chains now. Unverified — treat as warm prospects.";
  } else if (universalB2B) {
    leadRole = "prospects";
    leadHeading = "Potential buyers — newly incorporated UK companies";
    leadNote = "Nearly every new company needs this service soon after incorporation. These are cross-sector new registrations (Companies House), not confirmed enquiries.";
  } else {
    // Selling to the market: a same-sector list would be competitors, which is still
    // useful intelligence — but labelled honestly.
    leadRole = "competitors";
    leadHeading = "Competitive landscape — businesses selling the same thing";
    leadNote = "Newly registered businesses in this category are your competitors, not your buyers. Use this to judge market saturation.";
  }

  const basisLabel: Record<DemandBasis, string> = {
    property: newBuildIntent ? "new-build completions (Land Registry)" : "property transactions (Land Registry)",
    vehicle: consumerAuto ? "car ownership (DVLA) — consumer accessory market" : "vehicle parc (DVLA)",
    business: "new company formation (Companies House)",
    consumer: "business density in this category (Companies House)",
  };

  const modeLabel = mode === "buyers" ? "finding buyers" : mode === "demand" ? "mapping emerging demand" : "sizing the competition";
  const dirLabel = direction === "supplies_trade" ? " You supply this trade, so businesses in it are treated as prospects." : "";
  const summary = `Interpreted as ${modeLabel} for “${query}”. Demand proxy: ${basisLabel[demandBasis]}.${dirLabel}`;

  return { query, mode, direction, demandBasis, consumerAuto, universalB2B, newBuildIntent, evIntent, leadRole, leadHeading, leadNote, summary };
}

// ── Zero / unknown handling ────────────────────────────────────────────────────

/** Choose a point's magnitude. When the intent calls for the secondary metric
 *  (new builds, EVs): a missing secondary is UNKNOWN (null), a genuine 0 stays 0.
 *  Never silently substitute the primary metric. */
export function pickMagnitude(
  primary: number,
  secondary: number | null | undefined,
  useSecondary: boolean,
): { value: number | null; status: MetricStatus; usedSecondary: boolean } {
  if (!useSecondary) {
    return { value: primary, status: primary === 0 ? "zero" : "observed", usedSecondary: false };
  }
  if (secondary === null || secondary === undefined) {
    return { value: null, status: "unknown", usedSecondary: true };
  }
  return { value: secondary, status: secondary === 0 ? "zero" : "observed", usedSecondary: true };
}

// ── Freshness ──────────────────────────────────────────────────────────────────

export const STALE_AFTER_DAYS = 120;

export function freshness(asOfIso: string | null | undefined, now = new Date(), staleDays = STALE_AFTER_DAYS): "ok" | "stale" | "unknown" {
  if (!asOfIso) return "unknown";
  const t = new Date(asOfIso).getTime();
  if (!Number.isFinite(t)) return "unknown";
  return (now.getTime() - t) > staleDays * 86_400_000 ? "stale" : "ok";
}

// ── Procurement lifecycle ──────────────────────────────────────────────────────

export type LifecycleNotice = {
  id?: string;
  title?: string;
  buyer?: string;
  status?: string;
  deadlineDate?: string | null;
  awardedDate?: string | null;
  awardedValue?: number | null;
  valueLow?: number | null;
  valueHigh?: number | null;
};

export type LifecycleSplit<N extends LifecycleNotice> = {
  open: N[];
  awarded: N[];
  closed: N[];
};

const AWARD_VALUE_CAP = 2_000_000_000; // bad source data guard (observed £18bn rows)

/** Split notices into open / awarded (historical) / closed-expired.
 *  Open requires a non-awarded status AND a deadline that has not passed
 *  (an absent deadline with an open-ish status counts as open). */
export function splitNoticesByLifecycle<N extends LifecycleNotice>(notices: N[], now = new Date()): LifecycleSplit<N> {
  const open: N[] = [];
  const awarded: N[] = [];
  const closed: N[] = [];
  const nowMs = now.getTime();
  for (const n of notices) {
    const status = (n.status || "").toLowerCase();
    const isAwarded = /award/.test(status) || !!n.awardedDate || (n.awardedValue ?? 0) > 0;
    if (isAwarded) { awarded.push(n); continue; }
    if (/cancel|withdraw|closed|unsuccessful/.test(status)) { closed.push(n); continue; }
    const dl = n.deadlineDate ? new Date(n.deadlineDate).getTime() : NaN;
    if (Number.isFinite(dl) && dl < nowMs) { closed.push(n); continue; }
    open.push(n);
  }
  return { open, awarded, closed };
}

/** Sum awarded spend only — never advertised estimates — with a per-notice cap. */
export function sumAwardedValue(notices: LifecycleNotice[]): number {
  let total = 0;
  for (const n of notices) {
    const v = n.awardedValue ?? 0;
    if (v > 0) total += Math.min(v, AWARD_VALUE_CAP);
  }
  return total;
}

// ── Assembly ───────────────────────────────────────────────────────────────────

export const MODE_LAYER_PREFERENCE: Record<AtlasMode, AtlasLayer["key"][]> = {
  buyers: ["procurement_open", "demand", "planning", "procurement_awarded"],
  demand: ["demand", "planning", "procurement_open", "procurement_awarded"],
  competitors: ["demand", "procurement_awarded", "procurement_open", "planning"],
};

const GRADE_ORDER: EvidenceGrade[] = ["A", "B", "C", "D", "E"];

function bestGrade(a: EvidenceGrade, b: EvidenceGrade): EvidenceGrade {
  return GRADE_ORDER.indexOf(a) <= GRADE_ORDER.indexOf(b) ? a : b;
}

/** Merge layers into places. No cross-layer sums: each place keeps per-layer
 *  metrics; ranking uses the first mode-preferred layer that has observed data. */
export function assembleAtlas(interp: QueryInterpretation, layers: AtlasLayer[]): AtlasAssembly {
  const byName = new Map<string, AtlasPlace>();

  for (const layer of layers) {
    for (const p of layer.points) {
      let place = byName.get(p.name);
      if (!place) {
        place = { name: p.name, lat: p.lat, lon: p.lon, metrics: {}, grade: "E", geo: p.geo };
        byName.set(p.name, place);
      }
      place.metrics[layer.key] = { value: p.value, status: p.status, detail: p.detail };
      if (p.status === "observed" && p.value !== null && p.value > 0) {
        place.grade = bestGrade(place.grade, layer.grade);
      }
    }
  }

  const layerHasData = (key: AtlasLayer["key"]) => {
    const layer = layers.find(l => l.key === key);
    if (!layer || layer.state === "failed") return false;
    return layer.points.some(p => p.status === "observed" && (p.value ?? 0) > 0);
  };

  let rankedBy: AtlasLayer["key"] | null = null;
  for (const key of MODE_LAYER_PREFERENCE[interp.mode]) {
    if (layerHasData(key)) { rankedBy = key; break; }
  }

  const places = [...byName.values()];
  if (rankedBy) {
    const key = rankedBy;
    places.sort((a, b) => {
      const av = a.metrics[key]?.status === "observed" ? (a.metrics[key]?.value ?? 0) : -1;
      const bv = b.metrics[key]?.status === "observed" ? (b.metrics[key]?.value ?? 0) : -1;
      return bv - av;
    });
  }

  const anyFailed = layers.some(l => l.state === "failed");
  if (!rankedBy || places.length === 0) {
    return {
      places: [],
      rankedBy: null,
      insufficient: true,
      message: anyFailed
        ? "Some data sources did not respond, and the remaining sources hold no evidence for this search. This is a coverage gap, not proof of zero demand — try again shortly or broaden the term."
        : "We do not have sufficient evidence to map this search. No matching procurement records, planning applications or market data were found. Try a broader term, or one of the suggested categories.",
    };
  }

  return { places: places.slice(0, 150), rankedBy, insufficient: false, message: null };
}

// ── Display helpers (pure) ─────────────────────────────────────────────────────

export function layerUnitShort(key: AtlasLayer["key"]): string {
  switch (key) {
    case "procurement_open": return "open notices";
    case "procurement_awarded": return "awarded contracts";
    case "planning": return "planning apps";
    case "demand": return "demand signal";
  }
}

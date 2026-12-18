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

export type AtlasPlaceMetric = { value: number | null; status: MetricStatus; detail?: string; grade?: EvidenceGrade; geo?: LayerPoint["geo"] };

export type AtlasPlace = {
  name: string;
  lat: number;
  lon: number;
  metrics: Partial<Record<AtlasLayer["key"], AtlasPlaceMetric>>;
  grade: EvidenceGrade;    // grade of ranked observation, never inherited from another layer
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
    leadNote = "Check each company’s actual services and trading area before treating it as a competitor.";
  } else if (direction === "supplies_trade") {
    leadRole = "prospects";
    leadHeading = "Potential trade customers — newly registered businesses in this trade";
    leadNote = "These registrations may identify businesses in your target trade. Their purchasing needs and budgets are unverified.";
  } else if (universalB2B) {
    leadRole = "prospects";
    leadHeading = "Potential buyers — newly incorporated UK companies";
    leadNote = "Cross-sector Companies House registrations are starting points for research, not confirmed enquiries. Check trading status, location and fit.";
  } else {
    // Selling to the market: a same-sector list would be competitors, which is still
    // useful intelligence — but labelled honestly.
    leadRole = "competitors";
    leadHeading = "Competitive landscape — possible peers";
    leadNote = "These registrations may include peers or partners. They do not establish active competition, saturation or buyer interest.";
  }

  const basisLabel: Record<DemandBasis, string> = {
    property: newBuildIntent ? "new-build completions (Land Registry)" : "property transactions (Land Registry)",
    vehicle: consumerAuto ? "car ownership (DVLA) — consumer accessory market" : "vehicle parc (DVLA)",
    business: "new company formation (Companies House)",
    consumer: "company registration sample where available (Companies House)",
  };

  const modeLabel = mode === "buyers" ? "finding buyers" : mode === "demand" ? "mapping emerging demand" : "sizing the competition";
  const dirLabel = direction === "supplies_trade" ? " You supply this trade, so businesses in it are treated as prospects." : "";
  const summary = `Interpreted as ${modeLabel} for “${query}”. Market context: ${basisLabel[demandBasis]}.${dirLabel}`;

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
  const value = useSecondary ? secondary : primary;
  if (value == null || !Number.isFinite(value) || value < 0) {
    return { value: null, status: "unknown", usedSecondary: useSecondary };
  }
  return { value, status: value === 0 ? "zero" : "observed", usedSecondary: useSecondary };
}

// ── Freshness ──────────────────────────────────────────────────────────────────

export const STALE_AFTER_DAYS = 120;

export function freshness(asOfIso: string | null | undefined, now = new Date(), staleDays = STALE_AFTER_DAYS): "ok" | "stale" | "unknown" {
  if (!asOfIso) return "unknown";
  const t = new Date(asOfIso).getTime();
  if (!Number.isFinite(t) || !Number.isFinite(now.getTime()) || t > now.getTime()) return "unknown";
  return (now.getTime() - t) > staleDays * 86_400_000 ? "stale" : "ok";
}

// ── Procurement lifecycle ──────────────────────────────────────────────────────

export type LifecycleNotice = {
  source?: string;
  type?: string;
  processId?: string | null;
  lotId?: string | null;
  publishedDate?: string | null;
  updatedDate?: string | null;
  currency?: string | null;
  description?: string;
  awardedSupplier?: string;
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
  unknown: N[];
  superseded: N[];
};

// JavaScript accepts impossible dates such as 30 February and silently rolls
// them into March. Reject them. An unspecified time uses midnight UTC so a
// date-only deadline can never remain actionable beyond its stated date.
function instant(raw?: string | null): number {
  const iso = raw?.trim() || "";
  if (!/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?)?$/i.test(iso)) return NaN;
  const day = new Date(iso.slice(0,10));
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0,10) !== iso.slice(0,10)) return NaN;
  return Date.parse(iso.length > 10 && !/(?:z|[+-]\d\d:?\d\d)$/i.test(iso) ? iso+"Z" : iso);
}

type Stage = "open" | "awarded" | "closed" | "unknown";
function classify(n: LifecycleNotice, now: number): Stage {
  const status = (n.status || "").toLowerCase().trim().replace(/[_-]+/g, " ");
  const kind = (n.type || "").toLowerCase().replace(/[_-]+/g, " ");
  if (/cancel|withdraw|unsuccessful|not\s*awarded|no\s*award|terminated|abandon|void|revoked|expired|superseded/.test(status)
    || /cancel|withdraw|terminat|revoked/.test(kind)) return "closed";
  if (!Number.isFinite(now) || /draft|pending|proposed|planned|future|preliminary|prior information|engagement|pipeline/.test(status + " " + kind)) return "unknown";
  if (n.publishedDate && !(instant(n.publishedDate) <= now)) return "unknown";
  if (n.awardedDate && !(instant(n.awardedDate) <= now)) return "unknown";
  if (/^(?:awarded|contract awarded|award|contract award)$/.test(status)) return "awarded";
  if (/^(?:closed|complete|completed|inactive|ended)$/.test(status)) return "closed";
  if (!status && n.awardedDate && (n.awardedSupplier?.trim() || (n.awardedValue ?? 0) > 0)) return "awarded";
  if (/award|early\s*engagement|future\s*opportunity|pin\b|planning/.test(kind)
      || n.awardedDate || n.awardedSupplier?.trim() || (n.awardedValue ?? 0) > 0) return "unknown";
  const deadline = instant(n.deadlineDate);
  if (!Number.isFinite(deadline)) return "unknown";
  if (deadline <= now) return "closed";
  return /^(?:open|active|live|open for applications)$/.test(status) ? "open" : "unknown";
}

// A shared process identifier (e.g. OCID) can join feeds. Bare notice IDs
// are scoped to source. Never collapse distinct lots or title-only matches.
function revisions<N extends LifecycleNotice>(notices: N[], now: number) {
  const chosen = new Map<string, N>();
  const superseded: N[] = [];
  const safety = { open: 0, awarded: 1, unknown: 2, closed: 3 };
  for (const n of notices) {
    const key = JSON.stringify([n.processId?.trim() ? ["process", n.processId.trim()]
      : n.id?.trim() ? ["notice", n.source, n.id.trim()] : ["record", n], n.lotId || null]);
    const prior = chosen.get(key);
    if (!prior) { chosen.set(key, n); continue; }
    const prev = instant(prior.updatedDate || prior.publishedDate);
    const next = instant(n.updatedDate || n.publishedDate);
    // Prefer a dated amendment. If the order cannot be established,
    // a cancellation or ambiguous record takes precedence over an open bid.
    const replace = next > prev || (!(prev > next) && safety[classify(n, now)] > safety[classify(prior, now)]);
    if (replace) chosen.set(key, n);
    superseded.push(replace ? prior : n);
  }
  return { current: [...chosen.values()], superseded };
}

export function deduplicateNotices<N extends LifecycleNotice>(notices: N[], now = new Date()): N[] {
  return revisions(notices, now.getTime()).current;
}

export function splitNoticesByLifecycle<N extends LifecycleNotice>(notices: N[], now = new Date()): LifecycleSplit<N> {
  const {current, superseded} = revisions(notices, now.getTime());
  const result: LifecycleSplit<N> = { open: [], awarded: [], closed: [], unknown: [], superseded };
  for (const n of current) result[classify(n, now.getTime())].push(n);
  return result;
}

/** A withheld value stays inspectable on the source record. Never convert
 *  an anomalous value or a framework ceiling to an invented smaller amount. */
export function awardAmount(n: LifecycleNotice, now = new Date()): number | null {
  const amount = n.awardedValue;
  if (classify(n, now.getTime()) !== "awarded" || amount == null || !Number.isFinite(amount)
    || amount <= 0 || amount >= 2_000_000_000 || (n.currency && n.currency.toUpperCase() !== "GBP")
    || /framework|dynamic purchasing system|ceiling value|maximum potential value/i.test([n.title,n.description,n.type].join(" "))) return null;
  return amount;
}

export function sumAwardedValue(notices: LifecycleNotice[], now = new Date()): number {
  return deduplicateNotices(notices, now).reduce((sum, n) => sum + (awardAmount(n,now) ?? 0), 0);
}

// ── Assembly ───────────────────────────────────────────────────────────────────

export const MODE_LAYER_PREFERENCE: Record<AtlasMode, AtlasLayer["key"][]> = {
  buyers: ["procurement_open", "demand", "planning", "procurement_awarded"],
  demand: ["demand", "planning", "procurement_open", "procurement_awarded"],
  competitors: ["demand", "procurement_awarded", "procurement_open", "planning"],
};

/** Only a fresh, observed, positive metric can determine a ranking.
 * Unknown or stale procurement information cannot acquire grade A. */
export function assembleAtlas(interp: QueryInterpretation, layers: AtlasLayer[]): AtlasAssembly {
  const byPlace = new Map<string, AtlasPlace>();
  const populated = new Set<AtlasLayer["key"]>();
  for (const layer of layers) {
    if (layer.state !== "ok") continue;
    for (const p of layer.points) {
      if (!p.name.trim() || !Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat)>90 || Math.abs(p.lon)>180) continue;
      // County and district names may collide. Do not move a marker to an
      // unrelated centroid when changing the active layer.
      const id = JSON.stringify([p.name,p.lat,p.lon]);
      let place = byPlace.get(id);
      if (!place) {
        place = { name:p.name, lat:p.lat, lon:p.lon, metrics:{}, grade:"E", geo:p.geo };
        byPlace.set(id, place);
      }
      const positive = p.status === "observed" && p.value !== null && Number.isFinite(p.value) && p.value > 0;
      const zero = p.value === 0 && p.status !== "unknown";
      const grade = layer.key === "planning" || layer.key === "procurement_awarded"
        ? (layer.grade === "E" ? "E" : "D") : layer.grade;
      place.metrics[layer.key] = {
        value: positive || zero ? p.value : null, status: positive ? "observed" : zero ? "zero" : "unknown",
        grade: positive ? grade : "E", geo: p.geo, detail:p.detail,
      };
      if (positive) populated.add(layer.key);
    }
  }
  const rankedBy = MODE_LAYER_PREFERENCE[interp.mode].find(key => populated.has(key)) ?? null;
  const places = [...byPlace.values()];
  if (rankedBy) {
    for (const place of places) {
      const metric = place.metrics[rankedBy];
      place.grade = metric?.grade ?? "E";
      place.geo = metric?.geo ?? place.geo;
    }
    places.sort((a,b) => ((b.metrics[rankedBy]?.value ?? -1) - (a.metrics[rankedBy]?.value ?? -1)) || a.name.localeCompare(b.name));
  }
  const anyFailed = layers.some(l => l.state !== "ok" && l.state !== "empty");
  if (!rankedBy) {
    return {
      places, rankedBy, insufficient:true,
      message: anyFailed
        ? "Coverage gap. Some sources were unavailable or stale. No current ranking is supported. Try again later."
        : "We do not have sufficient evidence to rank areas for this search. Try a broader term or another category.",
    };
  }
  // Do not truncate other layers before the user changes filters.
  return { places, rankedBy, insufficient:false, message:null };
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

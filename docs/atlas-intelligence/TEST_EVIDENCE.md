# Atlas Intelligence — Test Evidence

Status date: 2026-12-18. Only observed results are recorded here. Anything not listed was not verified.

## Automated tests

- Baseline before changes: `npm test` 33/33 passing (src/lib/intel.test.ts) at 91b5071.
- After engine build: `npx vitest run src/atlas/engine.test.ts` 35/35 passing.
- Full suite after all edits: `npm test` 68/68 passing.
- `npm run build` (tsc strict): clean, zero errors, re-run after every edit batch including the final counts-null fix.

### What the 35 engine tests cover

- Direction awareness: photography → competitors; camera equipment → prospects; roofing → competitors; roofing materials → prospects; accountant → universal-B2B prospects; competitors mode forces competitor framing; mode defaults.
- Routing: electric cars → vehicle basis; care does not match car (word boundary); car diffuser → consumer-auto.
- `pickMagnitude`: genuine zero stays zero with status zero; missing secondary gives unknown/null, never 0.
- `freshness`: fresh under 120 days, stale past it, unknown without a date.
- Lifecycle: expired deadline → closed; future deadline → open; awarded detected by status, date, or value; cancelled → closed; no-deadline open stays open.
- `sumAwardedValue`: sums awarded only, caps a single notice at £2bn.
- Assembly: no cross-unit composite exists; demand mode ranks by demand layer; buyers mode prefers open procurement; place grade = best observed layer grade; zero-ranked places get grade E and rank bottom; failed layer is never the ranking layer; insufficient states produce the two honest messages.

## Local runtime verification (dev server, no DB/Redis: "atlasrevenue-dev-mem")

Observed on http://localhost:3000 on 2026-12-18:

- `/atlas?q=roofing` rendered with ZERO browser console errors.
- Mode pills, 4 layer toggles, interpretation chip, source status strip, insufficient banner, dynamic legend all render.
- With every source failed (no DB locally, Contracts Finder timing out under desk warm-up): each source row shows "unavailable", banner shows "coverage gap, not proof of zero demand", ranks/hotspots show honest empty states, KPIs show dashes (after the fix that nulls counts when Contracts Finder failed, instead of showing 0).
- Interpretation API check, 10 adversarial queries via `/api/map/data`: photography/roofing/perfume/care homes → competitor framing; roofing materials/camera equipment → prospects (supplies trade); accountant/commercial cleaning/it support → universal-B2B prospects; electric cars → DVLA vehicle basis. All 10 correct.
- `&mode=buyers` on photography keeps competitor lead framing (same-sector list is competitors by design; mode changes ranking preference, not who those firms are to you).
- `/api/leads` with no DB returns the guarded empty payload (role none) rather than fabricating a list.

## Mobile (375x812 emulated, local)

- Atlas sections single-column; map 341x400 with Leaflet initialised; interpretation chip, source strip, rank list all fit (343px wide).
- One 27px horizontal overflow exists from the PRE-EXISTING site footer (.pg-foot), present before this work and site-wide; out of scope, recorded as residual.

## Not verified locally (deferred to production)

- Positive Contracts Finder path (open/awarded split with real notices): local CF calls timed out under the dev desk warm-up burst; direct curl to CF confirmed the API itself returns 200 with 100 notices in ~25s, which motivated the background-warming design.
- Named-lead lists with real Companies House data (needs DATABASE_URL).
- Demand layers with real ingest data (needs DATABASE_URL).

These are verified against production after deploy; results recorded in DEPLOYMENT_LOG.md.

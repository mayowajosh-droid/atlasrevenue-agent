# Atlas Intelligence — Forensic Baseline

Date: 2026-12-18
Production revision audited: `91b5071cc5d7e28e51474dc73b1ca537f8405da0` (confirmed = HEAD of main at audit time)
Auditor: Claude (MIF Atlas Intelligence mandate)
Baseline tests: 33/33 passing (`npm test`, vitest)

## How the Atlas pipeline works today (traced, not assumed)

User query → `GET /api/map/data?q=` (src/index.ts:10213) →
1. Synonym expansion (hardcoded map, 8 entries) → up to 5 concurrent Contracts Finder
   keyword searches, 5s cap, errors swallowed (`catch {}`).
2. `planning_applications` DB LIKE query on description/applicant.
3. `homepage_signals` DB LIKE query on title → buyer name → district.
4. Demand layer routed by `detectDemandSource(q)` (index.ts:11172) →
   property (Land Registry) | vehicle (DVLA) | business (CH incorporations) |
   consumer (CH SIC density, Retail fallback).
5. All merged into one `districts[]`; `total = contracts + planning + demand`
   (index.ts:10423); frontend repeats the sum (index.ts:11601) and ranks/sizes/colours
   by it.

Parallel fetches per search: `/api/signals/for-keyword` (market signals cards) and
`/api/leads` (named CH businesses, "Who to contact").

## Confirmed defects (directive findings A–L, all verified at HEAD)

| # | Defect | Where (verified) |
|---|---|---|
| A | Mixed-unit composite: contracts + planning apps + demand magnitude (e.g. 2.9m licensed vehicles) summed into one `total` that drives rank, circle size, colour, KPIs | index.ts:10423, 11601, 11624–11643 |
| B | Buyer/supplier confusion: "photography" → photography studios as "Who to contact" leads; "roofer" → roofers. Same-sector sellers presented as prospects. No direction awareness. | KEYWORD_SIC_FILTER index.ts:11063–11146; fetchLeadsForQuery 10437 |
| C | Zero fallback: `newBuildIntent && p.secondary ? p.secondary : p.value` — a genuine 0 new-build count silently substitutes ALL property transactions. Same for EV (`evIntent && p.secondary`). No zero/unknown/stale distinction anywhere. | index.ts:10337, 10353 |
| D | Generic fallbacks: `matchChSectors` → `{Retail}` for any unmatched query; `detectDemandSource` → "consumer" catch-all; leads fall back to "whatever's freshest in Retail". No insufficient-data response exists. | index.ts:11052–11058, 11172–11181 |
| E | Predetermined weights presented as demand: hardcoded `regionTilt` affluence multipliers (10347); `REGION_DEMAND_INDEX` in scan reports presented as "REAL demand intensity" / "Consumer demand concentration" (3477–3547). No source, date, or methodology. | index.ts:10347, 3480 |
| F | Sample extrapolation: CH sample (~1,200 businesses) scaled by `sectorTotals/sample` and the scaled county distribution presented as market counts ("~3,173 businesses"). Geographic distribution of the scale factor is unsupported. | market-intel.ts:605–660, 686–756 |
| G | Geo misattribution: `matchDistrict` substring-matches buyer names to district names (10221) — a national buyer with a city in its name becomes local fact. Registered vs delivery vs HQ never distinguished. | index.ts:10221–10227, 10270, 10310 |
| H | Duplicates/stale: live CF results + `homepage_signals` (a cached subset of the same CF data) both counted → double counting. No open/expired split: awarded, closed and expired notices counted identically with open ones. Demand payloads served with no staleness check (June 2026 data as current). | index.ts:10264–10316 |
| I | Filter inconsistency: layer toggles recompute hotspot cards but not KPIs, map circles, or rank order (different code paths). | index.ts:11601 vs 11624 |
| J | Race conditions: 3 un-tokenised fetches per search; slow stale response overwrites newer (`cur=data` unconditional); no AbortController. | index.ts:11721–11755 |
| K | Silent failures: `catch {}` on CF, `.catch(() => rows:[])` on DB, `.catch(function(){})` on frontend — failures indistinguishable from zero demand. | index.ts:10279, 10291, 10308, 11743 |
| L | Report heatmap uses the same invented REGION_DEMAND_INDEX with the note "Heat reflects regional consumer-demand index … Darker = stronger market." | index.ts:3477–3547 |

## Additional defects found (beyond the directive)

- M. `estimatedTotal` in /api/leads footer: "N total registered businesses in this
  market" — N is the scaled sample, not a counted figure (F applied to copy).
- N. Signals-for-keyword substring matching `kw.includes(q)` — "it" matches inside
  other words via `q.includes(kw)` both ways ("car" in "care" is guarded nowhere here).
- O. CF `value` sums `awardedValue ?? valueHigh ?? valueLow` across open + awarded —
  mixes advertised estimates with awarded spend in one "£ value" KPI.
- P. Demand data staleness: `getLatestPayload` takes newest row regardless of age;
  no "as of" shown to the user anywhere on the Atlas page.

## What is genuinely good (preserve)

- Real sources wired and ingested: Contracts Finder live API, Land Registry
  transactions, DVLA vehicle stats (national + regional), CH incorporations with SIC
  codes + sectorTotals, ONS card spending, PlanIt planning applications, UKRI, BBC RSS.
- `dedupeNotices`/`dedupeNoticesSoft` exist (used by scan path, not by map).
- Notices carry status/deadline/region/values — lifecycle filtering is possible today.
- The named-business layer (CH) is a real asset — it is the labelling that is wrong.
- Design system is coherent; the Atlas page is visually strong.

## Scope of this transformation (v2)

Fix A–L (+M–P) in the Atlas experience: new pure engine (`src/atlas/engine.ts`),
rewired `/api/map/data` with per-layer evidence model + source status, direction-aware
leads, honest report heatmap labels, race-safe frontend with modes, grades, and
insufficient-data states. Unit tests on the pure engine. Deploy + live verify.
Phases out of scope this pass are recorded in REMAINING_DEPENDENCIES.md.

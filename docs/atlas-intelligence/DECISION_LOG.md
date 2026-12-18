# Decision Log — Atlas Intelligence v2

2026-12-18

1. **No cross-unit composite, ever.** Places carry per-layer metrics with units.
   Ranking is within the primary layer chosen by the query interpretation. The map
   sizes circles by the selected layer only. Legacy `/map` keeps `total` =
   contracts + planning (both record counts, displayed separately) and never demand.

2. **Three explicit search modes** (buyers / demand / competitors) instead of an
   onboarding questionnaire. Direction is inferred from the query (supplier-to-trade
   terms like "materials", "wholesale", "equipment", "supplies to") and overridable
   by mode pills. Lightweight, per the directive's "keep clarification lightweight".

3. **Same-sector businesses default to COMPETITOR framing.** They become prospects
   only when the query says the user supplies that trade, or in the universal-B2B
   case (accountants, IT support, marketing, web, legal, insurance, HR) where the
   prospect list is cross-sector new incorporations — because every new company
   plausibly needs those services (grade C trigger), not new firms of the same kind.

4. **Zero ≠ unknown ≠ stale.** Metric values are `number | null` with an explicit
   status. A genuine 0 new-build count renders as 0 and ranks at the bottom; a
   missing field is "unknown" and excluded with a note; payloads older than 120 days
   are flagged "stale" with their as-of date always displayed.

5. **Evidence grades A–E** (directive phase 12): A = verified open procurement
   (open status AND deadline in the future); B = explicit future requirement
   (approved planning application); C = observed commercial trigger (new
   incorporation, new-build completion); D = contextual market evidence (vehicle
   parc, property transactions, card-spend trends, business density);
   E = weak/insufficient. Grades shown per layer and per place.

6. **homepage_signals is a cached slice of Contracts Finder** → used only as a
   fallback when the live CF call fails, and labelled "cached". Never added on top.

7. **Lifecycle split before counting.** CF notices split into open (status open +
   future/absent deadline), awarded (historical, value from awardedValue only,
   capped £2bn), expired/closed (excluded from "open", never shown as live).
   Advertised estimates are never summed with awarded spend.

8. **Invented multipliers removed.** The `regionTilt` affluence map is deleted.
   The scan-report region heat map keeps its index as an explicitly labelled
   "illustrative market-size index (GVA + population + household spend shares)" —
   not "consumer demand".

9. **Sample honesty.** CH geographic density shows raw sample counts labelled as a
   sample; the national total uses the CH API's own `hits` figure (a real count).
   The scaled geographic distribution is no longer presented as local market counts.

10. **Sources report status.** Every layer carries
    `{status: ok|empty|failed|stale|cached, asOf, period}` surfaced in the UI, so a
    failure is never rendered as zero demand.

11. **Race safety.** One in-flight search: a request sequence number guards all
    three fetches; stale responses are dropped; prior fetches aborted.

12. **Engine is pure and tested.** All new logic lives in `src/atlas/engine.ts`
    (no Express, no DB), unit-tested in engine.test.ts. index.ts does IO only.

13. **Payments untouched.** No pricing, Stripe, entitlement or billing code changes
    (standing instruction + directive phase 20 constraint).

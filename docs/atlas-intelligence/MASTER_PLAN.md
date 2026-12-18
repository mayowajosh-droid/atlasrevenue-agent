# Atlas Intelligence v2 — Master Plan

Mandate: transform the /atlas experience into a trustworthy, evidence-aware,
direction-aware commercial intelligence product. Execution branch:
`atlas-intelligence-v2` → main → Railway auto-deploy.

## Checklist

| Workstream | Status |
|---|---|
| Forensic baseline (CURRENT_STATE.md) | DONE (read at HEAD 91b5071) |
| Pure engine: src/atlas/engine.ts (interpretation, direction, grades, lifecycle, zero/unknown, staleness) | TESTED (35 unit tests) |
| Unit tests: src/atlas/engine.test.ts | TESTED (35/35; full suite 68/68) |
| /api/map/data v2: per-layer evidence model, source status, no mixed-unit totals, CF lifecycle split, cached-signals fallback only, geo confidence | TESTED (failure path locally; positive path pending production) |
| /api/leads: direction-aware (prospects vs competitors), honest sample/total labels | IMPLEMENTED (framing verified via map API; list needs production DB) |
| Report heatmap honesty (REGION_DEMAND_INDEX labelling) | IMPLEMENTED |
| Atlas frontend v2: modes, interpretation chip, grade badges, layer-true KPIs/ranks, race-safe fetches, source strip, insufficient state, mobile | TESTED (local, console-clean, 375px checked) |
| Adversarial QA pass (profiles from directive §25/§26) | TESTED locally (10 framings correct; see TEST_EVIDENCE.md) |
| Build + full test suite green | TESTED (tsc clean, 68/68) |
| Production deploy + live verification | PRODUCTION VERIFIED (deploys 861aa34b + 6bcc88ae SUCCESS; live API + page checks in DEPLOYMENT_LOG.md) |
| Founder report + scorecard | DONE (FINAL_ACCEPTANCE_REPORT.md) |

## Explicitly deferred (see REMAINING_DEPENDENCIES.md)

- New data-source onboarding (FTS into map, Scotland/Wales portals, NOMIS, EPC…)
- Commercial simulation engine (phase 14), watchlists/alerts for Atlas conditions
  (phase 17), outcome feedback loop (phase 18), PostGIS/travel-time geographies,
  canonical knowledge-graph migration (phase 7 full), monetisation changes (phase 20),
  Veyra integration contracts (phase 21), customer validation pilot (phase 29).

# Atlas Intelligence v2 — Final Acceptance Report

Date: 2026-12-18. Mandate: transform https://atlasrevenue.io/atlas from a confident-looking but misleading map into a trustworthy, evidence-aware, direction-aware commercial intelligence product. Status: LIVE in production, verified by observation (DEPLOYMENT_LOG.md holds the raw evidence).

## What a user gets now

1. Three explicit search modes (find buyers / emerging demand / competition) and a plain-English interpretation chip that says how Atlas read the query, with an invitation to correct it.
2. Four evidence layers that are never mixed: open contracts (grade A), awarded history (D), planning applications (B), and a market-demand proxy (C). Ranking uses exactly one layer and the header names it.
3. Direction-aware commercial logic: "roofing" shows roofers as competitors; "roofing materials" shows roofers as trade customers; "accountant" shows cross-sector new incorporations as prospects. Verified live on all three.
4. Honest states everywhere: genuine zero ("0 new-builds, genuine zero in period"), not held, stale with as-of dates, failed ("coverage gap, not proof of zero demand"), warming ("still fetching, search again in ~30s"), and "We do not have sufficient evidence to map this search".
5. Lifecycle truth: expired notices excluded and counted, awarded split from open, single-notice award values capped at £2bn before summing.
6. Companies House honesty: raw sample counts labelled as samples; totals only when actually counted; no list at all for unmapped queries instead of a fake Retail list.
7. Race-safe search: sequence tokens and request aborts mean a slow earlier search can never overwrite a newer one.

## Forensic findings vs outcome

| Finding | Outcome |
|---|---|
| A. Mixed-unit composite ranking (contracts + planning + demand) | REMOVED; single-layer ranking, named in UI |
| B. Buyer/supplier confusion | FIXED; direction-aware framing, verified live |
| C. Zero new-builds silently replaced with all transactions | FIXED; zero stays zero, missing is unknown |
| D. Unmatched queries assigned to Retail | FIXED; no mapping means no list, labelled fallback on map |
| E. Affluence multipliers presented as demand | REMOVED; report heatmap relabelled illustrative |
| F. Scaled Companies House extrapolation | REMOVED; raw counted figures only |
| G. Buyer-name district matching unflagged | CAVEATED; geo method in popups and layer notes |
| H. No notice lifecycle | FIXED; open/awarded/closed split before counting |
| I. Filter/ranking inconsistency | FIXED; one render pipeline recomputes everything |
| J. Search race conditions | FIXED; seq token + AbortController |
| K. Failures shown as zero activity | FIXED; failed state + coverage-gap message, counts go to dashes |
| L. Report heatmap same misleading logic | RELABELLED illustrative market-size index |

## Scorecard (observed, not aspirational)

| Dimension | Score | Basis |
|---|---|---|
| Evidence integrity | 9/10 | No composite sums, grades A to E live, zero/unknown/stale distinct; remaining gap is buyer-HQ geography (caveated, not fixed) |
| Commercial direction | 9/10 | 10/10 adversarial framings correct locally, 3/3 live; same-sector consumer queries default to competitor framing |
| Honesty under failure | 10/10 | Every failure state verified live, including the CF outage path on first searches |
| UX clarity | 8/10 | Modes, chip, legend, source strip live and console-clean; mobile fits at 375px; pre-existing footer overflow remains |
| Test coverage | 8/10 | 68/68 automated (35 new engine tests); positive paths verified live rather than in CI (Actions billing blocked) |
| Performance | 7/10 | First search on a cold term takes ~12s and may need a 30s re-search; warmed searches 0.24s. Stored CF ingest is the real fix (deferred) |
| Overall | 8.5/10 | Shipped, live-verified, honestly labelled; deferred items listed in REMAINING_DEPENDENCIES.md |

## Constraints honoured

No payment, pricing or billing code touched. No Veyra changes. No outreach, no fabricated contacts, no new paid services. Isolated branch, manual pushes, Railway deploys polled to SUCCESS and the live site tested before any completion claim.

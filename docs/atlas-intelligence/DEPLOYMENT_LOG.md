# Atlas Intelligence — Deployment Log

## 2026-12-18 — Atlas v2 to production

| Step | Evidence |
|---|---|
| Branch | `atlas-intelligence-v2` from main at 91b5071 (the directive's audited revision; verified HEAD match before work) |
| Commits | 558c7d8 backend engine + APIs; d279712 frontend + CF warming; 10597de docs; merge 05a8c88; 6f50610 KPI label fix |
| Push | main 91b5071..05a8c88 then 05a8c88..6f50610, pushed manually (auto-commit hook dead) |
| Railway deploy 1 | id 861aa34b, commit 05a8c88, status SUCCESS at 02:42 UTC (polled via Railway API, not assumed from push) |
| Railway deploy 2 | id 6bcc88ae, commit 6f50610, status SUCCESS at 02:47 UTC |

## Live verification (observed 2026-12-18 ~02:44 to 02:55 UTC on https://atlasrevenue.io)

- `/api/map/data?q=roofing` first call: HTTP 200 in 12.3s, procurement layers `state=cached, warming=true` (live CF slow, cached signals substituted and labelled), planning ok (4 pts), demand ok (21 pts).
- Same call 35s later: HTTP 200 in 0.24s from the warmed cache. All four layers `ok` with grades A/D/B/C; lifecycle split live: 4 open, 94 awarded, 2 expired excluded; awarded value £2.05bn; ranked by procurement_open; top place York grade A.
- `/api/leads` live: accountant → prospects, cross-sector new incorporations, counted total 59,808; roofing → competitors ("Competitive landscape — businesses selling the same thing"); roofing materials → prospects ("Potential trade customers"). Defect B dead in production.
- Nonsense query (`zxqv flibbertigibbet widgets`): CF failed/warming, planning empty, demand layer explicitly notes "No specific category mapping — showing overall new-business formation". Nothing category-specific fabricated.
- `electric cars&mode=demand`: DVLA layer `empty` with the honest regional-EV-splits note; ranking falls to planning. No invented EV figures.
- `/atlas?q=roofing` page: zero console errors; mode pills, 4 layer toggles, interpretation chip, per-source status strip with as-of dates, A to E legend, "RANKED BY OPEN CONTRACTS (OPEN NOTICES)", competitor-framed leads section with sample-size honesty.
- `/atlas?q=accountant` page after KPI fix: "still fetching — search again in ~30s" shown on warming procurement layers; demand ranked (882 new incorporations, Greater London 390 top); KPIs show "AREAS WITH NEW INCORPORATIONS" and em dashes (not fake zeros) for the unavailable CF counts; zero console errors.

## Rollback

Railway deployment 29625d7d (commit 91b5071) remains available for one-click rollback.

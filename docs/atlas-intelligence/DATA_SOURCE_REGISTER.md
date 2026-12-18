# Atlas Intelligence — Data Source Register

Status date: 2026-12-18. Every source the Atlas map and leads surfaces draw on, with what it can and cannot evidence.

| Source | What it is | Evidence grade | Refresh | Geography | Known limits |
|---|---|---|---|---|---|
| Contracts Finder API v2 (live) | UK public-sector notices, open | A (verified open purchasing) | Live per search, 6h in-process cache per term, background warming when slow | Buyer name matched to district, else notice region. Geo method labelled `buyer_name_inferred` in popups | Buyer HQ is not delivery location (stated in layer note). API latency 10 to 25s observed, hence warming pattern |
| Contracts Finder API v2 (awarded) | Same pull, lifecycle-split | D (historical market evidence) | As above | As above | Award history shows past demand, not open opportunity. Values capped at £2bn per notice before summing |
| PlanIt planning applications | Local authority planning apps (stored table `planning_applications`) | B (explicit future requirement) | Ingest job; as-of date shown | Application district | Coverage varies by council; counts are applications, not approvals |
| Land Registry price paid (via `canonical_ingest.land_registry_transactions`) | Property transactions, new-build flag | C (observed commercial trigger) | Monthly-ish ingest; as-of + staleness shown (stale after 120 days) | District | New-build count can be genuinely zero: shown as zero, never substituted |
| DVLA vehicle licensing (`dvla_ods_regional`) | Regional vehicle parc | C | Ingest; staleness shown | Region | No regional EV split held: EV queries use total parc with an explicit note |
| Companies House (`ch_new_businesses` + live search) | New incorporations and sector density | C | Ingest + live search | County/district | Density figures are RAW sample counts, labelled "(sample)". `estimatedTotal` is only ever a counted CH figure, never a scaled extrapolation |
| ONS card spending (`ons_card_spending`) | Consumer spend index | D | Ingest; staleness shown | Region | Index, not pounds; used as context only |
| UKRI grants, BBC news (`ukri_grants`, `bbc_news`) | Context signals | D | Ingest | Mixed | Not used for ranking |
| homepage_signals (cached CF slice) | Fallback only | D | Hourly refresh job | Notice region | Used ONLY when live Contracts Finder failed, labelled "cached procurement signal (live source unavailable)" |

## Rules the register enforces

- No layer is ever summed with another layer (different units).
- A source that fails reports state `failed` and the UI says "coverage gap, not proof of zero demand".
- A source with data older than 120 days reports `stale` and is labelled.
- Zero is only shown where the source genuinely returned zero for the period; missing data shows "not held for this area".
- Regional affluence multipliers and invented weights were removed entirely (v1 defect E).

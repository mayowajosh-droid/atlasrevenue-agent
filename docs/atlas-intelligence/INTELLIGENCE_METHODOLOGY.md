# Atlas Intelligence — Methodology

Status date: 2026-12-18. How a search becomes a map, and what each claim is allowed to mean. The logic lives in `src/atlas/engine.ts` (pure, tested by `src/atlas/engine.test.ts`); `src/index.ts` only does IO and assembly.

## 1. Query interpretation (`interpretQuery`)

Every search is interpreted before any data is fetched:

- **Mode** (user-picked pill, default buyers): `buyers` | `demand` | `competitors`.
- **Direction**: `sells_to_market` or `supplies_trade`. Supplier terms (materials, supplies, wholesale, distributor, equipment, manufacturer, merchant) flip the direction: "roofing materials" means roofers are your PROSPECTS; "roofing" means they are your COMPETITORS.
- **Universal B2B** (accountant, IT support, web design, marketing agency, legal, insurance, recruitment, commercial cleaning...): every new company plausibly buys this, so the prospect list is cross-sector new incorporations, never same-sector firms.
- **Demand basis**: which proxy layer applies (property / vehicle / business / consumer), routed by `detectDemandSource` with word-boundary matching for short tokens (care is not car).

The interpretation is shown to the user verbatim in the chip ("Interpreted as... Wrong read? Switch mode above and search again."). We never silently guess.

## 2. Evidence grades

| Grade | Meaning | Layers |
|---|---|---|
| A | Verified open purchasing | Open Contracts Finder notices |
| B | Explicit future requirement | Planning applications |
| C | Observed commercial trigger | New-builds, vehicle parc, incorporations, sector density |
| D | Historical or contextual market evidence | Awarded contracts, cached signals, spend indices |
| E | Weak or insufficient | Genuine zeros, no observed layers |

A place's grade is the BEST grade among its layers with observed data. A place whose ranked value is genuinely zero shows grade E and ranks at the bottom at reduced opacity, never hidden.

## 3. Magnitude semantics (`pickMagnitude`)

Three distinct states, never conflated:

- **observed**: the source returned a number (including 0 — "0 new-builds (genuine zero in period)").
- **zero**: observed and zero. Ranks bottom. Never substituted with a broader figure (v1 defect C substituted all property transactions for zero new-builds; that is gone).
- **unknown**: the source holds nothing for this area ("not held for this area"). Excluded from ranking, shown as a dash.

## 4. Lifecycle (`splitNoticesByLifecycle`)

Notices split into open / awarded / closed before any counting. Awarded = award status, awardedDate, or awardedValue > 0. Closed = cancelled, withdrawn, closed, or deadline past. Only OPEN notices feed the grade-A layer. Awarded sums cap any single notice at £2bn to stop data-entry errors dominating.

## 5. Ranking (`assembleAtlas` + `MODE_LAYER_PREFERENCE`)

Ranking uses exactly ONE layer: the first mode-preferred layer that is visible, not failed, and has observed data. The header always names it ("Ranked by Open procurement notices (notices)"). Layers are NEVER summed across units (v1 defect A: contracts + planning + demand was meaningless). KPIs show the ranked layer's unit.

## 6. Honest failure

- A failed source produces "This is a coverage gap, not proof of zero demand".
- No observed data at all produces "We do not have sufficient evidence to map this search...".
- Slow Contracts Finder returns `warming: true`: the UI says "still fetching — search again in ~30s" while background fetches fill a 6h cache.
- Cached procurement signals appear ONLY when the live source failed, and are labelled as cached.

## 7. Geography honesty

Procurement points are geolocated by matching the buyer name to a district, falling back to the notice region. Popups carry the caveat that the buyer HQ may not be the delivery location (`buyer_name_inferred`). Planning and demand layers use their native district geography.

## 8. Companies House honesty

- Sector density = raw sample counts labelled "(sample)", no geographic scaling (v1 defect F removed extrapolation).
- `estimatedTotal` is only a real counted CH figure (sector hits or totalFound). The UI distinguishes "N on Companies House" from "from a recent N-business sample".
- Unmatched queries get NO list: we never pass off "freshest in Retail" as the market (v1 defect D).

## 9. Report heatmap

The scan-report regional heatmap is relabelled an "illustrative market-size index": it indicates relative economy size, and the note says it is not measured demand for the product (v1 defects E and L).

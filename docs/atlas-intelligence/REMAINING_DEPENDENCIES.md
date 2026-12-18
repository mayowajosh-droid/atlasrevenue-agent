# Atlas Intelligence — Remaining Dependencies and Deferred Work

Status date: 2026-12-18.

## External dependencies observed during the build

- **OpenAI keyword credits exhausted**: the keyword LLM returns 429 "no credits remaining" and the app falls back to static keywords. Pre-existing billing gap, not introduced by this work. Affects scan keyword quality, not the Atlas map.
- **GitHub Actions billing blocked** (known since 25 Nov): all PR checks fail in ~2s. Deploys go through Railway main-branch auto-deploy, so this does not block shipping, but CI is decorative until billing is fixed.
- **Contracts Finder latency**: 10 to 25s per search observed. Mitigated with the 6h cache + background warming; a stored rolling CF table would remove the first-search wait entirely (deferred, below).

## Deferred phases (explicitly not built now)

- **Stored CF ingest**: a rolling `cf_notices` table refreshed by the worker would make first searches instant and allow real trend lines. The warming cache is the honest interim.
- **Regional EV splits**: DVLA regional EV registrations are not held; EV queries use total parc with a note. Ingesting the DVLA EV table would upgrade this to a true layer.
- **Delivery-location geocoding**: procurement points use buyer-name district matching with an HQ caveat; OCDS delivery postcodes (where present) would fix geography properly.
- **Planning application classification**: planning counts are raw; classifying by development type per query would raise relevance.
- **Leads enrichment**: officers/contacts are not fetched. Never fabricate contacts (directive rule); a CH officers pull is the legitimate route.
- **Site footer mobile overflow**: pre-existing 27px horizontal overflow from `.pg-foot` at 375px, site-wide, predates this work.

## Standing constraints honoured

- No payment, pricing, subscription or billing code touched (standing rule + directive).
- Production Veyra untouched.
- No external outreach initiated, no contacts fabricated, no paid services introduced.

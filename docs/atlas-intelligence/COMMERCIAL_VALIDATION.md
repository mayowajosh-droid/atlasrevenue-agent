# Atlas commercial validation | 18 December 2026

## Decision to test

Can a local service business identify a genuine next action more quickly and reject misleading leads more reliably than with ordinary research? Start with a trade, a service area and a deadline. Require a named buyer, evidence that fits what is being sold and a documented route to pursue it. More markers alone do not qualify.

The release has no customer-pilot results. The following is a proposed protocol. No outreach, customer enrolment or pricing changes have occurred as part of this review.

## The alternative a customer already has

Resources reviewed on 18 December 2026. Vendor pages describe their own products. We did not buy or benchmark subscriptions.

| Task | Existing alternative | Implication for Atlas |
|---|---|---|
| Search open and historical opportunities and save searches | https://www.gov.uk/contracts-finder and https://www.gov.uk/find-tender | Keep source links and access routes visible. A list of tenders or an email alert alone is a weak subscription reason. Compare against the official tools, including devolved portals when relevant. |
| Inspect local interest over time | https://support.google.com/trends/answer/4365533 | Relative search interest is useful context. Do not equate it with purchases, customer counts or conversion. |
| Assess a public buyer | https://help.stotles.com/qualify-prioritise-buyers | Buyer prioritisation already exists. Test whether a small operator can understand fit, access and the next action without a dedicated bid team. |
| Investigate expenditure | https://www.tussell.com/products/spend | Actual invoice-level spend is distinct from award amounts. Do not position an award total as cash paid. |
| Decide when to approach a development | https://www.glenigan.com/pipeline-finder/ | Construction tools already separate early planning, approval, tender and award. A raw application count cannot establish when a roof is needed. |
| Compare catchments | https://www.esri.com/content/dam/esrisites/sitecore-archive/Files/Pdfs/library/brochures/pdfs/esri-busanalyst.pdf | Coverage circles overlap. Deduplicate buyers. Distinguish straight-line distance from routed drive time. |

**Product bet.** Put commercial disqualification, provenance and actionable access in one short workflow. Show the user what changed since the last check and why a prospective lead was excluded. Test a one-off territory review if users only research during expansion. Test recurring monitoring only where saved territories repeatedly surface new relevant work. Reject hidden paid placement, unsupported win percentages and buying more datasets before measuring false positives.

## Source qualification before expanding coverage

- Use official OCDS field mapping at https://www.gov.uk/government/publications/open-contracting to review identifiers, amendments, lots and lifecycle. Cross-check each record against the original publication. A company HQ cannot establish the location of delivery.
- Companies House developer guidelines at https://developer.company-information.service.gov.uk/developer-guidelines/ specify a default 600 requests per five minutes. Budget centrally and back off on 429. A registration can identify a business and may reveal a competing supplier. It does not establish unmet demand.
- https://www.planning.data.gov.uk/dataset/planning-application reported zero records and no providers at review. Do not count that particular dataset as operational coverage. Evaluate any existing PlanIt or local-authority source independently for coverage, licence and freshness.
- https://www.gov.uk/government/statistical-data-sets/price-paid-data-downloads covers England and Wales. Treat completions as past transactions subject to registration delay. Follow its published attribution and third-party address restrictions before redistributing data. Do not infer that a new owner needs a named service.
- Before accepting a new feed, document its terms, limits, last successful fetch, observation period, geography, pagination completeness, production matching rate, sample bias and cost per additional verified opportunity. Check against known positive, expired and no-match cases. Include a partial-coverage test. Disable conclusions unsupported by the feed.

## First regression case

The University of Wolverhampton Creative Services Framework 23-55 was published in October 2023. Photography was lot 2. The £400,000 estimate covered the framework, and the tender deadline was 28 November 2023. Check https://www.sell2wales.gov.wales/search/show/search_view.aspx?ID=OCT455540. A valid result describes a historical buyer. A current opportunity requires a separate, current notice. Possible extensions alone cannot prove the next buying date.

## Paired pilot

1. Recruit ten consenting UK operators across commercial photography, commercial cleaning and roofing. Capture service exclusions, capacity, geography, minimum viable job and required qualifications before each session. Keep expectations and task wording identical across arms.
2. For each business, choose two territories of similar market size and public data coverage. Randomise territory assignment and counterbalance tool order. Allow equal orientation followed by 20 minutes per method. Record baseline tools used, including ordinary search, official portals and freely available AI assistance. Use separate territories to limit recall.
3. Ask each participant to identify work that they can actually pursue in the next seven days. Record every recommendation they evaluate, including rejections. Save source, deadline, buyer, delivery site, relevant eligibility, next action and discovery time. Never send an outreach message as part of the timed exercise.
4. Strip method labels before independent adjudication. Count one action per buyer, purchasing process and distinct accessible lot. Combine duplicates, revised notices and mutually exclusive routes. A valid action needs credible current sourcing, a relevant need, feasible eligibility and a permitted next step. An unconfirmed trigger may be worth monitoring but does not count as open purchasing. Unknown eligibility stays in review. Record valid exclusions separately.
5. Follow consenting participants at days 7 and 30. Attribute replies, meetings, quotes and wins only where the operator confirms them. Deduplicate by opportunity. Separate estimated pipeline from contracted revenue and cash received. Report retention and actual willingness to pay independently of usage.

## Measurement sheet

Use pseudonymous participant IDs and private storage for the pilot. Do not commit participant records. Use one decision row per reviewed opportunity. Suggested fields follow.

    participant_id,trade,territory,arm,order,elapsed_seconds,process_id,lot_id,buyer_id,source_url,observed_utc,deadline_utc,delivery_evidence,eligible,next_action,verdict,rejection_reason,day7_action,day30_reply,meeting,quote,won,confirmed_gbp

Primary rate = verified actions × 3 for a 20-minute session. Count all participants, including zero outcomes. Compare paired results and show raw counts, median rates, time to first verified action and rejection reasons. Flag zero-baseline comparisons rather than inventing a percentage improvement. Track incorrect open labels, duplicate rate and share with a working source. No-result sessions are censored at 20 minutes for time-to-first reporting.

Provisional gates: at least seven businesses improve, the Atlas median rate reaches twice the baseline median and no expired or cancelled opportunity is labelled open. If the baseline median is zero require two additional verified actions per median timed session. Inspect failures by trade before expansion. Ten participants are a directional pilot. Do not advertise a measured uplift until independently replicated. If wins depend on broad geography or weak evidence, narrow the product rather than relax eligibility.

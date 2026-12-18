# Atlas operating economics | 18 December 2026

## What was actually measured

Railway production, AtlasRevenue project only, 18 Dec 2026 from 00:00 to 05:00 UTC. This includes earlier deploys and tests. It predates the new workbench. The account did not enable workspace usage queries. These are resource observations, not an invoice, a steady baseline or proof of capacity.

| Component | Average RAM, decimal GB | Average cores | Public TX, GB in five hours | Average volume, GB |
|---|---:|---:|---:|---:|
| Web and in-process jobs | 0.5855 | 0.01660 | 0.6139 | — |
| PostgreSQL | 0.6443 | 0.00375 | 0 | 1.274 |
| Redis | 0.0693 | 0.00457 | 0 | 0.183 |

Reproduce with RailQL, stepSeconds 0, same dates. Divide byte-seconds by 18,000, then convert bytes to decimal GB. Volume names map to their corresponding database. Backup usage returned zero for the PostgreSQL volume and 0.075 GB for Redis. Zero metered backup bytes cannot establish recoverability. Check backup inventory and a restore rehearsal before destructive changes.

    metric railway.memory.byte_seconds | sum by service
    metric railway.cpu.time | sum by service | rate
    metric railway.network.tx | sum by service
    metric railway.volume.usage rollup avg | sum by volume
    metric railway.volume.backup rollup avg | sum by volume

At https://docs.railway.com/pricing/plans list rates, an identical five hours repeated 144 times across 30 days would mean roughly $12.99 memory, $0.50 CPU, $4.42 public egress and $0.22 storage, or $18.13. Includes other AtlasRevenue features in this project. Excludes plan minimums, credits, taxes, backups, third parties and labour. Recheck actual unit conversions before invoicing. A single additional GB of average RAM costs as much as 200 GB of public egress on this model.

## Capacity sensitivity, USD per 30 days

These are illustrative budgets. Additional average capacity covers web, PostgreSQL, Redis and jobs combined. No service configuration was changed to those levels. Assumptions are 20 extra searches per active user, 150 kB extra outgoing bytes and 10 kB of retained new data per search. Shared market observations can reduce growth. Database indexes, backups and retention can increase it. The last column assumes two accepted opportunities per active user. If none are accepted it is undefined.

| Active | Searches | Extra GB RAM / cores | Extra persistent GB incl search growth | Extra public GB | Modelled total | Per search | Per active | Per accepted |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 2,000 | 0 / 0 | 0.02 | 0.3 | $18.15 | $0.00907 | $0.18146 | $0.09073 |
| 1,000 | 20,000 | 1 / 0.05 | 5.2 | 3 | $30.06 | $0.00150 | $0.03006 | $0.01503 |
| 10,000 | 200,000 | 5 / 0.5 | 32 | 30 | $84.43 | $0.00042 | $0.00844 | $0.00422 |
| 100,000 | 2,000,000 | 32 / 4 | 270 | 300 | $473.63 | $0.00024 | $0.00474 | $0.00237 |

Formula = $18.128 + 10 × extra GB RAM + 20 × extra cores + 0.15 × extra persistent GB + 0.05 × extra egress GB. This model is a sensitivity exercise only. Check quotas and tail latency under controlled load before inferring throughput. For browser-local watchlists there is no dedicated server polling charge. A refresh still incurs ordinary search cost. For one independent weekly refresh of each territory, allocate 4.35 × per-search cost per territory per month before sharing, approximately $0.0065 at the illustrative 1,000-user tier.

## Where the margin could disappear

Base case assumes no new paid routing, geocoding, data, email or AI API calls. It excludes existing scan costs. For optional services add metered requests × actual tariff, model input/output tokens × their separate rates and minimum licence fees. At a hypothetical $0.01 per search, two million searches would add $20,000. A 90% shared cache hit rate with enrichment on misses only would reduce that example to $2,000. Neither price nor hit rate was observed.

For equal activity, allocate per-active cost to a free user. Allocate the free cohort's cost to paying users when measuring contribution. At 1,000 actives and an assumed 5% paying, shared infrastructure amounts to $0.60 per payer. For a purely illustrative $50 monthly net receipt per payer, 98.8% remains before payments, support, licensing and other variable costs. Gross margin remains unknown until those costs are included. Convert real GBP receipts at the accounting period rate before comparison.

## Verification after launch

- Collect 7 and 30 complete days covering weekdays and weekends. Separate ingestion from interactive requests, cached from cold, and project-wide traffic from Atlas. Tag metrics by bounded category rather than raw searches.
- Record request count, source requests, incomplete responses, cache hit ratio, p50/p95 latency, queue depth, CPU, memory, volume growth, egress and accepted opportunities. Track compute cost per verified accepted result by trade.
- Suggested review triggers include spend at 80% of an agreed budget, seven-day egress per search doubling and 10% incomplete procurement results. Treat thresholds as proposals. No account-level alerts or paid services were activated here.
- Share refreshed public data by source and canonical scope. Never multiply upstream polling by user count. Enforce source quotas across replicas and cap retries. Preserve an explicit partial state rather than silently dropping evidence.

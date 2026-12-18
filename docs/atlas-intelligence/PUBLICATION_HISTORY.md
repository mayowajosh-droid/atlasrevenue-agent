# Atlas publication history

The series counts distinct observed notices by source publication date. It includes multiple lifecycle stages. It does not establish open eligibility, local delivery, competition, purchasing intent, transaction amounts or year-on-year change.

Use history(pool, term, rows, complete) with canonical notice IDs prefixed by source, latest revision per ID, buyer names, approved public geographical labels, stage and ISO publication dates. The caller owns relevance filtering, delivery geography and source coverage. Use a consistent search term and source set. Signal incomplete retrieval for missing pages, stale results, truncated results, warming sources and fetch failures. Change the hash namespace when the source set or semantics change.

## Reading the response

The daily series covers up to 180 finished UTC days. Date gaps are unknown. The three windows compare 7, 30 and 90 finished days to the immediately preceding equal period. Each area shows the last 60 finished days, with two 30-day periods. A percentage requires full daily snapshots across both periods, at least ten notices per period and complete current retrieval. The first eligible weekly comparison needs 14 prior days of collection. There is no automatic backfill or scheduled collection in this module. Infrequent searches may never qualify. A null change is unavailable. Never convert it to zero.

Area names reflect the supplied geographic precision. Unmapped rows do not get an area growth estimate. Distinct buyers use lower-case whitespace-normalised names. Subsidiaries, name changes and identical names can distort concentration. The top buyer share is percent of notices by the largest named buyer and suppressed when any buyer is unknown. Without top counts named notices remaining after removing that buyer. No individual buyer data is returned. Counts can include previously observed publications that have since closed or disappeared.

Partial samples contribute only to descriptive counts in that response. Missing identifiers, invalid or future publication dates, conflicts and input samples larger than 120 prevent snapshot writes. If storage is disabled or unavailable the counts use just the input sample and no trends. The asOf value refers to the latest observation date, not the upstream publication freshness.

## Operations

The module lazily creates only atlas_public_history_v1. Each term has one daily JSONB row, refreshed at most every 30 minutes per process under ordinary cache conditions. The admission target is 100 terms per UTC day, a soft cap under simultaneous writes. An hourly on-access prune removes at most 250 expired snapshots per pass. Active data reads are bounded to 181 days. For a hard deletion deadline, schedule independent maintenance as on-access pruning pauses when idle.

Topic, public notice IDs and normalised buyer identities are digested in separate namespaces using a truncated HMAC-SHA256 with ATLAS_HISTORY_SECRET or the existing JWT_SECRET. When neither is configured, SHA-256 alone provides pseudonymisation but permits dictionary matching. No raw searches, buyer names, account IDs or contact details are written by this module. Rotating the key restarts visible coverage. Set ATLAS_HISTORY_DISABLED=1 to bypass all storage. Rolling back application code leaves the additive isolated table intact.

Two concurrent history operations per process, an 850 ms response budget and a 60-second cooldown after storage errors shield map searches. In-flight work may finish after a response timeout. No external API or AI calls. Estimate disk from real retained JSON lengths and database footprint, including index and write amplification. At the admission target, 181 days means about 18,100 snapshots before cleanup lag.

## Checks

Four local Vitest tests cover privacy, duplication, buyer concentration, window thresholds, gaps, invalid data, input limits, missing storage and incomplete days. An independent disposable embedded PostgreSQL check exercised table creation, cleanup, insertion, reading, partial recovery and topic separation. Production database permissions and long-run coverage require operational observation.

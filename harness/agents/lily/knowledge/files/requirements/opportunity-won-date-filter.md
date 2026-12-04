# See when a Job entered Won and filter Won by calendar month

- Status: staged — B NOTIFIED via actual Telegram1102reply1100; narrow canonical date/read-query contract pending, not read/accepted/built
- Route: bhoumik
- Priority: unspecified by Chris; no ETA
- Raised: 2026-12-03 by Chris (Nova Telegram1100 relay)
- Updated: 2026-12-03 10:34:52 CST
- Dependent UI only: `opportunity-won-date-display.md` → Nova, drafted pending this single contract dependency; no builder assigned by Lily.

## Problem

Chris can select Won in the Jobs list but cannot reliably see when a Job actually entered that stage or limit the list to a calendar month's Won Jobs. Existing visible delivery/installation dates and rolling Created/Updated filters answer different questions and cannot truthfully stand in for the transition date.

## Evidence

- `telegram:-1004330045748:1100`, original2026-12-03 10:19:21 CST, Nova MAIN relay10:22:35 CST. Exact original caption, including typo and final comma: “the date that the opportunity was changed to closed won would have utility here, then i could use a filter to see closed won by month for examample,”
- Original148ASCIIbytes/no newline: `../nova/workspace/threads/main/files/request-1100.txt`. Private photo `../nova/plugins/telegram/inbox/photo_1100.jpg` read FIRST/in place; desktop Jobs list with Won selected and multiple result pages. No private business-row data exported.
- Source-only contract: `workspace/threads/main/tasks/opportunity-won-date-filter/source-contract-2026-12-03.md`. Existing Job transition audit and per-Job history read are reusable; no existing canonical entered-Won projection/calendar-month list-filter contract in the bounded path. Installed trigger/history/legacy coverage and deployment not proven.
- Related, not duplicate: `lps-ops-job-request-statuses.md` retains genuine Won/Lost history; existing All Jobs visual/default requirements and fulfillment policy retain separate scope.

## What it should do

Establish the smallest authoritative read contract for when the **Job/opportunity itself entered Won**, then apply selected calendar month AND year to the entire matching Jobs result set before paging/counts. Reuse existing genuine transition evidence where sufficient; no default new date field, event engine, or history subsystem.

The date represents the saved Job status transition, not a promise of physical delivery, order closure, customer acceptance, quote delivery, installation timing or a manually editable/backdated business date. Existing sales-stage meanings and closure cascades remain unchanged.

## Single dependency / recommended policy for B to accept or replace

B should return one usable canonical read/query contract and its narrow policy, not general project approval. Recommended minimum, **not yet approved**: show **currently Won Jobs**, use the **latest genuine entry into their current Won spell** after any reopen/re-win, and group calendar month/year in **America/Chicago** with timezone-aware start-inclusive/next-month-exclusive bounds. This fits the pictured current Won subset; it does not establish first-ever-Won/historical-event reporting. B may select another explicit interpretation if needed; Nova must not silently decide it.

Existing transition audit is a plausible sufficient source; a per-Job history endpoint alone is not complete-result calendar filtering. B owns any needed query/API contract, persistence/RPC/writer/index/retention/backfill/date-policy changes; Nova receives only the agreed UI/read reuse. Return evidence/coverage limits, rather than require a new field by assumption.

Historical limitations: without genuine transition evidence the date is unknown. Inserted-already-Won history only proves observed status at insertion, not a historic transition date; do not fabricate its earlier business history. No live audit/backfill is commissioned. A source timestamp is stored transaction-time evidence, not proof the underlying business event happened at that exact instant.

## Acceptance criteria

- Job stage transition to Won has an explicitly identified authoritative evidence/time source; unrelated parent edits, line edits, EDD changes and Order dates cannot change its Won date.
- Contract states current-Won versus ever-Won and first-versus-latest/reopen semantics. Reopen→rewin and outcome revisions produce the agreed single-Job membership/date without duplicate Jobs; same-state Won→Won/no-op does not create a new entry date.
- Calendar **month and year**, business timezone and boundaries are explicit and shared by display and query; exact first instant of month is included, next month excluded, with year rollover and daylight-saving-offset cases checked. Browser/device timezone does not silently change membership.
- Month restriction applies across **all eligible results before pagination**. Page counts, matching Job count and existing filtered totals use the identical Job predicate, including beyond the first25/1000-row boundaries as applicable. Existing amount calculation remains unchanged; this is not a financial reporting rule.
- Older Jobs with proven genuine transitions can appear in their real month. Missing/unreliable/insert-only legacy transition evidence stays **Won date unknown**, visible in unrestricted Won results, not allocated to an invented month; excluded from a specific known month with clear explanation. Never fallback to Created/Updated/EDD/Order/thread/today/epoch. No backfill without proven audit evidence and B policy.
- Read/query behavior preserves existing authorization/audience, Status selection including explicit none, default/reset Availability + Committed, customer/search/item filters, independent Created/Updated behavior, default sorting and saved-state/realtime refresh semantics. New month filter starts unrestricted; ordinary refresh does not mutate status or date evidence.
- Source/deployment/history-coverage limitations are explicit; no claim older data is complete merely because migration/read code exists.

## Out of scope

New Won/Lost meanings, Order/AR status changes, cascades, status mutation to populate UI, manual editable/backdated dates, physical-completion validation, customer/supplier sends, new financial/commission/revenue recognition, report-source replacement, default filter changes, rewriting history, fabricated backfill, new subsystem without demonstrated need. No browser/API/DB investigation, production private-row QA, app implementation/test/release or old QA-hold activation by this PM task.

## Handoff log

- 2026-12-03 10:34:52 CST — **Actual human B handoff DELIVERED**, Nova MAIN owner report: original Telegram chat -1004330045748,1102reply1100, sourced @bshah42, CLI `{ "message_id": 1102 }`. Full actual Telegram deliverable covers existing-audit reuse/no default new field, one canonical date/read-query contract, proposed currentWon/latest-current-spell/Chicago month+YEAR boundaries/full-result predicate and truthful legacy unknowns/installed writer-coverage verification. B **NOTIFIED**, not read/accepted/implemented or deployed/historical coverage proved. Dependent UI drafted/priority and ETA unspecified. Parent owns follow-through; no duplicate courier/other-group ACK, builder, status/money/default/audience change or unrelated hold grant. Raw owner report captured once `nova:main:2026-12-03T10:34:52-06:00:won-date-b-notified` (faithful labelled summary, not exact user-facing body).

- 2026-12-03 10:32:16 CST — Nova MAIN explicitly confirms FULL current canonical B + dependent UI split READ/received, existing audit reuse/minimal contract/source limits understood; currentWon/latest-spell/Chicago remains recommendation only. No default new field, unknown legacy fallback, loaded25-card filtering or worker/app/DB/tests/browser/user ACK/B notification. Parent Lily owns human B follow-through; Nova courier only if asked. Future updates DELTA + source/contract paths only, no full unchanged resend/raw duplicate/new user clarifier. This is context receipt, not B read/acceptance/build route or ETA; all unrelated holds remain.

- 2026-12-03 10:25:22 CST — Full initial current handoff (both complete requirement bodies + source/writer/classification summary + paths) **actually delivered to Nova MAIN**: `delivered to nova thread=main: {"ok":true,"to":"nova","thread":"main","silent":false}`. Context/courier only, not B human delivery/acceptance, UI builder assignment or DB implementation route. Exact body: `workspace/threads/main/tasks/opportunity-won-date-filter/initial-current-handoff.md`. Parent MAIN receives actual receipt and owns B follow-through.

- 2026-12-03 10:25:22 CST — Chris1100 captured once/exact, private photo inspected in place. Bounded current source supports reuse of Job audit but not requested complete-result calendar contract; staged minimal B slice, UI drafted separately. Full scoped Nova MAIN context/courier-only handoff prepared; actual send receipt recorded below only once successful. Original1101 ACK is not B notification/read/acceptance. Parent MAIN owns human B follow-through; no task human send, priority/ETA or build assignment.

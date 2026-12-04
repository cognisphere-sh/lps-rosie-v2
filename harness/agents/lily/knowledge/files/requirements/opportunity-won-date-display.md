# Show the entered-Won date and a month/year filter in Jobs

- Status: drafted — dependent on the single B-owned canonical date/read-query contract; not routed for implementation
- Route: nova (UI only)
- Priority: unspecified; no ETA
- Raised: 2026-12-03 by Chris via Nova Telegram1100
- Updated: 2026-12-03 10:34:52 CST
- Canonical feature / dependency: `opportunity-won-date-filter.md` → Bhoumik, staged. No builder assigned by Lily.

## Problem and evidence

Chris wants the date the opportunity **changed to Closed Won** visible here and to see Won by calendar month. Exact source/caption/privacy and overall acceptance are in `opportunity-won-date-filter.md`, raw handle `telegram:-1004330045748:1100`. Photo inspected FIRST/in place: desktop Jobs tab/list, Won selected, collapsed Job rows and paging. Source identifies `/requests`; screenshot has no visible route. Existing visible date beside fulfillment mode is editable **EDD**, not Won. Created hover and independent Created/Updated filters are also not Won date.

## What it should do — after the canonical contract is available

In this Jobs list show a clearly labelled, read-only **Won [date with year]** for the agreed eligible Won Jobs, distinct from existing EDD/fulfillment and Created/Updated. Expose a clearly named **Won month** selector with explicit year in existing Jobs filters; preserve current toolbar/card task hierarchy. No new route or prescribed replacement of an existing dateMode is implied: the current path has independent Created and Updated groups. No generic new user GO/mock approval is needed for this already requested outcome once B resolves the actual source/query dependency.

Nova reuses the B-confirmed existing contract; no DB/RPC/writer/index/backfill or date policy is assigned to Nova. Do not fake the feature by fetching history for only currently loaded cards and filtering that page.

## Acceptance criteria

- The date label names **Won**, includes unambiguous year and follows the agreed canonical source/reopen/timezone contract. It is not editable and not presented as delivery/installation or Created/Updated. Do not remove or overwrite EDD/mode as a shortcut.
- A month selection always identifies month **and year**; current selection, accessible state and effective complete-result query agree. All time/no Won-month restriction is default. The year is never inferred solely from today's year.
- Unknown historic date reads **Won date unknown** or equally clear, never a misleading default date. Unrestricted Won still includes those Jobs; a known month's results exclude unknowns with a concise explanation, without falsely calling the history complete. A failed read is an error, not a fabricated unknown/date.
- B contract's single predicate drives all result pages/counts/existing filtered totals; no client filter on a loaded slice. Existing amount meanings remain unchanged.
- Selecting/clearing Won month preserves other active selections and follows current page-reset behavior. Existing Status defaults/reset, explicit none/all, search/customer/item filters, independent Created/Updated ranges, default sorting, saved state and refresh behavior remain intact. No automatic Won selection or date-mode switching without an explicit contract; explain intersections/empty results truthfully.
- Whole-header/card composition retains identity, stage, existing EDD/mode, amount, actions, pagination and overall totals. Phone320/390/480 and desktop retain readable full date/year and action access with long labels, large text, unknown/error and empty results; no overlap, microtype or misleading truncation. Compact metadata does not become another dominant action row.
- Month/year controls have explicit accessible names/state, keyboard selection, visible focus and reliable dismissal/return focus; native touch targets >=44px, no neighboring target overlap, readable light/dark/forced-color states and no color-only state. Existing filter sheet behavior remains, no new Apply workflow by assumption.
- Future owner implementation/release follows normal current-candidate technical/rendered checks and ONE independent review. Source findings are not release QA. Preserve qualified live Text Availability and all unrelated owner/held changes through fresh runtime/source/resource preflight; no blind old-bundle/whole-commit restoration or neighboring hold lift.

## Exclusions

All B-owned semantics/persistence/query changes and canonical feature exclusions; no statuses/cascades/audience/money/report source/defaults changes, customer/supplier messaging, private-photo exports/crops/public mocks, new standalone prototype/signoff round or Lily builder/tests/browser work. Old Nav134/Print/Delete/AR1024/PhotosFILTER1008/GWS/JR183 Quote holds remain independent.

## Handoff log

- 2026-12-03 10:34:52 CST — Nova reports actual B handoff delivered1102reply1100/original chat/CLI message_id1102. B NOTIFIED only, canonical contract still pending; UI remains DRAFTED/no builder or Nova DB implementation. Parent owns B follow-through; no read/acceptance/build/coverage/ETA claim or hold lift. Raw owner receipt belongs to canonical B feature, reference only here.

- 2026-12-03 10:32:16 CST — Nova MAIN confirms FULL current split READ/receipt; dependent UI stays DRAFTED pending usable B contract. No worker/code/test/browser/app/DB/user ACK or B notification initiated. EDD distinct from Won and independent Created/Updated groups retained. Parent B follow-through; future changes delta/path-only, no unchanged full resend or repeat user clarification. Not implementation acceptance/shipment/ETA or other-hold permission.

- 2026-12-03 10:25:22 CST — Both full current requirement bodies and source summary **delivered Nova MAIN/ok:true** for context/courier ONLY (`initial-current-handoff.md` in task directory). Dependent UI stays drafted, no implementation assignment/routed-as-build/shipped; no B human notification. Parent owns B follow-through.

- 2026-12-03 10:25:22 CST — Prepared dependent UI contract; not a source-proven UI-only build-now classification because canonical list projection/month query is absent in bounded current path. Nova MAIN receives the full current split for context/courier only, not implementation assignment. Parent handles any human B follow-through; original1101 ACK is not delivery to B. No ETA, shipped or QA claim.

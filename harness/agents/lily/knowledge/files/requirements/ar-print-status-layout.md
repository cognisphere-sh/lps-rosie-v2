# Three compact availability-check worksheet options

- Status: routed · QUEUED/PARKED TASK 2 ONLY; Nova owner ACK 2026-11-12 10:58:22 CST; NO active preview generation or app implementation
- Route: nova (existing `ar-print-status-preview` owner; queue/park only)
- Raised: 2026-10-23 by Chris via Nova; revised directly by Chris408–410 on 2026-11-12
- Updated: 2026-11-12 10:58:22 CST

## Problem

Chris finds the dead space below plant names and between Name and Status wasteful on the printed availability-check worksheet. He wants three compact alternatives that remain practical to read and mark on paper. Latest placement is **Notes after Status**; the earlier notes-under-name idea is superseded. This is queued task 2, not permission to start previews now.

## Evidence

- 2026-11-12 10:49:28 CST — Direct Chris408 at10:48:53, `telegram:-1004474937526:408`: exact “optimize this avail check  worksheet> Can I get three options. The dead space under the plant name and between name and status is sub optimal. One ideal is notes go under the name. another is the status are we make the rows no more that 2 lines and spread the status check boxes by two horizotally. Remove pending”. Raw spelling retained in feedback.
- Private `plugins/telegram/inbox/photo_408.jpg` inspected IN PLACE: actual Availability Request print/paper page preview, repeated six-choice vertical Status lists, quantity/size/name/available quantity/price/notes and page identity/footer. Not an interactive-picker request. No private names, business rows or image copied/published.
- 2026-11-12 10:49:43 CST — Direct Chris409 at10:49:12, `telegram:-1004474937526:409`, exact “that would be another task in queue”: QUEUE ONLY, no active preview generation.
- 2026-11-12 10:49:54 CST — Direct Chris410 at10:49:37, `telegram:-1004474937526:410`, exact “Notes after status”: current placement supersedes408 notes-under-name exploration, no clarification needed.

## What it should do — when activated

Provide THREE clearly distinct PRIVATE synthetic US Letter print-layout options. All address excess plant/status whitespace, place existing **Notes after Status**, and omit **Pending from the printed choice list only**. Vary compact plant/status allocation and row distribution rather than three cosmetic reskins. Two-column horizontal grouping, three-column/two-row grouping, or a shared-heading/inline approach are possible design explorations, not Chris-selected layouts. Do not force an exact two-line cap where full names, full labels, material notes or handwriting space need more height.

## Acceptance criteria for future design review

- Exactly three distinguishable layout alternatives, each with Notes following Status and no printed Pending choice. Earlier notes-under-name idea is NOT the current design direction.
- Preserve the five remaining choices and full meanings: **Available**, **Unavailable**, **Diff Sz/Sub**, **Can Order/Arriving Soon**, **Partial Qty**. One answer per item, not a new multi-select model; retain existing alternate/arriving-soon interpretation.
- Removing the printed Pending label must not silently claim Available, a completed answer, or erase an incomplete/unknown saved state. Mock blank forms must be explicitly distinguished from filled saved-state examples; use a truthful non-choice indication if needed for incomplete-state examples. Any actual semantic-mapping issue is a separately scoped decision before implementation, not bundled into this print design.
- Reduce obvious blank space below plant names and between name/status without cramming text, clipping names/labels/material notes, shrinking marks beyond practical use, or removing useful handwriting area. Quantity, size, available quantity and price remain usable and correctly associated with the item.
- Same existing Notes content/audience; no invented note field or exposure of internal notes. Blank and filled forms, long plant names and long notes remain legible in ordinary black-and-white print, without color-only meaning.
- Preserve row association, request/page identification and footers across multipage examples; repeat any shared legend on EACH page. No orphaned statuses or detached continuation notes.
- On activation, owner evaluates actual Letter PDF output/rasterization plus desktop/mobile preview wrappers, label/mark overflow, blank/filled/long-content cases and repeated legends/footers. Viewport screenshots are not physical-paper or handwriting proof; PDF review is not live app print QA. Record evidence and limits honestly.
- Synthetic names/rows only in private previews. Coordinate one preview delivery with parent/Nova, no duplicate external question or delivery. Layout selection and any later app build require separate disposition; queue request does not authorize app commit/build/deploy.

## Current mapping caveat and historical preview

- 2026-10-23 owner source evidence: `(arAnswerOption ?? empty-string) == option`, Pending represented by empty string, can mark Pending for NULL/empty. Thus unanswered≠Pending was an early proposed norm, NOT verified preserved behavior. No fresh source/runtime audit performed here; reuse owner evidence with its date, recheck only relevant current print contract if necessary on activation. Printed omission is NOT a schema/default/API/portal/status-model removal or approved semantic fix.
- Existing arriving_soon→Can Order and unavailable named-substitution→Diff source mappings are not new design. Source/photo evidence is not live proof.
- October23 existing Nova `ar-print-status-preview` delivered Chris830 reply828 a safe A PNG and [private two-concept comparison](https://plantsupply.app/a/nova/private/artifacts/ar-print-status-concepts): A full-label2×3 grid, B six tick columns/full legend each page. Owner reported Chromium Letter-PDF raster/local320/390/480/1440 wrapper overflow PASS and B21-row repeated legend/footer. Not physical handwriting/live app print QA, adopted layout or app approval. That TWO-option/six-printed-choice brief is superseded by408–410; retain artifacts/evidence as history, do not relabel old QA as the new three-option review.

## Out of scope

- Starting any active preview worker, browser/PDF/artifact generation now; queue/park with existing owner only.
- App implementation, status-mapping correction, database/default/API/portal/model changes or broad print/export/send/routing workflow.
- All Jobs, native Android/navigation, separate task1 Order selector, AR Submit styling, chat contrast and CI836/tool repair.
- Lily artifact building, app/source edits, tests, browser, DB, SOP changes, duplicate audit or parallel preview builder.

## Open questions

- None for Chris now. Await queue activation by parent/owner; then review three private options before any implementation decision.
- Any demonstrated future mapping change stays separate; no automatic Bhoumik question for a hypothetical issue.

## Handoff log

- 2026-11-12 10:58:22 CST — Nova main ACK QUEUED/PARKED ONLY with existing `ar-print-status-preview` owner, no active/new worker/source audit/browser/PDF/artifact/app work. Three future private Letter options/Notes AFTER Status/printed Pending omission only and full safety/evidence criteria accepted for activation later. Parent owns activation/user follow-up, no external question. Task1 separate, no approval/release inference. Captured `nova:main:2026-11-12T10:58:22:ar-print-task2-parked`.

- 2026-10-23 11:16:11 CDT — Captured Nova11:15:53 attribution of Chris82811:14:19 (`nova:main:2026-10-23T11:15:53:ar-print-status-layout-828`); private photo828 inspected in place. Two-concept draft only.
- 2026-10-23 11:24:36 CDT — Parent had forwarded draft Nova11:18, not builder route; Nova11:24:15 delivered private concepts830. Captured `nova:main:2026-10-23T11:24:15:ar-print-status-concepts-delivered-830`; corrected Pending caveat, no app approval.
- 2026-11-12 10:49:54 CST — Captured408/409/410 once, actual paper-preview surface verified from private image. Updated same requirement: THREE future options, Notes AFTER Status, printed Pending omitted, QUEUED TASK2 only. Full queue/park brief successfully delivered Nova main/existing owner (send returned delivered); parked acknowledgment pending, no active worker requested or preview launched by Lily. No immediate-execution handoff was sent before409/410.
- 2026-11-12 10:53:01 CST — Parent verifies actual Telegram414 receipt confirming queued task2/three compact worksheet layouts/Notes AFTER Status/no PRINTED Pending to Chris, with task3 separate. This is queue communication, NOT owner parked acknowledgment, approval or launch. Owner acknowledgment still pending; no extra question/Telegram.

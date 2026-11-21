# Make the Order plant-status selector fit the supplier portal

- Status: routed — QA-STOP870 held; Nova owner confirms unreleased OWN candidate source PARKED in2ef43ce/tag parked-order-status-ccf9511, recoverable/evidence intact; NOT live-reverted/dropped/QA-resumed/shipped
- Route: nova — main, one existing owner; no parallel builder
- Raised: 2026-11-12 by Chris, direct Telegram406
- Updated: 2026-11-16 08:53:02 CST

## Problem

The supplier portal's Order plant-row Status selector looks out of place: its dark rounded trigger opens a pale rectangular native menu with weak-looking text against the dark table. Chris explicitly wants this selector to fit the portal. Correct the local styling, not the order's answers or workflow.

## Evidence

- `telegram:-1004474937526:406`, Chris at2026-11-12 10:31:11 CST, exact wording below (raw feedback retains the original space before the first newline):

  > Lets add some task.
  >
  > 1)This selector looks off from the portal view
- Private image `plugins/telegram/inbox/photo_406.jpg` read IN PLACE only: STATUS/NOTE table, Pending pill with cyan focus, pale opened menu, Add note… cells, Order choices including Partial Qty and Need to Order, cropped “Ack…” footer. No private plant/customer details copied or published. Photo establishes visual mismatch, not measured contrast or browser/OS root cause.
- Bounded current source at local HEAD `471c6957f0145c25edfe9a19f9e78a08760d5a8f` identifies supplier Order detail, not AR. Source/reference notes: `workspace/threads/main/tasks/portal-selector-consistency/source-check-2026-11-12.md` on Lily. No live/runtime/test claim.
- Append-only feedback correction `telegram:-1004474937526:406:selector-identification` corrects initial provisional capture destination (old AR selector requirement), not Chris's words.

## What it should do

Make the shown Order line selector's closed control and opened choices look native to the existing supplier portal. Reuse current portal typography, spacing, borders, radii, surface/foreground, semantic status and interactive-state tokens rather than invent a new palette or redesign. The existing themed supplier AR choice surface is a visual reference only, not authority to reuse its answers/actions.

Keep this task local to editable plant Status on supplier Order detail and its existing phone counterpart. Keep every existing option, ordering, current/default selection, answer dialog, staged/save/note behavior and allowed action unchanged. Preserve all role/auth/read-only and busy/closed behavior. Do not change header Order lifecycle status or Acknowledge Received.

## Acceptance criteria

- On supplier Order detail, the trigger and opened menu visibly belong to the current portal: coherent compact type/spacing/radius/border/shadow, readable foreground/background, deliberate hover/focus/current-selected treatment. In dark mode the opened surface no longer appears as the pale browser-default menu shown; supported light mode resolves its current tokens correctly. Do not globally darken options or change the theme to hide the defect.
- The full seven current labels remain in their existing order: Pending, Available, Partial Qty, Unavailable, Diff Sz/Sub, Need to Order, Arriving Soon. No renamed/mapped values, added search/multi-select, changed default, or change to current selection/saved-state meaning. Existing semantic tones remain truthful; current choice and keyboard focus are distinguishable without color alone.
- Keyboard opening, option navigation/typeahead, choosing, Escape/Tab dismissal, focus return and existing answer-dialog focus remain usable without traps or accidental selection. Announce the control's label, current value, expanded state and selected option appropriately. If replacing native behavior, retain equivalent accessible operation; do not require identical DOM roles when a correct accessible alternative is used.
- Opening, hovering, focusing and dismissing never save a status. Choosing continues through the SAME existing confirmation/dialog/staging/note/Save pathway, with unchanged failure/retry and notification behavior. No new API/backend behavior. Read-only/closed/public views remain noneditable; existing busy/loading/disabled gates and selected state remain honest, not cosmetically enabled or hidden. Do not silently repair a pre-existing workflow issue within this task.
- At320/390/480px and desktop, including899/900px layout boundary, the control remains associated with the correct line/Status label; phone Status & note disclosure and current layout remain intact. Touch targets are at least44px where interactive. Long labels are reachable/readable; open options fit/scroll within viewport and aren't clipped by the table, row, scrolling container or pinned footer. No new page-wide overflow, table reflow, obscured essential action or last-row dead end. Verify near top/bottom and after horizontal/vertical scroll, zoom and menu repositioning.
- Normal text contrast meets4.5:1 and applicable UI/focus contrast3:1 in actual resolved affected theme/states. Preserve clearly visible focus; decorative chevrons/checks do not replace labels or introduce screen-reader noise. Disabled styling remains distinguishable and honest.
- Keep internal Job/Order cards, Ops/supplier profile orders, partner grouped By-status/By-plant views, public/read-only order views, AR selectors, header lifecycle selectors and all unrelated controls unchanged. Shared helper changes need explicit local containment/default regression checks, not automatic expansion to all callers. Do not add editing to a caller merely because it has supplierId or a portal presentation.
- Nova uses its existing visual-ui-release-qa procedure and ONE independent technical/rendered review on the exact isolated candidate. Safe synthetic actual-component evidence must cover the shown desktop open/closed selector plus keyboard, selected/hover/focus, long/last-row/scroll/clipping, phone counterpart and preserved permission/busy/read-only/default-caller boundaries. Record exact candidate/current baseline and actual checks; blocked auth/browser/platform cases remain unverified. Source/static review alone is not a visual or operational PASS.

## Out of scope

Database/API/migration/status/money/workflow changes; changing quantities, prices, defaults, saved selection semantics, notes/audience, confirmation/staging/Save/notification or order lifecycle; new editing/search/multi-select; Acknowledge/Ready/Completed/footer redesign; AR centering/botanical artwork/status-vocabulary parity; global control/theme redesign; other numbered tasks; other held candidates, data writes or external sends/publication; SOP/prompt changes.

## Assumptions and execution boundaries

- Seven Order-specific labels plus supplier note/footer and matching source settle the target without asking Chris again. Exact photographed URL/order/browser/version is unknown; not required for this local UI correction. This is not an AR-status defect or evidence of data corruption.
- Existing `portal-availability-selector-dark-style` concerns the older AR picker, now custom themed in current source; `ar-status-submit-polish` concerns AR alignment/button. Crosslinks only: do not reactivate their old patches or expand this task.
- Fresh source/base compatibility is required before implementation/review/release; Nov10 live7bcdf5e and later external agent-state commit are NOT assumed latest. At inspection affected source paths were clean on471c6957, with unrelated agent-state/Lily dirty paths left untouched. Preserve all current operator work; do not adopt unreviewed features or reset/stash/overwrite another owner's work.
- Existing CI836 possible-write incident/tool-repair/control-QA STOP remains unresolved and out of scope. Use the already-authorized safe isolated synthetic UI path only: no private backend writes, real business auth/data access, failed-interception retry or resumption/repair of CI probes. Stop/report a new unsafe scope/base/QA blocker; no safety waiver or broader authorization is implied.

## Source/reference appendix — identification, not implementation prescription

- `app/components/workspace/orders.tsx`: `OrderItemStatus`227–246 (`portal` native select, `pill` native overlay and read-only span), `SupplierMobileOrderLine`, `OrderLines`, `OrderLineGroups`, `OrderCard`. The same helper is shared with internal cards/public/grouped callers; supplierId alone is not permission.
- Actual authenticated route: `app/app/partner/[id]/orders/[orderId]/page.tsx` → `OrderCard` with supplierId and response-derived canEdit. Current supplier order detail uses status dialog + staged changes + separate Save; leave it unchanged.
- `app/lib/orders.ts`: current seven labels/order. `app/components/workspace/availability.tsx` existing custom portal listbox is a visual reference only. `app/app/globals.css`: current popover/foreground/secondary/border/ring/shadow/theme tokens. Relevant docs: `docs/app/orders.md` Supplier portal layout/Partner lifecycle, not historical data sections as present-day authority.

## Handoff log

- 2026-11-16 08:53:02 CST — ACTUAL source-disposition receipt: parent relays Nova MAIN08:52:44/preflight08:50. Owner confirms parked ONLY its unreleased Order candidate in commit `2ef43ce`, recoverable tag `parked-order-status-ccf9511`; candidate/evidence retained. Root CHANGELOG all digest entries preserved and other dirty agent files untouched. App source EXACT7bc before separate AR edits; public+local `/api/version` still `HSwfvkV9HgzRttXCb-D3i` (last verified7bc), ccf9511 NOT LIVE. Owner-verified receipt, NOT Lily git/tag/source/runtime audit. No deploy or live Order revert. Task1 remains ROUTED/QA-STOP870 after two setup failures, NOT dropped/QA-resumed/shipped. Separate approved AR302 implementation continues with existing gates, no new go-gate. CI836 actual-data/auth/API STOP unchanged; no Lily execution/Telegram.

- 2026-11-16 08:46:32 CST — Parent relays Nova MAIN08:46:01: separate AR desktop USER302 implementation approved/same AR builder active. To avoid shipping unreleased task1 `ccf9511` under QA-STOP870 with AR, Nova main explicitly authorizes surgical park/revert of its OWN task1 candidate in a SEPARATE commit, preserving candidate/evidence and other edits. This is composition authorization ONLY, not task1 QA retry/resume/deploy or requirement withdrawal. Source disposition receipt remains PENDING; do not claim candidate absent/park complete. Task1 remains ROUTED/QA held after two setup failures; previous typecheck44focused PASS not revoked or converted into visual PASS. CI836 actual-data/auth/API STOP unchanged. No Lily git/source edit/probe/audit/question/Telegram; await owner receipt.

- 2026-11-12 10:56:59 CST — Parent relays Nova main10:56:48: task1 candidate `ccf9511`, typecheck +44 focused fixtures PASS (owner report, not Lily rerun). Safe isolated QA STOPPED after TWO setup failures: missing ordinary Next compile defines (first corrected), then required WorkspaceFrame mobile slot callback omitted in synthetic fixture at320px. This is a source-specific preview setup failure, not an observed app bug, full app-render FAIL or visual PASS; detailed static provenance/error report still pending. Owner reports no reachable backend/data and both browsers closed/no retry. Nova ALREADY asked Pi in Nova group for narrow source-coupled preview mobile-wiring fix + same offline visual/keyboard checks resumption ONLY; actual permission/evidence pending. No style reapproval, scope expansion, CI836 repair/data-audit waiver, independent review, app restart or shipment. Numbered tasks2/3 remain queued/unbundled. Lily captures/updates records only; no inspection/test/browser/DB/Pi ask/Telegram.

- 2026-11-12 10:40:25 CST — Parent relays Nova main10:40:14 acceptance: ONE builder `portal-order-status-selector`, exact supplier ORDER plant line (not AR/header). Fresh-base/local opt-in/default-caller/permission preflight, focused checks, safe synthetic actual-component UI evidence and ONE independent technical/visual review planned. No real backend/auth/status-save/Acknowledge action or CI836 repair/resumption; no numbered-task bundle/repeat approval. Accepted/assigned only, NOT source-complete/tested/shipped. Parent Telegram407 already confirmed route to Chris; no duplicate external reply.

- 2026-11-12 10:31:36 CST — Captured exact source once, image read in place, bounded local source identified Order detail. Full isolated task1 successfully delivered to Nova MAIN (CLI delivered/ok), one existing owner/no parallel builder, preserving shared callers/current source/safe QA/CI836 STOP. No implementation/test/QA/release performed or claimed by Lily; await owner confirmation.

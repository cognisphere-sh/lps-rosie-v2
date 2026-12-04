# Unify portal Availability Request and Order document buttons

- Status: routed — QUEUED/PARKED task3; Nova MAIN ownership acknowledged 2026-11-12 11:03:03 CST. No active worker/design/preview/build; parent Lily owns activation.
- Route: nova (UI owner, queue only; activation separate)
- Raised: 2026-11-12 by Chris via direct Telegram411; scope confirmed413
- Updated: 2026-11-12 11:03:03 CST

## Problem

Availability Requests and Orders in the supplier portal have similar document actions but different buttons, making users relearn where print and copy/share live. Chris wants a consistent experience, including a printer icon for the printable/PDF action.

## Evidence

- 2026-11-12 10:51:09 CST — `telegram:-1004474937526:411`, exact: “3) Portal view, unify the share and copy order experince. I think both should have a print ICON for the PDFs then Copy/ < icon”. No attached image.
- 2026-11-12 10:52:16 CST — `telegram:-1004474937526:413`, exact: “yes, they have very similar functionality but different buttons”, answering parent412 “both” scope question: Availability Requests and Orders.
- 2026-11-12 10:53:01 CST — Parent reports actual Telegram414 receipt confirms queued Task3 consistent Print/PDF, Copy/Share buttons across those portal details, existing behavior/sharing permissions unchanged. This is not a selected final icon/layout or activation.
- 2026-11-12 10:53:01 CST — Bounded current local source `ccf9511671bfd0554e04bcb72f2c0852d869cdca` confirms AR Share menu versus Order Copy order menu, with materially different clipboard formats and public-link workflows. Source map in task References; no live/visual/test proof.

## What it should do

Present a visually consistent, locally scoped document-action group on authenticated supplier portal Availability Request and Order details. A recognizable printer icon should make the existing Print/PDF action easy to find, followed by consistent copy/share affordances. Treat this as visual unification of existing actions, not merging their workflows or outputs.

The current “PDF” action opens the browser print dialog, which may offer Save as PDF; this request does not authorize a server-generated PDF/download. Keep document identity/content, print sheet formatting, prices, notes, contacts, audience and saved-data behavior unchanged. Each menu retains its existing allowed actions and availability rules even where they differ.

## Acceptance criteria — future design/build checks, NOT run now

- Chris can switch between authenticated portal AR and Order details and recognize the same action hierarchy, local styling and placement; printer icon identifiable without guessing. Copy/share representation does not masquerade as Back, send or publication. Exact `<` interpretation not selected.
- Print opens the same existing browser print path for the loaded record only. Existing AR/Order sheet content, multi-page identity, black-and-white legibility and output scope stay unchanged; no automatic download, send or share.
- All existing copy formats/options remain discoverable. Each produces the exact same clipboard format/content/link audience as before. Print does not copy; copying private content, printing or opening menus does not publish a record.
- Existing AR explicit Copy public URL may still create/reuse its public token; Orders still require the existing explicit public/private switch before copies use a public link. Visual parity neither adds AR revocation/switch functionality nor makes Order copy auto-publish. Retain token creation/reuse/revocation/closed/Draft/server validation and confirmation/error behavior exactly.
- Preserve private authentication, supplier/company scope, read-only access and public audience boundaries. Public AR remains answer-capable through its existing token flow; public Order remains read-only. No new public controls/routes. AR customer-info choice is not an Order disclosure rule: Order Additional details retain their existing customer/contact content, and AR/Order prices/notes/privacy filters remain as-is.
- Keyboard-operable actions, meaningful accessible names/tooltips, visible focus, sensible focus return/Escape dismissal, busy/disabled/loading and success/failure feedback. Touch targets at least44px; no hover-only discovery, cramped menus, clipping or misleading “copied”/“shared” success on failure.
- Narrow and wide portal details, long labels/names, light/dark/current themes and viewport-bound menu placement remain usable. Do not regress Back/count/bell, pinned Submit/Order/status-save actions or unrelated shared/internal/public/grouped consumers.
- Any eventual implementation requires fresh operator-owned base/scope confirmation and normal independent technical plus rendered responsive/accessibility verification under current safe-execution/CI836 holds. This queue item supplies no release/incident authorization or QA pass.

## Out of scope

- Build, preview, mock generation or new active worker now; no activation date/ETA promised.
- Task1 Order status selector styling; Task2 three AR print worksheet options/content/layout; no numbered-task bundle.
- New export types, generated PDF renderer, email/send/Web Share, new deep links, auto-minted URLs beyond current explicit AR public action, link lifecycle changes or common permission model.
- Changing print/copy contents, price/note/contact disclosure, AR customer-info behavior, record/status/Submit semantics or order fulfillment workflows.
- Global header/status/theme rebrand, storage/routes/schema/DB/money/scheduler/contact/SOP changes. Any genuine workflow change must be separately staged for Bhoumik, not assigned Nova to implement.
- Resuming or resolving CI836 incident/release holds.

## Assumptions

- “Both” is settled as portal Availability Requests and Orders by413, not two export formats.
- An accessible labelled printer action with consistent copy/share styling is design direction, not a committed icon-only layout. Literal `<` remains unspecified; owner can propose a recognizable copy/share affordance without another scope question for this queued brief.
- Shared button appearance does not require identical option lists or common publication logic.

## Open questions

- No unanswered Chris scope question. Exact copy/share glyph/labels, compact/wide arrangement and menu grouping are future design choices, not yet selected or approved for implementation.
- Nova acknowledged parked ownership; activation and future design follow-up belong to parent Lily, with no ETA.

## Handoff log

- 2026-11-12 10:53:01 CST — Parent authorizes Nova MAIN owner queue handoff only after bounded mapping; no implementation/new worker/preview. Exact411/413 captured with retry-safe helper, source mapping complete. Parent Telegram414 confirmation delivered per parent report; Lily sends no duplicate Telegram.

- 2026-11-12 10:53:01 CST — Full queue-only brief successfully delivered Nova MAIN (agent messaging exit0/delivered); requested parked ownership acknowledgment only. No worker/preview/build activation, independent tasks and CI836 holds explicitly retained.

- 2026-11-12 11:03:03 CST — Nova MAIN ACK QUEUED/PARKED only; no execution worker/preview/source audit/code/tests/build/commit/activation. Confirms existing browser print first/future copy-share proposal, distinct token/visibility/content/audience/auth/closed/busy/callback behavior, no component swap or parity expansion. Parent Lily owns activation/no ETA/no repeat BOTH question. Task2 separately parked; task1 separately STOP pending Pi870 fixture-only recovery per Nova, not a task3 dependency or authorization. CI836 unchanged.

## Related narrower public Order request

- 2026-12-01 12:31:47 CST — Chris1046 ONE album1044–1046 explicitly requests Print/browser Save as PDF for an existing public Order link recipient. New `public-order-print-pdf-access.md` is a separately routed Nova UI slice; bounded source shows existing public Order already mounts current OrderPrintSheet but lacks clear Print action. This Task3 remains QUEUED/PARKED/authenticated portal unification only; no blanket activation, clipboard/token/audience merger or AR worksheet change. Full new scoped requirement delivered Nova MAIN successfully; no app-builder assignment by Lily or shipment claim.

## References

- Lily `workspace/threads/main/tasks/portal-document-actions/source-check-2026-11-12.md`: current source paths, actual controls, format/permission/audience differences, fingerprints and unknowns.
- Raw evidence `knowledge/files/feedback.md`, handles411/413 above.

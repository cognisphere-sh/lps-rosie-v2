# Keep related Job lines together without changing the work

- Status: staged — JR82 persistent-move contract still awaits Bhoumik (Telegram364 delivered). New Dec7 JR188 slice stages ONLY reliable Delivery identification for a dependent UI display rule; no need to solve JR82 persistence first. Dec7 B technical notice ACTUALLY delivered standalone1103 per Nova10:07:21/CLI1103; B NOTIFIED, not read/accepted/contract ready. No build/reorder performed.
- Route: bhoumik — saved-order and semantic identification contracts only; dependent display UI belongs to Nova.
- Raised: 2026-10-05 by Chris (via Nova, JR82 webchat81); independent Delivery-last evidence added2026-12-07 (via Rosie, JR188 web22)
- Updated: 2026-12-07 10:07:21 CST

## Problem

Chris wants two separately priced/requested Whale Tongue sizes next to each other at the existing smaller-size line's position. Current canonical Job line order follows stable item identity, and Nova's read-only audit finds no supported way to persist this specific move while preserving all identities and other line order. A display-only workaround would not provide durable ordering across reloads and readers.

## Evidence

- 2026-10-05 12:00:48 CDT — Chris JR82 webchat81, relayed by Nova12:02:17: existing line750, Whale Tongue 3×5G, and new line1137, 3×15G, should be adjacent at the existing5G position; move1137 immediately after750, preserve all other relative order/IDs/prices/quantities/data, no merge/recreate. Source handle `nova:chris:jr-82:webchat:81:2026-10-05T12:00:48-05:00` is explicitly a relayed summary.
- 2026-10-05 12:06:51 CDT — Nova completed the existing-owner read-only audit: canonical ID-ascending order, unchanged API/client mapping, no supported persistent line-order/move capability. Existing quote/snapshot readers also use ID order. Owner evidence: `../nova/workspace/threads/main/tasks/jr82-line-order-audit/notes.md`; raw handle `nova:main:2026-10-05T12:06:51-05:00:jr82-line-order-audit`. Lily has not independently queried/audited it. Current records remain unchanged.

## Dec7 Delivery-last: minimal independent identity contract

- **2026-12-07 09:59:08 CST:** Chris JR188 web22 (09:53:59) says exactly `delivery should be listed last.` Rosie direct09:57:24 supplies `/jobs?jr=188` Job-list context: ordinary Delivery2135 now precedes later-added plants2136–2138. No quote/copy/availability output involved, no operational reorder done. Broader service/quote/Order scope was Rosie's suggestion, not Chris's request. Raw primary `rosie:chris:jr-188:web:22:2026-12-07T09:53:59-06:00`; exact/context supplement `rosie:jr-188:2026-12-07T09:57:24-06:00:web22-source-context` is the SAME request.
- Rosie09:59:08 confirms ordinary requested-name `Delivery`, NULL size, demand1, generated default4225, AR146 binding; no special writer/typed marker/established naming convention known. Current bounded app HEAD b86e674 reads Job items ID ascending, filters/maps desktop/mobile directly, inserts ordinary new identities. DTO/documented schema and bounded migration identifier scan expose no reliable Delivery discriminator or saved row position. Default/selected candidates exist for all lines; NULL size or quantity1 is not identity. Source map `workspace/threads/main/tasks/delivery-last-ordering/source-and-scope-2026-12-07.md`; source-only, not deployed/runtime proof.
- **Precise B decision:** What authoritative Delivery identity can the existing Job display use? May the explicitly authored exact requested-name `Delivery` itself be the supported identity contract (including rename behavior), or is an existing stable semantic source available? Reuse current source if sufficient. No substring/candidate-description/NULL-size inference, private ID constants, default new enum/field/model/API/backfill/store or broader service classification. If a new semantic read/write contract is required, B owns it; Nova must not invent/implement DB semantics.
- **Minimal contract acceptance:** all writers/readers needed for this display can identify Delivery consistently without modifying row/candidate relationships or monetary/status/quantity/note values; non-Delivery stays non-Delivery even if its name/description mentions delivery; unknown identity is not silently classified. State what an intentional rename does. Preserve existing historical/AR/Order bindings and absence of unauthorized backfill. An existing authoritative contract that meets these outcomes resolves this dependency without new persistence.
- **Dependent UI:** `job-delivery-last-display.md`, DRAFTED Nova display-only. Once identity is settled, stably show recognized Delivery after the currently visible other Job rows across desktop/mobile/add/reload, preserving non-Delivery order and filter-selection. A local display partition can meet this without new saved positions, new writers/add semantics, canonical order change or JR82 concurrency/snapshot decisions. Do not make all JR82 open questions gates for this independent narrow outcome.
- No Chris re-interview or broad global manual-order policy decision needed. User asked Delivery last in Job list, NOT persistent all-view canonical ordering. Canonical API remains ID ordered; no quote/Availability/Order/AR/print/snapshot rewrite, broad services rule, JR183 Quote HOLD release or historical mass reorder authorized. Private IDs are evidence only.
- **Safe case handling:** no supported persistent one-job table move has been established. Rosie alone owns any origin-approved case action if an actual supported path is supplied. Otherwise leave the existing row intact. No delete/recreate, renumber/reinsert or production ID-based display patch. No Lily operation, B notification, Nova build assignment, ETA or ship claim.

## What JR82 should do

Provide a Bhoumik-approved supported way to retain a specific relative placement within one Job without changing the work itself. Start from the existing canonical ID-ascending order, not plant-name sorting or a guessed visual order. For JR82, move only the existing15G Whale Tongue line immediately after the existing5G line at the latter's current position; all other lines retain their relative order.

Keep the two lines separate, with stable identities and all content, quantities, prices, candidate/supplier bindings and history intact. The resulting canonical order must survive reloads and API reads and safely coexist with other edits or appended lines. Changing position alone must not act as a quantity, sourcing-selection, availability/status, pricing, demand or customer-send event.

This stages the business outcome and necessary supported persistence path, not Nova's proposed architecture. No general drag/drop UI is requested or authorized by this case.

## JR82 acceptance criteria

- Starting from JR82's existing canonical baseline, line750 remains at the5G position and line1137 appears immediately after it; removing1137 from before/after comparisons leaves every other line in exactly its prior relative order. The two Whale Tongue sizes remain separate lines.
- Reopening/reloading the Job and reading its canonical line list returns the approved new relative order, not a temporary local display workaround. Other Jobs and Jobs without an authorized move retain their existing baseline order.
- Before/after comparison confirms stable identities and unchanged plant/request evidence, size, quantities, prices, totals, notes, candidate bindings, stock/status values and prior history. No merge, recreation, deletion/reinsertion or ID substitution occurs.
- A position-only operation does not invoke business candidate/status synchronization, send a supplier/customer message, change demand or trigger a sourcing/pricing workflow.
- Concurrent line-content edits are preserved and concurrent moves/appends cannot silently lose/duplicate lines, discard edits or overwrite a later ordering decision. Any conflict has a clear safe outcome, rather than reporting success against a stale baseline. Append placement follows Bhoumik's explicit contract.
- Displayed user sorts are distinguished from canonical order; the scoped case move does not silently reset saved presentation preferences or replace canonical placement with alphabetical sorting. How an active user sort displays the moved lines is stated in the approved contract, not inferred.
- Bhoumik explicitly determines inactive-line handling, customer/quote ordering, existing versus future snapshot behavior, and position-change timestamp/audit semantics before implementation. Existing evidence/snapshots are not silently rewritten, and adopting line order does not accidentally redefine business activity/update-time meaning.
- The supported path and these checks are verified by the responsible owner before Rosie applies the origin-approved JR82 move. Neither staging nor source changes alone count as the completed reorder.

## Out of scope

- A generalized row drag/drop editor, new sorting controls, or broad table-preference feature.
- Reordering other Jobs, regrouping plants, moving the5G line to a new group/location, alphabetical fallback, whole-list reordering by inferred intent, or hardcoded JR82/line-ID behavior.
- New fields/values for money, quantities, statuses, stock, candidate selection or request evidence; changed send/customer-publication permissions.
- Identity replacement, merging, deletion/reinsertion, recreation, demand duplication, loss of bindings/history, or retroactive rewrite of quote/snapshot evidence.
- Approving Nova's architecture recommendation, schema design, migration or implementation; work remains Bhoumik-owned/staged.
- Reopening unrelated held table/header/AR UI work or treating saved column ordering as persisted row order.

## Assumptions

- This is one explicit relative move, not permission for general grouping or a new ordering workflow across all Jobs.
- The reported canonical ID-ascending order is the initial baseline; no Lily-created full-line sequence or guessed current-user sort is supplied.
- Chris approved the desired JR82 placement, not new DB/workflow design. Origin approval and case communications stay on jr82.

## Open questions

- **Bhoumik — JR82 only:** approve/define the minimal supported persistent-order path and its concurrency/append contract; decide inactive-line treatment, canonical versus active user-sort behavior, customer/quote/snapshot ordering, and timestamp/audit semantics. These are design/workflow gates, not another Chris diagnostic question.
- **Bhoumik — independent Dec7 Delivery display:** settle only the authoritative Delivery identity/rename contract above. Exact existing naming authority or an existing semantic source may suffice; no new schema mandated. Dec7 actual B technical notice1103 delivered per Nova10:07:21/CLI1103; NOTIFIED, not read/accepted/contract ready. Parent owns follow-through; old Telegram364 was JR82, not this notice.
- **Responsible owner after Bhoumik's decision:** verify the supported path and preservation criteria, then coordinate the already-approved case action on jr82. No Nova implementation or workaround is assigned by this requirement.

## Handoff log

- 2026-12-07 10:07:21 CST — Nova MAIN owner reports ACTUAL ONE human technical notice DELIVERED standalone1103 in original Nova group-1004330045748 tagging @bshah42, actual CLI message_id1103; no fake user reply or private case IDs/rows/prices. Scope ONLY authoritative Delivery identity/rename contract; reuse current source/no default field/enum/position/backfill/subsystem/JR82 persistence gates. B now NOTIFIED, not read/accepted/contract-ready/built. Dependent UI DRAFTED, no builder/reorder/DB action/ETA or held-scope release. Parent owns follow-through; actual future result Rosie jr-188 WEB only. Raw receipt captured once in dependent case, reference here. Parent delta actually delivered/CLI ok:true; no second courier.
- 2026-12-07 10:03:44 CST — Nova MAIN confirms FULL dependent brief READ; no verified Delivery identity contract known beyond ordinary row evidence. Exact B identification/rename gap remains, NOT all JR82 persistence gates or new subsystem default. No builder/source-audit/DB/code/QA/reorder/courier/TGACK assignment/action. This internal receipt does not notify B. Parent final source/AC/decision/actual-delivery report delivered Lily MAIN/CLI ok:true; human B follow-through remains parent's, original eventual result Rosie jr-188 WEB. Raw owner receipt captured in dependent UI case, reference only here.
- 2026-12-07 09:59:08 CST — New JR188 Delivery-last source/context and authoring facts obtained internally from Rosie; added narrow semantic identification dependency here, not a duplicate saved-order ticket or mandatory position subsystem. Dependent `job-delivery-last-display.md` drafted; full contextual requirement BODY/source paths/AC ACTUALLY delivered Nova MAIN (CLI delivered/ok:true), NOT implementation-routed or a courier request. Parent owns B human notification; no new notification/read/decision, build/reorder/ETA/shipment claimed. Original follow-through Rosie jr-188 WEB; unrelated holds unchanged.
- 2026-10-05 12:02:39 CDT — Specific desired outcome captured/watch pending Nova's existing investigation; no Lily duplicate audit/action or UI build route.
- 2026-10-05 12:07:12 CDT — Parent supplied Nova's12:06:51 completed finding; existing supported APIs cannot safely persist the desired move. Promoted to focused Bhoumik-staged requirement, no implementation design adopted.
- 2026-10-05 12:07:20 CDT — Lily main confirms Telegram364 delivered Bhoumik the staged decision: current ID ordering/no supported persistent move, records unchanged, no UI build. Requirement remains staged awaiting that decision; no second question, builder assignment or Lily task external send.

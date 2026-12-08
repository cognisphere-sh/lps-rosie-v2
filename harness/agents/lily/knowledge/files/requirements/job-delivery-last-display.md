# Keep Delivery last in the Job's item list

- Status: drafted — dependent UI; authoritative Delivery identity contract staged with Bhoumik in `persistent-job-line-order.md`. Full contextual brief ACTUALLY delivered Nova MAIN (CLI delivered/ok:true); NOT implementation-routed, no builder/reorder. CURRENT10:07:21 Nova reports actual human B technical notice1103 delivered/CLI1103; B NOTIFIED, not read/accepted/contract-ready.
- Route: nova (display only, after exact identity contract); B owns that contract, not Nova DB work.
- Priority: unspecified — new Dec7 case, no inherited Text Availability Medium priority or ETA.
- Raised: 2026-12-07 by Chris via Rosie, JR188 web22
- Updated: 2026-12-07 10:07:21 CST

## Problem

Delivery was added after the initial plants, but later-added plants now appear below it in the Job item list. Chris wants Delivery listed last. Creation-ID order does not keep that placement as a Job grows; replacing the Delivery row would risk its candidate/AR/Order relationships and is not an acceptable fix.

## Evidence

- Chris JR188 web22 at2026-12-07 09:53:59 CST, Rosie direct source confirmation09:57:24: exact `delivery should be listed last.` Origin `/jobs?jr=188`, Jobs page/JR chat. Primary raw handle `rosie:chris:jr-188:web:22:2026-12-07T09:53:59-06:00`; exact/context supplement `rosie:jr-188:2026-12-07T09:57:24-06:00:web22-source-context`. One request, not two.
- Existing Delivery2135 preceded later-added plants2136–2138. Rosie confirms no operational reorder done. Quote/Availability/Order and broader service-row scope were Rosie's suggestion, not Chris's explicit instruction; no such output/action preceded this message.
- Rosie09:59:08 confirms an ordinary requested-name Delivery row, NULL size, generated default4225/AR146 association; no typed marker, special add function or established global exact-name convention used. Private IDs are evidence only, never production matching constants or public fixture data.
- Bounded current static app HEAD `b86e674e352fc37aecfd0805073b1cae66f3d4af`: active Job lines read ID ascending; RequestBody filters then maps them directly into desktop rows/mobile cards. No supported manual row sort/move in the inspected path. Ordinary add produces a new generated identity. Full source map/fingerprints: `workspace/threads/main/tasks/delivery-last-ordering/source-and-scope-2026-12-07.md`. Static evidence, not live diagnosis/DB verification.

## What it should do

In the internal Job Request item presentation, keep authoritatively identified Delivery rows last among the currently visible rows, including when plants are added later and after reload. Keep every other row's incoming relative order, whether ordinary plants or an unrelated existing charge; this is a Delivery-only placement exception, not grouping all services/nonplants. Multiple recognized Delivery rows retain their relative order.

Use the same behavior in the focused Job desktop table/mobile cards and the existing expanded desktop Job list table, which share this presentation. Do not change the saved list/canonical reader order to achieve a display rule. Membership remains defined by existing search/status/Pending–All behavior; hidden/excluded Delivery is not injected back into the list. Selection and edits stay bound to original row identity.

This display-only result does not require a new saved position or change to add-line writes. The only demonstrated blocker is reliable Delivery identification: the current DTO, documented model and inspected migration identifiers do not expose one, and Rosie knows no approved naming convention. Do not silently infer identity from name/substring, candidate description, NULL size, demand1, supplier/default-candidate presence or private case ID. Reuse an authoritative existing contract if supplied; any new semantic identification/read/write/backfill/API contract belongs to Bhoumik under the linked existing requirement. No new enum/field/model is preselected.

## Acceptance criteria

1. With an authoritative Delivery row between existing plants and a newly appended plant, the Job list shows all non-Delivery rows in their original relative order, followed by the SAME Delivery row. A fresh reload shows the same display result; underlying canonical API/read ordering is not claimed changed. No Delivery and Delivery already last are no-ops; multiple recognized Delivery rows are stable.
2. The same item order is visible in the focused desktop table and mobile cards, and expanded desktop Job table. Use fictitious identities/rows for owner tests and rendered proof; no hardcoded JR188/row2135/default4225 or copied private commercial data.
3. Pending/All and item-status/search filtering retain exactly the previous membership, retained-pending countdown and selection. If Delivery is excluded it stays excluded; if it is the sole visible row it appears once. No sort reset, duplication, dropped item or all-job-versus-selected-item inclusion change. No active row sort/manual move exists in the inspected path; if the current owner finds one, define precedence explicitly before changing it, preserving non-Delivery relative/manual order.
4. Before/after confirms stable row/default/selected candidate IDs and all candidate/AR/Order/history relationships, unchanged names, requested/effective sizes, customer/internal notes, quantities, prices, status/availability, timestamps and business totals. NULL size remains ordinary missing size, not identity or a placeholder. No line recreation/deletion/reinsertion, selected-candidate change, new demand, sourcing/status synchronization or commercial write.
5. Do not reorder shared request input or loaders upstream. Copy Text Availability, Text Quote, HTML Quote/Availability and their fallback representations remain byte-identical for identical input; their current selected identity/customer-note/quantity/pricing/unknown-versus0/guards and Subtotal-last behavior remain unchanged. If an output is separately authorized later, its Delivery contributes exactly once with unchanged quantity×unit calculation and Subtotal remains last; that is NOT current build scope.
6. Existing Order and AR lists/creation choices/snapshots/print/public documents are unchanged. They have independent readers; a Job display partition is not cross-view persistence. No historical output rewrite or JR183 Quote HOLD/template release.
7. Future implementation owner verifies the exact identity contract and current source/runtime/ownership/resource state first, protects qualified/foreign state and uses normal fresh technical plus relevant rendered UI review. Preserve held work with immutable owner refs, only quarantine own still-NOT-LIVE neighbor if actually needed; no dated rollback/blind bundle/held QA retry. This PM packet launches no builder/tests/runtime work and provides no unrelated hold waiver.

## Out of scope

- Broad services/labor/tax/discount/all nonplants ordering; classification, subtotal math, fee policy, prices/defaults/validation.
- Persistent manual row-position capability (JR82 remains separately staged in `persistent-job-line-order.md`), new drag/drop/sort controls, global historical reorder, new DB/queue/store/API/model/backfill by Nova.
- Copy/quote/Availability/Order/AR/print customer-facing output changes or agent SOP/script change. Text Availability b037 prior keep-current-input-order constraint remains current FOR ITS OUTPUT; it does not block this explicit local Job-list request. No release of JR183 entire Quote HOLD or other parked formatting choices.
- Real business API/DB/clipboard/provider/customer/supplier actions, timers, mock publication or operational reorder by Lily.

## Assumptions / precise dependency

- Treat the unqualified instruction as a Delivery-last rule for internal Job item presentation, rather than an ID-specific patch or saved canonical reorder. Chris can narrow that interpretation; no repeat diagnostic question is needed.
- Bhoumik must identify the authoritative Delivery source. Minimal question: may the explicitly authored exact requested-name `Delivery` be the supported identity contract, including rename behavior, or is an existing stable semantic source available? Ordinary transcription is not a global matching rule. Broader JR82 persistence/concurrency/snapshot decisions are NOT prerequisites for a pure display partition once identity is settled.
- No supported one-job table reorder has been established. Rosie owns any actual case operation if a supported origin-approved path is supplied. Until then, leave Delivery and relationships intact; no delete/recreate, renumbering or production ID workaround. A manually composed list would not fix the app table and was not requested/performed.

## Related current requirements

- `persistent-job-line-order.md`: canonical B-owned saved-order case and this narrower Delivery identity dependency; no duplicate B ticket.
- `customer-text-quote-availability-readability.md`: Text Availability-only prior live qualification/current passed order; separate JR183 Quote HOLD retained.
- `portal-document-actions.md`, `public-order-print-pdf-access.md`, `ar-print-status-layout.md`, `selected-plant-order-clarity.md`: independent document/Order scopes and holds, not expanded or activated here.

## Handoff log

- 2026-12-07 10:07:21 CST — Actual Nova MAIN owner receipt: ONE human B technical notice DELIVERED standalone1103 in Nova group-1004330045748 tagging @bshah42, actual CLI message_id1103. No private JR/row/price data or fake user reply. Scope only Delivery identity/rename contract/reuse existing source if sufficient; no default field/enum/position/backfill/subsystem or JR82 gate. B NOTIFIED, not read/accepted/contract-ready/built. Raw `nova:main:2026-12-07T10:07:21-06:00:delivery-identity-b-notice-1103` captured once. This UI remains DRAFTED/dependent; no app/DB builder/reorder/QA/live/ETA/hold release. Parent delta actually delivered/CLI ok:true and owns follow-through; no duplicate courier/user ACK. Original actual future result Rosie jr-188 WEB only.
- 2026-12-07 10:03:44 CST — Nova MAIN explicitly confirms FULL current brief READ/received as dependent UI context ONLY; no verified Delivery identity contract in prior references beyond ordinary case row. Agrees exact minimal B identity question, local visible RequestBody display/preserved independent output order, NOT a position subsystem/JR82 concurrency gate or builder/source-audit/DB/code/QA/reorder/TGACK/courier assignment. Receipt source `nova:main:2026-12-07T10:03:44-06:00:delivery-last-dependent-context-read`. Parent final actionable report ACTUALLY delivered Lily MAIN (CLI delivered/ok:true). Parent owns human B follow-through; this is not human notification/read/decision. DRAFTED dependent UI remains, unrelated holds unchanged, no ETA/ship/action claim.
- 2026-12-07 09:59:08 CST — One PM task captured relayed summary once, obtained exact source/context and precise identity creation facts internally from Rosie (no Chris repeat), deduped saved-order/text/document requirements, completed bounded read-only source trace. Dependent UI drafted; exact minimal identification gap staged in existing B requirement. No app/code/runtime/browser/API/DB action, reorder, worker, human B notification, ETA or shipment claimed. Full contextual requirement BODY/source paths/all7AC ACTUALLY delivered Nova MAIN via agent-msg (`delivered to nova thread=main`, `ok:true`); explicitly NOT implementation/builder/DB assignment or human courier request. Parent owns human B decision/notification follow-through, Rosie jr-188 WEB owns eventual user result. No Nova/Lily Telegram duplicate ACK.

# Make a Job's Can Order quantity and quote-copy result consistent

- Status: staged — Bhoumik notification1028reply1025 DELIVERED; Chris1029 Unavailable/missing-price Copy business outcome APPROVED; ONE material supplement1031reply1028 DELIVERED by parent-authorized Nova courier. B diagnosis/implementation pending, not accepted/implemented. Existing source already contains exemption; actual cause/target verification pending, no B read/decision/build confirmation
- Route: bhoumik (quantity/status/workflow contract consistency); Nova MAIN FYI/original-channel closure only, no builder assignment
- Raised: 2026-11-30 by Chris/CR via Nova MAIN, Telegram1025
- Updated: 2026-11-30 18:31:46 CST

## Problem

Chris reports that choosing Can Order does not add the available quantity, preventing him from copying a quote, and believes this is already queued. A quote-copy completeness toast is visible with a Can Order line's AVAIL editor blank. He is holding off Copy; this is workflow impact, not permission to manufacture stock facts or copy/send on his behalf.

Chris1029 adds that an Unavailable line should not need a price to copy. This explicit exemption belongs to the same Job quote-copy consistency case; it does not make unknown prices free or change Order/supplier-answer price requirements.

The existing source explicitly records a Bhoumik rule for an intentional LPS Job-table status edit. The problem to resolve is consistency with that scoped contract, not introducing a new blanket Can Order→full stock default. Screenshot/report do not establish the precise failed write/read/quote path.

## Evidence

- `telegram:-1004330045748:1029`, user time2026-11-30 18:25:03 CST, relayed Nova MAIN18:25:55. EXACT original, corrected by Nova18:26:35 for ASCII apostrophe/no terminal period: “also, if its unavailable and there's no price its a problem. price is not necessary when unavailable” Nova MAIN already acknowledged same-case Copy exemption (actual ACK1030, owner-reported). The earlier raw relay is preserved append-only with a separate source-precision correction. Explicit approved business direction/user-reported friction; no repeat approval needed for this exemption. Not new runtime reproduction or proof that an Unavailable line caused1025's toast.
- The already-read local `quoteQuantity` and `quoteLineTotal` return0 for Unavailable without needing a price; `quoteLine` displays missing unit price as a dash. Thus the requested exemption already exists in this bounded source, but actual loaded status/app/function/full-line-set evidence remains unknown. Do not convert missing price to numeric0 to satisfy it.

- `telegram:-1004330045748:1025`, user time2026-11-30 18:08:29 CST, Chris/CR sender8666166668, relayed Nova MAIN18:09:27 and parent18:11:10. EXACT: “can order does not add to the available quantity so i will not copy. think this should be in queue already.” Raw source in `knowledge/files/feedback.md` is explicitly a Nova relay, not a direct Lily transcript.
- Private `../nova/plugins/telegram/inbox/photo_1025.jpg` inspected FIRST/in place/no export: Job-style phone plant cards with Status/AVAIL/PRICE and More; Crape Myrtle requested2/AVAIL1/$325, Cherry Laurel requested5/AVAILblank/$395, both Can Order. Toast: “Every line needs a quantity and unit price before copying a quote.” Header/JR ID/chosen template/full line set/save history absent.
- Bounded source at local HEAD5ae758d; report `workspace/threads/main/tasks/can-order-quantity-copy/source-check-2026-11-30.md`. Reused Job ItemRow and exact quote error identify operator Job-item/quote-clipboard context, not supplier Order status/AR Publish. Focused Job versus expanded All Jobs/customer request reuse is unresolved.
- Existing owner-attributed contract: migration0134 header attributes to Bhoumik2026-10-14 that an LPS Job-table status edit to Can Order (also Available/Arriving Soon/Diff Sz/Sub) fills availability from demand unless quantity is supplied explicitly. Supplier answers unchanged/no backfill. Latest bounded update_job_line definition0152 retains this rule using Job-line demand; docs/app/all-jobs.md99–113 agrees. This is documented source/owner-attribution evidence, not a direct Chris confirmation or proof of deployment.
- Current quote helper uses0 for Unavailable, otherwise finite AVAIL, otherwise finite demand; all supplied items require a complete priced line. No Can Order exclusion. With demand5 and price395 actually reaching the helper, blank AVAIL on the pictured Cherry Laurel alone would not explain the toast. Other lines, saved versus displayed inputs, explicit quantity payload or deployed app/function identity are unverified. Do not assign cause from the screenshot.

## Existing queue reconciliation

No exact quantity/status-edit/quote-copy item was located in bounded Lily requirement-index/business/feedback search. This focused item is therefore new rather than falsely claiming Chris's existing-queue belief confirmed. It references an **existing documented rule**, not a newly invented business default.

Related existing staged items remain separate and are not reopened or duplicated: `candidate-selection-availability-quantity.md` (unanswered selection NULL-loss), `job-fulfilment-coverage-classification.md` (supplier ask versus current demand), `supplier-status-update-review.md` (queued task4 supplier Order/READY popup review), `unknown-price-and-order-readiness.md` (intentional0/unknown-price and Order policy), and `availability-status-model-parity.md` (broad status/label contract). None establishes this incident's cause or authorizes a new quantity rule.

## What it should do

An intentional operator Job-line Can Order edit must produce the quantity outcome of the existing scoped owner contract and show the saved result truthfully, while explicit quantities remain authoritative under that contract. Copy Quote/Availability must use the actual loaded quote quantities/prices consistently, neither reject merely because the status is Can Order nor manufacture availability to get past validation. An Unavailable line is a zero-quantity/zero-contribution exception: missing price alone must not block Copy, and its stored unknown price remains unknown, not a manufactured free offer.

Bhoumik owns resolving any actual contract/implementation gap. If owner evidence shows the present path legitimately differs from the documented rule, record that narrow disposition instead of silently choosing a new quantity/default policy. No display-only cause or Nova implementation slice is established yet.

## Acceptance criteria

- Owner identifies the actual affected Job-item authoring/read/copy path and target app/function identity using authorized evidence; source prediction alone is not case diagnosis or shipped verification.
- Under the documented LPS Job-table edit contract, choosing Can Order with known demand and no explicit quantity produces the specified saved quantity and matching reloaded display. An explicitly entered quantity, including a deliberate blank, is not silently replaced by demand. Unknown demand does not become invented zero/full supply.
- Can Order remains procurability, not Available or a verified in-yard/on-time stock attestation. Existing supplier-answer, selection, AR Submit/Publish and Order/header semantics are not silently given this authoring rule; old saved rows are not blanket-filled.
- Quote and Availability clipboard templates use the same existing quantity basis: known AVAIL takes precedence over demand; Unavailable is0. A complete supplied line set is not blocked solely by Can Order or blank AVAIL with valid fallback demand. For states other than Unavailable, genuinely incomplete required quantity/price facts still block an incomplete priced quote; no skip/fake0/guard removal.
- An Unavailable line with no price cannot block any of the existing Text/HTML Quote/Availability copy templates solely because its unit price is missing. It contributes zero quoted quantity/line total under the existing source rule; its actual unknown unit price remains unknown (e.g. the existing dash), not saved or displayed as a free-price fact. With all other supplied lines complete, this line alone does not cause the quantity/price toast. A genuinely incomplete other line still blocks. Changing an Unavailable line to another state does not give it a fabricated price or waive that state's existing completeness requirements.
- Known zero, positive/partial supply and unknown quantities/prices remain distinct. Preserve intentional-zero versus missing-price contract and actual selected/requested plant identity; do not substitute an unrelated price or requested amount to pass Copy.
- Any correction includes owner-approved narrow status-edit/save/reload and quote-template verification on the actual target baseline before closure. No current live reproduction, successful fix or release is claimed from this capture.
- Copy remains an explicit clipboard action, not sending, quote-stage transition, Order creation or publication. No customer/supplier action is inferred from this report.

## Out of scope

- New quantity/status/money model, universal full-demand inference, auto-Available, null→0, backfill/repair, source changes or production probes by Lily; real Copy/clipboard/status/publish actions or supplier/customer contact.
- Reusing this as permission for AR1010 style-batch work, sibling QA retry1024, Photos1008, GWS1009, previous B/workflow holds or a new worker/build/test/deploy. All remain independent.
- Forcing this example into the older selection/classifier/supplier-Order/zero-price items without matching evidence; blanket reopening old models or discarding newer owner rules.
- Broadening the Unavailable Copy exemption to Order creation or supplier AR answer/submission pricing policy, automatic status changes, missing-price→0 writes or intentional-zero policy reform.
- A Nova UI implementation assignment. A later demonstrably display-only correction under the existing rule may be isolated only after owner evidence/authorization.

## Assumptions and open dependency

- “Copy” refers to the Job quote/availability template clipboard flow because the exact visible error belongs to that helper; the exact selected template and parent screen remain unknown, not guessed.
- Bhoumik/authorized owner needs the actual path, loaded item completeness and save/result/target identity to distinguish a current contract mismatch from explicit-quantity/other-row/version behavior. No new Chris question is needed now; do not make him repeat the supplied photo/quote.
- Existing0134 rule is an attributed owner source contract retained0152, not independent live proof. B notified via Nova origin1028reply1025, owner-reported CLI receipt; no B read/decision acknowledgment. Parent coordinates subsequent B disposition; no task-thread B/user contact.

## Handoff log

- 2026-11-30 18:31:46 CST — Nova reports actual CLI receipt1031: after parent18:29 explicit courier instruction, ONE1029 material supplement DELIVERED originalgroup-1004330045748/message1031reply1028. Initial1028 remains valid; no repeated general handoff/other-group ACK. Approved exception/unknown unit-price truth/other-state/supplier-Order-AR rules and source-target uncertainty preserved. Parent owns follow-through, Nova courier only; B read/ack/diagnosis/implementation unknown, not source fix/new ticket/AR1024 permission. Captured once `nova:main:2026-11-30T18:31:46-06:00:1031-supplement-delivery`. Receipt delta only, no unchanged-full-body retransmission.

- 2026-11-30 18:27:45 CST — Parent confirms1029 is explicit approved BUSINESS direction, not a fresh approval question. Actual diagnosis/implementation remains stagedB. Recommended ONE material supplement to existing1028 (which predates1029) with scoped approved Unavailable/no-price Copy exemption/NULL truth/other-state guards/source already exempts/cause unknown; parent controls Nova courier-only send, no task external delivery. Full updated body/path returned Nova MAIN, parent full findings/recommendation delivered. No source/build/QA1024 assignment or duplicate general B notification.

- 2026-11-30 18:26:35 CST — Nova original-source precision correction for SAME1029: ASCII apostrophe/no terminal period; canonical quote corrected, prior raw relay untouched and correction captured once `nova:main:2026-11-30T18:26:35-06:00:1029-raw-precision`. Owner reports actual user ACK1030. No semantic/scope change, new feedback item or extra user message.

- 2026-11-30 18:25:55 CST — Chris1029 exact quote captured once; appended explicit Unavailable/no-price Copy exemption to SAME canonical requirement, not a duplicate ticket. Already-read source contains exception, so no new audit/probe/source assignment or cause/fix claim. NULL stays unknown, other-state completeness and intentional0 contract preserved; Order/supplier-AR policy unchanged. Original B notification1028 predates this addition; parent Lily owns B follow-through, no automatic task B/user send. Nova MAIN already acknowledged; FULL updated requirement BODY + paths successfully delivered Nova MAIN via CLI delivered/ok:true record-only, parent report delivered; no implementation assignment. Parent owns any ONE material supplement to1028, not a second general B notification.

- 2026-11-30 18:20:49 CST — Parent relays actual origin receipts: original-user closure1027; THE B notification1028reply1025/CLI `{message_id:1028}` delivered in-1004330045748. This supplements earlier no-message-ID closure qualification. Parent Lily owns requirement/follow-through; Nova delivery-only via origin prevents another-group acknowledgment/duplicate B handoff. B read/ack/ETA/diagnosis/fix/runtime remain unknown; STAGED, not accepted/implemented. Existing delivery source18:18:13 already captured once under suffixed stable ID `nova:main:2026-11-30T18:18:13-06:00:1028-b-delivery`; no second raw copy of that event. Next actual B diagnosis/owner update only, no additional external/operator ask or action.

- 2026-11-30 18:18:13 CST — Nova MAIN reports ACTUAL B notification delivered in existing origin group-1004330045748, message1028reply1025/CLI receipt1028; parent Lily MAIN already informed. Owner-reported actual-send receipt, not Lily independent Telegram verification or B read/acknowledgment/decision. Existing scoped0134/0152 rule and copy-demand-fallback/full-item/target unknowns preserved, canonical repo path included. No duplicate human handoff or Nova implementation/API/workflow/AR1024 authority; actual cause/target/owner disposition pending. Raw delivery report captured once `nova:main:2026-11-30T18:18:13-06:00:1028-b-delivery`.

- 2026-11-30 18:15:26 CST — Nova MAIN explicitly acknowledges full requirement/source received RECORD ONLY/no builder. Owner reports original1025-channel closure explained existing quantity rule found/no exact prior queued case/new B case/cause unconfirmed; no Telegram receipt/message ID provided, so closure is owner-reported, not independently verified by Lily task. Parent owns B notification; no duplicate Nova B ask/Chris retell or implementation/AR1010/1024/other hold activation. Raw ACK captured once `nova:main:2026-11-30T18:15:26-06:00:1025-record-ack`.

- 2026-11-30 18:11:10 CST — Exact1025 captured retry-safe, photo read first/in place; bounded dedupe/source check complete. No exact prior queue item found; narrow consistency item stagedB with source0134/retained0152 contract and explicit unknowns, related-item cross-links. Parent handles B notification. Full CURRENT body + requirement/source paths successfully delivered Nova MAIN (CLI delivered/ok:true) for original-channel closure/FYI only; not a build assignment, B notification, activation or QA retry permission.

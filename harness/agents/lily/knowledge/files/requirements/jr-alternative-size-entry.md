# Add the size we actually have on the JR line

- Status: staged · requested outcome approved by Chris425; Pi430 owner-part target interpreted as 2026-11-23 IST, narrow safe-save contract still pending Bhoumik; no overall UI ETA, implementation completion or shipment confirmed
- Route: bhoumik · same-line alternative creation/source/status/quantity contract; dependent UI/UX belongs to nova after that contract is cleared, not yet routed
- Raised: 2026-11-21 by Chris via Telegram
- Updated: 2026-11-22 22:02:21 CST

## Problem

While updating a JR, Chris commonly has a different available size from the customer's request. The JR status menu can say Diff Sz/Sub but cannot record a new structured actual-size offering. Selecting an existing alternative works; when it is absent, neither changing the requested size nor typing a note safely creates the offering that a later quote or Order would use.

## Evidence

- Chris423, 2026-11-21 14:53:29 CST, exact: “whats the proper work flow for this common experience. I am updating status in JR and the customer ask for one size but we have a different size..” Raw `telegram:-1004474937526:423`. Private photo read in place: JR Request items/mobile, Status/Avail/Price and More; not an AR substitute form.
- Parent delivered Telegram424 reply423: preserve requested size/quantity; More → Candidates → Select for this line for an existing actual-size candidate; missing candidate currently requires Rosie; actual offer gets its real availability/price. Selected quote offering is not customer acceptance. Parent-confirmed delivery 2026-11-21 14:56:48 CST.
- Chris425, 2026-11-21 14:59:08 CST, exact: “can we fix the gap”, directly replying to that explanation. Raw `telegram:-1004474937526:425`. This explicitly requests fixing direct JR entry, not merely more instructions.
- Bounded source-only capability check: existing representation supports same-line separate structured alternatives, but current browser candidate actions do not create one. Existing AR creation/answer routes have different stock/status/answer/selection/communication effects and are not a safe shortcut. Details: `workspace/threads/main/tasks/jr-alternative-size-guidance/source-capability-2026-11-21.md`. No live deployment/record behavior verified.

- 2026-11-22 22:01:45 CST — Parent relays actual Telegram430, chat `-1004474937526`, SenderId `7640518829`, SenderName **Pi**, exact ASCII text **I'll do it today**. No ReplyToMessageId supplied. Stable sender matches earlier same-chat Pi375/377 records; the narrow B-owner-save-part scope is inferred from immediately preceding429 target-date question, not an explicit reply link. “Today” is interpreted in the owner's IST context as **Mon2026-11-23**, not Sunday Chicago and not whole UI completion. This is a target statement, not delivered contract/code/build evidence.

## What it should do

Let an internal JR user add the actual available size as an alternative on the same requested line, without rewriting the customer's request or a prior offer. Show which plant and supplier the new offering belongs to, collect the actual size and whatever stock/price facts are known, then save it visibly as a separate offering. Saving does not replace the current selection; Chris can intentionally select it for the quote using the existing selection action.

The entry's precise label and layout are design choices; **Add available size/alternative** is a proposed affordance, not approved final copy. Preserve the current distinction between an independently supplied alternative and a supplier-reported substitute; different size alone must not force an old blanket Diff Sz/Sub rule. LPS-known information must not be presented as a supplier's submitted answer.

## Acceptance criteria

- On a JR line, the user can enter a new alternative size directly, without leaving to change the original request or manufacture an AR response. The requested plant, size and demanded quantity remain unchanged.
- The actual offering has its own structured plant identity and size, not a size buried only in a note/description. Same-plant entry may prefill only an unambiguous plant identity visibly; ambiguous plant/supplier is explicitly resolved, not guessed from the selected candidate, first supplier, price or fuzzy alias.
- Actual available quantity and unit price belong to that offering. Unknown quantity/price remain unknown; neither requested quantity nor the original size's price is silently copied as stock/price evidence. Missing price is not zero; genuine known zero remains distinct under the existing money contract. Any status-dependent behavior affecting these facts must first be explicitly cleared in the Bhoumik contract below.
- The source of entered facts is represented honestly under the approved narrow contract: internal/LPS entry is not fabricated supplier confirmation, answer text, submission time or customer acceptance. No new source field/model is prescribed.
- Explicit save creates a distinct same-line offering and displays the saved structured identity, supplier and known commercial facts. Current selection remains unchanged until the user intentionally chooses the new offering. Merely saving/choosing it does not mean customer acceptance, create an Order or send/share anything.
- Original/default candidate, prior alternatives, supplier asks/answers/notes and AR bindings remain intact. Saving a new alternative does not attach it to an AR, reopen/submit an AR, clear existing answers, edit an old offering, auto-select the cheapest/sole alternative or merge conflicting evidence.
- Cancel makes no record change. A validation/save/read failure is clearly unsaved or unconfirmed, keeps the user's recoverable draft and does not display a successful saved/selected offer. Retries after uncertain success must not silently create duplicates; an existing matching offering is shown for deliberate choice rather than overwritten or silently merged. A stale request/selection change cannot redirect the save to another line or supplier.
- Only authorized internal users may perform the action, within the existing relevant Job/candidate/supplier protections. Wrong-job/line/supplier, invalid identity or invalid numeric values are rejected without changing the request, old candidates or selection. No partner/public permission expansion.
- Before later build/release, the owners verify the agreed write contract and focused UI states: existing/no alternative, ambiguous supplier/plant, unknown/zero/partial commercial facts, cancel/failure/uncertain retry and deliberate later selection. Existing safety/resource/auth/release holds remain in force; no current runtime/test proof is claimed.

## Out of scope

- A universal candidate identity editor, original-ask cloning/overwrite, AR alternative-answer redesign, note parsing into size, new plant equivalence/alias policy or broad schema/provenance architecture.
- Global status/default-stock rules, forced Diff Sz/Sub for every different size, supplier attestation from internal entry, automatic quote/customer acceptance, Order/send/share or an extra approval-before-selection gate.
- Activating parked JR160 requested/selected visibility work, AR145, Order870, CI836 or All Jobs STOP2 QA; changing their source/release permissions. This is a distinct new-alternative entry request.
- Operational record creation/correction, customer/supplier contact or SOP changes by Lily.

## Assumptions

- Chris425 approves fixing the stated gap, not a particular modal, schema, status/source classification or automatic-selection policy.
- Reuse the existing same-line candidate representation and later selection capability where they fit. A minimal new write/API contract is needed; no evidence calls for a new table/model or general workflow redesign.
- No independently useful UI-only creation slice is established before that write contract is cleared. UI ownership remains Nova, not authorization for Nova to invent backend/workflow semantics.

## Open questions

- **Owner-part target received; safe-save contract still due:** Pi430 “I'll do it today” follows429's narrow save/API target-date question. Contextual interpretation: Bhoumik's remaining save-rule/API part targeted for **2026-11-23 IST**; scope/timezone interpretation is explicit, because430 has no reply-to link or deliverable detail. Do not repeat the date question or promise whole UI completion. Await actual narrow contract/API handoff; target alone does not define its source/status/unknown-stock behavior, deliver code or activate Nova. No overall completion date is confirmed.
- **Bhoumik:** clear the smallest guarded internal same-line alternative-create operation using the existing representation, including truthful LPS-known source/status and actual quantity/price handling. Current Available status behavior fills demand, while Chris's known different-size availability does not independently establish quantity or price. Specify how the new entry preserves unknown facts without redefining existing answers or manufacturing supplier confirmation. No broad architecture decision is requested.
- Bhoumik contract decision remains pending. Parent confirms staged handoff Telegram426 reply425 delivered and Nova MAIN requirement/source FYI delivered (not implementation/API assignment). Later Nova UI routing depends on the narrow write contract. No builder is assigned and no ETA is promised.

## Handoff log

- 2026-11-22 22:02:21 CST — Parent relays actual430 at22:01:45 CST, Pi7640518829, exact “I'll do it today”, no reply-to metadata. Captured once. Context after429 supports interpreting a Nov23 IST target for the narrow B save/API part, not whole UI or delivered contract. Stable sender verified against earlier same-chat Pi records; no explicit identity-alias claim beyond that evidence. Stop further owner follow-ups; no receipt/progress Telegram, new question/reminder, generic Go, backend/UI assignment, source/data action or unrelated UI969 STOP waiver. Safe-save contract still pending.

- 2026-11-22 22:00:42 CST — Scheduled internal PM check: current requirement/task notes and relevant parent task entry still show no B date/contract response. One authorized owner-date follow-up DELIVERED Telegram429 reply428 in original chat `-1004474937526`; exact text: “@bshah42 Chris is waiting on a date for adding an alternate size directly to the same JR line. What target date can you give for the remaining save/API decision, or what decision is blocking it?\n\nThe original request, current selection and supplier answers need to stay intact; unknown quantity must not become confirmed stock. Your target will help us plan a realistic completion date.” Actual CLI receipt429 verified. First documented bash invocation failed parsing the Node script before send; explicit Node invocation succeeded once. Still staged B, target unknown; no architecture/source/data audit, new builder/schedule, UI/backend activation or shipment. Parent receives result, no duplicate user update.

- 2026-11-21 15:00:11 CST — Explicit425 captured and linked to423/424; bounded existing-source feasibility completed in the same task. Staged for parent Bhoumik handoff; dependent Nova UI not routed/activated. No operational/source/runtime/test action.
- 2026-11-21 15:03:46 CST — Parent verifies actual Telegram426 reply425 delivered: separate actual-size offer, original request/answers preserved, real known qty/price, explicit quote selection not acceptance; minimal contract STAGED/B, dependent Nova UI. Nova MAIN requirement/source FYI also succeeded, expressly no code/API assignment, duplicate audit or hold resumption. B decision pending; no implementation/shipment/record mutation.
- 2026-11-21 18:17:15 CST — Chris427 ETA request captured (`telegram:-1004474937526:427`); parent confirms actual Telegram428 reply427 delivered no confirmed ETA/not in build and requested Bhoumik target date. Contract/source/status/quantity guards unchanged. Existing `a56a97d` findings are dated local source-only evidence, not Nova a7/current runtime proof. B date/contract response pending, no invented schedule or new implementation permission.

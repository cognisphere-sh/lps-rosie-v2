# Add the size we actually have on the JR line

- Status: staged · requested outcome approved by Chris425; narrow new write contract pending Bhoumik, no implementation activation or shipment
- Route: bhoumik · same-line alternative creation/source/status/quantity contract; dependent UI/UX belongs to nova after that contract is cleared, not yet routed
- Raised: 2026-11-21 by Chris via Telegram
- Updated: 2026-11-21 18:17:15 CST

## Problem

While updating a JR, Chris commonly has a different available size from the customer's request. The JR status menu can say Diff Sz/Sub but cannot record a new structured actual-size offering. Selecting an existing alternative works; when it is absent, neither changing the requested size nor typing a note safely creates the offering that a later quote or Order would use.

## Evidence

- Chris423, 2026-11-21 14:53:29 CST, exact: “whats the proper work flow for this common experience. I am updating status in JR and the customer ask for one size but we have a different size..” Raw `telegram:-1004474937526:423`. Private photo read in place: JR Request items/mobile, Status/Avail/Price and More; not an AR substitute form.
- Parent delivered Telegram424 reply423: preserve requested size/quantity; More → Candidates → Select for this line for an existing actual-size candidate; missing candidate currently requires Rosie; actual offer gets its real availability/price. Selected quote offering is not customer acceptance. Parent-confirmed delivery 2026-11-21 14:56:48 CST.
- Chris425, 2026-11-21 14:59:08 CST, exact: “can we fix the gap”, directly replying to that explanation. Raw `telegram:-1004474937526:425`. This explicitly requests fixing direct JR entry, not merely more instructions.
- Bounded source-only capability check: existing representation supports same-line separate structured alternatives, but current browser candidate actions do not create one. Existing AR creation/answer routes have different stock/status/answer/selection/communication effects and are not a safe shortcut. Details: `workspace/threads/main/tasks/jr-alternative-size-guidance/source-capability-2026-11-21.md`. No live deployment/record behavior verified.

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

- **Bhoumik target date — requested, not committed:** Chris427 at18:16:22 CST exactly “great. when will this be complete”. Parent confirms Telegram428 reply427 delivered honest no confirmed ETA/not in build and tags Bhoumik for a target date for his part before an overall completion date can be set. Await Bhoumik's target and narrow contract response in the existing human thread; no date, duration, deadline, reminder or implementation activation inferred. No repeat question to Chris or Nova engineering assignment.
- **Bhoumik:** clear the smallest guarded internal same-line alternative-create operation using the existing representation, including truthful LPS-known source/status and actual quantity/price handling. Current Available status behavior fills demand, while Chris's known different-size availability does not independently establish quantity or price. Specify how the new entry preserves unknown facts without redefining existing answers or manufacturing supplier confirmation. No broad architecture decision is requested.
- Bhoumik contract decision remains pending. Parent confirms staged handoff Telegram426 reply425 delivered and Nova MAIN requirement/source FYI delivered (not implementation/API assignment). Later Nova UI routing depends on the narrow write contract. No builder is assigned and no ETA is promised.

## Handoff log

- 2026-11-21 15:00:11 CST — Explicit425 captured and linked to423/424; bounded existing-source feasibility completed in the same task. Staged for parent Bhoumik handoff; dependent Nova UI not routed/activated. No operational/source/runtime/test action.
- 2026-11-21 15:03:46 CST — Parent verifies actual Telegram426 reply425 delivered: separate actual-size offer, original request/answers preserved, real known qty/price, explicit quote selection not acceptance; minimal contract STAGED/B, dependent Nova UI. Nova MAIN requirement/source FYI also succeeded, expressly no code/API assignment, duplicate audit or hold resumption. B decision pending; no implementation/shipment/record mutation.
- 2026-11-21 18:17:15 CST — Chris427 ETA request captured (`telegram:-1004474937526:427`); parent confirms actual Telegram428 reply427 delivered no confirmed ETA/not in build and requested Bhoumik target date. Contract/source/status/quantity guards unchanged. Existing `a56a97d` findings are dated local source-only evidence, not Nova a7/current runtime proof. B date/contract response pending, no invented schedule or new implementation permission.

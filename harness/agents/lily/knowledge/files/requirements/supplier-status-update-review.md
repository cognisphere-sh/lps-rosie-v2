# Review fast, truthful supplier plant-status updates with Bhoumik

- Status: staged · QUEUED TASK 4 / REVIEW ONLY; human review handoff417 + Nova MAIN FYI delivered; B decision pending, no implementation authorized
- Route: bhoumik (status/workflow contract); Nova FYI only, no build assignment
- Raised: 2026-11-12 by Chris (direct Telegram415 + private reference416; additional context418)
- Updated: 2026-11-12 11:19:14 CST

## Problem

Updating many supplier Order lines repeats a status-and-note popup even for Available. Chris calls that interruption “insufferable across many line items.” He wants to review the APS portal/supplier experience with Bhoumik and consider READY and Need to Order as primary choices aligned with the paper checklist. This is a substantive speed-and-truthfulness review, not just a label restyle or an approved two-status replacement.

Chris418 adds the operational starting point: an Order may proceed without a prior AR/status exercise because LPS understands it broadly has the items or can procure them on time. Changes after an Order are expected, routine supplier work—not rare exceptions. The review must define how the actual supplier user acts, responds and updates when that understanding changes, rather than treating each Order as blank availability intake requiring all rows to be reconfirmed first. This rationale is not supplier attestation, verified exact stock/quantity/timing, or permission to fill statuses automatically.

## Evidence

- Chris418, 2026-11-12 11:18:50 CST, `telegram:-1004474937526:418`, EXACT: “please add these notes: when we have an order without a AR or status already updated its because we know we basically have everything or can bring it in on time. We should define, on ORDER when there are changes ( which will not be irregular) how do we want the USER at the supplier to act/respond/update.” The grammar of “or status already updated” is left intact; no new model inferred from that fragment.

- Chris415, 2026-11-12 11:08:33 CST, `telegram:-1004474937526:415`, EXACT: “4) review with Bhoumik the status and update experience from the APS portal and supplier experince. Should we allign with the print check list and use READY and Need to Order as main selections, if a different option then. The pop up when selecting Avail ( ready) is insufferable across many line items”. The fragment “if a different option then” is incomplete; do not complete it or claim an exception-dialog decision.
- Chris416, 11:08:41 CST, private `plugins/telegram/inbox/photo_416.jpg`, inspected IN PLACE: supplier Orders PLANT-LINE Update plant status dialog, Available, note, Cancel/Save status, explicit staging message; separate header New/Acknowledge footer. No private rows/contact/chat data copied/published. Not an AR screen or header Ready action.
- Bounded local-source reconciliation: `workspace/threads/main/tasks/supplier-status-update-review/source-check-2026-11-12.md`. Reuses task1/task2 audits; current local ccf9511 source confirms changed Order choices open dialog, dialog Save only stages; separate aggregate Save writes lines and requests one Rosie update. Dialog has no quantity field. Actual live behavior/backend validation/event success unverified.
- Important paper distinction: Order worksheet ALREADY has empty **Ready / Need to Order** yard boxes; separate AR print task2 retains five other answer meanings after printed Pending omission. Blank paper boxes are not current saved status mappings. Alignment is a review goal, not forced merger.

## What it should do — review outcome, not build permission

Agree a minimal surface-specific contract for rapid, truthful multi-line updates. Evaluate READY and Need to Order as Order-line primary quick choices and an accessible way to express other answers/reasons only when needed. Reducing repetitive popup steps is an explicit success objective; the review must address it rather than stop at terminology. Quick choices, optional/conditional details and any later cosmetic slice remain proposals until Bhoumik resolves the status/workflow meaning.

Define the supplier user's routine **Order-change response**: distinguish the expected fulfilment baseline and any acknowledgement from actual changes in availability, quantity, size/substitution, price or ETA. For each relevant change, review what the user should act on, respond with, and update; which facts are necessary; and how current save/notification and Chris-review gates apply. These are design questions, not a new requirement that every change need approval, all rows be rechecked, or a new message be sent at a chosen frequency. Do not automatically promote changes to accepted stock, approved substitutions, header Ready or customer-published information.

Keep existing statuses and behavior until that decision. Distinguish supplier availability answers, purchased Order-line procurement, original-request conformity, and order-header lifecycle. Avoid unnecessary facts/confirmations, but never discard necessary quantity, price, substitution, note, audit or publication evidence to make entry faster.

## Acceptance criteria for the review

- The reviewed Order flow recognizes Chris418's expected-fulfilment starting point without requiring an AR or blanket all-line status reconfirmation before an Order. Baseline expectation/acknowledgement and supplier-confirmed changes remain distinguishable; no automatic Available/full-quantity/exact-cultivar/on-time attestation, overwrite of unknown/zero/partial facts or guarantee that every existing Order is in stock.
- Define a practical supplier-user act/respond/update sequence for **routine Order changes**, covering the necessary facts for changed availability, quantity, substitution, price and ETA, plus clear staged/saved/notification and any currently authorized Chris-review handoff. Review required versus optional details without inventing every-change approval friction, new send frequency or blanket no-dialog rules. Existing direct-Order path, AR history, money and approval gates remain as currently authorized.

- Chris and Bhoumik can identify exactly which supplier Order/AR/paper surfaces are in scope, what line READY means, and how it differs from header Order Ready/Completed and Job Won/delivered. No silent global rename or universal two-choice model.
- The decided flow addresses repeated Available/READY interruption across many lines with a stated interaction sequence for ordinary answers versus exceptions. A simpler primary-choice plus other-details flow is evaluated, not assumed approved; bulk editing is not implied.
- Every currently meaningful case remains truthful and reachable: unanswered/unknown, unavailable/zero, partial quantity, full exact requested item, different size/substitute, need to procure and arriving soon. Unknown quantity never becomes full availability by implication; any existing or proposed quantity inference must be explicit in the relevant approved contract.
- Identify which facts/reasons are actually required for each exception and which notes are optional, including partial/alternate/ETA/price conditions. Frontend placeholder text is not evidence of a required rule. No loss of existing notes or quiet change of price/quantity/history/customer meaning.
- Explain staged versus persisted changes and cancellation, separate Order aggregate Save and Rosie update from AR line saving and Submit/Re-Submit, and retain truthful failure/unsaved feedback. No Save=Submit, acknowledged=ready, autosend or customer publication inference.
- Keep supplier/company scope, authorized roles, read-only/Closed restrictions, existing note audiences/privacy, public-link behavior and customer publication/send approval gates unchanged. No new customer-visible facts simply because a status was selected.
- Paper/digital alignment is documented for Order Ready/Need to Order boxes and, only where relevant, separate AR worksheet choices/incomplete states. Task2 Pending omission remains PRINT ONLY; no approved removal of saved Pending or other options.
- Bhoumik records the status/workflow decisions or bounded remaining gaps. Only after that may a separately authorized Nova UI friction slice implement the agreed presentation/interaction without inventing new status/default/bulk-mutation rules.

## Out of scope

- Implementation now; any new saved status/default/migration, quantity autofill, bulk mutation, global status merge/removal or automatic order/customer/agent action.
- Changing header lifecycle, Job conformity/coverage, pricing policy, genuine submission evidence, audit policy, delivery/Won definition or public/private audiences.
- Activating task2 print previews, task3 document actions, unblocking task1 QA setup STOP, or waiving CI836 incident/tool-repair/control-QA holds. These remain independent.
- Live portal/auth/browser/API/DB testing, actual supplier/customer contact, new agent, app/source edits or operational data repair by Lily.

## Assumptions

- READY and Need to Order are a proposal for review, not chosen universal statuses. The complete review can resolve the incomplete fragment without asking Chris to repeat his context.
- Photo416 anchors immediate popup friction to Order lines. The broader APS/supplier experience may include ARs, but their quantity/Submit meaning must be reviewed separately, not imported from Order behavior.
- Current AR Available frontend bypasses its dialog and declares full-demand semantics, unlike the pictured Order dialog; source expectations are not proof of current live/backend behavior or authorization to copy that rule.
- Chris418 explains operational intent, not a guarantee that all present Orders have verified stock, exact requested cultivar/size, full quantity or arrival timing. “or status already updated” is grammatically ambiguous and does not define new status defaults or mandatory supplier reconfirmation.

## Open questions — Bhoumik review

1. **Scope and meaning:** Can Order-line READY truthfully represent today's Available, and on which surfaces should READY / Need to Order be primary? What must remain available as other answers, especially partial/unknown/substitute/arrival cases?
2. **Least interruption consistent with evidence:** Which ordinary answers can avoid repeated modal work, and which exceptions require quantity/reason/ETA/price/alternate detail? Existing required facts/confirmations and notes must survive; no blanket no-dialog or autofill approval.
3. **Commit and paper contract:** What do choose, stage, save, Submit and notify mean on each surface, and how do paper markings/incomplete answers translate without pretending the Order yard sheet and AR answer form share one lifecycle?

4. **Routine supplier Order changes:** Starting from an Order LPS expects to fulfil from stock or timely procurement, what should the actual supplier user do/respond/update when availability, quantity, substitution, price or ETA changes? Which facts and current Chris-review/notification boundaries apply without redoing availability intake or imposing unapproved approval/send rules?

## Handoff log

- 2026-11-12 11:19:14 CST — Chris418 captured exactly via helper; added expected-fulfilment baseline + routine supplier-user Order-change review to this SAME queued task4, agenda and business understanding. Parent-authorized record-only expanded-context Nova MAIN FYI successfully delivered (CLI delivered/ok) with exact418 + full business boundaries and updated requirement/agenda paths; no worker/source audit/activation assignment. No new task, source audit, build, workflow/SOP/status/data action or question.

- 2026-11-12 11:13:42 CST — Parent verifies ACTUAL Telegram417 receipt replying415: queued Bhoumik review of proposed READY choices, repetitive Order popup and stage/save/notify decisions; worksheet task2 separate. Parent also verifies Nova MAIN FYI requirement+agenda/sourced distinctions delivered successfully with NO builder/workflow assignment. Human review handoff and owner awareness complete, NOT Bhoumik decision, approval, implementation or new active UI work. No further ask/send/task route needed; await review.

- 2026-11-12 11:09:19 CST — Exact415 and image-only416 citation captured once via helper. New focused review requirement STAGED/QUEUED TASK4 for Bhoumik; agenda recorded. Parent Lily will send Bhoumik decision handoff and Nova FYI once ready; no external/task builder handoff by this task and no implementation or global status approval.

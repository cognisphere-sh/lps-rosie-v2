# Use Chris’s LPS Ops Job Request sales lifecycle and history

- Status: staged — current Job stages/history follow-through; Dec1 Delete-versus-Lost policy suggestion open, not approved
- Route: bhoumik
- Priority: Existing lifecycle/history follow-through; Lost reason capture remains deferred
- Raised: 2026-08-27 by Chris (via nova handoff, then Chris clarification)
- Updated: 2026-12-01 11:08:31 CST

## December1 open suggestion: Lost is not permanent Delete

2026-12-01 11:08:31 CST — Chris1032 (Telegram -1004330045748, original11:04:55 CST, Nova MAIN relay11:06:10) asks whether changing status to closed lost is effective enough instead of a mobile menu that only contains Delete. Exact raw feedback `telegram:-1004330045748:1032`; actual private photo is **focused JR-182, Committed, Orders tab**, not AR recovery. This is an **open business suggestion**, not approval to remove Delete, rename statuses, close this Job or change model/API/permissions. Owner **Bhoumik**; parent/Nova own any human notification, not yet claimed delivered.

**Current bounded source/docs interpretation, not deployed proof:** Job's current displayed terminal label is **Lost**, stored closed_lost; an Order's Closed Lost is distinct. Closing a genuinely lost Job retains the Job, related records/history and Rosie transcript, but closes its ARs/revokes public links, hides its chat from picker/bell and removes it from Active Jobs/customer active totals. Linked Orders are treated as closed/read-only. All Jobs Lost filters can expose retained Jobs; historical reporting completeness has not been audited. Reopening Job does not reopen ARs or restore revoked links. Permanent Delete instead removes the Job, lines/candidates/history, ARs/Orders and JR chat; no undo. Source comments describing old shared-retention/soft-delete behavior are not current policy proof. Evidence `workspace/threads/main/tasks/mobile-delete-share-safety/source-check-2026-12-01.md` (HEAD5ae758d/read-only app+0127/0080/0146/0097 migrations; actual deployed/apply versions unverified).

**Preserved earlier business distinction:** August27 Chris's raw “No archived requests” directed bad/duplicate Jobs to deletion and genuine outcomes to Won/Lost retained for reports. Do not silently count mistakes/duplicates as lost sales. Old September no-AR/relationship details below are dated historical audits, not December capability assertions; this new bounded check does not resolve other workflow gaps or mandate new history architecture.

**What B should settle only if taking the replacement suggestion forward:** state whether Lost is sufficient for genuinely abandoned business and whether bad/duplicate cleanup still needs permanent Delete; decide whether Delete stays discoverable as a separate deliberate action, is relocated only on mobile, or has another explicitly approved disposition. Explain retained history, active-list/report treatment, related AR/Order/chat/public-link effects and reopening limits. Do not assume notifications, soft delete, undo or universal Lost=Delete. Existing role/explicit-Chris authorization remains; source admin access is not permission for agents to close anything.

**Checkable contract before any substitution/removal is built:**
- Genuine lost sales and erroneous/duplicate records have an explicitly agreed disposition, without falsifying sales reporting/history.
- Retained versus permanently removed Job/lines/candidates/history/chat/AR/Orders and public access are explicit; no unrelated Job/supplier/customer work is closed by assumption.
- Closure/open-list visibility, allowed future work, public-link revocation and reopen limitations are understood; no unintended supplier/customer send is inferred.
- A chosen policy is recorded by B/Chris before any implementation/permission change. No new schema/API/model work is presumed necessary; owner can confirm existing behavior is sufficient.

The **independent UI safety correction** is `mobile-jr-share-delete-separation` → Nova; CURRENT Chris1035 removes the focused MOBILE header single-Delete More and moves clearly labelled Delete job request into existing Request→Job details & notes (after Related/before Change history), retaining SAME confirmation/admin-API authorization/data behavior. No new canDelete permission or Orders/AR disclosure. This UI relocation need not wait for the B policy answer; Lost suggestion remains OPEN/unapproved/no human notification. New1032 reports mistap risk, not a proven accidental deletion. No clarifier is needed to identify the pictured surface; no real status change, contact, app replay or recovery is authorized.

## Problem

LPS needs a clear sales state and trustworthy history for each Job Request. Quote preparation, customer delivery, supplier responses, customer commitment and supplier order confirmation are different facts even when they relate to the same JR. Historical stage descriptions must not be mistaken for current vocabulary or proof that a direct order-creation path exists.

## Evidence

- 2026-09-01 feedback, **Authoritative sales and plant statuses**: Chris supplied Active, Quote, Availability, Confirmed, Won, Lost. This is historical vocabulary, superseded in the currently inspected source.
- 2026-09-11 05:38:08 CDT, Bhoumik, Telegram289: quick quotes create/reuse a JR without an AR; later explicitly authorized availability work uses that same JR. No conversion or vocabulary build was authorized.
- September 11 source audit established the then-current six-stage model and customer-confirmation event; it did not establish no-AR order creation. Historical evidence: `workspace/threads/main/tasks/status-lifecycle-clarification/audit-2026-09-11.md`.
- 2026-09-16 14:41:27 CDT, Chris, Rosie Telegram main130: JR-59 is an example that “could skip the availability stage and go right to order.” Exact text/provenance is in feedback **JR-59 may skip availability**. The quoted statement is not actual customer acceptance or an order instruction.
- 2026-09-16 bounded source/docs check, Rosie read-only clarification at 14:44:39 and Nova confirmation at 14:47:31 establish the current distinctions below. Evidence: `workspace/threads/main/tasks/status-lifecycle-clarification/audit-2026-09-16.md`.

## Current supported behavior — observed, not a redesign

The inspected current Job stages are **Quote, Availability, Committed, Won, Lost**. Quote is the starting stage; Active and Job Confirmed are retired. Legacy history remains distinct from selectable stages.

- **Quote:** initial quote work on the JR. An explicit quick quote creates/reuses its JR/thread but no AR or supplier contact. A simple price lookup creates neither. This stage alone does not prove that pricing is complete or that the customer received a quote.
- **Availability:** the approved supplier availability request has been delivered. Supplier completion is not the trigger for entering this Job stage. Later authorized sourcing uses the same JR, not a conversion to a second record.
- **Committed:** customer commitment in the accepted-order workflow. The current supported order-creation path requires answered source availability lines and their job allocations. It may advance a Quote-stage job directly to Committed; that is not an ability to create the order without those sources. A status-only customer-confirmation event is not order creation.
- **Won / Lost:** explicit closure, distinct from customer acceptance or supplier confirmation. Chris’s business meaning for Won is completed fulfilment/transaction; this audit does not establish an independent physical-delivery check. Silence is not Lost.

Supplier confirmation belongs to the **Order**, not a separate Job Confirmed stage. Current app Order labels are **New, Processing, Order Ready, Closed Won, Closed Lost**; some current Rosie instructions/docs still call the confirmation outcome “Confirmed.” That source/instruction consistency concern is recorded separately in the audit, not a proposed vocabulary change. The linked JR remains Committed rather than becoming Confirmed.

Quote preparation and actual authorized customer delivery remain distinct. Quick quoting never authorizes an AR; current ordinary-job instructions also require Chris’s explicit AR-send approval. Historical standing APS portal permission must not be carried forward from the September 11 audit. Availability responses are sourcing facts, not automatic customer acceptance or customer-facing sends.

## JR-59 illustration and assumptions

Rosie identifies Chris’s example as Ground and Garden, a 26-line phased request. Chris wants to quote everything and says APS can get everything with lead time. That capability is **Chris-reported**, not independently confirmed stock, a firm supplier commitment or known prices for every line. Phase/timing context may remain notes-first; no new scheduling feature is requested.

Capture the possible direct-to-order business outcome without inventing customer acceptance, creating an order or changing JR-59. The current no-AR order-creation gap is staged within `order-dispatch-and-supplier-response`; this example does not resolve it or authorize a workaround. The existing same-JR quick-quote/optional-later-approved-AR path remains valid.

## Acceptance criteria and existing follow-through

- Job controls and active filters use the current five labels; legacy history remains legible. No restoration of historical Active/Confirmed is requested.
- Explicit quick quote and later explicitly authorized sourcing share one JR/thread and reviewed current lines; no second-record conversion is required.
- A prepared quote is distinguishable from one actually delivered to the customer.
- Customer acceptance, supplier confirmation, order creation and terminal closure remain distinguishable; a displayed stage is not proof that all occurred.
- A possible direct-order example alone neither commits the customer nor confirms stock, places an order or sends supplier/customer communication.
- Won/Lost leave active work while retaining history; shared sourcing/order work must not be closed merely because one linked job ended.
- Earlier quote/availability-delivery history and reporting remain **separate staged follow-through**. A stage audit does not prove a complete durable versioned quote ledger or commission a new event engine.

## Deferred follow-on

- Lost reason capture: Price, Different Vendor, Unable to Fulfill Request, No Response, or NA.
- Chris’s separate Quotes/customer-deal dashboard wish is not an item-7 prerequisite and does not restore the separate quote-record/new-JR assumption.

## Out of scope and limits

- New vocabulary, conversion workflow, verification policy, skills, data, runtime statuses or implementation routing.
- No universal supplier-verification rule is proposed. The existing AR-source constraint is observed implementation; a different direct-order workflow belongs to Bhoumik’s scope decision.
- September 11’s nine local status/filter test passes are historical. The September 16 check inspected source/docs/instructions and owner reports only, including staged source differences. No live DB, deployment, operational send or end-to-end direct order was verified.
- Current source includes order creation and order views. The old “Orders placeholder” finding is superseded; intervening implementation approval/rollout was not established by this audit.

## Handoff log

- 2026-12-01 11:08:31 CST — Added1032 replacement suggestion to this existing B-owned lifecycle/history slice, not a duplicate feature. Current source/doc distinction and retained bad/duplicate policy recorded above; Full Dec1 decision slice delivered Nova MAIN alongside the UI requirement (actual CLI delivered/ok:true); this is internal FYI, not B human notification/decision or workflow build routing. UI slice independently routed to Nova MAIN ownership/safe scheduling, no new builder or policy implementation/operations authorized.
- 2026-08-27 — staged for Bhoumik; workflow/data rather than Nova UI work.
- 2026-08-28 — Archived retirement, history/reporting and deferred Lost reasons captured; customer commitment and terminal completion distinguished.
- 2026-08-29 — Chris discussed pricing and availability phases and recurring deliveries; retained as historical evidence.
- 2026-09-01 — Chris supplied the then-authoritative six Sales labels.
- 2026-09-11 — Vocabulary/migration slice reported implemented; audit corrected Lily’s earlier universal verified-package gate and separate-record/manual-new-JR assumption. Main reported the same-JR item-7 path supported; future dashboard remained deferred. No implementation/skill changes.
- 2026-09-16T14:47:43-05:00 — Captured JR-59 exact example; bounded current-source/owner check supersedes September 11 capability assumptions. Recorded five Job stages and the separate Order confirmation event; no-AR creation is unsupported by inspected source. Behavioral gap retained in existing order requirement for Bhoumik, without build routing or operational changes.

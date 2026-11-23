# message-routing — changelog

## 5.0.1 — 2026-11-23

- Order-change notices are no longer a standing permission (Bhoumik, "No need to send them"); approval.md drops them from the list.

## 5.0.0 — 2026-10-21

- Bhoumik: "Let's remove router. One Rosie thread per supplier and one Rosie thread per customer. When Chris or Rosie want to message supplier/customer it goes on dedicated customer/supplier thread. When supplier customer responds the dedicated pi thread sends message to relevant job threads." Portal messages now wake the supplier's own `supplier-<slug>` thread (was `router-<conversation>`), which routes them as before; the router reference is now [party thread](artifacts/party-thread.md). A conversation shows only what the party sees, so messages written into it carry `--portal`; Chris's messages in a party's tab go to them as LPS and reach only the party's own thread, silently (not the job thread).

## 4.1.0 — 2026-10-19

- Bhoumik: "In router, send last 20 messages as context history. Router can use that or context of current active JRs to route message. It can route to more than one threads." The router reads the conversation history and the supplier's active jobs from the message's context, and routes a message about several jobs to each (`--to` repeated, the main one first as its tag).

## 4.0.0 — 2026-10-19

- Bhoumik: "A single thread per job. It handles communication with suppliers, Chris [webchat] and customer." Job threads own all of a job's supplier and customer contact; supplier/customer threads are now shared conversations (transcripts) written into with `--thread-id`, tagged with the job from `jr-<id>`. New router reference: portal messages wake `router-<supplier conversation>`, which routes each with `webchat-cli route` to its job or main. Telegram/main hand job matters to the job thread; quick supplier questions not about a job stay on main. Email routes point a job's Gmail conversation at the job.

## 3.0.0 — 2026-09-28

- Rewrite. Handoff now says when not to use task threads (last week ~45% of cost was parent/task relays). New `daily-note` and `index-add` helpers (stale-edit errors and whole-file reads). email-routes merged into inbound.

## 2.7.0 — 2026-09-24

- Chris's explicit JR-72 webchat feedback (message 17): distinguish an ordinary approved AR with intentionally skipped quote generation from quick-quote-only and direct-order handoffs; preserve original ask, pricing gaps and exact publication approval.

## 2.6.0 — 2026-09-24

- Add tested literal-text messaging helper; bound handoff/context reads and shared-note edits, assign one writer per scope, and document supported webchat correction behavior.

## 2.5.0

- Move routing, handoff and approval detail into independently loaded tasks; shorten discovery metadata.

## 2.4.1 — 2026-09-22

- Keep record numbers internal to handoffs and URL targets; supplier-facing Order/AR update messages use job names only.

## 2.4.0 — 2026-09-22

- Preserve affected job names and direct supplier-portal Order/AR links through supplier-update handoffs and final message delivery.

## 2.3.0 — 2026-09-22

- Route post-placement order-change notifications under standing send authorization while preserving supplier-thread ownership and other communication approval rules.

## 2.2.0 — 2026-09-18

- Route new intake directly to a new job id without searching jobs by matching plants or asking duplicate-job questions based on plant overlap.
- Reuse only explicitly identified jobs, established job context or the same known/reserved id on retry; accepted-quote conversion still follows its identified job.

## 2.1.0 — 2026-09-18

- Preserve committed-intake/direct-order intent, accepted lines/quantities, supplied-price evidence and missing-price scope through handoffs; use `skip_availability: true` for direct ordering.
- Reuse accepted quotes' existing jobs and let later acceptance supersede quote-only intent. Distinguish authorized order creation from optional AR approval and separate message sends.

## 2.0.0

2026-09-10 — Consolidate to main plus job/customer/supplier owners, preserving legacy forwarding. Route by correspondent first and retain original interaction metadata for approvals.

## 1.1.0

2026-08-25 (Bhoumik) — **the router now dispatches rosie's email.** She has her
own mailbox (`chris@localplantsupply.com`), and the `router-all` catch-all in
`plugins/gws/state/routes.json` sends every unclaimed inbound message here.
Adds: identify from sender/subject/attachment names before reading a body, the
email forward shape (MessageId, GmailThreadId, From, Received, Subject,
attachment names), promoting a stable sender to its own `--from` rule while
keeping the catch-all last, and handing **supplier-lifecycle mail** to daisy
rather than routing it to a supplier thread — availability drops, onboarding
and account setup, a changed availability channel, a record correction. The
split with daisy is the subject, not the party: only order and job-request
matters route here. Routing never answers an email.

## 1.0.0

2026-08-23 — Initial version (Bhoumik's rosie restructure). A `router` thread
for messages with no known target — from `main`, the `supplier-events`
fallback, or future unrouted channels: identify the owning `jr-<id>` /
supplier / customer thread, mint and record missing `rosie_thread_id` values,
forward a pointer, escalate to `main` only what needs a human.

(Restored 2026-08-23 after rosie's `skills/agent/` directory was wiped on
disk between harness restarts, same content.)

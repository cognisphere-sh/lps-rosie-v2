# Put four routine Job-status buttons above Advanced filters

- Status: shipped · builder-confirmed LIVE7bcdf5e53661b9b1ee50cce439cbe77490ed1122 on plantsupply.app; synthetic-QA/live-public-probe limits below
- Route: nova (existing owner only)
- Raised: 2026-10-22 by Chris (Nova relay, Telegram809/photo809)
- Updated: 2026-11-10
- Superseding authority: Chris Telegram854; placement reference855; Nova delivered acknowledgement856
- Related: `all-jobs-compact-filter-selectors`, `mobile-all-jobs-toolbar` — older queue/history only; no old patch or delivery inference

## Problem

All Jobs requires opening a Status dropdown for frequent switching while secondary filters occupy the main toolbar. Chris has now explicitly chosen four primary buttons and one Advanced filters entry point. This supersedes the October five-primary/visible-Customer design proposal and its unresolved “lets try it” clarification; it does not change the Job lifecycle or list-filter semantics.

## Evidence

- Chris Telegram854, 2026-11-05 11:54:51 CST, via Nova11:56:28, exact: “Can I get Quote, Avail, Commited and Won filter buttons at the top and everything else tucked into advance fiters icon.” Preserve this evidence including typos; use the current canonical Committed identity in the interface and data.
- Direct private inspection of photo854: desktop `/requests`, Won selected in a five-option checkbox menu (Quote, Availability, Committed, Won, Lost), with Select all/Deselect all. It concerns list filtering, not per-record Sales-status mutation.
- Photo855 at11:55:17 is an annotated placement reference, not a second textual request: Search right-side space marked, Expand all and current Won dropdown circled, Item status/Customer/Created/Updated crossed. No instruction to delete Expand all, add Search-clear behavior or remove Lost is inferred. Nova delivered ACK856 replying to854.
- Bounded November5 current source/docs review supports the preserved contract below. No Lily code, test, browser, API, DB or runtime/deployment verification.

## What it should do

### Four primary independent status buttons

Keep Search visible and expose exactly these four quick filter buttons in order: **Quote · Avail · Committed · Won**. Avail means the existing Availability stage; Committed retains the existing stage identity, not a new spelling/value. Provide the full accessible name for abbreviated visible text.

These are independent multi-select toggles, not exclusive tabs or record-status actions. Toggling a quick button changes only that one membership in the existing five-stage selected set. Keep any selected Lost or other quick statuses intact. Use a labelled filter group, visible pressed/checked cue plus non-colour indication and accessible pressed/checked state.

### Advanced contains the other filters, not other app actions

One compact icon-only **Advanced filters** trigger opens **Lost**, **Item status**, **Customer**, **Created**, **Updated** on desktop. Lost remains an independent choice in the same five-stage Sales-status selection, not a new filter intersected with the four quick buttons and not a removed stage.

On mobile retain the current Item Status omission/ignore semantics: Advanced contains Lost, Customer, Created and Updated, without silently adding Item Status. Keep the parked desktop Item Status selection unchanged on return. Do not duplicate the four primary buttons as an old Status dropdown in Advanced.

“Everything else” means remaining FILTERS. Search, navigation, New job, notifications, paging, existing Clear/reset and logical utility actions remain available. Expand all/Collapse all is a desktop non-filter utility: preserve its availability/meaning, using the smallest honest fit, not automatic deletion or burial in Advanced because it is circled in855. Do not introduce a mobile expansion utility that is currently absent.

### Selected hidden criteria stay visible

A selected Lost must be apparent while Advanced is closed through its active indication and an accessible summary naming Lost; it cannot disappear, reset or become an invisible result restriction. Customer/date/desktop Item-status selections likewise have truthful summaries when opened and a closed active indication.

Safe implementation detail (not an additional Chris preference): count active nested groups. Selected Lost contributes one; non-default desktop Item Status contributes one (all current seven=zero, any subset including none=one); selected Customer contributes one; Created and Updated each contribute one when set. Exclude primary quick-status changes and Search from this secondary-only badge. On mobile ignore the parked Item Status completely. Any different badge treatment must still visibly identify selected Lost and effective hidden criteria without implying they were cleared. Opening/closing the surface must never change results.

Keep current Select all/Deselect all for the ENTIRE five-stage Sales selection reachable with explicit scope. Select all includes Lost even though only four stages have quick buttons. Deselect all removes all five; show No statuses selected rather than All/unrestricted. Keep the existing full-view Clear/reset meaning; do not invent a new default or silently clear Lost when a quick filter changes. Any controls located inside Advanced must distinguish whole-Sales selection/reset from merely the Lost choice.

## Current contract to preserve (bounded source review, 2026-11-05 CST)

- Current Sales IDs/labels remain `quoted`/Quote, `availability`/Availability, `committed`/Committed, `closed_won`/Won, `closed_lost`/Lost. Initial and global-reset selection remains **Availability + Committed**. Exposing four quick choices does not select all four or create a new baseline.
- Status all selects five; explicit empty sends `status=none` and returns no matching Jobs. Do not revive empty=all, older six-stage/four-open assumptions or the old preview patch.
- Desktop Item Status has seven current options; all seven omits its constraint, empty sends `itemStatus=none`. Mobile uses no effective Item-status constraint and parks the desktop state. Customer is multi-select with empty=All customers. Created/Updated are single rolling parent-request windows (All time, Today, Last7/14/30 days).
- Keep the existing debounced Search matching and query encoding, API behavior, server order/paging limits and page-one-on-effective-change behavior. No new browser URL state or search behavior.
- Query/filter/page restoration remains tab-scoped `lps.requests.visit.v1`, with its current normalizer, explicit item-selection handling and saved-page validation. Preserve restored Won-only, Lost-only, mixed, all and none selections, including during 899/900 mode crossing. The screenshot’s Won-only state must remain Won-only when rendered in the new layout.
- Existing global Clear resets Search/customer/dates and Sales to Availability+Committed; desktop resets Item Status to all seven, mobile does not erase parked desktop Item Status. No storage migration is implied.
- November5 source review found only All Jobs as the production RequestsToolbar caller; that dated finding is historical. Nova’s fresh November10 12:30:13 compatibility report finds operator-added Orders and Availability list callers. Use an explicit All Jobs opt-in (default legacy) with one-line All Jobs page wiring so the four-primary design does not affect sibling lists or generic Toolbar. Preserve operator `shortPlaceholder` and `Chip.baseline` additions; cover both default and opt-in branches with focused regressions.
- Docs opening baseline matches current source; other historical comments/mobile-doc text about all-stage defaults or empty including Archived are stale, not authoritative for this UI.

## Acceptance criteria

- Desktop and mobile/constrained All Jobs show Search and exactly four ordered primary quick statuses Quote/Avail/Committed/Won; Lost, Customer and dates are in Advanced, with Item Status there only on desktop.
- Clicking any primary button independently adds/removes that same canonical stage, preserving all other selected statuses including hidden Lost. No record is mutated and no exclusive tab role is used.
- Start with restored Lost-only: all four quick buttons are off, Advanced visibly/accessibly indicates Lost, and results retain Lost-only. With Lost+Won, toggling Won leaves Lost selected; reopening Advanced shows the same selection. Test mixed, all-five and none paths without hidden resets.
- Select all covers all five including Lost; Deselect all returns none/no Jobs, and global Clear restores Availability+Committed, not four quick stages or all stages. Button state, hidden Lost state, summaries/badges and effective results agree.
- All-seven Item Status is not presented as seven active nested filters; subset/none remains active on desktop. Customer/date filters retain their current matching, selection cardinality and date meaning. Mobile effective badge/results exclude parked Item Status across mode crossing and reset.
- At320/390/480 and desktop, primary labels and actions are usable without page overflow/clipping. Allow a compact wrapping quick-status row beneath visible Search instead of hiding buttons or shrinking targets. Advanced fits its viewport with bounded scrolling, long customer-label handling and usable close/reset access.
- Quick buttons, filter trigger and interactive choices have minimum44px targets, visible focus and adequate selected/unselected contrast; keyboard Enter/Space toggles independently. Advanced supports touch/keyboard opening, Escape/close/outside dismissal and return focus; reuse accessible sheet/popover patterns, not stacked modals or an Apply workflow.
- Search, paging, New job/notification/navigation, Clear and existing utility actions remain logically available with unchanged meaning. No new Search-clear action is inferred from855. Expand all remains a desktop utility, not a filter.
- Saved-session restore, current defaults/all/none/reset/query/storage/API behavior and 899/900 responsive switching remain unchanged apart from placement. Protect unrelated shared-toolbar surfaces.
- Nova cleared safe pure-UI execution on the current clean verified-live7c105b8 checkpoint; the existing owner still performs fresh source/operator preflight and stops on actual dirty overlap or unsafe capability. Independent exact-candidate review/normal checks and interactive real-browser evidence cover320/390/480+desktop, keyboard/toggles/panel/focus, hidden Lost and saved states. Static-only screens are insufficient. Deployment direction/evidence follows the actual candidate; clearance is not a built/QA/released claim.

## Shipped release and verification limits (2026-11-10 23:00:02 CST)

Nova22:59:41 confirms SHIPPED/LIVE exact `7bcdf5e53661b9b1ee50cce439cbe77490ed1122`. Four Quote/Avail/Committed/Won independent quick filters, Advanced Lost/other filters, current defaults/restore/query, All Jobs-only opt-in with legacy sibling Orders/Availability/generic behavior preserved. Nova869 already shared the safe synthetic390 preview with Chris replying854; no new user approval or duplicate message is required.

Builder/reviewer report: typecheck and37 focused tests PASS; SAME second independent technical+visual overall PASS. R1 light-ink and desktop-gap issues CLOSED. Reviewer independently read/recomputed all86 raw PNGs/110 contrast cases, plus192 native-Tab focus records across six widths without manual scroll. Actual-frame light contrast4.7258/dark6.8902, five accents and fine-hover CSS evidence reported. Historical1393 first FAIL and07 keyboard FAIL stay failed historical runs, not retroactively relabelled. Fine-hover CSS evidence is not physical desktop-profile verification: anyHover/pointerFine were false.

QA exercised synthetic ACTUAL React with genuine CSS/Inter/file-CSP/no HTTP backend/auth/real records. It proves the bounded interactive UI representation, not live authenticated business behavior or inherited-feature correctness. Builder reports app-only restart exit0, production compile/TS generation PASS, app PID4042363 Exec0, exact harness identity unchanged; build `HSwfvkV9HgzRttXCb-D3i`, input `5313d92e96efa82f4d9f39b2de70971aea5677927dbe2e9a2affd8d3273595ae` matches Ubuntu.

Public/local plantsupply.app login/version returned200 with the exact build; `/requests` returned307 login-next, without login or business API calls. Served JS `2crsuk217067e.js` contains opt-in/four-label/Advanced/paired-ink markers; three CSS public/local/disk hashes match. Later Git HEAD83005c7 contains agent-state/knowledge changes only, no app/docs/lifecycle/dependency delta from reviewed7bc and no extra app restart; builder reports prior Daisy staged route untouched before outside operator commit. Owner browsers closed/no server.

Evidence (Nova-owned; not re-audited by Lily):
- `../nova/workspace/threads/main/files/visual-qa/7bcdf5e-all-jobs/release/`
- `../nova/workspace/threads/main/tasks/review-all-jobs-quick-filters/files/review-7bcdf5e.md`

This closes only Chris854 All Jobs pure-UI delta from builder confirmation/current-domain evidence. It does not resolve CI836/data-audit/tool-repair, certify current logo/inherited business features or implement nav385/ARprint/native cases; no claim those capabilities are absent elsewhere. No Lily test/browser/audit or operational write.

## Historical scoped QA resumption (2026-11-10 21:41:22 CST)

Pi867 at21:38:14 explicitly answers “Yes” to Nova866 full-error inspection/resumption request; Nova868 acknowledges. The SAME builder may diagnose/resume the SAME safe isolated All Jobs QA after fresh source/base/host preflight following the nine-hour gap. This supersedes the continued All Jobs two-failure stop for that path only, not backend/auth/real-record access, CI836 routing/data-audit/tool-repair or other features.

Inspect the FULL CLI JSON before assigning cause. A native VISIBLE-dialog-click correction is allowed only if the cause is established as automation-only; no forced JavaScript reset or assumed root cause. If an actual UI bug is proved, minimally regress/fix it, create a NEW candidate, then complete the four-width and899/900 keyboard/reset/focus matrix and ONE fresh independent review. Prior partial8PNG are not full visual PASS; preserve failed-correction provenance. No duplicate builder/layout reapproval/new gate or deployment before independent PASS and main direction. At that time the report established scoped authorization/preflight only; the later exact release evidence above closes this UI delta.

### Prior failed run (historical evidence, 2026-11-10 12:41:14 CST)

Nova reports candidate `07feb09` committed on five owned paths with typecheck and35fixture tests passing (including Delete focus/default-sibling-opt-in). This is source/fixture evidence only, not release clearance. Isolated actual interactive React/genuineCSS+Inter/file-CSP/no-HTTP-backend evidence partially demonstrates44px/native Won Enter+Space/Lost restore at320; it is not the full responsive/visual acceptance matrix.

Capture setup failed twice: hidden-output visibility wait, then after one correction a native Clear all click returned nonzero with detail JSON omitted. Actual cause UNKNOWN; no production Clear/reset defect is established. Browser closed, no backend/auth/business calls or deployment. The run triggered a SHIPPING STOP and Nova866 asked Pi for full-error inspection/SAME-QA resumption. Pi867 later grants that narrow scope as above; this does not retroactively pass the failed run or remove the independent release gate. No Lily error investigation/tests/browser/duplicate ask, framework or UI reapproval. CI836 data-audit/interception-repair remains separate and untouched; no new privacy escape is claimed.

## Authorization and delivery gates

Chris854 explicitly approves this narrow UI direction; no repeat layout-approval question is needed. Route the full corrected scope to Nova MAIN’s SAME owner (reuse its existing All Jobs preview/implementation task if appropriate), never start parallel builders or apply a historical patch.

2026-11-10 12:27:12 CST — Nova MAIN explicitly clears SAFE UI EXECUTION on the current clean verified-live7c105b8 checkpoint/copy release, resolving the November5 baseline and nonnetwork-QA-path blockers for this approved pure-UI scope. Same existing owner/fresh preflight, no repeat user approval or parallel builder. That clearance alone was not proof of execution; later exact-candidate/release evidence is recorded above.

Permitted review path: synthetic ACTUAL RequestsToolbar React/controller plus current pure query/session helpers, genuine CSS/fonts, file CSP denying connect/form and an in-memory boundary. Use a faithful framework browser shim only if needed, never fake production ENV or a new framework. Require real-browser interactive keyboard/toggle/panel/focus/hidden-Lost/responsive evidence, not static-only screenshots. No real-app auth/data/backend or failed-CI routing authority. Stop on specific actual unsafe capability/dirty operator overlap, not a newly invented gate.

CI836 actual record-audit/tool-repair/controls/data uncertainty remains separately HELD; no retroactive PASS or adoption of unreviewed CI controls. The scoped candidate later passed its required second independent review and release checks as recorded above. No logo/native Android/navigation385 fallback/AR-print/price UI/copy-feature/CI-control bundle or DB/schema/workflow authority is implied.

## Out of scope

- New/renamed stage IDs, status mutation, new defaults, exclusive one-status mode, query/API/search/storage/paging changes or new business workflow.
- Mobile Item Status reintroduction; hiding Search/nonfilter controls; removing Lost; treating the five-primary preview as approved; unrelated branding/navigation/printing/price/CI fixes.
- Lily implementation, testing, browser/API/DB work, SOP changes or external Telegram. Builder ownership and independent release gates stay with Nova.

## Handoff log

- 2026-11-10 23:00:02 CST — Parent relays Nova22:59:41 builder-confirmed SHIPPED/LIVE exact7bcdf5e53661b9b1ee50cce439cbe77490ed1122, typecheck37focused PASS, second independent technical/visual overall PASS,86PNG/110contrast/192focus evidence and app-only exact-build/public served-asset checks. Marked shipped from builder confirmation. Synthetic/no-auth-business and fine-hover-profile limits retained; historical FAILs not relabelled, CI836/other deltas untouched. Nova869 already delivered390 preview toChris854. Evidence paths above; no Lily tests/browser/audit/send.

- 2026-11-10 21:41:22 CST — Parent relays Nova21:41:09, Pi867 exact “Yes” at21:38:14 to866 and Nova868 acknowledgment. SAME builder authorized fresh nine-hour-gap preflight/full CLI JSON diagnosis and SAME safe isolated QA resumption, with conditional automation-only native dialog-click correction or proved-bug minimal regression/new candidate. Full matrix/one new review pending; no backend/auth/records/CI836/other-feature authority or release proof. Previous two-failure stop historical for this path, prior evidence retained.

- 2026-11-10 12:41:14 CST — Parent relays Nova12:41:03 candidate07feb09/typecheck35fixture evidence, partial320 interactive proof and two capture-setup failures; actual second-error cause unknown. Browser closed, shipping STOP, Nova866 already requests full-error inspection/resumption authority from Pi. No further source/capture/reviewer/build until new scope; not visual PASS/released and no production reset defect inferred.

- 2026-11-10 12:30:24 CST — Parent relays Nova12:30:13: fresh7c caller review identifies new Orders/Availability sibling callers. Source implementation ACTIVE with All Jobs opt-in prop defaulting to legacy plus one-line page wiring; preserve generic/sibling behavior and operator shortPlaceholder/Chip.baseline. Default/opt-in regressions planned, not a passed-check/review/release report. No new criteria/query scope, approval ask, Lily rescan/test or routing.

- 2026-11-10 12:27:12 CST — Parent relays Nova12:26:58 explicit same-owner SAFE UI EXECUTION clearance on current clean verified-live7c105b8 checkpoint/copy release. November5 baseline/nonnetwork-QA blockers resolved for this pure UI only. Fresh preflight/candidate and real-browser synthetic actual-controller/pure-helper evidence pending, no real auth/data/backend or failed-CI routing. CI836 separate holds remain; not built/tested/released, no duplicate builder/operator ask/Lily execution.

- 2026-11-05 12:05:20 CST — Parent relays Nova12:05:07 SOURCE PLAN ONLY complete: `../nova/workspace/threads/main/tasks/all-jobs-toolbar-preview/source-plan-2026-11-05.md`. Fresh HEAD80ea65a has extensive staged/unstaged operator auth/portal/PWA/orders/docs work; individually clean toolbar/query/test/doc paths do not establish a release baseline. Plan limits layout to RequestsToolbar plus focused tests/docs, preserving current selection/default/restore/query,44px responsive layout, Advanced Lost visibility and mobile parking; no generic Toolbar restyle. No edits/checks/browser/API/runtime performed. Nova857 already requests committed baseline and pending836 narrow read-only audit/tool-repair authority from Pi; owner HOLD until explicit scope. Dirty CI/auth/logo controls not adopted;850 stays sign-in only. Helper capture receipt is not fail-closed proof. No Lily audit, builder, new ask or execution/shipped claim.

- 2026-11-05 12:00:36 CST — Parent relays Nova12:00:18 acceptance of full854 scope; existing `all-jobs-toolbar-preview` owner assigned fresh source-only plan/preflight. No parallel or old-five-mock implementation. App edits/checks/browser/release execution are NOT cleared; CI836/operator-base/safe-QA holds remain,850 is sign-in only. Actual source disposition and required-clearance report pending; not code/build/QA/shipped.

- 2026-10-23 10:39:53 CDT — Captured Chris381 exact “lets try it” once by source ID; awaiting parent clarifier382 response. No app build route or second question.

- 2026-10-22 10:59 CDT — Current source and screenshot review completed; internal proposal shared with parent and Nova main for discussion only. Explicit rare-filter nesting need recorded; exact visual layout and build remain unapproved. No implementation, tests, browser or DB work.
- 2026-10-22 11:01:51 CDT — Parent confirms actual Telegram380 receipt: visible Search, primary multi-select status buttons, mobile wrapping, desktop Customer and secondary rare Filters/badge proposed to Chris with “Shall we use that layout?” Awaiting layout decision. Exact badge formula remains a proposal detail; no UI build route, approval or real-test claim.
- 2026-10-22 11:53:08 CDT — Parent relays Nova11:52:57: Chris814 at11:52:13 replies to811 asking for a preview before commit; relay spacing is not literal-original verified. Nova815 acknowledges private desktop/mobile DESIGN preview and has already delegated one static private-artifact mock. Private preview only is authorized; no application source/runtime data changes, app commit/deploy or layout/UI implementation approval. Nova coordinates artifact delivery; await URL/images and technical/visual representation notes.
- 2026-10-22 11:57:16 CDT — Parent relays Nova11:57:06: private static preview published at https://plantsupply.app/a/nova/private/artifacts/all-jobs-toolbar-design and shared with Chris via Nova816 replying to814. Nova reports captures at1440/320/390/480 and browser closed. Actual artifact path/source verification report remains pending. Delivery/captures are not independent QA, full-app acceptance, layout approval or app implementation authority. Await Chris review before any app build; no live data, app commit or deployment, no Lily browsing/audit/new mock or duplicate question.

- 2026-11-05 11:57:17 CST — Chris854 explicit four-primary UI supersedes the five-primary/visible-Customer proposal and pending381 ambiguity.855 is a placement reference; Nova ACK856 confirms same intent. Captured both once, privately read images and bounded current source/docs/shared callers. Corrected full requirement successfully delivered to Nova main for the same owner; requested actual blocked/execution-stage acknowledgement. CI836/operator/runtime/release/safe-QA gates remain, source-only/preflight, no implementation or shipped claim.

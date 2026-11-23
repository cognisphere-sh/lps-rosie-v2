# Supplier shared AR detail presentation

`AvailabilityRequestView` is the shared body/footer for
`/public/availability/:token` and `/partner/:id/requests/:arId`. Its header
card, note card and submit bar are exported (`ARRequestHeader`,
`ARRequestNote`, `ARSubmitBar`). The current `ARRequestHeader` callers are the
supplier/public response body; admin/job summaries have their own header
presentation (see [all-jobs.md](all-jobs.md)).

## Desktop AR header

`ARRequestHeader` alone opts into `PartnerDetailHeader.desktopARSummary` and
`PartnerFulfillment.desktopGrouped`. On screen at viewport widths of 900px
and up, the existing read-only status sits left, existing contractor/job
display is centered, and mode plus a prominent date sit right. Side tracks are equal,
so centering does not depend on status or schedule text width. Long content
wraps without ellipsis. `app/app/ar-summary.css` scopes all changes to this
opt-in and screen media: generic helper defaults, Order controls and printing
are unchanged.

A named container query requires 44rem of actual header-content width for the
three-zone layout. Narrow desktop columns use a readable stacked fallback:
status left / grouped mode-date right near the top, then centered identity.
It does not fake a mobile viewport or shrink text to force three columns.
Below 900px the existing markup/layout remains.

Since 2026-11-23 the shared customer details are not header zones: the card
closes with the order page's **Additional details** section (`OrderSection` +
`DetailsList`, fields from `orderDetailsTemplate`: Customer, Delivery address,
one Delivery contact per contact), so a request and an order show them
identically — open on desktop, collapsed on phones (`detailsOpen={!mobile}`),
contacts as plain text.

The date still comes from `jobSchedules[].expectedInstallDate` through
`formatWeekdayMonthDay`; each linked job keeps its own mode/date pair.
Unknown values keep the existing confirmation wording. Customer/contact/address
inclusion still uses `shareCustomerDetails` plus the existing available-data
predicate. There is no new ETA, date mapping, canonical company/contact repair,
field/default, action, workflow, permission or disclosure-policy change. Public
availability remains forced dark; the authenticated theme remains inherited.

`lib/ar-desktop-summary.test.tsx` checks opt-in/default boundaries, normalized
legacy phone markup, privacy-off absence, missing details, multi-job schedules,
the Additional details fields and open/collapsed state, long content, read-only
supplied status and screen/container scoping.
Actual browser evidence is separate from these DOM/source assertions.

## Existing table and footer presentation

Only that view and the job page's AR tab pass `centerStatus` to `ARLineTable`. The prop defaults to
`false`: ordinary Ops drawers, focused portal-style drawers, supplier profiles
and leading-column By-item tables retain their prior presentation. It affects
only the desktop table: Status heading text and the row's picker wrapper are
centered in the existing grid track. A transparent 3px header left border
matches each row's accent border so their track centers coincide. The existing
column order, saved reorder/resize widths, content, horizontal overflow and
picker semantics are unchanged; only the immediate desktop Status trigger button
has a minimum 44px height, via `[&>button]:min-h-11`. Nested in-cell answer-dialog
buttons (No Sub, Cancel, Submit and Save answer) retain their existing sizing.
The trigger's labels/options and font size are unchanged. Below 900px,
the shared view still mounts the existing stacked phone cards and labelled
Status controls instead of the desktop table.

The pinned footer holds the centered full-width button (up to 384px) alone;
the explanatory sentence under it was removed on 2026-10-07, here and on the
job page's AR tab, which draws the same `ARSubmitBar`. Safe-area padding and the independently scrolling body
remain intact. Since 2026-10-07 the button is a plain `bg-primary` /
`text-primary-foreground` button in the app's theme colour (it previously
reused the purple-tinted `/desert-night-chat.webp` artwork); it retains its
focus outline, disabled semantics and 48px minimum height.

All current handlers and gates remain as before: Submit/Re-Submit depends on
stored `submittedAt`, saving disables the action and says Submitting, accepted
answers play the existing receipt, failed submission leaves the existing
error behavior, and closed requests have no submit bar. Notes, answer dialogs,
prices, disclosures, summaries and the printable sheet are unchanged. This is
not a database/API/publication/lifecycle change; the existing Draft and
permission gates remain owned by the routes and APIs.

## Phone tabs, Set status and countdown (2026-11-23)

Below 900px the shared view puts **Pending N** / **All N** tabs where the
counts strip's Total · Pending · Subtotal row was. `SummaryStrip mobileTabs`
hides that row, and the *Counts by status* disclosure stays under the tabs. The
tabs open on Pending while any line is unanswered. A line answered there keeps
its place until Pending is chosen again. A portal phone card whose line is
unanswered and editable draws a primary **Set status** button (`LineStatusPicker
action`) in its Status cell, in place of the status pill, with no chevron. Its
listbox leaves out Pending, which the button already stands for. The picker,
answer dialogs and writes are unchanged. `ARSubmitBar` takes a `countdown`:
*N of M still pending · Subtotal so far $X* over a progress bar, above the
button. A closed request has no submit bar and gets the countdown as its own
pinned footer (`PendingCountdownBar`). Chris's portal-drawing AR (focused job
tab and drawer) uses the same tabs, button and countdown through
`AREditorBody` / `AREditorFooter countdown`. Desktop is unchanged.

## Verification boundary

`app/lib/availability-shared-detail-polish.test.tsx` adds offline DOM regression
coverage for the opt-in/default boundaries, persisted reorder/resize, keyboard
answering/focus, direct-trigger selector isolation across nested answer dialogs,
centered footer/decorative content, note submission/receipt,
loading/saving/closed/error gates and the three phone card breakpoints. These
assertions do not establish browser geometry, contrast, motif recognition,
long-table scrolling or independent reference similarity.

The isolated source candidate's automated tests, typecheck/build and rendered
QA are **unverified** while resource-safe execution authorization is held.
Before release, independent technical approval and the `visual-ui-release-qa`
exact-candidate gate must cover both routes at 320/390/480/1440px, keyboard and
answer dialog focus, long tables/text, horizontal scroll, reorder/resize and
all affected states. Private chat/customer references must not become public
fixtures or evidence. Source inspection alone is not a visual PASS or a release.

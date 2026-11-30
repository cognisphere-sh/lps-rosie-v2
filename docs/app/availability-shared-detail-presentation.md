# Supplier shared AR detail presentation

`AvailabilityRequestView` is the shared body/footer for
`/public/availability/:token` and `/partner/:id/requests/:arId`. Its header
card, note card and submit bar are exported (`ARRequestHeader`,
`ARRequestNote`, `ARSubmitBar`). The current `ARRequestHeader` callers are the
supplier/public response body; admin/job summaries have their own header
presentation (see [all-jobs.md](all-jobs.md)).

## Job details card

Since 2026-11-24 `ARRequestHeader` is the order page's job details card at
every width, replacing the desktop three-zone summary (`PartnerDetailHeader`,
`ar-summary.css`): `RecordDetailsRow` (`record-row.tsx`) — the request's status
pill in its tone, then each linked job's EDD and pickup/delivery — wrapping on
a phone. It has no name (the page header, `RecordPageHeader`, carries the job
name over the supplier) and no count or total (the pending bar has them).

The card closes with the order page's **Additional details** section
(`OrderSection` + `DetailsList`, fields from `orderDetailsTemplate`: Customer,
Delivery address, one Delivery contact per contact), so a request and an order
show them identically — open on desktop, collapsed on phones
(`detailsOpen={!mobile}`), contacts as plain text.

The date still comes from `jobSchedules[].expectedInstallDate`. Unknown values
read `—` (date) or nothing (mode), as on the order card. Customer/contact/address
inclusion still uses `shareCustomerDetails` plus the existing available-data
predicate. Public availability remains forced dark; the authenticated theme
remains inherited.

`lib/ar-job-details.test.tsx` checks the row, the absent name, count and
total, multi-job schedules, read-only status, privacy-off absence,
missing details and the Additional details fields and open/collapsed state.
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
buttons (Cancel, Submit and Save answer) retain their existing sizing.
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

## Internal Job phone AR action opt-in (2026-11-30)

The internal Job supplier tab is an exception to the shared full-width phone
controls, not a supplier-portal redesign. `SupplierARPanel` gives its footer the
local `supplier-ar-submit` class and balanced insets; phone-only CSS under that
panel makes the filled Publish/current submit variant compact and centers its
own bounds. Pending-line Set status becomes a narrower neutral outline, keeping
its existing readable label, native 44px button, menu and answer behavior. The
shell mobile New-job FAB is hidden only while this panel is present in that page
column and returns when the panel is removed. Desktop and every other shared
caller retain their existing styling. The countdown remains separate above the
48px primary action. Only the phone Job panel measures that footer and the note textarea to reserve
native focus-scroll clearance on its actual Selected-job scroller; it restores
the previous padding when the panel leaves or changes to desktop. See [All jobs](all-jobs.md#job-page-tabs-and-the-ar-tab) for
the local sizing and scope; `lib/supplier-ar-actions.test.tsx` covers DOM/source
scope and unchanged gates, not browser geometry.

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

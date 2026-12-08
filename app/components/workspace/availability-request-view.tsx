'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ARLineTable } from './availability'
import { ARPrintSheet } from './ar-print-sheet'
import { ARCardDeck, type ARView } from './ar-card-deck'
import { RecordDetailsRow, recordCard } from './record-row'
import { SubmitReceived } from './submit-received'
import { SummaryStrip } from './partner-summary-strip'
import { toggleStatus } from './demand-summary'
import { NothingPending, PendingCountdown, PendingCountdownBar, PendingTabs, usePendingTab } from './pending-progress'
import { DetailsList, OrderSection } from './orders'
import { arShownStatus, arStatusLabel, arStatusTone, arSubtotal, type ARDetail } from '@/lib/availability'
import { orderDetailsTemplate } from '@/lib/orders'
import { partnerRequestName as requestName, redactPartnerRequestRefs } from '@/lib/partner-display'
import { cn } from '@/lib/utils'

/**
 * The request's job details card — the order page's (2026-11-24), at every
 * width and in every view: one row of status, EDD and pickup/delivery, then —
 * where the request shares them — the customer, delivery address and contacts
 * as the order page's collapsible Additional details (the same fields),
 * collapsed in every view (2026-11-24). No name (the page header carries it), count
 * or total (the pending bar at the foot of the page has them).
 */
export function ARRequestHeader({ request }: { request: ARDetail }) {
  const details = request.shareCustomerDetails && (request.customer || request.shipping?.address) ? orderDetailsTemplate({ customer: request.customer ?? null,
    shippingAddress: [request.shipping?.address, request.shipping?.city, request.shipping?.state, request.shipping?.zip].filter(Boolean).join(', ') || null }) : []
  return (
    <section aria-label="Job details" className={recordCard}>
      <RecordDetailsRow id={request.id} status={<ARStatusPill status={request.status} />}
        schedules={(request.jobSchedules?.length ? request.jobSchedules : [{ fulfillmentMethod: null, expectedInstallDate: null }]).map((schedule) => ({ date: schedule.expectedInstallDate, method: schedule.fulfillmentMethod }))} />
      {details.length > 0 && <OrderSection label="Additional details" className="rounded-none border-x-0 border-b-0">
        <DetailsList details={details} />
      </OrderSection>}
    </section>
  )
}

/** A request's status as the order page's pill: its tone, compact. */
function ARStatusPill({ status }: { status: string }) {
  const tone = arStatusTone(status)
  return <span className="inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-semibold"
    style={{ color: `var(--lps-tone-${tone}-fg)`, borderColor: `var(--lps-tone-${tone}-fg)`, background: `var(--lps-tone-${tone}-bg)` }}>{arStatusLabel(status)}</span>
}

/** The request-wide note card under the lines; `children` is its field. */
export function ARRequestNote({ hint, children }: { hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 text-[13px] font-semibold">
      Note for this request
      {children}
      {hint && <span className="text-[12px] font-normal text-muted-foreground">{hint}</span>}
    </label>
  )
}

/** The wide, centered submit button with its explanation underneath. */
export function ARSubmitBar({ label, disabled, onSubmit, children, className, countdown }: {
  label: string
  /** Phones: the pending countdown over the button. */
  countdown?: ReactNode
  disabled: boolean
  onSubmit: () => void
  /** The explanation under the button, if any. */
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-none flex-col items-center gap-2 border-t border-border bg-card px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] md:px-4 print:hidden', className)}>
      {countdown && <div className="w-full max-w-sm min-[900px]:hidden">{countdown}</div>}
      <button
        type="button"
        onClick={onSubmit}
        disabled={disabled}
        // The app's own primary — the same teal (per theme) as Mark as Ready.
        className="min-h-12 w-full min-w-0 max-w-sm cursor-pointer rounded-lg border-none bg-primary px-3 py-2 text-[16px] font-semibold text-primary-foreground transition-[opacity,transform,scale] duration-100 ease-lps hover:opacity-90 enabled:active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        {label}
      </button>
      {children && <span className="max-w-prose text-center text-[12px] text-muted-foreground">{children}</span>}
    </div>
  )
}

/** The same request content and submit bar for authenticated and public views. */
export function AvailabilityRequestView({ request, loading, error, saving, onPatch, onSubmit, view = 'list', quick = false }: {
  request: ARDetail | null
  loading: boolean
  error: string
  saving: boolean
  onPatch: (itemId: number, changes: Record<string, string>) => Promise<void>
  /** Resolves true once the answers were accepted, which plays the received acknowledgement. */
  onSubmit: (supplierNote: string) => Promise<boolean>
  /** Phones: List or Cards — the page's header holds the switch (2026-11-24). */
  view?: ARView
  /**
   * Quick AR (2026-11-23): statuses and line notes only — no price anywhere,
   * the qty read-only outside the answer pop-ups, no request note. Complete is on the
   * deck's closing card and under the List (2026-11-24).
   */
  quick?: boolean
}) {
  const [supplierNote, setSupplierNote] = useState(request?.noteForSupplier ?? '')
  useEffect(() => { setSupplierNote(request?.noteForSupplier ?? '') }, [request?.id, request?.noteForSupplier])
  const [mobile, setMobile] = useState(false)
  // The count cells the lines are narrowed to; each click toggles one, none shows all.
  const [statusFilter, setStatusFilter] = useState<string[]>([])
  useEffect(() => {
    if (!window.matchMedia) return
    const media = window.matchMedia('(max-width: 899px)')
    const update = () => setMobile(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const editable = !!request && request.status !== 'closed'
  // Phones choose List or Cards (2026-11-23); Cards is the line deck, with price, qty and note on each card in the full form.
  const cards = mobile && view === 'cards'
  const lines = usePendingTab(request?.items ?? [], (item) => arShownStatus(item) == null, mobile, request?.id)
  const subtotal = quick ? undefined : request ? arSubtotal(request.items) : null
  const countdown = request && mobile && !cards && <PendingCountdown pending={lines.pending} total={lines.total} subtotal={subtotal} />
  // Set after a successful Submit: shows the acknowledgement; true on a re-submit.
  const [received, setReceived] = useState<boolean | null>(null)
  const dismissReceived = useCallback(() => setReceived(null), [])
  // Submitting with lines still unanswered is allowed — some plants genuinely
  // have no answer yet — but the bar asks once, with the count, first. The
  // answer holds for a retry until the count changes or the submit lands.
  const pending = request ? request.items.length - request.answeredCount : 0
  const [confirmPending, setConfirmPending] = useState(false)
  useEffect(() => setConfirmPending(false), [pending])
  // One label whether or not it was submitted before: Complete (2026-11-24, was Submit / Re-Submit availability).
  const submitLabel = saving ? 'Completing…' : confirmPending ? 'Complete anyway' : 'Complete'
  const submit = async () => {
    if (pending > 0 && !confirmPending) { setConfirmPending(true); return }
    const resubmit = !!request?.submittedAt
    if (await onSubmit(supplierNote)) {
      setConfirmPending(false)
      setReceived(resubmit)
    }
  }
  return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {cards && request ? (
        // The deck: Quick AR's card, and in the full form the price, qty and note editable on it.
        <div className="flex min-h-0 min-w-0 flex-1 flex-col px-4 pt-1 pb-[max(12px,env(safe-area-inset-bottom))] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] print:hidden">
          {error && <div role="alert" className="mb-2 flex-none break-words rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-[13px] text-destructive">{error}</div>}
          {/* The job details card heads every view (2026-11-24). */}
          <div className="mb-2 flex-none"><ARRequestHeader request={request} /></div>
          {!editable && <p className="m-0 mb-2 flex-none rounded-xl border border-border bg-card px-4 py-3 text-[13px] text-muted-foreground">This request is closed — the lines are read-only.</p>}
          <ARCardDeck items={request.items} editable={editable && !saving} pricing={!quick} onPatch={onPatch} displayText={redactPartnerRequestRefs}
            doneHint={!editable ? 'This request is closed — the lines are read-only.'
              : quick ? 'Submit to send your answers to the office, or make changes first.'
              : 'Switch to List to add a note for the whole request and submit.'}
            submit={quick && editable ? <button type="button" onClick={() => void submit()} disabled={saving}
              className="min-h-12 cursor-pointer rounded-xl bg-primary px-5 text-[16px] font-semibold text-primary-foreground transition-[opacity,scale] duration-100 ease-lps hover:opacity-90 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-60">{submitLabel}</button> : undefined} />
        </div>
      ) : (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-3 pb-5 pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] md:px-4 [&>*]:shrink-0">
        {error && (
          <div role="alert" className="break-words rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-[13px] text-destructive">
            {error}
          </div>
        )}

        {loading && (
          <div className="py-16 text-center text-[13px] text-muted-foreground">Loading…</div>
        )}

        {request && (
          <>
            {/* The job details card, the order page's: status, schedules, items and total, then the shared customer details. */}
            <ARRequestHeader request={request} />

            {!quick && <ARPrintSheet request={request} name={requestName(request)} displayText={redactPartnerRequestRefs} />}

            <PendingTabs tab={lines.tab} onChange={lines.choose} pending={lines.pending} total={lines.total} />

            {!quick && <SummaryStrip items={request.items} subtotal={arSubtotal(request.items)} activeStatuses={statusFilter} collapseOnMobile mobileTabs
            onToggleStatus={(value) => setStatusFilter((cur) => toggleStatus(cur, value))} />}

            {mobile && lines.tab === 'pending' && !lines.shown.length ? <NothingPending /> : <ARLineTable
              items={statusFilter.length ? lines.shown.filter((item) => statusFilter.includes(arShownStatus(item) ?? '')) : lines.shown}
              editable={editable && !saving}
              onPatch={onPatch}
              displayText={redactPartnerRequestRefs}
              design="portal"
              mobileCards={mobile}
              drawerModal={mobile}
              centerStatus
              quick={quick}
            />}

            {!quick && <ARRequestNote hint={editable && 'Sent with your availability when you submit.'}>
              <textarea aria-label="Note for this request" value={supplierNote} maxLength={10000}
                readOnly={!editable} disabled={saving} rows={3}
                placeholder="Add any conditions or information that apply to the whole request…"
                className="w-full rounded-md border border-input bg-background p-2 text-[13px] font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onChange={(event) => setSupplierNote(event.target.value)} />
            </ARRequestNote>}


            {!editable && (
              <p className="m-0 text-[12px] text-muted-foreground">
                This request is closed — the lines are read-only.
              </p>
            )}
          </>
        )}
      </div>
      )}

      {/* The submit bar is pinned under the list, the button wide: Complete,
          the same before and after a first submit. */}
      {/* List has the bar, Quick AR's List too (2026-11-24); Cards submits from its closing card. */}
      {request && editable && !cards && (
        <ARSubmitBar onSubmit={() => void submit()} disabled={saving} countdown={countdown}
          label={submitLabel}>
          {confirmPending && (
            <span role="status" className="font-semibold text-foreground">
              {pending} {pending === 1 ? 'line still has' : 'lines still have'} no answer. Complete anyway, or answer {pending === 1 ? 'it' : 'them'} first.
            </span>
          )}
        </ARSubmitBar>
      )}
      {request && !editable && countdown && <PendingCountdownBar pending={lines.pending} total={lines.total} subtotal={subtotal} />}
      {received !== null && <SubmitReceived title={received ? 'Update received' : 'Availability received'} message="Thanks! Chris has your answers." onDone={dismissReceived} />}
      </div>
  )
}

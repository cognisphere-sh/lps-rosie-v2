'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { PartnerDetailHeader, PartnerFulfillment } from './partner-detail-header'
import { ARLineTable } from './availability'
import { ARPrintSheet } from './ar-print-sheet'
import { SubmitReceived } from './submit-received'
import { SummaryStrip } from './partner-summary-strip'
import { toggleStatus } from './demand-summary'
import { NothingPending, PendingCountdown, PendingCountdownBar, PendingTabs, usePendingTab } from './pending-progress'
import { DetailsList, OrderSection } from './orders'
import { arShownStatus, arStatusLabel, arSubtotal, type ARDetail } from '@/lib/availability'
import { orderDetailsTemplate } from '@/lib/orders'
import { partnerRequestName as requestName, redactPartnerRequestRefs } from '@/lib/partner-display'
import { cn } from '@/lib/utils'

/**
 * The request's header card: the name with its status and the schedules, then
 * — where the request shares them — the customer, delivery address and
 * contacts as the order page's Additional details (2026-11-23): the same
 * fields, list and collapsible section, open unless `detailsOpen` is false.
 * The supplier and public response pages draw the same card.
 */
export function ARRequestHeader({ request, name, status, detailsOpen = true }: { request: ARDetail; name: string; status: ReactNode; detailsOpen?: boolean }) {
  const details = request.shareCustomerDetails && (request.customer || request.shipping?.address) ? orderDetailsTemplate({ customer: request.customer ?? null,
    shippingAddress: [request.shipping?.address, request.shipping?.city, request.shipping?.state, request.shipping?.zip].filter(Boolean).join(', ') || null }) : []
  return (
    <PartnerDetailHeader name={name} status={status} desktopARSummary
      schedule={<div aria-label="Job schedules" className="ar-summary-schedules flex flex-col gap-1.5">{(request.jobSchedules?.length ? request.jobSchedules : [{ fulfillmentMethod: null, expectedInstallDate: null }]).map((schedule, index) => <PartnerFulfillment desktopGrouped key={index} job={(request.jobSchedules?.length ?? 0) > 1 ? `Job ${index + 1}` : undefined} method={schedule.fulfillmentMethod} date={schedule.expectedInstallDate} />)}</div>}
    >
      {details.length > 0 && <OrderSection label="Additional details" defaultOpen={detailsOpen} className="-mx-3 -mb-3 rounded-none border-x-0 border-b-0">
        <DetailsList details={details} />
      </OrderSection>}
    </PartnerDetailHeader>
  )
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
export function AvailabilityRequestView({ request, loading, error, saving, onPatch, onSubmit }: {
  request: ARDetail | null
  loading: boolean
  error: string
  saving: boolean
  onPatch: (itemId: number, changes: Record<string, string>) => Promise<void>
  /** Resolves true once the answers were accepted, which plays the received acknowledgement. */
  onSubmit: (supplierNote: string) => Promise<boolean>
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
  const lines = usePendingTab(request?.items ?? [], (item) => arShownStatus(item) == null, mobile, request?.id)
  const countdown = request && mobile && <PendingCountdown pending={lines.pending} total={lines.total} subtotal={arSubtotal(request.items)} />
  // Set after a successful Submit: shows the acknowledgement; true on a re-submit.
  const [received, setReceived] = useState<boolean | null>(null)
  const dismissReceived = useCallback(() => setReceived(null), [])
  // Submitting with lines still unanswered is allowed — some plants genuinely
  // have no answer yet — but the bar asks once, with the count, first. The
  // answer holds for a retry until the count changes or the submit lands.
  const pending = request ? request.items.length - request.answeredCount : 0
  const [confirmPending, setConfirmPending] = useState(false)
  useEffect(() => setConfirmPending(false), [pending])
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
            {/* The header card: a strip with the status, the name and the
                requested date, then the customer's contact, the delivery
                address and our note — each only where the request shares it. */}
            <ARRequestHeader request={request} name={request.jobName ? redactPartnerRequestRefs(request.jobName) : requestName(request)} detailsOpen={!mobile}
              status={<span className="inline-flex h-8 items-center rounded-full border border-border bg-card px-3.5 text-[13px] text-muted-foreground">{arStatusLabel(request.status)}</span>}
            />

            <ARPrintSheet request={request} name={requestName(request)} displayText={redactPartnerRequestRefs} />

            <PendingTabs tab={lines.tab} onChange={lines.choose} pending={lines.pending} total={lines.total} />

            <SummaryStrip items={request.items} subtotal={arSubtotal(request.items)} activeStatuses={statusFilter} collapseOnMobile mobileTabs
            onToggleStatus={(value) => setStatusFilter((cur) => toggleStatus(cur, value))} />

            {mobile && lines.tab === 'pending' && !lines.shown.length ? <NothingPending /> : <ARLineTable
              items={statusFilter.length ? lines.shown.filter((item) => statusFilter.includes(arShownStatus(item) ?? '')) : lines.shown}
              editable={editable && !saving}
              onPatch={onPatch}
              displayText={redactPartnerRequestRefs}
              design="portal"
              mobileCards={mobile}
              drawerModal={mobile}
              centerStatus
            />}

            <ARRequestNote hint={editable && 'Sent with your availability when you submit.'}>
              <textarea aria-label="Note for this request" value={supplierNote} maxLength={10000}
                readOnly={!editable} disabled={saving} rows={3}
                placeholder="Add any conditions or information that apply to the whole request…"
                className="w-full rounded-md border border-input bg-background p-2 text-[13px] font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onChange={(event) => setSupplierNote(event.target.value)} />
            </ARRequestNote>


            {!editable && (
              <p className="m-0 text-[12px] text-muted-foreground">
                This request is closed — the lines are read-only.
              </p>
            )}
          </>
        )}
      </div>

      {/* The submit bar is pinned under the list, the button wide: Submit, or
          Re-Submit once the request has been handed back before — including
          after we reopened it as New. */}
      {request && editable && (
        <ARSubmitBar onSubmit={() => void submit()} disabled={saving} countdown={countdown}
          label={saving ? 'Submitting…' : confirmPending ? 'Submit anyway' : request.submittedAt ? 'Re-Submit availability' : 'Submit availability'}>
          {confirmPending && (
            <span role="status" className="font-semibold text-foreground">
              {pending} {pending === 1 ? 'line still has' : 'lines still have'} no answer. Submit anyway, or answer {pending === 1 ? 'it' : 'them'} first.
            </span>
          )}
        </ARSubmitBar>
      )}
      {request && !editable && countdown && <PendingCountdownBar pending={lines.pending} total={lines.total} subtotal={arSubtotal(request.items)} />}
      {received !== null && <SubmitReceived title={received ? 'Update received' : 'Availability received'} message="Thanks! Chris has your answers." onDone={dismissReceived} />}
      </div>
  )
}

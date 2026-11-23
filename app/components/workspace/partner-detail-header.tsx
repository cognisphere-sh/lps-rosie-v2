import { formatWeekdayMonthDay } from '@/lib/format'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Shared order/request identity and fulfillment (2026-10-07): the name
 * (status at its right), then mode at the left and date at the right.
 * `children` close the card under it — the request's Additional details, drawn
 * as the order page's (2026-11-23). Only ARRequestHeader opts into the
 * screen-desktop grid; the generic default, phone and print presentation keep
 * this legacy structure.
 */
export function PartnerDetailHeader({ name, status, schedule, children, desktopARSummary = false }: {
  name: string
  status: ReactNode
  schedule: ReactNode
  children?: ReactNode
  /** AR-only desktop presentation. Generic callers and all mobile/print layouts stay unchanged. */
  desktopARSummary?: boolean
}) {
  const header = <header className="flex flex-col gap-2 rounded-xl bg-secondary/60 px-3 py-2.5">
    <div className={cn('flex min-w-0 items-start justify-between gap-3', desktopARSummary && 'ar-summary-identity')}>
      <h1 className="m-0 min-w-0 text-[18px] font-semibold leading-6 [overflow-wrap:anywhere]">{name}</h1>
      <div className={cn('flex-none', desktopARSummary && 'ar-summary-status')}>{status}</div>
    </div>
    {schedule}
  </header>
  return <section aria-label="Job details" className={cn('flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-card p-3', desktopARSummary && 'ar-summary-header')}>
    {desktopARSummary ? <div className="contents ar-summary-layout">{header}</div> : header}
    {children}
  </section>
}

/** A schedule as the header's second row: mode at the left, date at the right. */
export function PartnerFulfillment({ method, date, job, desktopGrouped = false }: { method: string | null; date: string | null; job?: string; desktopGrouped?: boolean }) {
  return <div className={cn('flex min-w-0 items-center justify-between gap-2 text-[12px]', desktopGrouped && 'ar-summary-fulfillment')}>
    <span className={cn('flex min-w-0 items-center gap-2', desktopGrouped && 'ar-summary-method')}>
      {job && <span className="text-muted-foreground">{job}</span>}
      <span className="rounded-full border border-lps-edge bg-card px-2.5 py-1 font-semibold text-primary">{method === 'delivery' ? 'Delivery' : method === 'pickup' ? 'Pickup' : 'Mode to be confirmed'}</span>
    </span>
    <span className={cn('flex-none text-right text-muted-foreground', desktopGrouped && 'ar-summary-date')}>{formatWeekdayMonthDay(date) || 'Date to be confirmed'}</span>
  </div>
}

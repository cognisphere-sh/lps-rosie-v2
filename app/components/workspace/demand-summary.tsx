'use client'

import { useId, useState } from 'react'
import { Funnel } from 'lucide-react'
import { money } from '@/lib/format'
import { StatusFilterTile } from './status-filter-tile'
import { MobileDisclosure } from './mobile-disclosure'
import { cn } from '@/lib/utils'

export type SummaryCell = { value: string; label: string; count: number; color: string }

/**
 * What a request is worth and where its lines stand — the one count strip of
 * the job's Request items tab, its AR tab and the supplier's AR page.
 *
 * Total items and Subtotal sit on top; under them every status is a cell of
 * equal height (number over name), zeros included, so "nothing is
 * unavailable" and "nobody has looked yet" cannot render alike. Each cell
 * toggles a filter when `onToggleStatus` is given; several can be on at once.
 */
export function DemandSummary({
  lineTotal,
  itemCount,
  cells,
  activeStatuses = [],
  onToggleStatus,
  collapseOnMobile = false,
  focusedMobileStatusDisclosure = false,
}: {
  lineTotal: number | null
  itemCount: number
  cells: SummaryCell[]
  /** The statuses the lines are filtered to, highlighted; each count cell toggles its own. */
  activeStatuses?: readonly string[]
  onToggleStatus?: (status: string) => void
  collapseOnMobile?: boolean
  /** Only the focused JR Request items surface opts into the wordless mobile control. */
  focusedMobileStatusDisclosure?: boolean
}) {
  const [statusesOpen, setStatusesOpen] = useState(false)
  const statusesId = useId()
  const statusCells = <div className="grid w-full grid-cols-4 gap-px bg-lps-hair @[760px]:grid-cols-7">
    {cells.map((c) => <StatusFilterTile key={c.value} label={c.label} count={c.count} color={c.color}
      selected={activeStatuses.includes(c.value)} disabled={!onToggleStatus} onClick={() => onToggleStatus?.(c.value)}
      className="rounded-none border-0 px-1 focus-visible:-outline-offset-2" />)}
  </div>
  return (
    <div data-demand-summary className="w-full overflow-hidden rounded-lg border border-lps-hair bg-secondary/45 @container">
      <div className={cn('flex w-full flex-wrap items-center justify-between border-b border-lps-hair bg-card', collapseOnMobile && 'max-[899px]:grid max-[899px]:grid-cols-3', focusedMobileStatusDisclosure && 'max-[899px]:flex-nowrap max-[899px]:gap-1 max-[899px]:pr-2')}>
        <div className={cn('flex items-center justify-center gap-1.5 px-3 py-2', collapseOnMobile && 'max-[899px]:flex-col max-[899px]:gap-0.5 max-[899px]:px-2', focusedMobileStatusDisclosure && 'max-[899px]:min-w-0 max-[899px]:flex-wrap max-[899px]:gap-1 max-[899px]:px-2')}>
          <span className="text-[12px] font-bold tabular-nums text-foreground">{itemCount}</span>
          <span className="whitespace-nowrap text-[11px] text-muted-foreground">
            Total {itemCount === 1 ? 'item' : 'items'}
          </span>
        </div>
        {collapseOnMobile && <div className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground min-[900px]:hidden">
          <span className="text-[12px] font-bold tabular-nums text-foreground">{cells.find(cell => cell.value === '' || cell.value === 'pending')?.count ?? 0}</span>
          <span>Pending</span>
        </div>}
        <div className={cn('flex flex-wrap items-center justify-center gap-1.5 px-3 py-2', collapseOnMobile && 'max-[899px]:flex-col-reverse max-[899px]:gap-0.5 max-[899px]:px-2', focusedMobileStatusDisclosure && 'max-[899px]:ml-auto max-[899px]:min-w-0 max-[899px]:px-2')}>
          <span className={cn('text-[11px] text-muted-foreground', focusedMobileStatusDisclosure && 'max-[899px]:sr-only')}>Subtotal</span>
          <span className={cn('whitespace-nowrap text-[13px] font-bold tabular-nums text-foreground', focusedMobileStatusDisclosure && 'max-[899px]:whitespace-normal max-[899px]:[overflow-wrap:anywhere]')}>
            {lineTotal == null ? '—' : money(lineTotal) || '$0.00'}
          </span>
        </div>
        {focusedMobileStatusDisclosure && <button type="button"
          aria-label={`${statusesOpen ? 'Hide' : 'Show'} request-item status filters`}
          aria-expanded={statusesOpen} aria-controls={statusesId}
          onClick={() => setStatusesOpen(open => !open)}
          className="my-1 flex size-11 flex-none cursor-pointer items-center justify-center rounded-lg border-none bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring min-[900px]:hidden print:hidden">
          <span className={cn('flex size-[30px] items-center justify-center rounded-md border',
            statusesOpen ? 'border-foreground bg-foreground text-background forced-colors:border-[3px]' : 'border-input bg-card text-foreground')}>
            <Funnel aria-hidden="true" size={16} />
          </span>
        </button>}
      </div>
      {focusedMobileStatusDisclosure
        ? <div id={statusesId} className={statusesOpen ? 'block' : 'hidden min-[900px]:block print:block'}>{statusCells}</div>
        : collapseOnMobile ? <MobileDisclosure label="Counts by status">{statusCells}</MobileDisclosure> : statusCells}
    </div>
  )
}

/** `statuses` with `status` switched on or off — a count cell's click. */
export function toggleStatus(statuses: string[], status: string) {
  return statuses.includes(status) ? statuses.filter((s) => s !== status) : [...statuses, status]
}

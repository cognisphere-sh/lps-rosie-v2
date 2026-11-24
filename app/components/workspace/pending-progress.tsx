'use client'

import { useEffect, useState } from 'react'

import { money } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * The phone layout of a request's lines (2026-11-23) — the supplier's AR and
 * order pages, Chris's AR tab/drawer and the focused job's Request tab:
 * Pending / All tabs where the Total · Pending · Subtotal strip was, a
 * full-width **Set status** button on each line still pending, and a sticky
 * countdown with the subtotal at the bottom.
 */

export type PendingTab = 'pending' | 'all'

/**
 * Which lines the tabs show. The tab opens on Pending while anything is
 * pending. A line answered on the Pending tab stays where it is until the tab
 * is chosen again, so the list never jumps under the finger. Off (`enabled`
 * false, i.e. desktop) every line shows.
 */
export function usePendingTab<T extends { id: number }>(items: T[], isPending: (item: T) => boolean, enabled: boolean, resetKey?: unknown) {
  const [tab, setTab] = useState<PendingTab | null>(null)
  const [kept, setKept] = useState<ReadonlySet<number>>(new Set())
  const pendingIds = items.filter(isPending).map((item) => item.id)
  const choose = (next: PendingTab) => { setTab(next); setKept(new Set(pendingIds)) }
  useEffect(() => { setTab(null) }, [resetKey])
  // Resolved once the lines are in: a request loads after the page mounts.
  useEffect(() => {
    if (tab == null && items.length) choose(pendingIds.length ? 'pending' : 'all')
  })
  const shown = enabled && tab === 'pending' ? items.filter((item) => isPending(item) || kept.has(item.id)) : items
  return { tab: tab ?? 'all', choose, shown, pending: pendingIds.length, total: items.length }
}

/** Pending N · All N, two equal buttons. Phones only; hidden from 900px. */
export function PendingTabs({ tab, onChange, pending, total, className }: {
  tab: PendingTab
  onChange: (tab: PendingTab) => void
  pending: number
  total: number
  className?: string
}) {
  return (
    <div role="tablist" aria-label="Lines" data-pending-tabs className={cn('grid grid-cols-2 gap-2 min-[900px]:hidden print:hidden', className)}>
      {([['pending', 'Pending', pending], ['all', 'All', total]] as const).map(([value, label, count]) => (
        <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => onChange(value)}
          className={cn('flex min-h-12 cursor-pointer items-center justify-center gap-1 rounded-xl border text-[15px] font-semibold transition-colors duration-150 ease-lps focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            tab === value ? 'border-primary/60 bg-primary/10 text-primary' : 'border-border bg-card text-muted-foreground hover:bg-muted')}>
          {label}{' '}<span className="font-medium tabular-nums opacity-80">{count}</span>
        </button>
      ))}
    </div>
  )
}

/** "N of M still pending · Subtotal so far $X" over a progress bar of the lines answered. */
export function PendingCountdown({ pending, total, subtotal, compact = false, className }: { pending: number; total: number
  /** Left out where no money is shown (Quick AR). */
  subtotal?: number | null
  /**
   * One row, never wrapping (2026-11-24), for a narrow bar — the job page's AR
   * tab, whose footer clears /jobs' New job button: `N of M pending` and
   * `Subtotal $X`, without "still" and "so far".
   */
  compact?: boolean
  className?: string }) {
  const done = total ? ((total - pending) / total) * 100 : 0
  return (
    <div data-pending-countdown className={cn('flex w-full flex-col gap-2', className)}>
      <div className={cn('flex items-baseline justify-between text-muted-foreground', compact ? 'flex-nowrap gap-x-2 text-[12px]' : 'flex-wrap gap-x-3 gap-y-0.5 text-[13px]')}>
        <span role="status" className={compact ? 'min-w-0 truncate' : 'whitespace-nowrap'}>{pending
          ? <><b className="font-bold tabular-nums text-foreground">{pending} of {total}</b> {compact ? 'pending' : 'still pending'}</>
          : <><b className="font-bold tabular-nums text-foreground">All {total}</b> have a status</>}</span>
        {subtotal !== undefined && <span className="flex-none whitespace-nowrap">{compact ? 'Subtotal' : 'Subtotal so far'} <b className="font-bold tabular-nums text-foreground">{subtotal == null ? '—' : money(subtotal) || '$0.00'}</b></span>}
      </div>
      <div role="progressbar" aria-label="Lines with a status" aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - pending}
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-lps motion-reduce:transition-none" style={{ width: `${done}%` }} />
      </div>
    </div>
  )
}

/** The countdown as a page's footer: the frame's last flex row, and sticky where the document itself scrolls (the public order page). */
export function PendingCountdownBar({ className, ...props }: Parameters<typeof PendingCountdown>[0]) {
  return (
    <div className={cn('sticky bottom-0 z-[3] flex-none border-t border-border bg-card px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] min-[900px]:hidden print:hidden', className)}>
      <PendingCountdown {...props} />
    </div>
  )
}

/**
 * A pending line's status trigger: a primary button, not a dropdown — its menu leaves Pending out (2026-11-23).
 * Pill-sized and centred where the status pill sits, with a 44px hit area on touch.
 */
export const setStatusButton = "relative inline-flex h-8 min-w-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border-none bg-primary px-3.5 text-[12px] font-semibold pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 pointer-coarse:after:content-[''] text-primary-foreground shadow-sm outline-none transition-[opacity,transform,scale] duration-100 ease-lps hover:opacity-90 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"

export function SetStatusLabel() {
  return <>Set status</>
}

/** The Pending tab once nothing is left on it. */
export function NothingPending({ className }: { className?: string }) {
  return <p data-nothing-pending className={cn('m-0 rounded-xl border border-border bg-card px-3 py-4 text-center text-[13px] text-muted-foreground min-[640px]:col-span-2', className)}>Every line has a status. They are all under All.</p>
}

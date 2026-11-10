'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CheckIcon, ChevronDown, ChevronLeft, ChevronRight } from '@/components/workspace/icons'
import { useOutsideClose } from '@/components/workspace/table-parts'
import { cn } from '@/lib/utils'

export interface Chip {
  label: string
  /**
   * The picked option labels. Empty means "all" for ordinary filters.
   * Filters with selectAllActions treat empty as no selected options.
   */
  values: string[]
  options: string[]
  onChange: (values: string[]) => void
  allLabel: string
  /**
   * Pick one at a time. For options that cannot overlap — a date range is
   * "the last 7 days" or "the last 30", never both.
   */
  single?: boolean
  selectAllActions?: boolean
  /** The chip's default pick, when not "all": differing from it counts as a narrowed filter. */
  baseline?: string[]
}

function ChipMenu({ chip }: { chip: Chip }) {
  const [open, setOpen] = useState(false)
  const pop = useOutsideClose(open, () => setOpen(false))
  const picked = new Set(chip.values)
  // With select-all actions an empty pick means "none", which filters
  // everything out — so it reads as an active filter, not as "all".
  const none = !!chip.selectAllActions && picked.size === 0
  const active = picked.size > 0 || none

  const toggle = (o: string) => {
    if (chip.single) {
      chip.onChange([o])
      setOpen(false)
      return
    }
    // The menu stays open: picking a second value is the point of a
    // multi-select, and closing after the first would hide it.
    chip.onChange(picked.has(o) ? chip.values.filter((v) => v !== o) : [...chip.values, o])
  }

  return (
    <div ref={pop} data-menu className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex cursor-pointer items-center gap-1.5 h-9 rounded-full border px-[11px] text-[12px] font-semibold transition-colors duration-150 ease-lps',
          active ? 'border-primary bg-secondary text-primary' : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        {none ? `${chip.label} · none` : picked.size === 1 ? chip.values[0] : picked.size ? `${chip.label} · ${picked.size}` : chip.label}
        <ChevronDown size={12} />
      </button>
      {open && (
        <div className="lps-pop lps-pop-down absolute left-0 top-[calc(100%+6px)] z-[80] max-h-[280px] min-w-[200px] overflow-auto rounded-xl border border-border bg-popover p-1.5 shadow-[var(--lps-shadow)]">
          {chip.selectAllActions ? <div className="flex items-center gap-2 px-2 py-1.5 text-[12px] text-muted-foreground">
            <button type="button" onClick={() => chip.onChange([...chip.options])} className="cursor-pointer hover:text-foreground">Select all</button>
            <button type="button" onClick={() => chip.onChange([])} className="cursor-pointer hover:text-foreground">Deselect all</button>
          </div> : (
          <button
            type="button"
            aria-pressed={!active}
            onClick={() => {
              chip.onChange([])
              setOpen(false)
            }}
            className={cn(
              'flex w-full cursor-pointer items-center gap-2 rounded-lg border-none bg-transparent px-2 py-1.5 text-left text-[12px] transition-colors duration-150 hover:bg-muted',
              active ? 'font-normal text-muted-foreground' : 'font-semibold text-foreground',
            )}
          >
            <span className="size-[15px] flex-none" />
            {chip.allLabel}
          </button>)}
          {chip.options.map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={picked.has(o)}
              onClick={() => toggle(o)}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2 rounded-lg border-none bg-transparent px-2 py-1.5 text-left text-[12px] transition-colors duration-150 hover:bg-muted',
                picked.has(o) ? 'font-semibold text-foreground' : 'font-normal text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-[15px] flex-none items-center justify-center rounded-[5px] border transition-colors duration-150 ease-lps',
                  picked.has(o)
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-background',
                )}
              >
                {picked.has(o) && <CheckIcon size={10} />}
              </span>
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export interface Pagination {
  page: number
  pageCount: number
  onPage: (page: number) => void
  busy?: boolean
}

/** Previous / next across server pages. Hidden while a search fits on one page. */
export function PageControls({ page, pageCount, onPage, busy }: Pagination) {
  return (
    <div className="flex items-center gap-1.5">
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Previous page"
        disabled={page <= 1 || busy}
        onClick={() => onPage(page - 1)}
      >
        <ChevronLeft size={14} />
      </Button>
      <span className="whitespace-nowrap text-[12px] tabular-nums text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Next page"
        disabled={page >= pageCount || busy}
        onClick={() => onPage(page + 1)}
      >
        <ChevronRight size={14} />
      </Button>
    </div>
  )
}

export function Toolbar({
  placeholder,
  searchLabel,
  query,
  onQuery,
  chips = [],
  controls,
  rightActions,
  hasFilters,
  onClear,
  summary,
  pagination,
  containerResponsive = false,
  toolbarRef,
  wideSearchWidth,
  forceCompact = false,
  showClear = true,
  summaryBelowSearch = false,
  singleRow = false,
}: {
  placeholder: string
  /** The search field's accessible name when the placeholder is a shortened form of it. */
  searchLabel?: string
  query: string
  onQuery: (value: string) => void
  chips?: Chip[]
  controls?: React.ReactNode
  /** Desktop shell controls placed in this toolbar's trailing cluster. */
  rightActions?: React.ReactNode
  hasFilters: boolean
  onClear: () => void
  summary: string
  pagination?: Pagination
  /** Let descendants respond to this toolbar's actual inline size. */
  containerResponsive?: boolean
  toolbarRef?: React.Ref<HTMLDivElement>
  /** Fixed Search width in the wide container mode; compact remains flexible. */
  wideSearchWidth?: number
  /** Content-aware overflow override above the base CSS container threshold. */
  forceCompact?: boolean
  showClear?: boolean
  summaryBelowSearch?: boolean
  singleRow?: boolean
}) {
  const content = (
    <>
      <div
        data-toolbar-search
        style={wideSearchWidth ? ({ '--toolbar-wide-search-width': `${wideSearchWidth}px` } as React.CSSProperties) : undefined}
        className={cn(
          containerResponsive ? 'w-auto min-w-[84px] flex-1 md:w-auto @max-[599px]:basis-full' : singleRow ? 'min-w-[120px] flex-1 max-w-[290px]' : 'w-full min-w-0 md:w-[290px]',
          containerResponsive && wideSearchWidth && '@min-[1024px]:ml-px @min-[1024px]:w-[var(--toolbar-wide-search-width)] @min-[1024px]:flex-none',
          containerResponsive && forceCompact && '@min-[1024px]:!ml-0 @min-[1024px]:!w-auto @min-[1024px]:!flex-1',
        )}
      >
        <Input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={searchLabel ?? placeholder}
          className={cn(
            'h-9',
            containerResponsive && 'h-11 rounded-md border-input bg-background px-2 text-[14px] shadow-none dark:bg-background @max-[599px]:px-3 @max-[599px]:text-[16px]',
          )}
        />
        {summaryBelowSearch && summary && <div className="mt-1 text-[11px] text-muted-foreground">{summary}</div>}
      </div>
      {controls}
      {chips.map((chip) => (
        <ChipMenu key={chip.label} chip={chip} />
      ))}
      {showClear && hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="cursor-pointer border-none bg-transparent text-[12px] text-muted-foreground underline transition-colors duration-150 ease-lps hover:text-foreground"
        >
          Clear all
        </button>
      )}
      {(!containerResponsive || rightActions || (pagination && pagination.pageCount > 1)) && (
        <div
          data-toolbar-trailing
          className={cn(
            'ml-auto flex items-center justify-end',
            containerResponsive || singleRow ? 'w-auto flex-none flex-nowrap gap-1.5' : 'flex-wrap gap-3 min-[900px]:w-full min-[1024px]:w-auto',
          )}
        >
          {!summaryBelowSearch && summary && <span className={cn(
            'hidden whitespace-nowrap text-[12px] text-muted-foreground',
            containerResponsive ? 'md:@min-[700px]:inline md:text-[11px]' : 'md:inline',
          )}>
            {summary}
          </span>}
          {pagination && pagination.pageCount > 1 && <PageControls {...pagination} />}
          {rightActions}
        </div>
      )}
    </>
  )

  if (containerResponsive) {
    return (
      <div
        ref={toolbarRef}
        data-responsive-toolbar-container
        data-responsive-compact={forceCompact || undefined}
        className="@container relative flex-none border-b border-border bg-card"
      >
        <div
          data-responsive-toolbar-row
          className={cn(
            // Below 600px the row wraps once: Search alone, then the filters.
            'flex flex-nowrap items-center gap-1 px-2 py-2.5 @max-[599px]:flex-wrap @max-[599px]:gap-y-2',
            wideSearchWidth && '@min-[1024px]:px-4',
            forceCompact && '@min-[1024px]:!px-2',
          )}
        >
          {content}
        </div>
      </div>
    )
  }

  return (
    <div
      ref={toolbarRef}
      className={cn(
        'flex flex-none gap-2 border-b border-border bg-card px-4 py-2.5',
        singleRow
          // One row while it fits; a narrow page (a 1024px tablet, or a laptop
          // with the chat column open) wraps instead of clipping the trailing actions.
          ? 'flex-wrap items-center [&>button]:h-9 [&>button]:shrink-0 [&>button]:whitespace-nowrap [&>[data-menu]>button]:h-9 [&>[data-menu]>button]:whitespace-nowrap'
          : 'flex-wrap items-center',
      )}
    >
      {content}
    </div>
  )
}

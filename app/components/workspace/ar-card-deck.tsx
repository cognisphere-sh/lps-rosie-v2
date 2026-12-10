'use client'

import { ArrowLeftRight, ChartPie, Check, ChevronLeft, ChevronRight, GalleryHorizontalEnd, List, Truck, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'

import { arLineTotal, arResponseLabel, arResponseTone, arShownStatus, type ARItem } from '@/lib/availability'
import { money, num } from '@/lib/format'
import { toneDot } from '@/lib/job-requests'
import { cn } from '@/lib/utils'
import { StatusAnswerDialog, UNAVAILABLE } from './availability'
import { EmptyArtwork } from './empty-state'

/** How far a card must be dragged sideways to move to the next or previous one. */
const SWIPE_PX = 70
/** How long a card shows its new status before the next one comes. */
const SETTLE_MS = 800

/**
 * The picker's answers as round buttons. No Pending. Unavailable at the left and
 * Available at the right, both larger (72px against 48px); the other three
 * between (2026-11-24).
 */
const ACTIONS = [
  { value: 'unavailable', label: 'Unavailable', short: 'Unavailable', Icon: X, big: true },
  { value: 'can_order', label: 'Can Order/Arriving Soon', short: 'Can Order', Icon: Truck, big: false },
  { value: 'partial_qty', label: 'Partial Qty', short: 'Partial Qty', Icon: ChartPie, big: false },
  { value: 'diff_size_sub', label: 'Diff Sz/Sub', short: 'Diff Sz/Sub', Icon: ArrowLeftRight, big: false },
  { value: 'available', label: 'Available', short: 'Available', Icon: Check, big: true },
] as const

/** Qty and Size: one size for both, fitted to the card. */
const figure = 'text-[clamp(32px,min(20cqw,11cqh),96px)] font-bold leading-none tabular-nums'

const pickerOption = (status: string | null) => (status === 'arriving_soon' ? 'can_order' : status)

/**
 * An AR's lines as a Tinder-style card deck (2026-11-23) — Quick AR, and the
 * phone Cards view of the full form. A progress strip of one segment per line
 * in its status colour (tap to jump), one card per line with Qty, Size and the
 * name filling it, five round status buttons that open the full form's answer
 * pop-ups, and Prev / Next. A new status shows on its card for a moment, then
 * the next card comes; swiping only moves between cards. Both use one card
 * design; `pricing` swaps the read-only answer panel for one that edits the
 * available quantity, price and note and shows the line total (the full
 * form). Without it there is no price at all (Quick AR).
 */
export function ARCardDeck({ items, editable, onPatch, pricing = false, displayText = (text) => text, doneHint, submit }: {
  items: ARItem[]
  editable: boolean
  /** Settles after the saved request has been re-read (or failed). */
  onPatch: (itemId: number, changes: Record<string, string>) => Promise<void>
  pricing?: boolean
  displayText?: (text: string) => string
  /** The closing card's line under its count. */
  doneHint: ReactNode
  /** Quick AR: the closing card's Submit, with Make changes beside it (2026-11-24). */
  submit?: ReactNode
}) {
  // Statuses picked here but not yet re-read, so the card and strip show them at once.
  const [picked, setPicked] = useState<Record<number, string>>({})
  const statusOf = (line: ARItem) => (line.id in picked ? picked[line.id] : arShownStatus(line))
  const isPending = (line: ARItem) => statusOf(line) == null

  // The card shown; `items.length` is the closing card. Opens on the first pending line.
  const firstOpen = () => (items.length ? Math.max(0, items.findIndex((line) => arShownStatus(line) == null)) : null)
  const [index, setIndex] = useState<number | null>(firstOpen)
  useEffect(() => {
    if (index == null && items.length) setIndex(Math.max(0, items.findIndex((line) => arShownStatus(line) == null)))
  }, [index, items])
  const at = Math.min(index ?? 0, items.length)
  const item = items[at] as ARItem | undefined
  const answered = items.filter((line) => !isPending(line)).length
  const firstPending = items.findIndex(isPending)
  const [answering, setAnswering] = useState<string | null>(null)

  // After a status: hold this card, then move on — unless the user moves first.
  const [settling, setSettling] = useState<number | null>(null)
  const timer = useRef<number | null>(null)
  useEffect(() => () => { if (timer.current != null) window.clearTimeout(timer.current) }, [])
  const go = (next: number) => {
    if (timer.current != null) window.clearTimeout(timer.current)
    timer.current = null
    setSettling(null)
    setIndex(Math.max(0, Math.min(next, items.length)))
  }
  const back = () => go(at - 1)
  const next = () => go(at + 1)

  const save = (line: ARItem, changes: Record<string, string>) => {
    if ('status' in changes) setPicked((current) => ({ ...current, [line.id]: changes.status }))
    void onPatch(line.id, changes).catch(() => {}).finally(() => setPicked((current) => {
      const { [line.id]: _, ...rest } = current
      return rest
    }))
  }
  const answer = (line: ARItem, changes: Record<string, string>) => {
    save(line, changes)
    const from = items.indexOf(line)
    setSettling(line.id)
    if (timer.current != null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => go(from + 1), SETTLE_MS)
  }
  // The full form's picker rules: Available and Unavailable save as they are, the rest ask first.
  const pick = (value: string) => {
    if (!item) return
    if (value === 'available') answer(item, { status: 'available' })
    else if (value === 'unavailable') answer(item, UNAVAILABLE)
    else setAnswering(value === 'can_order' && item.status === 'arriving_soon' ? item.status : value)
  }

  // Arrow keys move between cards while no pop-up or field has focus.
  const keys = useRef({ back, next, open: false })
  keys.current = { back, next, open: answering != null }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (keys.current.open || (event.target instanceof HTMLElement && event.target.closest('input, textarea'))) return
      if (event.key === 'ArrowLeft') keys.current.back()
      if (event.key === 'ArrowRight') keys.current.next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Sideways drag on the card: left = next, right = back. Vertical drags scroll;
  // a drag that starts on a field or button is left to it.
  const drag = useRef<{ x: number; y: number; sideways: boolean | null } | null>(null)
  const [dx, setDx] = useState(0)
  const onPointerDown = (event: ReactPointerEvent) => {
    if ((event.pointerType === 'mouse' && event.button !== 0) || (event.target as HTMLElement).closest('input, textarea, button')) return
    // Touch captures on its own; a mouse drag keeps reporting past the card's edge.
    if (event.pointerType === 'mouse') event.currentTarget.setPointerCapture?.(event.pointerId)
    drag.current = { x: event.clientX, y: event.clientY, sideways: null }
  }
  const onPointerMove = (event: ReactPointerEvent) => {
    const start = drag.current
    if (!start) return
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (start.sideways == null && Math.max(Math.abs(x), Math.abs(y)) > 8) start.sideways = Math.abs(x) > Math.abs(y)
    if (start.sideways) setDx(x)
  }
  const onPointerEnd = (event: ReactPointerEvent) => {
    const start = drag.current
    drag.current = null
    setDx(0)
    if (!start?.sideways || event.type === 'pointercancel') return
    const x = event.clientX - start.x
    if (x <= -SWIPE_PX) next()
    else if (x >= SWIPE_PX) back()
  }

  const status = item ? statusOf(item) : null
  const tone = arResponseTone(status)
  const chosen = pickerOption(status)
  const name = item ? displayText(item.name) : ''

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Progress: one segment per line in its status colour; tap one to go to it. */}
      <div className="flex flex-none flex-col gap-1.5">
        <div className="flex justify-between gap-3 text-[12px] text-muted-foreground">
          <span aria-live="polite">{item ? `Line ${at + 1} of ${items.length}` : 'Done'}</span>
          <span role="status"><b className="font-bold tabular-nums text-foreground">{answered} of {items.length}</b> answered</span>
        </div>
        <div role="group" aria-label="Lines by status" className={cn('flex h-3 w-full', items.length > 40 ? 'gap-0' : 'gap-0.5')}>
          {items.map((line, position) => {
            const lineStatus = statusOf(line)
            return (
              <button key={line.id} type="button" onClick={() => go(position)}
                aria-label={`Line ${position + 1}: ${displayText(line.name)}, ${arResponseLabel(lineStatus)}`}
                aria-current={position === at ? 'step' : undefined}
                style={{ background: toneDot(arResponseTone(lineStatus)) }}
                className={cn('relative min-w-0 flex-1 cursor-pointer rounded-[2px] transition-[background-color,opacity] duration-150 ease-lps after:absolute after:inset-x-0 after:-inset-y-3 after:content-[""]',
                  lineStatus == null && 'opacity-40',
                  position === at && 'z-10 opacity-100 outline-2 outline-offset-1 outline-foreground')} />
            )
          })}
        </div>
      </div>

      {/* The card stack: the next line peeks out, tilted, behind the current one. */}
      <div className="relative min-h-0 flex-1">
        {at < items.length - 1 && <div aria-hidden="true" className="absolute inset-0 rotate-[3deg] rounded-3xl border border-border bg-muted" />}
        {item ? (
          <section key={item.id} aria-roledescription="card" aria-label={`Line ${at + 1} of ${items.length}`}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}
            style={{ ...(dx ? { transform: `translateX(${dx}px) rotate(${dx / 30}deg)` } : {}), borderColor: status == null ? undefined : toneDot(tone) }}
            className={cn('lps-pop absolute inset-0 [container-type:size] flex touch-pan-y flex-col gap-3 overflow-hidden rounded-3xl border-2 border-border bg-card p-4 shadow-[var(--lps-shadow)] transition-[border-color] duration-150 ease-lps',
              !dx && 'transition-[transform,border-color] duration-200')}>
            {/* One card design for both (2026-11-24): the status as one prominent
                row, Qty and Size side by side at the same size, the name, then
                the answer panel — read-only in Quick AR, editable with the price
                in the full form. Sized to the card (width and height). The card
                never scrolls (2026-11-24): on a short card the name and request
                note are clipped, the status row and answer panel always show. */}
            <div key={status ?? ''} className={cn('flex min-h-12 flex-none items-center gap-2.5 rounded-2xl px-4 text-[18px] font-bold', settling === item.id && 'lps-pop')}
              style={{ background: `var(--lps-tone-${tone}-bg)`, color: `var(--lps-tone-${tone}-fg)` }}>
              <span aria-hidden="true" className="size-3 flex-none rounded-full" style={{ background: toneDot(tone) }} />
              <span className="min-w-0 truncate">{arResponseLabel(status)}</span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
              <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-end gap-x-6">
                <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">Qty</span>
                <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">Size</span>
                <span className={figure}>{num(item.demandedQuantity) || '—'}</span>
                <span className={cn(figure, '[overflow-wrap:anywhere]')}>{item.size?.trim() || '—'}</span>
              </div>
              <h2 className={cn('m-0 font-bold leading-[1.05] [overflow-wrap:anywhere]', name.length > 40
                ? 'text-[clamp(18px,min(10cqw,5.5cqh),48px)]' : 'text-[clamp(22px,min(13cqw,7cqh),56px)]')}>{name}</h2>
              {item.noteForSupplier && <p className="m-0 whitespace-pre-wrap text-[14px] text-muted-foreground [overflow-wrap:anywhere]">{displayText(item.noteForSupplier)}</p>}
            </div>
            {pricing
              ? <CardFields key={item.id} item={item} editable={editable} onSave={(changes) => save(item, changes)} />
              : <AnswerDetails key={item.id} item={item} status={status} editable={editable} onSave={(changes) => save(item, changes)} />}
          </section>
        ) : (
          <section aria-label="All lines" className="lps-pop absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto rounded-3xl border border-border bg-card px-5 py-8 text-center">
            <EmptyArtwork art={firstPending < 0 ? 'bloom' : 'seed'} />
            <h2 className="m-0 font-serif text-[20px] font-bold">{firstPending < 0 ? `All ${items.length} lines have a status` : `${items.length - answered} ${items.length - answered === 1 ? 'line is' : 'lines are'} still pending`}</h2>
            <p className="m-0 max-w-prose text-[14px] text-muted-foreground">{doneHint}</p>
            {submit ? <div className="flex w-full max-w-xs flex-col gap-2">
              {submit}
              <button type="button" onClick={() => go(Math.max(0, firstPending))}
                className="min-h-12 cursor-pointer rounded-xl border border-border bg-card px-5 text-[16px] font-semibold transition-[background-color,scale] duration-100 ease-lps hover:bg-muted active:scale-[.97]">Review Pending</button>
            </div> : firstPending >= 0 && <button type="button" onClick={() => go(firstPending)}
              className="min-h-12 cursor-pointer rounded-xl bg-primary px-5 text-[16px] font-semibold text-primary-foreground transition-[opacity,scale] duration-100 ease-lps hover:opacity-90 active:scale-[.97]">Go to the first pending line</button>}
          </section>
        )}
      </div>

      <div className="flex flex-none flex-col gap-3">
        {item && <div role="group" aria-label="Status" className="grid grid-cols-[4fr_3fr_3fr_3fr_4fr] items-start gap-1">
          {ACTIONS.map(({ value, label, short, Icon, big }) => {
            const actionTone = arResponseTone(value)
            const selected = chosen === value
            return (
              <button key={value} type="button" aria-label={label} aria-pressed={selected} disabled={!editable || settling != null} onClick={() => pick(value)}
                className="group flex min-w-0 cursor-pointer flex-col items-center gap-1 disabled:cursor-not-allowed focus-visible:outline-none">
                {/* Every circle centred on one line, whatever its size or label. */}
                <span className="flex h-18 items-center"><span aria-hidden="true" style={{ color: selected ? '#fff' : toneDot(actionTone), background: selected ? toneDot(actionTone) : undefined }}
                  className={cn('flex items-center justify-center rounded-full bg-muted shadow-[var(--lps-shadow)] transition-[background-color,color,scale,opacity] duration-150 ease-lps group-enabled:group-active:scale-90 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring',
                    big ? 'size-18' : 'size-12', !editable && 'opacity-50')}>
                  <Icon className={big ? 'size-9' : 'size-6'} strokeWidth={2.5} />
                </span></span>
                <span aria-hidden="true" className={cn('text-center font-semibold leading-tight', big ? 'text-[14px]' : 'text-[11px]')}>{short}</span>
              </button>
            )
          })}
        </div>}
        <nav aria-label="Lines" className="grid grid-cols-2 gap-2">
          <button type="button" onClick={back} disabled={at === 0}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-full border border-border bg-card text-[14px] font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40">
            <ChevronLeft className="size-5" aria-hidden="true" />Prev
          </button>
          <button type="button" onClick={next} disabled={at >= items.length}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-full border border-border bg-card text-[14px] font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40">
            Next<ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </nav>
      </div>

      {answering && item && (
        <StatusAnswerDialog item={item} status={answering} onCancel={() => setAnswering(null)}
          onSave={(changes) => { setAnswering(null); answer(item, changes) }} />
      )}
    </div>
  )
}

const panelLabel = 'flex min-w-0 flex-col gap-1 text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground'
const panelBox = 'flex h-11 w-full min-w-0 items-center rounded-lg border px-3 text-[16px] font-semibold normal-case tracking-normal text-foreground'
const panelField = cn(panelBox, 'border-input bg-background font-normal outline-none focus-visible:border-ring disabled:opacity-60')
/** The supplier's note: never truncated, it grows a row at a time (scrolling inside past ~4). */
const noteField = cn(panelField, 'h-auto min-h-11 max-h-28 resize-none py-2 [field-sizing:content] [overflow-wrap:anywhere]')

/** The answer panel's frame, shared by both cards: a row of figures, then the note. */
function Panel({ figures, note }: { figures?: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-none flex-col gap-2 border-t border-border pt-3">
      {figures && <div className="grid grid-cols-3 gap-2">{figures}</div>}
      {note}
    </div>
  )
}

/**
 * Quick AR: the note as an editable field saved on blur, on every card as in
 * the full form (2026-12-08; it was only on answered cards); once the line has
 * a status, the available qty above it as plain read-only text. A substitute
 * has no field of its own: it is in the note, as in List. No price.
 */
function AnswerDetails({ item, status, editable, onSave }: { item: ARItem; status: string | null; editable: boolean; onSave: (changes: Record<string, string>) => void }) {
  const shown = 'min-w-0 py-1 text-[16px] font-semibold normal-case tracking-normal text-foreground'
  return (
    <Panel
      figures={status != null && <>
        <div className={panelLabel}>Avail qty<span className={cn(shown, 'tabular-nums')}>{num(item.availableQuantity) || '—'}</span></div>
      </>}
      note={<label className={panelLabel}>Note
        <Draft value={item.noteFromSupplier ?? ''} disabled={!editable} onCommit={(value) => onSave({ note_from_supplier: value })}
          render={(props) => <textarea {...props} rows={1} placeholder="Substitute, ETA, conditions…" className={noteField} />} />
      </label>} />
  )
}

/** The full form: available qty and unit price (saved on blur) beside the line total, then the note. */
function CardFields({ item, editable, onSave }: { item: ARItem; editable: boolean; onSave: (changes: Record<string, string>) => void }) {
  return (
    <Panel
      figures={<>
        <label className={panelLabel}>Avail qty
          <Draft value={item.availableQuantity == null ? '' : String(item.availableQuantity)} disabled={!editable} onCommit={(value) => onSave({ available_quantity: value })}
            render={(props) => <input {...props} inputMode="decimal" placeholder="—" className={cn(panelField, 'text-right tabular-nums')} />} />
        </label>
        <label className={panelLabel}>Unit price
          <Draft value={item.unitPrice == null ? '' : String(item.unitPrice)} disabled={!editable} onCommit={(value) => onSave({ unit_price: value })}
            render={(props) => <input {...props} inputMode="decimal" placeholder="$" className={cn(panelField, 'text-right tabular-nums')} />} />
        </label>
        <div className={panelLabel}>Line total<span className={cn(panelBox, 'justify-end border-transparent bg-muted/60 tabular-nums')}>{money(arLineTotal(item)) || '—'}</span></div>
      </>}
      note={<label className={panelLabel}>Note
        <Draft value={item.noteFromSupplier ?? ''} disabled={!editable} onCommit={(value) => onSave({ note_from_supplier: value })}
          render={(props) => <textarea {...props} rows={1} placeholder="Substitute, ETA, conditions…" className={noteField} />} />
      </label>} />
  )
}

/** A field that keeps its own draft and saves on blur (or Enter in an input) when it changed. */
function Draft({ value, disabled, onCommit, render }: {
  value: string
  disabled: boolean
  onCommit: (value: string) => void
  render: (props: { value: string; disabled: boolean; onChange: (event: { target: { value: string } }) => void; onBlur: () => void; onKeyDown: (event: ReactKeyboardEvent) => void }) => ReactNode
}) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const commit = () => { if (draft.trim() !== value.trim()) onCommit(draft.trim()) }
  return render({
    value: draft, disabled,
    onChange: (event) => setDraft(event.target.value),
    onBlur: commit,
    onKeyDown: (event) => { if (event.key === 'Enter' && event.currentTarget instanceof HTMLInputElement) event.currentTarget.blur() },
  })
}

export type ARView = 'list' | 'cards'

/**
 * Phones: List or Cards for the full form, kept per browser (a convenience);
 * opens on List. Quick AR keeps no choice and always opens on Cards.
 */
export function useARView() {
  const [view, setView] = useState<ARView>('list')
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('lps.ar.view')
      if (saved === 'list' || saved === 'cards') setView(saved)
    } catch {}
  }, [])
  const choose = (next: ARView) => {
    setView(next)
    try { window.localStorage.setItem('lps.ar.view', next) } catch {}
  }
  return [view, choose] as const
}

/** The List / Cards switch, two equal segments. */
export function ARViewToggle({ view, onChange, compact = false, className }: {
  view: ARView
  onChange: (view: ARView) => void
  /** Icons only, for the page header. */
  compact?: boolean
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label="View" className={cn('grid flex-none grid-cols-2 rounded-xl border border-border bg-muted p-1', compact && 'rounded-lg p-0.5', className)}>
      {([['list', 'List', List], ['cards', 'Cards', GalleryHorizontalEnd]] as const).map(([value, label, Icon]) => (
        <button key={value} type="button" role="radio" aria-checked={view === value} onClick={() => onChange(value)}
          className={cn('inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg text-[14px] font-semibold', compact ? 'size-9 rounded-md' : 'min-h-10', 'transition-colors duration-150 ease-lps focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            view === value ? 'bg-card text-foreground shadow-[var(--lps-shadow)]' : 'text-muted-foreground')}>
          <Icon className="size-4" aria-hidden="true" /><span className={compact ? 'sr-only' : undefined}>{label}</span>
        </button>
      ))}
    </div>
  )
}

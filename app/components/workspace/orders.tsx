'use client'

import Link from 'next/link'
import { ArrowDown, ArrowUp, ChevronDown, Layers, LayoutGrid, List, Plus, Trash2 } from 'lucide-react'
import { Fragment, useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { SummaryStrip } from './partner-summary-strip'
import { StatusFilterTile } from './status-filter-tile'
import { AnswerCell } from './answer-cell'
import { EditableText, EditableTextarea } from './editable'
import { Markdown } from './chat-kit'
import { LineCard, LineCardValue, LineStatusPill } from './line-card'
import { lineCardName } from '@/lib/line-card'
import { formatWeekdayMonthDay, money, num } from '@/lib/format'
import { orderEdd, orderRecordName, parseOrderDetails, isApsSupplier, ORDER_ITEM_STATUSES, ORDER_STATUSES, ORDER_ITEM_STATUS_LABELS, ORDER_STATUS_META, orderSubtotal, type Order, type OrderDetail, type OrderItem, type OrderLineChoice, type OrderStatus } from '@/lib/orders'
import { cn } from '@/lib/utils'
import { itemPill, toneDot, toneTint } from '@/lib/job-requests'
import { CopyOrderMenu } from './copy-order-menu'
import { RecordLinkCard, RecordRow, recordCard } from './record-row'
import { changeLogBullets, orderSheetDetails } from '@/lib/order-share'
import { useIsMobile, useToast } from './frame'
import { errorCopy } from '@/lib/error-copy'
import { confirmDialog } from './confirm-dialog'
import { SubmitReceived } from './submit-received'
import { EmptyState } from '@/components/workspace/empty-state'

const field = 'h-10 rounded-md border border-input bg-background px-2 text-[12px] outline-none focus-visible:border-ring'
const button = 'inline-flex min-h-10 items-center justify-center rounded-md border border-border px-3 text-[12px] font-semibold transition-colors duration-150 hover:bg-muted disabled:opacity-50'
const primary = 'inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-[opacity,transform,scale] duration-100 ease-lps hover:opacity-90 active:scale-[.97] disabled:opacity-50'

// An order's status in the shared tones (`--lps-tone-*`): text and border read
// the tone's `-fg`, which holds 4.5:1 on the card and the tint in both themes.
const orderBorder = 'border-[var(--order-text)]'
const orderText = 'text-[var(--order-text)]'
const orderTint = 'bg-[var(--order-bg)]'
function orderPalette(status: OrderStatus): CSSProperties {
  const tone = ORDER_STATUS_META[status]?.tone ?? 'grey'
  return { '--order-text': `var(--lps-tone-${tone}-fg)`, '--order-bg': `var(--lps-tone-${tone}-bg)` } as CSSProperties
}

function OrderStatusPill({ status, compact = false }: { status: OrderStatus; compact?: boolean }) {
  return <span data-order-status={status} style={orderPalette(status)} className={cn('inline-flex items-center justify-center whitespace-nowrap rounded-full border transition-colors duration-150 ease-lps', compact ? 'px-2.5 py-0.5 text-[12px] font-semibold' : 'h-7 px-3 text-[13px] font-medium sm:w-[8.5rem]', orderBorder, orderText, orderTint)}>{ORDER_STATUS_META[status]?.label ?? status}</span>
}

/** Chris's status dropdown (0155), drawn as the pill: any status, backwards or reopening. */
function OrderStatusSelect({ order, disabled, onChange }: { order: Order; disabled: boolean; onChange: (status: OrderStatus) => void }) {
  return <select aria-label={`Status of order ${orderRecordName(order)}`} data-order-status={order.status} value={order.status} disabled={disabled}
    onChange={(event) => onChange(event.target.value as OrderStatus)} style={orderPalette(order.status)}
    className={cn('cursor-pointer appearance-none rounded-full border px-2.5 py-0.5 text-center text-[12px] font-semibold disabled:cursor-default', orderBorder, orderText, orderTint)}>
    {ORDER_STATUSES.map((status) => <option key={status} value={status}>{ORDER_STATUS_META[status].label}</option>)}
  </select>
}

/** An order as one RecordRow: the /requests job card's row (2026-10-21); date and mode are the job's (0149). */
function OrderRow({ order, leading, identity, actions, status }: { order: Order; leading?: ReactNode; identity: ReactNode; actions?: ReactNode; status?: ReactNode }) {
  return <RecordRow id={order.id} status={status ?? <OrderStatusPill status={order.status} compact />} identity={identity} createdAt={order.createdAt}
    schedules={[{ date: orderEdd(order), method: order.fulfillmentMethod }]} count={order.items.length} total={orderSubtotal(order)} leading={leading} actions={actions} />
}

/** The order's job: `Lake house`; its reference only when it has no job name. */
function OrderIdentity({ order }: { order: Order }) {
  return <>{order.jobNames?.length ? order.jobNames.join(' · ') : orderRecordName(order)}</>
}

/** Additional details (0151): the field list, label over value, several to a row. */
function DetailsList({ details }: { details: OrderDetail[] }) {
  return <dl className="m-0 grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-x-6 gap-y-2">
    {details.map(({ field, value }, index) => <div key={index} className="min-w-0">
      <dt className="text-[11px] text-muted-foreground">{field}</dt>
      <dd className="m-0 whitespace-pre-wrap text-[13px] [overflow-wrap:anywhere]">{value}</dd>
    </div>)}
  </dl>
}

const iconButton = 'inline-flex size-8 flex-none items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground disabled:opacity-30'

/** Edits Additional details as field/value rows (0151): reorder, remove, add. */
function DetailsEditor({ value, onChange }: { value: OrderDetail[]; onChange: (next: OrderDetail[]) => void }) {
  const set = (index: number, patch: Partial<OrderDetail>) => onChange(value.map((detail, at) => at === index ? { ...detail, ...patch } : detail))
  const move = (index: number, by: number) => {
    const next = [...value]
    ;[next[index], next[index + by]] = [next[index + by], next[index]]
    onChange(next)
  }
  return <div className="flex flex-col gap-1.5">
    {value.map((detail, index) => {
      const name = detail.field.trim() || `Field ${index + 1}`
      return <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1.5 min-[640px]:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]">
        <input aria-label={`Field ${index + 1}`} placeholder="Field" value={detail.field} maxLength={100} onChange={(event) => set(index, { field: event.target.value })}
          className={cn(field, 'col-span-2 min-w-0 font-semibold min-[640px]:col-span-1')} />
        <textarea aria-label={`${name} value`} placeholder="Value" rows={1} value={detail.value} maxLength={2000} onChange={(event) => set(index, { value: event.target.value })}
          className="min-h-10 min-w-0 resize-none rounded-md border border-input bg-background px-2 py-2 text-[12px] outline-none [field-sizing:content] focus-visible:border-ring" />
        <span className="flex">
          <button type="button" aria-label={`Move ${name} up`} title="Move up" disabled={index === 0} onClick={() => move(index, -1)} className={iconButton}><ArrowUp size={14} /></button>
          <button type="button" aria-label={`Move ${name} down`} title="Move down" disabled={index === value.length - 1} onClick={() => move(index, 1)} className={iconButton}><ArrowDown size={14} /></button>
          <button type="button" aria-label={`Remove ${name}`} title="Remove" onClick={() => onChange(value.filter((_, at) => at !== index))} className={cn(iconButton, 'hover:text-destructive')}><Trash2 size={14} /></button>
        </span>
      </div>
    })}
    <button type="button" onClick={() => onChange([...value, { field: '', value: '' }])} className={cn(button, 'self-start gap-1')}><Plus size={14} />Add field</button>
  </div>
}

/**
 * One of the order's notes for the supplier, collapsed until opened
 * (2026-10-21): Additional details (customer, delivery, contacts; 0151) or the
 * Change log of material changes (0150).
 */
function OrderSection({ label, defaultOpen = false, className, children }: { label: string; defaultOpen?: boolean; className?: string; children: ReactNode }) {
  // Follows defaultOpen (it can change with the viewport) until toggled.
  const [toggled, setOpen] = useState<boolean | null>(null)
  const open = toggled ?? defaultOpen
  const contentId = useId()
  return <section aria-label={label} className={cn('min-w-0 rounded-xl border border-border bg-card px-3.5 py-2 text-[13px]', className)}>
    <button type="button" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(!open)}
      className="flex min-h-11 w-full cursor-pointer items-center gap-1.5 rounded-md border-none bg-transparent p-0 text-left text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring min-[900px]:min-h-8">
      <ChevronDown aria-hidden="true" size={14} className={cn('transition-transform duration-150 ease-lps', !open && '-rotate-90')} />{label}
      <span aria-hidden="true" className="ml-auto text-[12px] font-medium normal-case tracking-normal min-[900px]:hidden">{open ? 'Collapse' : 'Expand'}</span>
    </button>
    <div id={contentId} hidden={!open} className="pb-1">{children}</div>
  </section>
}

/** A markdown note in an OrderSection; Chris edits it in place. */
function OrderNote({ orderId, label, column, value, placeholder, editLabel, render, onSave, className }: {
  orderId: number; label: string; column: string; value: string | null; placeholder: string; editLabel: string
  render: (text: string) => ReactNode; onSave?: (value: string) => Promise<void>; className?: string
}) {
  if (!onSave && !value) return null
  return <OrderSection label={label} className={className}>
    {onSave
      ? <EditableTextarea table="orders" id={orderId} column={column} value={value} placeholder={placeholder}
          editLabel={editLabel} renderPreview={render} previewClickToEdit inlineControls onCommit={onSave} onSaved={() => {}} />
      : render(value!)}
  </OrderSection>
}

/** Additional details (0151): a field list; Chris clicks it to edit the fields. */
function OrderDetails({ order, onSave, defaultOpen, className }: { order: Order; onSave?: (body: Partial<Order>) => Promise<void>; defaultOpen?: boolean; className?: string }) {
  const [draft, setDraft] = useState<OrderDetail[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const details = order.additionalDetails ?? []
  if (!onSave && !details.length) return null
  const editLabel = `Edit additional details for ${orderRecordName(order)}`
  const edit = () => { setError(null); setDraft(details.length ? details : [{ field: '', value: '' }]) }
  async function save() {
    setError(null)
    try {
      const next = parseOrderDetails(draft)
      setBusy(true)
      await onSave!({ additionalDetails: next })
      setDraft(null)
    } catch (error) { setError(errorCopy(error, 'Could not save')) }
    finally { setBusy(false) }
  }
  return <OrderSection label="Additional details" defaultOpen={defaultOpen} className={className}>
    {draft ? <div role="group" aria-label={editLabel} className="flex flex-col gap-2 pt-1">
      <DetailsEditor value={draft} onChange={setDraft} />
      {error && <p role="alert" className="m-0 text-[12px] text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className={button} disabled={busy} onClick={() => setDraft(null)}>Cancel</button>
        <button type="button" className={primary} disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save details'}</button>
      </div>
    </div> : onSave ? <div className="flex items-start gap-2">
      {/* The list opens the editor on click; the button is its keyboard path. */}
      <div className="min-w-0 flex-1 cursor-text rounded-lg p-1 transition-colors duration-150 hover:bg-lps-tint" onClick={edit}>
        {details.length ? <DetailsList details={details} /> : <p className="m-0 text-lps-dim">Add the delivery address, contacts and payment method…</p>}
      </div>
      <button type="button" className={cn(button, 'min-h-8')} onClick={edit} aria-label={editLabel}>Edit</button>
    </div> : <DetailsList details={details} />}
  </OrderSection>
}

/** Below the order's rows (2026-10-21): bullets, a legacy pipe-table log read as bullets too. */
function OrderChangeLog({ order, onSave, className }: { order: Order; onSave?: (body: Partial<Order>) => Promise<void>; className?: string }) {
  return <OrderNote orderId={order.id} label="Change log" column="change_log" value={order.changeLog} placeholder="- MM/DD: material change (plant, size, quantity, price, mode, date)"
    editLabel={`Edit change log for ${orderRecordName(order)}`} render={(text) => <Markdown text={changeLogBullets(text)} />}
    onSave={onSave && ((value) => onSave({ changeLog: value }))} className={className} />
}

/**
 * The supplier's order list card (2026-10-21): the /requests job card's one
 * row; the whole card opens the order page through a stretched link under it.
 */
export function PartnerOrderCard({ order, supplierId }: { order: Order; supplierId: number }) {
  return <RecordLinkCard href={`/partner/${supplierId}/orders/${order.id}`} label={`${ORDER_STATUS_META[order.status].label} order ${orderRecordName(order)}`} data={{ 'data-order-row-status': order.status }}>
    <OrderRow order={order} identity={<OrderIdentity order={order} />} />
  </RecordLinkCard>
}

export type OrderView = 'order' | 'status' | 'plant'
export const ORDER_BUCKETS = ['new', 'processing', 'order_ready', 'completed'] as const
export type OrderFilter = (typeof ORDER_BUCKETS)[number]

export function OrderStatusFilters({ orders, selected, onChange }: { orders: Order[]; selected: readonly OrderFilter[]; onChange: (value: OrderFilter[]) => void }) {
  return <div role="group" aria-label="Order work buckets" className="flex gap-2 overflow-x-auto max-[899px]:w-full">
    {ORDER_BUCKETS.map((status) => {
      const label = status === 'order_ready' ? 'Ready' : ORDER_STATUS_META[status].label
      const count = orders.filter((order) => order.status === status).length
      const active = selected.includes(status)
      return <StatusFilterTile key={status} data-order-bucket={status}
        label={label} count={count} selected={active} color={`var(--lps-tone-${ORDER_STATUS_META[status].tone}-fg)`}
        aria-label={`${label}: ${count} ${count === 1 ? 'order' : 'orders'}, ${active ? 'selected' : 'not selected'}`}
        onClick={() => onChange(active ? selected.filter((value) => value !== status) : [...selected, status])}
        className="w-[9rem] min-w-[6.5rem] max-[899px]:w-auto max-[899px]:min-w-0 max-[899px]:flex-1 max-[399px]:px-1 max-[399px]:[&>span:last-child]:text-[11px]" />
    })}
  </div>
}

export function OrderViewControls({ value, onChange, includeOrders = false, floating = false }: { value: OrderView; onChange: (value: OrderView) => void; includeOrders?: boolean; floating?: boolean }) {
  const views = [...(includeOrders ? [{ id: 'order' as const, label: 'By order', Icon: List }] : []), { id: 'plant' as const, label: 'By plant', Icon: Layers }, { id: 'status' as const, label: 'By status', Icon: LayoutGrid }]
  return <div role="group" aria-label="Group order rows" className={cn('flex w-fit gap-1 rounded-xl border border-border bg-card p-1 min-[900px]:p-1.5', floating && 'absolute bottom-3 left-1/2 hidden -translate-x-1/2 shadow-[var(--lps-shadow)] min-[900px]:flex')}>
    {views.map(({ id, label, Icon }) => <button key={id} type="button" aria-label={label} title={label} aria-pressed={value === id} onClick={() => onChange(id)} className={cn('flex size-11 min-[900px]:size-9 cursor-pointer items-center justify-center rounded-lg border-none transition-colors duration-150 ease-lps', value === id ? 'bg-foreground text-background' : 'bg-transparent text-muted-foreground hover:bg-lps-tint hover:text-foreground')}><Icon aria-hidden="true" className="size-5" /></button>)}
  </div>
}

type OrderItemEditor = (item: OrderItem, column: string, value: string) => Promise<void>

type OrderLine = { order: Order; item: OrderItem }
const orderLineStyle = (status: string): CSSProperties & { '--order-line-accent': string } => {
  const tone = itemPill(status, null, null).tone
  return { background: toneTint(tone), borderLeft: `3px solid ${toneDot(tone)}`, '--order-line-accent': toneDot(tone) }
}
const itemColors: Record<string, string> = {
  available: 'text-[var(--lps-tone-green-fg)]', partial_qty: 'text-[var(--lps-tone-yellow-fg)]', need_to_order: 'text-[var(--lps-tone-orange-fg)]',
  arriving_soon: 'text-[var(--lps-tone-lime-fg)]', diff_size_sub: 'text-[var(--lps-tone-purple-fg)]',
  unavailable: 'text-[var(--lps-tone-red-fg)]', pending: 'text-muted-foreground',
}

function OrderItemStatus({ status, onChange, portal = false, pill = false }: { status: string; onChange?: (status: string) => void; portal?: boolean; pill?: boolean }) {
  // `pill`: the line card's toned pill, a native select laid over it on a 44px target.
  if (pill) return <span className="relative inline-flex min-h-11 max-w-full min-w-0 items-center justify-center">
    <LineStatusPill tone={itemPill(status, null, null).tone} label={ORDER_ITEM_STATUS_LABELS[status] ?? status} chevron={!!onChange} />
    {onChange && <select aria-label="Update plant status" className="absolute inset-0 cursor-pointer opacity-0" value={status} onChange={(event) => onChange(event.target.value)}>
      {ORDER_ITEM_STATUSES.map((value) => <option key={value} value={value}>{ORDER_ITEM_STATUS_LABELS[value]}</option>)}
    </select>}
  </span>
  // `portal`: the request page's status pill — rounded, toned text, centred in its cell.
  if (onChange) return <select aria-label="Update plant status" className={portal
    ? cn('cursor-pointer rounded-full border border-border bg-secondary/60 px-3 font-medium outline-none transition-colors duration-150 ease-lps focus-visible:ring-2 focus-visible:ring-ring', itemColors[status] ?? 'text-muted-foreground', 'h-9 max-w-40 text-[12px]')
    : `${field} h-8 max-w-40 py-0`} value={status} onChange={(event) => onChange(event.target.value)}>
    {ORDER_ITEM_STATUSES.map((value) => <option key={value} value={value}>{ORDER_ITEM_STATUS_LABELS[value]}</option>)}
  </select>
  return <span className={cn('inline-flex min-h-7 items-center rounded-full border border-current px-2.5 text-[12px] font-medium transition-colors duration-150 ease-lps', itemColors[status] ?? 'text-muted-foreground')}>{ORDER_ITEM_STATUS_LABELS[status] ?? status}</span>
}

function SupplierMobileOrderLine({ item, index, source, onStatusChange, onNoteChange }: {
  item: OrderItem; index: number; source?: ReactNode
  onStatusChange?: (item: OrderItem, status: string) => void
  onNoteChange?: (item: OrderItem, note: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const detailsId = useId()
  const lineName = `Line ${index + 1}, ${item.name}`
  const columns = [
    { label: 'Qty', value: num(item.quantity), figure: true },
    { label: 'Size', value: item.size, figure: true },
    { label: 'Name', value: item.name, figure: false },
    { label: 'Price', value: money(item.unitPrice), figure: true },
  ]
  return <article aria-label={lineName} className="min-w-0 overflow-hidden rounded-xl border border-border px-2 py-1.5" style={orderLineStyle(item.status)}>
    {source && <div className="pb-1 text-[12px] text-muted-foreground">{source}</div>}
    <div className="grid min-w-0 grid-cols-[3rem_3.5rem_minmax(0,1fr)_5.25rem] items-start gap-x-1" data-order-line-fields>
      {columns.map(({ label, value, figure }) => <div key={label} className={cn('min-w-0', figure && 'text-center')}>
        <span className="block text-[11px] font-bold uppercase leading-5 tracking-[.05em] text-muted-foreground">{label}</span>
        <span className={cn('block whitespace-pre-wrap text-[14px] font-semibold leading-5 text-foreground [overflow-wrap:anywhere] tabular-nums',
          (label === 'Qty' || label === 'Price') && 'whitespace-nowrap text-[13px] [overflow-wrap:normal]')}>{value || '—'}</span>
      </div>)}
    </div>
    <button type="button" aria-label={`${expanded ? 'Collapse' : 'Expand'} status and note for ${lineName}`} aria-expanded={expanded} aria-controls={detailsId}
      onClick={() => setExpanded(value => !value)} className="mt-1 flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-md border-none bg-transparent px-1 text-[12px] text-muted-foreground hover:bg-card/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span>Status &amp; note</span><span className="inline-flex items-center gap-2">{expanded ? 'Collapse' : 'Expand'}<ChevronDown aria-hidden="true" size={14} className={cn('transition-transform duration-150 ease-lps motion-reduce:transition-none', expanded && 'rotate-180')} /></span>
    </button>
    <div id={detailsId} hidden={!expanded} className="space-y-2 border-t border-border px-1 pt-2 pb-1">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">Status</span>
        <OrderItemStatus pill status={item.status} onChange={onStatusChange ? status => onStatusChange(item, status) : undefined} />
      </div>
      {item.noteForSupplier && <div className="min-w-0"><span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">Note for supplier</span><p className="m-0 whitespace-pre-wrap text-[13px] leading-5 text-foreground [overflow-wrap:anywhere]">{item.noteForSupplier}</p></div>}
      <div className="min-w-0">
        <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">Supplier reply</span>
        {onNoteChange ? <EditableTextarea table="order_items" id={item.id} column="note_from_supplier" value={item.noteFromSupplier} onSaved={() => {}}
          onCommit={async next => onNoteChange(item, next.trim())} placeholder="Substitute, ETA, conditions…" editLabel={`${lineName} supplier reply`} compact touchTarget tapToEdit />
          : <p className="m-0 whitespace-pre-wrap text-[13px] leading-5 text-foreground [overflow-wrap:anywhere]">{item.noteFromSupplier || '—'}</p>}
      </div>
    </div>
  </article>
}

function OrderLines({ lines, supplierId, showOrder = false, onStatusChange, onDelete, onNoteChange, onEdit }: { onEdit?: OrderItemEditor; lines: OrderLine[]; supplierId?: number; showOrder?: boolean; onStatusChange?: (item: OrderItem, status: string) => void; onDelete?: (item: OrderItem) => void; onNoteChange?: (item: OrderItem, note: string) => void }) {
  const toast = useToast()
  const [mobile, setMobile] = useState(false)
  useEffect(() => {
    if (!window.matchMedia) return
    const media = window.matchMedia('(max-width: 899px)')
    const update = () => setMobile(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const source = (order: Order) => supplierId != null && showOrder
    ? <Link href={`/partner/${supplierId}/orders/${order.id}`} className="font-semibold text-primary underline underline-offset-2">{orderRecordName(order)}</Link> : null

  // The supplier's drawing is the availability-request table's (2026-10-21):
  // the same columns, padding, hairline rows and tone bar and tint; our note
  // under the plant it is about, the supplier's own in the Note column. Qty
  // and price are ours, so read-only; status and the note are theirs.
  const askNote = (item: OrderItem) => item.noteForSupplier && <span className="mt-0.5 block whitespace-pre-wrap text-[12px] font-normal leading-4 text-muted-foreground [overflow-wrap:anywhere]">{item.noteForSupplier}</span>
  const supplierNote = (item: OrderItem) => <AnswerCell value={item.noteFromSupplier ?? ''} display={item.noteFromSupplier ?? ''} editable={!!onNoteChange} placeholder="Add note…" ariaLabel={`Your note for ${item.name}`} multiline plain clamp onCommit={(note) => onNoteChange?.(item, note)} />

  // Supplier phone rows share fixed column widths, with a wrapping name and
  // price on the first row. Status and both notes expand independently per line.
  if (mobile && supplierId != null) return <div className="min-w-0 space-y-3" aria-label="Order plants" data-testid="order-mobile-lines">
    {lines.map(({ order, item }, index) => <SupplierMobileOrderLine key={`${order.id}:${item.id}`} item={item} index={index}
      source={source(order)} onStatusChange={onStatusChange} onNoteChange={onNoteChange} />)}
  </div>

  // Chris's and public phone cards use the shared line card
  // (2026-10-27) — the availability request's and the job item's: Qty × Size
  // Plant on top, our note under it, Status and Price, then the supplier's
  // reply. Chris may edit every field; the supplier, the status and reply.
  if (mobile) {
    const cardText = cn(lineCardName, 'text-[16px] leading-6')
    const cardFigure = cn(cardText, 'whitespace-nowrap')
    return <div className="min-w-0 space-y-4 min-[640px]:grid min-[640px]:grid-cols-2 min-[640px]:items-start min-[640px]:gap-3 min-[640px]:space-y-0" aria-label="Order plants" data-testid="order-mobile-lines">
      {lines.map(({ order, item }, index) => {
        const lineName = `Line ${index + 1}, ${item.name}`
        const tone = itemPill(item.status, null, null).tone
        const field = (column: string, value: string | number | null, label: string, { render = (v: string | number | null) => (v == null ? '' : String(v)), numeric = false, align = 'center', wrap = false, className }: {
          render?: (v: string | number | null) => string; numeric?: boolean; align?: 'left' | 'center'; wrap?: boolean; className?: string
        } = {}) => onEdit
          ? <EditableText table="order_items" id={item.id} column={column} value={value} onSaved={() => {}} onCommit={(next) => onEdit(item, column, next)}
            render={render} numeric={numeric} align={align} wrap={wrap} title={`${lineName} ${label}`} labelled touchTarget tapToEdit className={className} />
          : <LineCardValue align={align} wrap={wrap} className={className}>{render(value) || '—'}</LineCardValue>
        const note = (column: string, value: string | null, label: string, placeholder: string, save: (next: string) => Promise<void>) =>
          <EditableTextarea table="order_items" id={item.id} column={column} value={value} onSaved={() => {}} onCommit={(next) => save(next.trim())}
            placeholder={placeholder} editLabel={`${lineName} ${label}`} compact tapToEdit />
        const saveReply = onEdit ? (next: string) => onEdit(item, 'note_from_supplier', next)
          : onNoteChange ? async (next: string) => onNoteChange(item, next) : null
        return <LineCard
          as="article"
          key={`${order.id}:${item.id}`}
          ariaLabel={lineName}
          accent={toneDot(tone)}
          background={toneTint(tone)}
          qty={field('quantity', item.quantity, 'quantity', { render: (v) => num(v), numeric: true, className: cardFigure })}
          size={field('size', item.size, 'size', { className: cardFigure })}
          name={field('name', item.name, 'plant name', { align: 'left', wrap: true, className: cardText })}
          trailing={onDelete && <button type="button" aria-label={`Delete ${item.name} from order`} title="Delete order row" onClick={() => onDelete(item)}
            className="inline-flex size-9 flex-none cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={15} /></button>}
          note={<>
            {showOrder && source(order) && <div className="min-w-0 text-[12px] text-muted-foreground">{source(order)}</div>}
            {onEdit ? note('note_for_supplier', item.noteForSupplier, 'note for supplier', 'Note for supplier…', (next) => onEdit(item, 'note_for_supplier', next))
              : item.noteForSupplier && <p className="m-0 w-full whitespace-pre-wrap px-1.5 text-[11px] italic text-muted-foreground">{item.noteForSupplier}</p>}
          </>}
          cells={[
            { key: 'status', label: 'Status', node: <div className="relative flex justify-center"><OrderItemStatus pill status={item.status} onChange={onStatusChange ? (status) => onStatusChange(item, status) : undefined} /></div> },
            { key: 'price', label: 'Price', node: <div className="px-0.5">{field('unit_price', item.unitPrice, 'unit price', { render: (v) => money(v), numeric: true })}</div> },
          ]}
        >
          {(saveReply || item.noteFromSupplier) && <div className="flex min-w-0 items-start gap-2 px-0.5">
            <span className="flex-none pt-1 text-[11px] font-bold uppercase leading-4 tracking-[.05em] text-muted-foreground">Supplier reply</span>
            {saveReply ? note('note_from_supplier', item.noteFromSupplier, 'supplier reply', 'Substitute, ETA, conditions…', saveReply)
              : <p className="m-0 min-w-0 flex-1 whitespace-pre-wrap px-1.5 py-0.5 text-[11px] italic text-muted-foreground">{item.noteFromSupplier}</p>}
          </div>}
        </LineCard>
      })}
    </div>
  }

  if (supplierId != null) return <div className="min-w-0" aria-label="Order plants">
    <div className="w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-border bg-card"><table className="w-full min-w-[920px] table-fixed border-collapse text-left text-[13px] [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-[19px] [&_th:last-child]:pr-4">
      <colgroup>
        {showOrder && <col style={{ width: 100 }} />}
        <col style={{ width: 68 }} /><col style={{ width: 90 }} /><col style={{ width: 220 }} />
        <col style={{ width: 156 }} /><col /><col style={{ width: 98 }} /><col style={{ width: 112 }} />
      </colgroup>
      <thead className="border-b border-border text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground"><tr>{showOrder && <th className="px-1 pt-4 pb-3.5">Order</th>}{['Qty', 'Size', 'Plant', 'Status', 'Note', 'Unit price', 'Line total'].map((label) => <th key={label} className={cn('px-1 pt-4 pb-3.5', ['Qty', 'Status'].includes(label) && 'text-center', ['Unit price', 'Line total'].includes(label) && 'text-right')}>{label}</th>)}</tr></thead>
      <tbody>{lines.map(({ order, item }) => <tr key={`${order.id}:${item.id}`} className="h-[72px] border-b border-lps-hair align-middle last:border-b-0 [&>td:first-child]:border-l-[3px] [&>td:first-child]:border-l-[var(--order-line-accent)]" style={{ ...orderLineStyle(item.status), borderLeft: undefined }}>
        {showOrder && <td className="px-1 py-3.5">{source(order)}</td>}
        <td className="px-1 py-3.5 text-center font-semibold tabular-nums text-foreground">{num(item.quantity) || '—'}</td>
        <td className="px-1 py-3.5 text-[12px] text-muted-foreground [overflow-wrap:anywhere]">{item.size || '—'}</td>
        <td className="px-1 py-3.5 [overflow-wrap:anywhere]"><span className="block text-[13px] font-semibold text-foreground">{item.name}</span>{askNote(item)}</td>
        <td className="px-1 py-3.5"><div className="flex justify-center"><OrderItemStatus portal status={item.status} onChange={onStatusChange ? (status) => onStatusChange(item, status) : undefined} /></div></td>
        <td className="px-1 py-3.5"><div className="flex min-w-0 flex-col">{supplierNote(item)}</div></td>
        <td className="px-1 py-3.5 text-right tabular-nums">{money(item.unitPrice) || '—'}</td>
        <td className="px-1 py-3.5 text-right font-semibold tabular-nums">{money(item.total) || '—'}</td>
      </tr>)}</tbody>
    </table></div>
  </div>
  // Chris's table is the job page's AR table (2026-10-21): the AR drawer's
  // focused-job drawing — no head-row fill, roomy rows with the tone bar and
  // tint, values that read as text and turn into a field when clicked, our
  // note under the plant name and the supplier's reply in Note.
  const columns = [...(showOrder ? ['120px'] : []), '56px', '82px', '220px', '140px', 'minmax(200px,1fr)', '90px', '100px', ...(onDelete ? ['40px'] : [])].join(' ')
  const minWidth = 56 + 82 + 220 + 140 + 200 + 90 + 100 + (showOrder ? 120 : 0) + (onDelete ? 40 : 0) + 8 * 7 + 32
  const answer = (item: OrderItem, column: string, value: string, display: string, placeholder: string, options: Partial<Parameters<typeof AnswerCell>[0]> = {}) =>
    <AnswerCell value={value} display={display} editable={!!onEdit} placeholder={placeholder} ariaLabel={`${item.name} ${column.replaceAll('_', ' ')}`} plain
      onCommit={(next) => { if (next.trim() !== value) void onEdit?.(item, column, next).catch((error: Error) => toast(errorCopy(error, 'Could not save'), 'error')) }} {...options} />
  return <div className="w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-border bg-card">
    <div className="grid items-center gap-x-2 border-b border-border text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground" style={{ gridTemplateColumns: columns, minWidth, padding: '16px 16px 14px' }}>
      {showOrder && <span className="px-1">Order</span>}
      {['Qty', 'Size', 'Plant', 'Status', 'Note', 'Unit price', 'Line total'].map((label) => <span key={label} className={cn('min-w-0 px-1', label === 'Qty' && 'text-center', ['Unit price', 'Line total'].includes(label) && 'text-right')}>{label}</span>)}
      {onDelete && <span aria-label="Actions" />}
    </div>
    {lines.map(({ order, item }) => { const tone = itemPill(item.status, null, null).tone; return <div key={`${order.id}:${item.id}`} className="grid items-center gap-x-2 border-b border-lps-hair last:border-b-0"
      style={{ gridTemplateColumns: columns, minWidth, minHeight: 72, padding: '14px 16px', borderLeft: `3px solid ${toneDot(tone)}`, background: toneTint(tone) }}>
      {showOrder && <span className="px-1">{source(order)}</span>}
      {answer(item, 'quantity', String(item.quantity), num(item.quantity), 'Qty', { align: 'center', inputMode: 'decimal', className: 'font-semibold text-foreground' })}
      {answer(item, 'size', item.size ?? '', item.size ?? '', 'Size', { wrap: true, className: 'text-[12px]' })}
      <span className="min-w-0 px-1" title={item.name}>
        {answer(item, 'name', item.name, item.name, 'Plant name', { className: 'truncate text-[13px] font-semibold text-foreground' })}
        {(onEdit || item.noteForSupplier) && <span className="mt-0.5 block">{answer(item, 'note_for_supplier', item.noteForSupplier ?? '', item.noteForSupplier ?? '', 'Note for supplier…', { multiline: true, className: 'text-[12px] leading-4' })}</span>}
      </span>
      <div className="px-1"><OrderItemStatus portal status={item.status} onChange={onStatusChange ? (status) => onStatusChange(item, status) : undefined} /></div>
      <div className="flex min-w-0 flex-col">{answer(item, 'note_from_supplier', item.noteFromSupplier ?? '', item.noteFromSupplier ?? '', 'Add note…', { multiline: true, clamp: true })}</div>
      {answer(item, 'unit_price', item.unitPrice == null ? '' : String(item.unitPrice), money(item.unitPrice), '-', { align: 'right', format: money, inputMode: 'decimal' })}
      <span className="px-1 text-right text-[13px] font-semibold tabular-nums text-foreground">{money(item.total) || '—'}</span>
      {onDelete && <button type="button" aria-label={`Delete ${item.name} from order`} title="Delete order row" onClick={() => onDelete(item)} className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={16} /></button>}
    </div> })}
  </div>
}

/** The same rows serve the page and the supplier's cross-order views. */
export function OrderLineGroups({ orders, groupBy, supplierId, onStatusChange, onEdit }: { onEdit?: OrderItemEditor; orders: Order[]; groupBy: 'status' | 'plant'; supplierId?: number; onStatusChange?: (item: OrderItem, status: string) => void }) {
  const groups = new Map<string, { label: string; lines: OrderLine[] }>()
  for (const order of orders) for (const item of order.items) {
    const key = groupBy === 'status' ? item.status : item.name.trim().toLocaleLowerCase()
    if (!groups.has(key)) groups.set(key, { label: groupBy === 'status' ? ORDER_ITEM_STATUS_LABELS[item.status] ?? item.status : item.name, lines: [] })
    groups.get(key)!.lines.push({ order, item })
  }
  return <div className="flex flex-col gap-3">
    {[...groups].map(([key, group]) => <section key={key} aria-label={`${groupBy === 'status' ? 'Status' : 'Plant'}: ${group.label}`} className="min-w-0 space-y-2">
      <h2 className="m-0 px-1 py-1 text-[13px] font-semibold">{group.label} <span className="ml-1 text-muted-foreground">({group.lines.length})</span></h2>
      <OrderLines lines={group.lines} supplierId={supplierId} showOrder={supplierId != null} onStatusChange={onStatusChange} onEdit={onEdit} />
    </section>)}
  </div>
}

function OrderSummary({ order }: { order: Order }) {
  return <section aria-label="Order summary"><SummaryStrip items={order.items} subtotal={orderSubtotal(order)} statusOptions={Object.entries(ORDER_ITEM_STATUS_LABELS).map(([value, label]) => ({ value, label }))} collapseOnMobile /></section>
}

/** The supplier's availability request for this job, if any (one per job and supplier). */
function OrderRequestLink({ order, supplierId }: { order: Order; supplierId?: number }) {
  const id = order.availabilityRequestId
  return id != null && <nav aria-label="Order availability request" className="flex flex-wrap items-center gap-2 text-[12px]">
    <span className="text-muted-foreground">Availability request:</span><Link href={supplierId != null ? `/partner/${supplierId}/requests/${id}` : `/suppliers/${order.supplierId}?tab=requests&ar=${id}`} className="font-medium text-primary underline underline-offset-2">{order.availabilityRequestName || `AR-${id}`}</Link>
  </nav>
}

function OrderPrintSheet({ order, onPrinted }: { order: Order; onPrinted?: () => void }) {
  const [node, setNode] = useState<HTMLElement | null>(null)
  useEffect(() => setNode(document.body), [])
  // Mounted by Copy order → Print: print once the sheet is in the page.
  useEffect(() => {
    if (!node || !onPrinted) return
    window.addEventListener('afterprint', onPrinted, { once: true })
    window.print()
    return () => window.removeEventListener('afterprint', onPrinted)
  }, [node, onPrinted])
  if (!node) return null
  // The supplier's sheet (2026-10-21): one bordered label/value table of the
  // mode, target date and the Additional details' fields, two to a row, then
  // Qty, Size, Name (our note under it), Unit price, Total, Ready and Need to
  // Order boxes for the yard to tick, and an empty Note column to write in.
  // No order number, no change log.
  const fields = orderSheetDetails(order)
  const rows = fields.flatMap((_, index) => index % 2 ? [] : [fields.slice(index, index + 2)])
  return createPortal(<div id="order-print-sheet" className="hidden print:block" aria-hidden>
    <h1 className="mb-2 text-[18px] font-bold">{order.jobNames?.join(' · ') || 'Order'}</h1>
    <table aria-label="Order details" className="w-full table-fixed border-collapse text-left text-[12px] [&_td]:border [&_td]:border-neutral-400 [&_td]:px-2 [&_td]:py-1 [&_td]:align-top">
      <colgroup><col style={{ width: '16%' }} /><col style={{ width: '34%' }} /><col style={{ width: '16%' }} /><col style={{ width: '34%' }} /></colgroup>
      <tbody>{rows.map((pair, index) => <tr key={index}>
        {pair.map(([label, value]) => <Fragment key={label}><td className="font-bold">{label}</td><td className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value || '—'}</td></Fragment>)}
        {pair.length === 1 && <td colSpan={2} />}
      </tr>)}</tbody>
    </table>
    <table className="mt-3 w-full border-collapse text-left text-[11px] [&_td]:border [&_td]:border-neutral-400 [&_td]:p-2 [&_th]:border [&_th]:border-neutral-400 [&_th]:p-2">
      <colgroup><col style={{ width: '6%' }} /><col style={{ width: '9%' }} /><col style={{ width: '29%' }} /><col style={{ width: '9%' }} /><col style={{ width: '9%' }} /><col style={{ width: '7%' }} /><col style={{ width: '9%' }} /><col style={{ width: '22%' }} /></colgroup>
      <thead><tr>{['Qty', 'Size', 'Name', 'Unit price', 'Total', 'Ready', 'Need to Order', 'Note'].map((label) => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{order.items.map((item) => <tr key={item.id} style={{ breakInside: 'avoid' }}><td className="text-right">{num(item.quantity)}</td><td>{item.size || '—'}</td><td>{item.name}{item.noteForSupplier && <span className="block whitespace-pre-wrap text-[10px]">{item.noteForSupplier}</span>}</td><td className="text-right">{money(item.unitPrice) || '—'}</td><td className="text-right">{money(item.total) || '—'}</td>
        {['Ready', 'Need to Order'].map((label) => <td key={label} className="text-center"><span className="inline-block size-3.5 border border-neutral-600 align-middle" /></td>)}<td /></tr>)}</tbody>
      <tfoot><tr><td colSpan={8} className="text-right">Subtotal {money(orderSubtotal(order)) || '—'}</td></tr></tfoot>
    </table>
  </div>, node)
}

/** Acknowledging takes no input (0149): the date and pickup/delivery are the job's. */
function OrderConfirmation({ order, busy, error, onClose, onSave }: { order: Order; busy: boolean; error: string | null; onClose: () => void; onSave: (body: object) => Promise<boolean> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null
    dialog.current?.showModal()
    return () => trigger?.focus()
  }, [])
  return createPortal(<dialog ref={dialog} aria-labelledby={titleId} aria-busy={busy} onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}
    className="lps-pop lps-pop-dialog m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[420px] overflow-y-auto rounded-2xl border border-border bg-popover p-4 text-foreground shadow-[var(--lps-shadow)] backdrop:bg-black/40">
    <form className="flex flex-col gap-4" onSubmit={async (event) => {
      event.preventDefault()
      if (busy) return
      if (await onSave({ status: 'processing' })) onClose()
    }}>
      <h2 id={titleId} className="m-0 text-[18px] font-semibold">Acknowledge Received · {orderRecordName(order)}</h2>
      <p className="m-0 text-[13px] text-muted-foreground">If anything about this order changes, you can send Chris a message from the message sidebar or via email.</p>
      {error && <p role="alert" className="m-0 text-[12px] text-destructive">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" className={button} disabled={busy} onClick={onClose}>Cancel</button><button type="submit" className={primary} disabled={busy}>{busy ? 'Saving…' : 'Acknowledge Received'}</button></div>
    </form>
  </dialog>, document.body)
}

/** Match availability answers: selecting a status opens a deliberate save step. */
function OrderItemStatusDialog({ order, item, initialStatus, withNote, busy, error, onClose, onSave }: {
  order: Order; item: OrderItem; initialStatus: string; withNote: boolean; busy: boolean; error: string | null
  onClose: () => void; onSave: (status: string, note: string | undefined) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [status, setStatus] = useState(initialStatus)
  // The supplier's note is saved on the row (0146), so it starts as the saved one.
  const [note, setNote] = useState(item.noteFromSupplier ?? '')
  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null
    dialog.current?.showModal()
    return () => trigger?.focus()
  }, [])
  return createPortal(<dialog ref={dialog} aria-labelledby={titleId} aria-busy={busy} onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}
    className="lps-pop lps-pop-dialog m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[420px] overflow-y-auto rounded-2xl border border-border bg-popover p-4 text-foreground shadow-[var(--lps-shadow)] backdrop:bg-black/40">
    <form className="flex flex-col gap-4" onSubmit={async (event) => {
      event.preventDefault()
      if (!busy) { onSave(status, withNote ? note : undefined); onClose() }
    }}>
      <h2 id={titleId} className="m-0 text-[18px] font-semibold">Update plant status · {orderRecordName(order)}</h2>
      <p className="m-0 text-[13px] text-muted-foreground">{item.name}{item.size ? ` · ${item.size}` : ''}</p>
      <label className="flex flex-col gap-1 text-[12px] font-semibold">Status
        <select aria-label={`Plant status for ${item.name}`} className={`${field} w-full`} value={status} disabled={busy} onChange={(event) => setStatus(event.target.value)}>
          {ORDER_ITEM_STATUSES.map((value) => <option key={value} value={value}>{ORDER_ITEM_STATUS_LABELS[value]}</option>)}
        </select>
      </label>
      {withNote && <label className="flex flex-col gap-1 text-[12px] font-semibold">Your note on this plant
        <textarea aria-label={`Status details for ${item.name}`} value={note} onChange={(event) => setNote(event.target.value)} maxLength={10000} rows={3}
          placeholder={status === 'unavailable' ? 'Why is this unavailable?' : status === 'diff_size_sub' ? 'Describe the size or substitute.' : 'ETA, pricing, conditions, or other details…'} className="min-h-20 rounded-md border border-input bg-background p-2 text-[13px] font-normal" />
      </label>}
      <p className="m-0 text-[12px] text-muted-foreground">This is staged until you save all order status changes.</p>
      {error && <p role="alert" className="m-0 text-[12px] text-destructive">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" className={button} disabled={busy} onClick={onClose}>Cancel</button><button type="submit" className={primary} disabled={busy}>{busy ? 'Saving…' : 'Save status'}</button></div>
    </form>
  </dialog>, document.body)
}

/** What the supplier sees once an order step lands. */
const CELEBRATIONS = {
  processing: { title: 'Order acknowledged', message: 'Thanks! Chris knows you have it.' },
  order_ready: { title: 'Order ready', message: 'Thanks! Chris knows it is ready to go.' },
  completed: { title: 'Order completed', message: 'Thanks! Chris knows this order is done.' },
}

/** Admin and supplier views share the same guarded lifecycle controls. */
export function OrderCard({ order: saved, supplierId, canEdit = false, onChanged }: { order: Order; supplierId?: number; canEdit?: boolean; onChanged?: () => void | Promise<void> }) {
  // Optimistic: in-flight writes are overlaid on the saved order and each is
  // dropped once its write (and the refetch after it) settles — success shows
  // the refetched value, failure the old one.
  const [pendingFields, setPendingFields] = useState<Partial<Order>>({})
  const isMobile = useIsMobile()
  const [pendingItems, setPendingItems] = useState<Record<number, Partial<OrderItem>>>({})
  const order: Order = Object.keys(pendingFields).length || Object.keys(pendingItems).length
    ? { ...saved, ...pendingFields, items: saved.items.map((item) => (pendingItems[item.id] ? { ...item, ...pendingItems[item.id] } : item)) }
    : saved
  const overlayItem = (id: number, patch: Partial<OrderItem> | null) => setPendingItems((current) => {
    const next = { ...current }
    if (patch) next[id] = { ...next[id], ...patch }
    else delete next[id]
    return next
  })
  const [expanded, setExpanded] = useState(false)
  // Copy order → Print mounts the supplier's print sheet until the print dialog closes.
  const [printing, setPrinting] = useState(false)
  const stopPrinting = useCallback(() => setPrinting(false), [])
  const contentId = useId()
  const [confirmOpen, setConfirmOpen] = useState(false)
  // After Acknowledge or Ready lands on the supplier page, the portal's received moment plays.
  const [celebrate, setCelebrate] = useState<'processing' | 'order_ready' | 'completed' | null>(null)
  const dismissCelebrate = useCallback(() => setCelebrate(null), [])
  const [statusUpdate, setStatusUpdate] = useState<{ item: OrderItem; status: string } | null>(null)
  const [stagedStatuses, setStagedStatuses] = useState<Record<number, { item: OrderItem; status: string; note?: string }>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const closed = order.closed === true || order.status === 'closed_won' || order.status === 'closed_lost'
  const editable = canEdit && !closed

  // Chris's status dropdown also reaches closed orders, to reopen them (0155).
  async function write(body: Partial<Order>, { reopen = false } = {}) {
    if (!(reopen ? canEdit : editable) || busy) return false
    setBusy(true); setError(null)
    setPendingFields(body)
    try {
      const url = supplierId != null ? `/api/partner/${supplierId}/orders/${order.id}` : `/api/orders/${order.id}`
      const res = await fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const result = await res.json() as { error?: string }
      if (!res.ok) throw new Error(result.error ?? 'Could not update order')
      await onChanged?.()
      if (supplierId != null && (body.status === 'processing' || body.status === 'order_ready' || body.status === 'completed')) setCelebrate(body.status)
      return true
    } catch (error) { setError((error as Error).message); return false }
    finally { setPendingFields({}); setBusy(false) }
  }

  async function editItem(item: OrderItem, column: string, value: string) {
    const response = await fetch(`/api/orders/${order.id}/items/${item.id}`, {
      method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ column, value }),
    })
    const result = await response.json() as { error?: string }
    if (!response.ok) throw new Error(result.error ?? 'Could not save order item')
    await onChanged?.()
  }

  async function writeItemStatus(item: OrderItem, status: string, note?: string) {
    if (!editable || busy) return false
    setBusy(true); setError(null)
    overlayItem(item.id, { status, ...(note !== undefined ? { noteFromSupplier: note.trim() || null } : {}) })
    try {
      const url = supplierId != null
        ? `/api/partner/${supplierId}/orders/${order.id}/items/${item.id}`
        : `/api/orders/${order.id}/items/${item.id}`
      const res = await fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status, ...(note !== undefined ? { noteFromSupplier: note } : {}) }) })
      const body = await res.json() as { error?: string }
      if (!res.ok) throw new Error(body.error ?? 'Could not update plant status')
      await onChanged?.()
      return true
    } catch (error) { setError((error as Error).message); return false } finally { overlayItem(item.id, null); setBusy(false) }
  }

  // The supplier's own note on a plant, typed into its Note cell. The route
  // takes it with a status, so the row's saved status goes along unchanged.
  async function writeItemNote(item: OrderItem, note: string) {
    const status = order.items.find((line) => line.id === item.id)?.status ?? item.status
    if (!editable || busy) return
    setBusy(true); setError(null)
    overlayItem(item.id, { noteFromSupplier: note.trim() || null })
    try {
      const res = await fetch(`/api/partner/${supplierId}/orders/${order.id}/items/${item.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status, noteFromSupplier: note }) })
      const body = await res.json() as { error?: string }
      if (!res.ok) throw new Error(body.error ?? 'Could not save note')
      await onChanged?.()
    } catch (error) { setError((error as Error).message) } finally { overlayItem(item.id, null); setBusy(false) }
  }

  async function addRow() {
    if (!editable || busy) return
    setBusy(true); setError(null)
    try {
      const res = await fetch(`/api/orders/${order.id}/items`, { method: 'POST' })
      const body = await res.json() as { error?: string }
      if (!res.ok) throw new Error(body.error ?? 'Could not add a row')
      await onChanged?.()
    } catch (error) { setError((error as Error).message) } finally { setBusy(false) }
  }

  async function deleteRow(item: OrderItem) {
    if (!editable || busy || !(await confirmDialog({
      title: `Delete ${item.name} from ${orderRecordName(order)}?`,
      body: order.items.length === 1 ? 'It is the last row, so the order is deleted too.' : undefined,
      action: 'Delete row',
      destructive: true,
    }))) return
    setBusy(true); setError(null)
    try {
      const res = await fetch(`/api/orders/${order.id}/items/${item.id}`, { method: 'DELETE' })
      const body = await res.json() as { error?: string }
      if (!res.ok) throw new Error(body.error ?? 'Could not delete the row')
      await onChanged?.()
    } catch (error) { setError((error as Error).message) } finally { setBusy(false) }
  }

  function requestItemStatus(item: OrderItem, status: string) {
    if (status !== item.status) setStatusUpdate({ item, status })
  }

  async function saveStagedStatuses() {
    const changes = Object.values(stagedStatuses)
    if (!changes.length || busy) return
    setError(null)
    // Optimistic: the staged statuses become the shown ones and the save bar
    // goes now; a refused line puts it and the lines after it back on stage.
    for (const change of changes) overlayItem(change.item.id, { status: change.status })
    setStagedStatuses({})
    try {
      for (const [index, change] of changes.entries()) {
        if (!(await writeItemStatus(change.item, change.status, change.note))) {
          for (const rest of changes.slice(index + 1)) overlayItem(rest.item.id, null)
          setStagedStatuses(Object.fromEntries(changes.slice(index).map((c) => [c.item.id, c])))
          return
        }
      }
      const url = supplierId != null ? `/api/partner/${supplierId}/orders/${order.id}/status-notification` : null
      if (url) {
        const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ changes: changes.map(({ item, status, note }) => ({ itemId: item.id, status, note: note ?? '' })) }) })
        const body = await res.json() as { error?: string }; if (!res.ok) throw new Error(body.error ?? 'Could not notify Rosie')
      }
    } catch (error) { setError((error as Error).message) }
  }

  // Confirming a supplier order belongs in the supplier portal. Chris's job
  // cards remain a compact view/control surface for arrangement and tracking.
  const actions = editable && (order.status === 'new'
    ? supplierId != null && <button type="button" className={cn(primary, 'min-h-11 flex-none print:hidden')} disabled={busy} onClick={() => { setError(null); setConfirmOpen(true) }}>Acknowledge Received</button>
    : order.status === 'processing' ? <button type="button" className={cn(primary, 'min-h-11', supplierId != null && 'min-h-12 flex-1 text-[16px] min-[900px]:max-w-sm')} disabled={busy}
      onClick={() => void write({ status: 'order_ready' })}>
      {busy ? 'Saving…' : 'Mark as Ready'}</button>
    // Completed is the last step the supplier takes, so it asks once more.
    : order.status === 'order_ready' && supplierId != null && <button type="button" className={cn(primary, 'min-h-12 flex-1 text-[16px] min-[900px]:max-w-sm')} disabled={busy}
      onClick={async () => { if (await confirmDialog({ title: `Mark ${orderRecordName(order)} as completed?`, body: 'Chris will see this order as completed. This cannot be undone.', action: 'Mark as Completed' })) void write({ status: 'completed' }) }}>
      {busy ? 'Saving…' : 'Mark as Completed'}</button>)

  // Chris edits the order's Additional details and Change log in place; the supplier reads them.
  async function saveNote(body: Partial<Order>) {
    if (!(await write(body))) throw new Error('Could not save')
  }

  if (supplierId != null) return <div className="flex min-h-0 min-w-0 flex-1 flex-col">
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-3 pb-5 pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] md:px-4 [&>*]:shrink-0">
      {error && !confirmOpen && <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-[13px] text-destructive">{error}</div>}
      {/* The list card's row (2026-10-21), then what the supplier needs beneath it;
          customer, delivery address and contacts are in the Additional details (0149). */}
      <section aria-label="Job details" className={recordCard}>
        <OrderRow order={order} identity={<h1 className="m-0 truncate text-[14px] font-semibold max-[899px]:whitespace-normal"><OrderIdentity order={order} /></h1>} />
        {(order.noteFromSupplier || order.availabilityRequestId != null || (!canEdit && !closed) || order.confirmationDate) && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-lps-tint px-3.5 py-2 text-[12px] text-muted-foreground">
          {order.noteFromSupplier && <p className="m-0 whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]"><span className="text-muted-foreground">Your note: </span>{order.noteFromSupplier}</p>}
          <OrderRequestLink order={order} supplierId={supplierId} />
          {!canEdit && !closed && <p className="m-0">This account has read-only access to this order.</p>}
          {order.confirmationDate && <p className="m-0">Acknowledged: {formatWeekdayMonthDay(order.confirmationDate)}</p>}
        </div>}
        {/* Open on the supplier's desktop page (2026-10-21): it is their delivery
            brief; collapsed on a phone so the lines come first (2026-10-23). */}
        <OrderDetails order={order} defaultOpen={!isMobile} className="rounded-none border-x-0 border-b-0" />
      </section>
      <OrderPrintSheet order={order} />
      <OrderSummary order={order} />
      <OrderLines lines={order.items.map((item) => ({ order, item: stagedStatuses[item.id] ? { ...item, status: stagedStatuses[item.id].status } : item }))} supplierId={supplierId} onStatusChange={editable ? requestItemStatus : undefined} onNoteChange={editable && !busy ? writeItemNote : undefined} />
      <OrderChangeLog order={order} />
      {closed && <p className="m-0 text-[12px] text-muted-foreground">This order is closed.</p>}
    </div>
    {/* Centred and wide, as the request page's Submit availability bar. */}
    {/* No bar once the supplier has nothing left to press (Completed). */}
    {editable && actions && <footer aria-label="Order actions" className="flex flex-none justify-center border-t border-border bg-card px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-4 print:hidden">
      <div className="flex w-full max-w-sm flex-wrap items-center justify-center gap-2 [&>button]:min-h-12 [&>button]:flex-1 [&>button]:rounded-lg [&>button]:text-[16px]">{actions}</div>
    </footer>}
    {editable && Object.keys(stagedStatuses).length > 0 && <footer aria-label="Save order status changes" className="flex flex-none flex-col items-center gap-2 border-t border-border bg-card px-3 py-3 md:px-4 print:hidden"><button type="button" className={cn(primary, 'min-h-12 w-full max-w-sm rounded-lg text-[16px]')} disabled={busy} onClick={() => void saveStagedStatuses()}>{busy ? 'Saving…' : `Save ${Object.keys(stagedStatuses).length} status change${Object.keys(stagedStatuses).length === 1 ? '' : 's'}`}</button><span className="text-[12px] text-muted-foreground">Sends one update to Rosie.</span></footer>}
    {editable && confirmOpen && <OrderConfirmation order={order} busy={busy} error={error} onClose={() => setConfirmOpen(false)} onSave={write} />}
    {editable && statusUpdate && <OrderItemStatusDialog order={order} item={statusUpdate.item} initialStatus={statusUpdate.status} withNote={supplierId != null} busy={busy} error={error}
      onClose={() => setStatusUpdate(null)} onSave={(status, note) => setStagedStatuses((current) => ({ ...current, [statusUpdate.item.id]: { item: statusUpdate.item, status, note } }))} />}
    {celebrate && <SubmitReceived {...CELEBRATIONS[celebrate]} onDone={dismissCelebrate} />}
  </div>

  // One row in the /requests job card's grid (OrderRow), opened by its chevron.
  return <article aria-label={`Order ${orderRecordName(order)}`} className={recordCard}>
    <OrderRow order={order} identity={<OrderIdentity order={order} />}
      status={canEdit ? <OrderStatusSelect order={order} disabled={busy} onChange={(status) => void write({ status }, { reopen: true })} /> : undefined}
      leading={<button type="button" aria-expanded={expanded} aria-controls={contentId} aria-label={`${expanded ? 'Collapse' : 'Expand'} order ${orderRecordName(order)}`} onClick={() => setExpanded((value) => !value)} className="relative flex size-6 flex-none cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring min-[900px]:col-start-1 min-[900px]:row-start-1 pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-['']"><ChevronDown aria-hidden="true" size={14} className={cn('transition-transform duration-150 ease-lps', !expanded && '-rotate-90')} /></button>}
      actions={<CopyOrderMenu order={order} canShare={canEdit} closed={closed} onChanged={onChanged} onPrint={() => setPrinting(true)} />} />
    {printing && <OrderPrintSheet order={order} onPrinted={stopPrinting} />}
    {error && !confirmOpen && <p role="alert" className="mx-3.5 mt-2 text-[12px] text-destructive">{error}</p>}
    <OrderDetails order={order} onSave={editable ? saveNote : undefined} className="rounded-none border-x-0 border-b-0" />
    <div id={contentId} hidden={!expanded} className="space-y-3 border-t border-border">
      <div className="flex flex-wrap items-center gap-2 bg-lps-tint px-3.5 py-2 text-[12px] text-muted-foreground">
        {editable && actions}{editable && Object.keys(stagedStatuses).length > 0 && <button type="button" className={primary} disabled={busy} onClick={() => void saveStagedStatuses()}>{busy ? 'Saving…' : 'Save status changes'}</button>}
        <span>{order.supplierName}</span>
        {order.confirmationDate && <span>Acknowledged: {formatWeekdayMonthDay(order.confirmationDate)}</span>}
        <div className="ml-auto"><OrderRequestLink order={order} /></div>
      </div>
      {order.noteFromSupplier && <div className="px-3.5"><h4 className="text-[12px] font-semibold">Note from supplier</h4><p className="whitespace-pre-wrap text-[12px] text-muted-foreground [overflow-wrap:anywhere]">{order.noteFromSupplier}</p></div>}
      <OrderLines lines={order.items.map((item) => ({ order, item: stagedStatuses[item.id] ? { ...item, status: stagedStatuses[item.id].status } : item }))} onEdit={editable ? editItem : undefined} onStatusChange={editable ? requestItemStatus : undefined} onDelete={editable ? (item) => void deleteRow(item) : undefined} />
      {editable && <div className="px-3.5"><button type="button" className={button} disabled={busy} onClick={() => void addRow()}><Plus aria-hidden="true" size={14} className="mr-1" />Add row</button></div>}
      <OrderChangeLog order={order} onSave={editable ? saveNote : undefined} className="rounded-none border-x-0 border-b-0" />
    </div>
    {editable && confirmOpen && <OrderConfirmation order={order} busy={busy} error={error} onClose={() => setConfirmOpen(false)} onSave={write} />}
    {editable && statusUpdate && <OrderItemStatusDialog order={order} item={statusUpdate.item} initialStatus={statusUpdate.status} withNote={supplierId != null} busy={busy} error={error}
      onClose={() => setStatusUpdate(null)} onSave={(status, note) => setStagedStatuses((current) => ({ ...current, [statusUpdate.item.id]: { item: statusUpdate.item, status, note } }))} />}
  </article>
}

interface OrdersPayload { orders: Order[]; lines: OrderLineChoice[]; additionalDetails: OrderDetail[] | null; error?: string }

/**
 * One order per job and supplier (0146): Chris ticks the lines to order and
 * each becomes a row copied from its selected candidate.
 */
interface JobOrdersProps { jobRequestId: number; onChanged?: () => void; version?: number; selectionPending?: boolean; selectionVersion?: number }

export function JobOrders(props: JobOrdersProps) {
  return <JobOrderForm key={props.jobRequestId} {...props} />
}

function JobOrderForm({ jobRequestId, onChanged, version = 0, selectionPending = false, selectionVersion = 0 }: JobOrdersProps) {
  const [data, setData] = useState<OrdersPayload | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [open, setOpen] = useState(false)
  const [supplierId, setSupplierId] = useState<number | null>(null)
  const [unticked, setUnticked] = useState<Set<number>>(new Set())
  const [additionalDetails, setAdditionalDetails] = useState<OrderDetail[]>([])
  const [createdId, setCreatedId] = useState<number | null>(null)
  const revision = useRef(0)
  const initializedJob = useRef<number | null>(null)
  const controller = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  const supplierIntent = useRef<{ id: number; name: string } | null>(null)
  const detailsEdited = useRef(false)
  const draftRevision = useRef(0)
  const opening = useRef(0)
  const createAttempt = useRef(0)

  const load = useCallback(async () => {
    const mine = ++revision.current
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    setLoading(true)
    try {
      const res = await fetch(`/api/orders?job=${jobRequestId}`, { cache: 'no-store', signal: abort.signal })
      const body = await res.json() as OrdersPayload
      if (!res.ok) throw new Error(body.error ?? 'Could not load orders')
      if (!mounted.current || mine !== revision.current) return
      setData(body)
      setReadError(null)
      // Only initialize a supplier. A refresh must not silently replace the
      // user's supplier or tick another supplier's rows if theirs disappears.
      if (supplierIntent.current == null) {
        const first = body.lines.find((line) => isApsSupplier(line.supplierName)) ?? body.lines[0]
        if (first) { supplierIntent.current = { id: first.supplierId, name: first.supplierName }; setSupplierId(first.supplierId) }
      }
      if (initializedJob.current !== jobRequestId) {
        if (!detailsEdited.current) setAdditionalDetails(body.additionalDetails ?? [])
        initializedJob.current = jobRequestId
      }
    } catch (error) {
      if (mounted.current && mine === revision.current && !abort.signal.aborted) setReadError((error as Error).message)
    } finally { if (mounted.current && mine === revision.current) setLoading(false) }
  }, [jobRequestId])

  useEffect(() => { mounted.current = true; void load(); return () => { mounted.current = false; revision.current++; controller.current?.abort() } }, [load])
  useEffect(() => { if (version || selectionVersion) void load() }, [load, version, selectionVersion])
  useEffect(() => { return () => { createAttempt.current++ } }, [])

  const suppliers = [...new Map((data?.lines ?? []).map((line) => [line.supplierId, line.supplierName])).entries()]
  if (supplierIntent.current && !suppliers.some(([id]) => id === supplierIntent.current!.id)) suppliers.push([supplierIntent.current.id, supplierIntent.current.name])
  const lines = (data?.lines ?? []).filter((line) => line.supplierId === supplierId)
  const picked = lines.filter((line) => !unticked.has(line.jobRequestItemId))
  const pickedTotal = picked.reduce((sum, line) => sum + (line.quantity ?? 0) * (line.unitPrice ?? 0), 0)
  const unpriced = picked.filter((line) => line.unitPrice == null).length
  const supplierName = suppliers.find(([id]) => id === supplierId)?.[1] ?? 'The supplier'
  // Lines for a supplier with an open order go onto it; its header stays as it is.
  const openOrder = data?.orders.find((order) => order.supplierId === supplierId && !order.closed && ['new', 'processing', 'order_ready', 'completed'].includes(order.status))

  async function create() {
    if (supplierId == null || !picked.length) return
    const mine = ++createAttempt.current
    const sentDraft = draftRevision.current
    const sentOpening = opening.current
    revision.current++; controller.current?.abort()
    setCreating(true); setError(null)
    try {
      const res = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        jobRequestId, supplierId, additionalDetails: openOrder ? null : parseOrderDetails(additionalDetails),
        jobRequestItemIds: picked.map((line) => line.jobRequestItemId) }) })
      const body = await res.json() as { id: number; error?: string }
      if (!res.ok) throw new Error(body.error ?? 'Could not create order')
      if (!mounted.current || mine !== createAttempt.current) return
      setCreatedId(body.id)
      if (sentDraft === draftRevision.current && sentOpening === opening.current) {
        setOpen(false)
        // Reset only the draft actually submitted, never a newer user edit.
        initializedJob.current = null
        detailsEdited.current = false
        setUnticked(new Set())
      }
      await load(); onChanged?.()
    } catch (error) { if (mounted.current && mine === createAttempt.current) setError((error as Error).message) }
    finally { if (mounted.current && mine === createAttempt.current) setCreating(false) }
  }

  return <section className="flex flex-col gap-3 p-3" aria-label="Job orders">
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[12px] text-muted-foreground">{data?.orders.length ?? 0} {data?.orders.length === 1 ? 'order' : 'orders'} · One order per supplier; each row is a line&apos;s selected candidate.</p><button type="button" className={button} onClick={() => { if (!open) { opening.current++; void load() } setOpen(!open) }}>{open ? 'Cancel new order' : 'Create order'}</button></div>
    {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
    {createdId && <p role="status" className="text-[12px] font-medium">Saved to {orderRecordName({ id: createdId, recordName: data?.orders.find((order) => order.id === createdId)?.recordName })}.</p>}
    {open && <form className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3" onSubmit={(event) => { event.preventDefault(); void create() }}>
      <h3 className="text-[13px] font-bold">Order selected candidates · JR-{jobRequestId}</h3>
      <p role="status" className="m-0 text-[12px] text-muted-foreground">{loading ? `Refreshing order choices…${data ? ' Previously loaded choices are shown below.' : ''}` : readError ? (data ? 'Could not refresh order choices; showing previously loaded choices.' : 'Order choices could not be loaded.') : data ? 'Choices refreshed. Changes made afterward may not appear here.' : 'No choices loaded.'}</p>
      {selectionPending && <p role="status" className="m-0 text-[12px] text-muted-foreground">Selection changes are still saving; these choices may reflect earlier values.</p>}
      {readError && <p role="alert" className="m-0 text-[12px] text-destructive">{readError} <button type="button" className={button} onClick={() => void load()}>Retry choices</button></p>}
      {loading && !data ? <p className="text-[12px] text-muted-foreground">Loading lines…</p> : !suppliers.length ? <p className="text-[12px] text-muted-foreground">No current orderable lines.</p> : <>
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">Supplier<select className={field} value={supplierId ?? ''} onChange={(event) => { const id = Number(event.target.value); supplierIntent.current = { id, name: suppliers.find(([value]) => value === id)?.[1] ?? 'Supplier' }; setSupplierId(id); setUnticked(new Set()); draftRevision.current++ }}>{suppliers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        </div>
        {!lines.length && <p className="m-0 text-[12px] text-muted-foreground">No current orderable lines for this supplier.</p>}
        {openOrder && <p className="m-0 text-[12px] text-muted-foreground">These lines are added to {orderRecordName(openOrder)}, the open order with this supplier.</p>}
        <div className="flex flex-col divide-y divide-border">
          {lines.map((line) => {
            const checked = !unticked.has(line.jobRequestItemId)
            return <label key={line.jobRequestItemId} className="flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1 py-1.5 text-[12px]">
              <input type="checkbox" aria-label={`Order ${line.name}`} checked={checked} onChange={(event) => setUnticked((current) => {
                draftRevision.current++
                const next = new Set(current)
                if (event.target.checked) next.delete(line.jobRequestItemId); else next.add(line.jobRequestItemId)
                return next
              })} />
              <span className="tabular-nums">{line.quantity == null ? '—' : num(line.quantity)} ×</span>
              <span className="font-semibold">{[line.size, line.name].filter(Boolean).join(' ')}</span>
              <span className="text-muted-foreground">{ORDER_ITEM_STATUS_LABELS[line.status] ?? line.status} · {money(line.unitPrice) || 'No price'}</span>
            </label>
          })}
        </div>
        {!openOrder && <fieldset className="m-0 flex flex-col gap-1.5 border-none p-0">
          <legend className="mb-1.5 p-0 text-[11px] text-muted-foreground">Additional details (shown to the supplier)</legend>
          <DetailsEditor value={additionalDetails} onChange={(next) => { detailsEdited.current = true; draftRevision.current++; setAdditionalDetails(next) }} />
        </fieldset>}
        {picked.length > 0 && <p className="m-0 text-[12px] text-muted-foreground">
          <span className="font-semibold tabular-nums text-foreground">{money(pickedTotal) || '$0.00'}</span>
          {unpriced > 0 && <> · {unpriced} {unpriced === 1 ? 'row has' : 'rows have'} no price</>}
          {' · '}{openOrder ? `${supplierName} sees the added rows on ${orderRecordName(openOrder)} straight away.` : `${supplierName} sees this order in their portal as soon as it is created.`}
        </p>}
        <div className="flex justify-end"><button type="submit" className={primary} disabled={creating || loading || !picked.length}>{creating ? 'Saving…' : openOrder ? `Add ${picked.length} to ${orderRecordName(openOrder)}` : `Create order with ${picked.length} ${picked.length === 1 ? 'row' : 'rows'}`}</button></div>
      </>}
    </form>}
    {loading && !data && <p className="py-6 text-center text-[12px] text-muted-foreground">Loading orders…</p>}
    {!loading && data?.orders.length === 0 && !open && <EmptyState art="seed" className="py-8" title="No orders yet" hint="Create an order from the job's selected candidates." />}
    {data?.orders.map((order) => <OrderCard key={order.id} order={order} canEdit onChanged={async () => { await load(); onChanged?.() }} />)}
  </section>
}

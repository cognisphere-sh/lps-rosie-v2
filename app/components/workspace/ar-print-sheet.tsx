'use client'

// The printable availability request — what the portal's Print button puts on
// paper (or in a PDF, through the browser's print dialog), laid out as the
// availability-request PDF LPS already sends by email: a title and request
// number, one bordered row per line with a status checklist (Available and
// Unavailable as two large boxes, the other four answers smaller beneath,
// two to a row; 2026-11-24), then an
// Additional Comments box and a Submitted by line, with the quotation
// disclaimer in the footer. The **AR number** heads it and repeats in the
// table's footer on every page: the portal never shows it on screen, but a
// filled sheet comes back as an upload, and the number is how the agent knows
// which request the answers belong to.
//
// It is a portal onto <body>, shown only under `@media print` (see
// `globals.css`): the app's own frame is a fixed, overflow-hidden box that a
// print would clip, so the sheet stands beside it rather than inside it.

import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'

import { arShownStatus, availabilityRecordName, AR_RESPONSE_META, type ARDetail, type ARResponse } from '@/lib/availability'
import { money, num } from '@/lib/format'
import { cn } from '@/lib/utils'

/** The two answers most lines get, printed large; Pending is not a choice on paper. */
const PRIMARY_CHOICES: ARResponse[] = ['available', 'unavailable']
/** The rest, printed smaller beneath, two to a row; Can Order and Arriving Soon are separate boxes on paper. */
const SECONDARY_CHOICES: ARResponse[] = ['diff_size_sub', 'partial_qty', 'can_order', 'arriving_soon']

export function ARPrintSheet({
  request,
  name,
  displayText = (t) => t,
}: {
  request: ARDetail
  /** The request's name as the portal prints it. */
  name: string
  /** The portal's redaction over LPS's notes. */
  displayText?: (text: string) => string
}) {
  const [node, setNode] = useState<HTMLElement | null>(null)
  useEffect(() => setNode(document.body), [])
  if (!node) return null
  const ref = availabilityRecordName(request)
  const border = '1.5px solid #666'
  const cell = (extra: CSSProperties = {}): CSSProperties => ({ border, padding: '5px 6px', verticalAlign: 'top', ...extra })
  const columns: [string, string][] = [['Qty', '6%'], ['Size', '8%'], ['Name', '18%'], ['Status', '30%'], ['Avail. Qty', '7%'], ['Price', '8%'], ['Notes', '23%']]
  return createPortal(
    <div id="ar-print-sheet" className="hidden print:block" aria-hidden>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <div>
          <h1 className="m-0 text-[20px] font-bold text-black">Availability Request</h1>
          <p className="m-0 text-[13px] font-semibold text-black">Request #: {ref}</p>
        </div>
        <p className="m-0 text-right text-[13px] text-black">{name}</p>
      </div>
      {/* Fixed column widths, so Status gets room for its boxes and Name the rest. */}
      <table className="w-full table-fixed border-collapse text-[11px] leading-[15px] text-black" style={{ border: '2px solid #666' }}>
        <colgroup>{columns.map(([h, width]) => <col key={h} style={{ width }} />)}</colgroup>
        <thead>
          <tr className="bg-neutral-100 text-left">
            {columns.map(([h]) => (
              <th key={h} scope="col" className="font-bold" style={cell()}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {request.items.map((item) => {
            const answer = arShownStatus(item)
            return (
              <tr key={item.id} style={{ breakInside: 'avoid' }}>
                <td className="text-right tabular-nums" style={cell()}>{num(item.demandedQuantity)}</td>
                <td className="[overflow-wrap:anywhere]" style={cell()}>{item.size ?? ''}</td>
                <td className="[overflow-wrap:anywhere]" style={cell()}>
                  <span className="block font-bold">{item.name}</span>
                  {/* Our note about the line, under the plant it is about — as on screen. */}
                  {item.noteForSupplier && <span className="block whitespace-pre-wrap text-[10px] leading-[13px]">{displayText(item.noteForSupplier)}</span>}
                </td>
                <td style={cell()}>
                  {/* Available and Unavailable large across the top, the other
                      four smaller and lighter beneath, two to a row (2026-11-24); no Pending
                      box — an unanswered line has none ticked. The saved answer
                      is ticked and bold, not just filled. */}
                  <span className="grid grid-cols-2 gap-x-2">
                    {PRIMARY_CHOICES.map((status) => (
                      <PrintChoice key={status} status={status} ticked={answer === status} primary />
                    ))}
                  </span>
                  <span className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] leading-[13px] text-neutral-700">
                    {SECONDARY_CHOICES.map((status) => (
                      <PrintChoice key={status} status={status} ticked={answer === status} />
                    ))}
                  </span>
                </td>
                <td className="text-right tabular-nums" style={cell()}>{num(item.availableQuantity)}</td>
                <td className="text-right tabular-nums" style={cell()}>{money(item.unitPrice)}</td>
                <td className="whitespace-pre-wrap [overflow-wrap:anywhere]" style={cell()}>{item.noteFromSupplier ?? ''}</td>
              </tr>
            )
          })}
        </tbody>
        {/* A footer row repeats on every printed page, so a page on its own
            still says which request it is — the AR number is what the
            agent reads back when the filled sheet is uploaded. */}
        <tfoot>
          <tr>
            <td colSpan={columns.length} className="text-[10px] text-black" style={cell({ padding: '3px 6px' })}>
              {ref} · {name}
            </td>
          </tr>
        </tfoot>
      </table>
      <p className="mb-0 mt-3 text-[12px] font-bold">Additional Comments</p>
      <div className="min-h-16 whitespace-pre-wrap text-[11px]" style={{ border, padding: 6 }}>{displayText(request.noteForSupplier ?? '')}</div>
      <p className="mt-4 flex items-center gap-3 text-[12px] font-bold">
        Submitted by:
        <span className="flex-1" style={{ borderBottom: '1px solid #000' }} />
      </p>
      <p className="mt-4 text-[10px] text-neutral-700" style={{ borderTop: '1px solid #999', paddingTop: 4 }}>
        {ref} — This quotation is subject to plant availability at the time of order. Please contact us to confirm
        availability, lead times, and final pricing.
      </p>
    </div>,
    node,
  )
}

/** One tick box and its label; the primary pair is larger, to mark at a glance. */
function PrintChoice({ status, ticked, primary = false }: { status: ARResponse; ticked: boolean; primary?: boolean }) {
  return (
    <span className={cn('flex items-center', primary ? 'gap-1.5 text-[12px] font-semibold' : 'gap-1', ticked && 'font-bold text-black')}>
      <span className={cn('inline-flex flex-none items-center justify-center font-bold leading-none',
        primary ? 'size-4 text-[12px]' : 'size-2.5 text-[8px]')}
        style={{ border: `${primary ? 2 : 1}px solid #000` }}>
        {ticked ? '✓' : ''}
      </span>
      {AR_RESPONSE_META[status].label}
    </span>
  )
}

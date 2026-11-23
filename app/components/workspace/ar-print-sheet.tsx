'use client'

// The printable availability request — what the portal's Print button puts on
// paper (or in a PDF, through the browser's print dialog), laid out as the
// availability-request PDF LPS already sends by email: a title and request
// number, one bordered row per line with a status checklist (five boxes, two
// to a row, sized to tick by hand; 2026-11-23), then an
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

import { arAnswerOption, availabilityRecordName, AR_ANSWER_OPTIONS, type ARDetail } from '@/lib/availability'
import { money, num } from '@/lib/format'
import { cn } from '@/lib/utils'

/** The printed answers, two to a row with Can Order/Arriving Soon last; Pending is not a choice on paper. */
const PRINT_CHOICES = ['available', 'unavailable', 'diff_size_sub', 'partial_qty', 'can_order']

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
            const answer = arAnswerOption(item) ?? ''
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
                  {/* The five answers two to a row (2026-11-23), Can Order/Arriving
                      Soon across the last; no Pending box — an unanswered line has
                      none ticked. The saved answer is ticked and bold, not just filled. */}
                  <span className="grid grid-cols-2 gap-x-2 gap-y-1">
                    {PRINT_CHOICES.map((status) => {
                      const ticked = answer === status
                      return (
                        <span key={status} className={cn('flex items-center gap-1.5', status === 'can_order' && 'col-span-2', ticked && 'font-bold')}>
                          <span className="inline-flex size-3 flex-none items-center justify-center text-[10px] font-bold leading-none"
                            style={{ border: '1.5px solid #000' }}>
                            {ticked ? '✓' : ''}
                          </span>
                          {AR_ANSWER_OPTIONS.find((option) => option.value === status)!.label}
                        </span>
                      )
                    })}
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

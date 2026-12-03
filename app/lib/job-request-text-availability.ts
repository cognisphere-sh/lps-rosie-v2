import { money, num } from '@/lib/format'
import { itemPill, itemStatusOf } from '@/lib/job-requests'
import { quoteLineTotal, quoteQuantity, quoteSubtotal } from '@/lib/job-request-html-quote'
import type { JobRequestItem, JobRequestRow } from '@/lib/rows'

function availabilityStatus(item: JobRequestItem): string {
  const status = itemStatusOf(item.status)
  const available = item.availableQuantity != null && Number.isFinite(item.availableQuantity) ? item.availableQuantity : null
  const requested = item.quantity != null && Number.isFinite(item.quantity) ? item.quantity : null
  if (status === 'partial_qty' || (status === 'available' && available != null && requested != null && available < requested)) {
    if (available != null && requested != null) return `◐ ${num(available)}/${num(requested)} available`
    if (available != null) return `◐ Partial Qty (${num(available)} available; requested quantity unknown)`
    return '◐ Partial Qty (available quantity unknown)'
  }
  switch (status) {
    case 'available': return '✅ Available'
    case 'diff_size_sub': return '🔄 Diff Sz/Sub'
    case 'need_to_order': return '🗓️ Can Order'
    case 'arriving_soon': return '🚚 Arriving Soon'
    default: return itemPill(status, item.quantity, item.availableQuantity).label
  }
}

/** Only Text Availability: saved selected identity, current line values and existing quote math. */
export function jobRequestToTextAvailability(request: JobRequestRow): string {
  if (!request.items.length) throw new Error('Add at least one priced line before copying an HTML quote.')
  if (request.items.some((item) => quoteQuantity(item) == null || quoteLineTotal(item) == null)) {
    throw new Error('Every line needs a quantity and unit price before copying a quote.')
  }
  const lines = request.items.map((item) => {
    const selected = item.selectedCandidateId == null ? null : item.candidates?.find((candidate) => candidate.id === item.selectedCandidateId)
    if (item.selectedCandidateId != null && !selected?.name.trim()) {
      throw new Error(`Cannot copy Text Availability: saved selected candidate metadata is missing for line ${item.id}. Reload the request.`)
    }
    // Unselected/manual rows retain their own structured identity, not a claimed selected offer.
    // Null alone inherits requested size; an explicit empty selected size omits that token.
    const size = selected ? selected.size ?? item.size : item.size
    const identity = [size?.trim(), selected ? selected.name : item.name].filter(Boolean).join(' ')
    const note = item.noteForCustomer?.trim()
    return `${num(quoteQuantity(item))} x ${identity} - ${availabilityStatus(item)} - ${item.unitPrice == null ? '—' : money(item.unitPrice)}${note ? ` | ${note}` : ''}`
  })
  return `${lines.join('\n')}\n\nSubtotal: ${money(quoteSubtotal(request.items))}`
}

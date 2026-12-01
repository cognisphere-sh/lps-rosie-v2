import { ORDER_STATUSES, type Order } from './orders'

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const text = (value: unknown) => typeof value === 'string'
const nullableText = (value: unknown) => value === null || text(value)
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
const nullableNumber = (value: unknown) => value === null || number(value)

/** Check the public snapshot's rendering shape, not its permissions (the existing GET owns those). */
function isOrder(value: unknown): value is Order {
  if (!record(value)) return false
  return number(value.id) && number(value.supplierId) && text(value.supplierName)
    && ORDER_STATUSES.includes(value.status as Order['status']) && value.closed === false
    && (value.fulfillmentMethod === null || value.fulfillmentMethod === 'pickup' || value.fulfillmentMethod === 'delivery')
    && nullableText(value.confirmationDate) && text(value.createdAt)
    && nullableText(value.changeLog) && nullableText(value.noteFromSupplier)
    && value.availabilityRequestId === null
    && (value.recordName === undefined || nullableText(value.recordName))
    && Array.isArray(value.jobNames) && value.jobNames.every(text)
    && Array.isArray(value.jobSchedules) && value.jobSchedules.every(schedule => record(schedule) && nullableText(schedule.expectedInstallDate))
    && (value.additionalDetails === null || (Array.isArray(value.additionalDetails)
      && value.additionalDetails.every(detail => record(detail) && text(detail.field) && text(detail.value))))
    && Array.isArray(value.items) && value.items.every(item => record(item)
      && number(item.id) && text(item.name) && nullableText(item.size) && number(item.quantity)
      && nullableNumber(item.unitPrice) && nullableNumber(item.total) && text(item.status)
      && nullableText(item.noteForSupplier) && nullableText(item.noteFromSupplier))
}

/** Always go through the same uncached, supplier-scoped public read gate, including before Print. */
export async function readPublicOrder(token: string): Promise<Order> {
  const response = await fetch(`/api/public/orders/${encodeURIComponent(token)}`, { cache: 'no-store' })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok || !record(body) || !isOrder(body.order)) {
    throw new Error('This order is unavailable or could not be loaded. Try opening the link again in a moment.')
  }
  return body.order
}

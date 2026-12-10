import { NextResponse } from 'next/server'
import { publicOrder, supplierOrderEventContext, updatePartnerOrder } from '@/lib/order-queries'
import { notifySupplierEvent, type OrderHeaderChange } from '@/lib/notify-supplier-events'
import { parsePartnerOrderUpdate } from '@/lib/orders'

const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }
type Context = { params: Promise<{ token: string }> }

export async function GET(_req: Request, { params }: Context) {
  try {
    const order = await publicOrder((await params).token)
    if (!order) return NextResponse.json({ error: 'This link is no longer available' }, { status: 404, headers })
    return NextResponse.json({ order }, { headers })
  } catch {
    return NextResponse.json({ error: 'Could not load this order' }, { status: 500, headers })
  }
}

/**
 * The link does what the supplier's order page does (2026-12-08): Acknowledge,
 * Ready, Completed. The token is the capability; a revoked link or a closed
 * order answers 404. Sharing itself (isPublic) stays with the signed-in portal.
 */
export async function PATCH(req: Request, { params }: Context) {
  try {
    const order = await publicOrder((await params).token)
    if (!order) return NextResponse.json({ error: 'This link is no longer available' }, { status: 404, headers })
    const body: unknown = await req.json()
    if (body != null && typeof body === 'object' && 'isPublic' in body) return NextResponse.json({ error: 'Sharing is changed from the supplier portal' }, { status: 403, headers })
    if (body != null && typeof body === 'object' && ('additionalDetails' in body || 'changeLog' in body)) {
      return NextResponse.json({ error: 'Write your note as noteFromSupplier' }, { status: 403, headers })
    }
    const update = parsePartnerOrderUpdate(body)
    const orderChanges: OrderHeaderChange[] = []
    for (const field of ['status', 'noteFromSupplier'] as const) {
      if (field in update && (order[field] ?? null) !== (update[field] ?? null)) {
        orderChanges.push({ field, previous: order[field] ?? null, value: update[field] ?? null })
      }
    }
    await updatePartnerOrder(order.id, order.supplierId, update)
    // The write is committed. Notification failures must not make APS retry it.
    if (orderChanges.length) {
      try {
        await notifySupplierEvent({ type: 'order_updated', ...await supplierOrderEventContext(order.id, order.supplierId), orderChanges })
      } catch (error) {
        console.error('Order saved but Rosie notification failed', error)
      }
    }
    return NextResponse.json({ ok: true }, { headers })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400, headers })
  }
}

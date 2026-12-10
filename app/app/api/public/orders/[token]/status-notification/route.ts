import { NextResponse } from 'next/server'
import { publicOrder, supplierOrderEventContext } from '@/lib/order-queries'
import { notifySupplierEvent } from '@/lib/notify-supplier-events'
import { ORDER_ITEM_STATUSES, positiveId } from '@/lib/orders'

const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }

/** "Save N status changes" on the public link sends Rosie the one update the portal page sends. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const order = await publicOrder((await params).token)
    if (!order) return NextResponse.json({ error: 'This link is no longer available' }, { status: 404, headers })
    const body = await req.json() as { changes?: { itemId?: unknown; status?: unknown; note?: unknown }[] }
    if (!Array.isArray(body.changes) || !body.changes.length || body.changes.length > 500) throw new Error('Order status changes are required')
    const changes = body.changes.map((change) => {
      if (!positiveId(change.itemId) || !order.items.some((item) => item.id === change.itemId) || !(ORDER_ITEM_STATUSES as readonly string[]).includes(change.status as string) || typeof change.note !== 'string' || change.note.length > 10000) throw new Error('Invalid order status change')
      return { itemId: change.itemId, status: change.status as string, note: change.note.trim() }
    })
    await notifySupplierEvent({ type: 'order_status_saved', ...await supplierOrderEventContext(order.id, order.supplierId), changes })
    return NextResponse.json({ ok: true }, { headers })
  } catch (error) { return NextResponse.json({ error: (error as Error).message }, { status: 400, headers }) }
}

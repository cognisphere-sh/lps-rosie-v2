import { NextResponse } from 'next/server'
import { publicOrder, updatePartnerOrderItem } from '@/lib/order-queries'
import { parseOrderItemUpdate, positiveId } from '@/lib/orders'

const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }

/** A plant's status and the supplier's note on it, from the public link, as on the supplier's order page. */
export async function PATCH(req: Request, { params }: { params: Promise<{ token: string; itemId: string }> }) {
  try {
    const { token, itemId } = await params
    const item = Number(itemId)
    if (!positiveId(item)) return NextResponse.json({ error: 'Invalid line ID' }, { status: 400, headers })
    const order = await publicOrder(token)
    if (!order) return NextResponse.json({ error: 'This link is no longer available' }, { status: 404, headers })
    if (!order.items.some((line) => line.id === item)) return NextResponse.json({ error: 'not found' }, { status: 404, headers })
    const update = parseOrderItemUpdate(await req.json())
    await updatePartnerOrderItem(order.id, order.supplierId, item, update.status, update.noteFromSupplier)
    return NextResponse.json({ ok: true }, { headers })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400, headers })
  }
}

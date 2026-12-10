'use client'
import { useCallback, useEffect, useState } from 'react'
import type { Order } from '@/lib/orders'
import { OrderCard, orderTitle } from './orders'
import { PartnerShareMenu } from './partner-share-menu'
import { RecordPageHeader } from './record-page-header'

/**
 * The supplier's order page without the portal around it (2026-12-08): the
 * same header with Share, the same card, actions and status edits, but no nav
 * rail, chat or bell. The link's token is the order's share capability.
 */
export function PublicOrder({ token }: { token: string }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/public/orders/${token}`, { cache: 'no-store' })
      const body = await response.json().catch(() => ({}))
      if (!response.ok || !body.order) throw new Error(body.error || 'Could not load this order. Try again in a moment.')
      // The menu copies the link already in hand; the API leaves the token out.
      setOrder({ ...body.order, publicToken: token }); setError('')
    } catch (e) { setOrder(null); setError((e as Error).message) }
  }, [token])
  useEffect(() => {
    let active = true
    const tick = () => { if (active) void refresh() }
    setOrder(null); setError('')
    tick()
    const timer = window.setInterval(tick, 30000)
    window.addEventListener('focus', tick)
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', tick) }
  }, [refresh])
  return <main className="flex h-dvh flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)]">
    {/* The order and AR pages' one header (2026-11-24): the job, and Share at the right. */}
    <RecordPageHeader className="py-3" title={order ? orderTitle(order) : 'Order'}
      actions={order && <PartnerShareMenu key={order.id} order={order} onPublicToken={() => {}} />} />
    {error ? <p role="alert" className="px-3 py-10 text-center md:px-4">{error}</p>
      : order ? <OrderCard key={order.id} order={order} supplierId={order.supplierId} canEdit apiPath={`/api/public/orders/${token}`} onChanged={refresh} />
      : <p role="status" className="py-16 text-center text-[13px] text-muted-foreground">Loading order…</p>}
  </main>
}

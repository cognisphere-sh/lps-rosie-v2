'use client'
import { useEffect, useState } from 'react'
import type { Order } from '@/lib/orders'
import { OrderCard, orderTitle } from './orders'
import { RecordPageHeader } from './record-page-header'

export function PublicOrder({ token }: { token: string }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    const refresh = async () => {
      try {
        const response = await fetch(`/api/public/orders/${token}`, { cache: 'no-store' })
        const body = await response.json().catch(() => ({}))
        if (!response.ok || !body.order) throw new Error(body.error || 'Could not load this order. Try again in a moment.')
        if (active) { setOrder(body.order); setError('') }
      } catch (e) { if (active) { setOrder(null); setError((e as Error).message) } }
    }
    setOrder(null); setError('')
    void refresh()
    const timer = window.setInterval(() => void refresh(), 30000)
    window.addEventListener('focus', refresh)
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [token])
  return <main className="mx-auto flex min-h-dvh max-w-5xl flex-col">
    {/* The order and AR pages' one header (2026-11-24): the job over the supplier. */}
    <RecordPageHeader className="pt-[max(8px,env(safe-area-inset-top))]" title={order ? orderTitle(order) : 'Order'} supplier={order?.supplierName} />
    {error ? <p role="alert" className="px-3 py-10 text-center md:px-4">{error}</p> : order ? <OrderCard order={order} supplierId={order.supplierId} /> : <p role="status" className="px-3 py-10 text-center md:px-4">Loading order…</p>}
  </main>
}

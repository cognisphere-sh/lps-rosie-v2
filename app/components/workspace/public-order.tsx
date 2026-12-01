'use client'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Printer } from 'lucide-react'
import type { Order } from '@/lib/orders'
import { readPublicOrder } from '@/lib/public-order'
import { OrderCard, orderTitle } from './orders'
import { RecordPageHeader } from './record-page-header'

export function PublicOrder({ token }: { token: string }) {
  // A changed link must never inherit the previous link's order or in-flight Print.
  return <PublicOrderView key={token} token={token} />
}

function PublicOrderView({ token }: { token: string }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const active = useRef(false)
  const printing = useRef(false)
  const request = useRef(0)
  useEffect(() => {
    active.current = true
    const refresh = async () => {
      if (printing.current) return
      const current = ++request.current
      try {
        const fresh = await readPublicOrder(token)
        if (active.current && current === request.current) { setOrder(fresh); setError('') }
      } catch (e) {
        if (active.current && current === request.current) { setOrder(null); setError((e as Error).message) }
      }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 30000)
    window.addEventListener('focus', refresh)
    return () => { active.current = false; window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [token])

  async function printOrder() {
    if (!order || printing.current) return
    printing.current = true
    setChecking(true)
    const current = ++request.current
    try {
      const fresh = await readPublicOrder(token)
      if (!active.current || current !== request.current) return
      if (fresh.id !== order.id || fresh.supplierId !== order.supplierId) throw new Error('This order is unavailable. Open the link again before printing.')
      // The existing body-portal sheet must contain THIS permitted snapshot before
      // the native print call, not the previously rendered/pending-filtered order.
      flushSync(() => { setOrder(fresh); setError('') })
      window.print()
    } catch (e) {
      if (active.current && current === request.current) { setOrder(null); setError((e as Error).message) }
    } finally {
      printing.current = false
      if (active.current) setChecking(false)
    }
  }

  return <main className="mx-auto flex min-h-dvh max-w-5xl flex-col">
    <RecordPageHeader className="flex-wrap justify-end pt-[max(8px,env(safe-area-inset-top))] [&>div:first-child]:hidden [&>h1]:basis-48 [&>h1]:flex-1 [&>h1]:whitespace-normal [&>h1]:text-left [&>h1]:[overflow-wrap:anywhere] [&>div:last-child]:flex-none"
      title={order ? orderTitle(order) : 'Order'} actions={order && <button type="button" onClick={() => void printOrder()} disabled={checking}
        aria-describedby="order-print-help" className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-[14px] font-semibold text-foreground hover:bg-lps-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait">
        <Printer className="size-5 shrink-0" aria-hidden="true" />{checking ? 'Checking…' : 'Print'}
      </button>} />
    {order && <p id="order-print-help" role={checking ? 'status' : undefined} className="m-0 px-3 pb-1 text-[12px] text-muted-foreground md:px-4 print:hidden">{checking ? 'Checking that this order is still available…' : 'Print this order, or choose Save as PDF in your browser’s print options where supported.'}</p>}
    {error ? <p role="alert" className="px-3 py-10 text-center md:px-4">{error}</p> : order ? <OrderCard order={order} supplierId={order.supplierId} /> : <p role="status" className="px-3 py-10 text-center md:px-4">Loading order…</p>}
  </main>
}

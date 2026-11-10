'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

import { EmptyState } from '@/components/workspace/empty-state'
import { JobsViewTabs } from '@/components/workspace/jobs-view-tabs'
import { OrderCard } from '@/components/workspace/orders'
import { RequestsToolbar, useResolvedRequestsMobile } from '@/components/workspace/requests-toolbar'
import { Shell } from '@/components/workspace/shell'
import { requestRef, requestStatusLabel } from '@/lib/job-requests'
import { ORDER_STATUSES, ORDER_STATUS_META, orderRecordName, type Order } from '@/lib/orders'
import { useRecordFilters, type RecordFacts } from '@/lib/record-list-filters'
import { useJobUpdates } from '@/lib/use-job-updates'

const ORDER_STATUS_OPTIONS = ORDER_STATUSES.map((status) => ORDER_STATUS_META[status].label)
const facts = (order: Order): RecordFacts => ({
  status: ORDER_STATUS_META[order.status]?.label ?? order.status, jobStatus: order.jobStatus ? requestStatusLabel(order.jobStatus) : null, supplier: order.supplierName, createdAt: order.createdAt,
  methods: [order.fulfillmentMethod ?? null],
  text: [...(order.jobNames ?? []), order.jobRequestId != null ? requestRef(order.jobRequestId) : '', order.supplierName,
    orderRecordName(order), ORDER_STATUS_META[order.status]?.label ?? order.status].join(' '),
})

/** Every active order, newest first, as the supplier page's order cards. */
export default function AllOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/orders?all=1', { cache: 'no-store' })
      const body = (await res.json()) as { orders?: Order[]; error?: string }
      if (!res.ok) throw new Error(body.error ?? 'Could not load orders')
      setOrders(body.orders ?? [])
      setError('')
    } catch (cause) {
      setError((cause as Error).message)
    } finally {
      setLoaded(true)
    }
  }, [])
  useEffect(() => { void load() }, [load])
  useJobUpdates(load)

  const mobile = useResolvedRequestsMobile()
  const { query, setQuery, chips, shown, hasFilters, clear } = useRecordFilters(orders, facts, ORDER_STATUS_OPTIONS)

  return (
    <Shell page="requests" title="All orders" hideHeaderOnMobile hideHeaderOnDesktop
      toolbar={(rightActions) => (<>
        <div className="bg-card px-3 pt-2.5 md:px-4"><JobsViewTabs selected="orders" /></div>
        <RequestsToolbar rightActions={rightActions} placeholder="Search orders by job, JR-, supplier or status" shortPlaceholder="Search job, supplier…"
          query={query} onQuery={setQuery} chips={chips} statusBaseline={[]} resolvedMobile={mobile}
          hasFilters={hasFilters} onClear={clear} summary={loaded ? `${shown.length} of ${orders.length}` : ''} controls={undefined} />
      </>)}>
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-auto p-3 pb-5 md:p-4">
        {error && <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-[13px] text-destructive">{error}</div>}
        {!loaded && <div role="status" className="py-16 text-center text-[13px] text-muted-foreground">Loading…</div>}
        {loaded && !error && shown.length === 0 && <EmptyState art={hasFilters ? 'tag' : 'seed'} className="py-16"
          title={hasFilters ? 'No orders match these filters' : 'No orders yet'} />}
        {shown.map((order) => <div key={order.id} className="flex flex-col gap-1">
          {/* The card names the job; the supplier and a way to the job sit above it. */}
          <div className="flex flex-wrap items-center gap-x-3 px-1 text-[12px] text-muted-foreground">
            <span className="font-semibold text-foreground">{order.supplierName}</span>
            {order.jobRequestId != null && <Link href={`/jobs?jr=${order.jobRequestId}`} className="font-semibold text-primary underline underline-offset-2">
              Open {requestRef(order.jobRequestId)}
            </Link>}
          </div>
          <OrderCard order={order} canEdit onChanged={load} />
        </div>)}
      </div>
    </Shell>
  )
}

'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

import { ARStatusPill } from '@/components/workspace/availability'
import { EmptyState } from '@/components/workspace/empty-state'
import { JobsViewTabs } from '@/components/workspace/jobs-view-tabs'
import { RecordRow, recordCard } from '@/components/workspace/record-row'
import { RequestsToolbar, useResolvedRequestsMobile } from '@/components/workspace/requests-toolbar'
import { Shell } from '@/components/workspace/shell'
import { AR_STATUS_META, arStatusLabel, availabilityRecordName, type ARSummary } from '@/lib/availability'
import { onAvailabilityRequestStatusChanged, openAvailabilityRequest } from '@/lib/chat-bus'
import { requestRef, requestStatusLabel } from '@/lib/job-requests'
import { useRecordFilters, type RecordFacts } from '@/lib/record-list-filters'
import { useJobUpdates } from '@/lib/use-job-updates'
import { cn } from '@/lib/utils'

const jobLabel = (r: ARSummary) => r.jobName ?? (r.jobRequestId != null ? requestRef(r.jobRequestId) : 'Archived source job')
const AR_STATUS_OPTIONS = Object.values(AR_STATUS_META).map((meta) => meta.label)
const facts = (r: ARSummary): RecordFacts => ({
  status: arStatusLabel(r.status), jobStatus: r.jobStatus ? requestStatusLabel(r.jobStatus) : null, supplier: r.supplierName, createdAt: r.createdAt,
  methods: (r.jobSchedules ?? []).map((schedule) => schedule.fulfillmentMethod),
  text: [jobLabel(r), r.jobRequestId != null ? requestRef(r.jobRequestId) : '', r.supplierName, availabilityRecordName(r), arStatusLabel(r.status)].join(' '),
})

/** Every availability request, newest first, as AR cards; a card opens it in the AR drawer. */
export default function AllAvailabilityRequestsPage() {
  const [requests, setRequests] = useState<ARSummary[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/availability-requests?all=1', { cache: 'no-store' })
      const body = (await res.json()) as { requests?: ARSummary[]; error?: string }
      if (!res.ok) throw new Error(body.error ?? 'Could not load availability requests')
      setRequests(body.requests ?? [])
      setError('')
    } catch (cause) {
      setError((cause as Error).message)
    } finally {
      setLoaded(true)
    }
  }, [])
  useEffect(() => { void load() }, [load])
  useJobUpdates(load)
  useEffect(() => onAvailabilityRequestStatusChanged(({ arId, status }) =>
    setRequests((current) => current.map((r) => (r.id === arId ? { ...r, status } : r)))), [])

  const mobile = useResolvedRequestsMobile()
  const { query, setQuery, chips, shown, hasFilters, clear } = useRecordFilters(requests, facts, AR_STATUS_OPTIONS)

  return (
    <Shell page="requests" title="All availability requests" hideHeaderOnMobile hideHeaderOnDesktop
      toolbar={(rightActions) => (<>
        <div className="bg-card px-3 pt-2.5 md:px-4"><JobsViewTabs selected="availability" /></div>
        <RequestsToolbar rightActions={rightActions} placeholder="Search availability requests by job, JR-, supplier or status" shortPlaceholder="Search job, supplier…"
          query={query} onQuery={setQuery} chips={chips} statusBaseline={[]} resolvedMobile={mobile}
          hasFilters={hasFilters} onClear={clear} summary={loaded ? `${shown.length} of ${requests.length}` : ''} controls={undefined} />
      </>)}>
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-auto p-3 pb-5 md:p-4">
        {error && <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-[13px] text-destructive">{error}</div>}
        {!loaded && <div role="status" className="py-16 text-center text-[13px] text-muted-foreground">Loading…</div>}
        {loaded && !error && shown.length === 0 && <EmptyState art={hasFilters ? 'tag' : 'seed'} className="py-16"
          title={hasFilters ? 'No availability requests match these filters' : 'No availability requests yet'} />}
        {shown.map((r) => <div key={r.id} className="flex flex-col gap-1">
          {/* The card names the job; the supplier, answers and a way to the job sit above it, as on All orders. */}
          <div className="flex flex-wrap items-center gap-x-3 px-1 text-[12px] text-muted-foreground">
            <span className="font-semibold text-foreground">{r.supplierName}</span>
            <span className="tabular-nums">{r.answeredCount}/{r.itemCount} answered</span>
            {r.jobRequestId != null && <Link href={`/jobs?jr=${r.jobRequestId}`} className="font-semibold text-primary underline underline-offset-2">
              Open {requestRef(r.jobRequestId)}
            </Link>}
          </div>
          {/* The portal's request card (PartnerRequestCardLayout), opening the drawer instead of a page. */}
          <article data-request-row-status={r.status} className={cn(recordCard, 'relative transition-[background-color,box-shadow] hover:bg-lps-tint has-[button:focus-visible]:ring-2 has-[button:focus-visible]:ring-ring')}>
            <button type="button" onClick={() => openAvailabilityRequest(r.id)} aria-label={`Open ${availabilityRecordName(r)} · ${jobLabel(r)} · ${r.supplierName}`}
              className="absolute inset-0 z-10 cursor-pointer rounded-xl border-none bg-transparent outline-none" />
            <RecordRow id={r.id} status={<span className="inline-flex flex-none [&>span]:h-6 [&>span]:w-auto [&>span]:px-2.5 [&>span]:text-[12px] [&>span]:font-semibold"><ARStatusPill status={r.status} /></span>}
              identity={jobLabel(r)} createdAt={r.createdAt}
              schedules={(r.jobSchedules?.length ? r.jobSchedules : [{ expectedInstallDate: null, fulfillmentMethod: null }]).map((schedule) => ({ date: schedule.expectedInstallDate, method: schedule.fulfillmentMethod }))}
              count={r.itemCount} total={r.subtotal ?? null} />
          </article>
        </div>)}
      </div>
    </Shell>
  )
}

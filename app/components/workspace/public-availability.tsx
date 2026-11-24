'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ARDetail } from '@/lib/availability'
import { AvailabilityRequestView } from './availability-request-view'
import { Printer } from 'lucide-react'
import { partnerRequestTitle } from '@/lib/partner-display'
import { cn } from '@/lib/utils'
import { ARViewToggle, useARView } from './ar-card-deck'
import { headerIconButton, RecordPageHeader } from './record-page-header'

/**
 * A public request's load, 30s/focus refresh and serialized writes — shared by
 * the full public page and Quick AR (`quick-availability.tsx`).
 */
export function usePublicAvailability(token: string) {
  const [request, setRequest] = useState<ARDetail | null>(null)
  const [error, setError] = useState('')
  const tail = useRef<Promise<void>>(Promise.resolve())
  const endpoint = `/api/public/availability/${token}`
  const load = useCallback(async () => {
    const response = await fetch(endpoint, { cache: 'no-store' })
    const body = await response.json().catch(() => ({}))
    if (!response.ok || !body.request) { setRequest(null); throw new Error(body.error || 'Could not load this request. Try again in a moment.') }
    setRequest(body.request)
  }, [endpoint])
  useEffect(() => {
    const refresh = () => { void load().catch(e => setError(e.message)) }
    refresh()
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [load])
  function write(body: object) {
    const previous = 'submit' in body ? tail.current : tail.current.catch(() => {})
    const operation = previous.then(async () => {
      setError('')
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Could not save that change. Try again in a moment.')
      await load()
    })
    tail.current = operation
    return operation
  }
  return { request, error, setError, write }
}

export function PublicAvailability({ token }: { token: string }) {
  const { request, error, setError, write } = usePublicAvailability(token)
  const [busy, setBusy] = useState(false)
  const [view, setView] = useARView()
  return <main id="public-availability" className="mx-auto flex h-dvh max-w-[1600px] flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)]">
    {/* The order and AR pages' one header (2026-11-24): List / Cards on a phone, Print from 900px. */}
    <RecordPageHeader title={request ? partnerRequestTitle(request) : 'Availability request'} supplier={request?.supplierName}
      actions={request && <>
        <ARViewToggle compact view={view} onChange={setView} className="min-[900px]:hidden" />
        <button type="button" aria-label="Print" title="Print" onClick={() => window.print()} className={cn(headerIconButton, 'max-[899px]:hidden')}><Printer className="size-4" /></button>
      </>} />
    <AvailabilityRequestView request={request} loading={!request && !error} error={error} saving={busy} view={view}
      onPatch={async (itemId, changes) => {
        try { await write({ itemId, changes }) } catch (e) { setError((e as Error).message) }
      }}
      onSubmit={async (supplierNote) => {
        setBusy(true)
        try { await write({ submit: true, supplierNote }); return true } catch (e) { setError((e as Error).message); return false } finally { setBusy(false) }
      }} />
  </main>
}

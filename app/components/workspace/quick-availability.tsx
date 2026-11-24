'use client'

import { useEffect, useState } from 'react'

import { partnerRequestTitle } from '@/lib/partner-display'
import { ARViewToggle, type ARView } from './ar-card-deck'
import { AvailabilityRequestView } from './availability-request-view'
import { PublicAvailability, usePublicAvailability } from './public-availability'
import { RecordPageHeader } from './record-page-header'

/**
 * Quick AR (2026-11-23): a public request on a phone for someone on the
 * ground to set statuses fast — statuses only, through the full form's answer
 * pop-ups; no prices, no request note and no Pending. The deck's closing card
 * submits (2026-11-24); the office adds prices on the full form. Cards (the line deck) or List, switched in
 * the page header as on the full form (2026-11-24); Quick AR always opens on
 * Cards — the choice is not kept.
 * Opened at the short link `/<code>/quick`. From 900px it is the full form.
 */
export function QuickAvailability({ token }: { token: string }) {
  const [mobile, setMobile] = useState<boolean | null>(null)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 899px)')
    const update = () => setMobile(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  if (mobile === false) return <PublicAvailability token={token} />
  // The id keeps the page dark (globals.css) before the width is known.
  if (mobile === null) return <main id="public-availability" className="h-dvh bg-background" />
  return <QuickPage token={token} />
}

function QuickPage({ token }: { token: string }) {
  const { request, error, setError, write } = usePublicAvailability(token)
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState<ARView>('cards')
  return (
    <main id="public-availability" aria-label="Quick AR" className="mx-auto flex h-dvh max-w-[600px] flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)]">
      <RecordPageHeader title={request ? partnerRequestTitle(request) : 'Availability request'}
        actions={<ARViewToggle compact view={view} onChange={setView} />} />
      <AvailabilityRequestView quick view={view} request={request} loading={!request && !error} error={error} saving={busy}
        onPatch={(itemId, changes) => write({ itemId, changes }).catch((e: Error) => { setError(e.message); throw e })}
        onSubmit={async (supplierNote) => {
          setBusy(true)
          try { await write({ submit: true, supplierNote }); return true } catch (e) { setError((e as Error).message); return false } finally { setBusy(false) }
        }} />
    </main>
  )
}

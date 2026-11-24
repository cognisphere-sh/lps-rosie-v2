'use client'

import { Check, LoaderCircle, Share2 } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import type { ARDetail } from '@/lib/availability'
import { money, num } from '@/lib/format'
import type { Order } from '@/lib/orders'
import { publicLinkUrl, quickLinkUrl } from '@/lib/public-link'
import { headerIconButton } from './record-page-header'

type Props = ({ order: Order; request?: never } | { request: ARDetail; order?: never }) & {
  onPublicToken: (token: string) => void
}
/** The same three on the supplier's order and request pages: the lines with the public link under them, the link alone, and the printable sheet. A request adds its Quick AR link (one card per line, for a phone). */
const ORDER_OPTIONS = ['Copy text', 'Copy URL', 'Print'] as const
const REQUEST_OPTIONS = ['Copy text', 'Copy URL', 'Copy Quick AR', 'Print'] as const

export function PartnerShareMenu({ order, request, onPublicToken }: Props) {
  const record = order ?? request
  const closed = order ? Boolean(order.closed || ['closed_won', 'closed_lost'].includes(order.status)) : request.status === 'closed'
  const path = order ? `orders/${order.id}` : `requests/${request.id}`
  const options = order ? ORDER_OPTIONS : REQUEST_OPTIONS
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 2000)
    return () => window.clearTimeout(timer)
  }, [message])

  useLayoutEffect(() => {
    if (!open) { setPosition(null); return }
    const rect = trigger.current!.getBoundingClientRect()
    setPosition({ top: rect.bottom + 4, left: Math.max(8, Math.min(rect.right - 224, window.innerWidth - 232)) })
  }, [open])

  useEffect(() => {
    if (open && position) menu.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
  }, [open, position])

  useEffect(() => {
    if (!open) return
    const dismiss = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) setOpen(false)
    }
    const close = (event: Event) => {
      if (!(event.target instanceof Node) || !menu.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open])

  function finish() {
    setOpen(false)
    trigger.current?.focus()
  }

  /** The record's public link (or a request's Quick AR link), made public on first use. */
  async function publicUrl(quick = false) {
    let token = record.publicToken
    if (!token) {
      const response = await fetch(`/api/partner/${record.supplierId}/${path}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isPublic: true }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'Could not create public link. Please try again.')
      if (typeof body.publicToken !== 'string' || !body.publicToken) throw new Error('Could not create public link. Please try again.')
      token = body.publicToken as string
      onPublicToken(token)
    }
    return (quick ? quickLinkUrl : publicLinkUrl)(token, window.location.origin)
  }

  async function select(option: (typeof REQUEST_OPTIONS)[number]) {
    setError(''); setMessage('')
    if (option === 'Print') { finish(); window.print(); return }
    setBusy(option)
    try {
      let value: string
      if (option === 'Copy text') {
        const items = order ? order.items : request.items.map(item => ({ ...item, quantity: item.demandedQuantity }))
        value = items.map(item => `${num(item.quantity) || '—'} x ${item.size?.trim() || '—'} ${item.name} ${money(item.unitPrice) || '—'}`).join('\n')
        // A closed record has no public link, so its text goes alone.
        if (!closed) value += `\n\n${await publicUrl()}`
      } else {
        value = await publicUrl(option === 'Copy Quick AR')
      }
      await navigator.clipboard.writeText(value)
      setMessage(option === 'Copy text' ? 'Text copied' : option === 'Copy Quick AR' ? 'Quick AR link copied' : 'URL copied')
      finish()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not copy. Please try again.')
    } finally { setBusy(null) }
  }

  return <div className="relative flex-none print:hidden" onKeyDown={event => {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true) }
      return
    }
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish() }
    if (event.key === 'Tab') { setOpen(false); trigger.current?.focus() }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
      const index = items.indexOf(document.activeElement as HTMLButtonElement)
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
      items[next]?.focus()
    }
  }}>
    <button ref={trigger} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
      // An icon in the page header (2026-11-24), as Back is.
      aria-label="Share" title="Share" className={headerIconButton}
      onClick={() => { setError(''); setOpen(value => !value) }}>
      {message ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
    </button>
    <span aria-live="polite" className="sr-only">{message}</span>
    {open && createPortal(<div ref={menu} id={menuId} role="menu" aria-label="Share" style={position ?? { visibility: 'hidden' }}
      className="lps-pop lps-pop-down fixed z-[100] w-56 max-w-[calc(100vw-16px)] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-[var(--lps-shadow)] print:hidden">
      {options.map(option => <button key={option} type="button" role="menuitem" disabled={busy != null || ((option === 'Copy URL' || option === 'Copy Quick AR') && closed)}
        title={(option === 'Copy URL' || option === 'Copy Quick AR') && closed ? 'Closed records cannot be shared publicly' : undefined}
        onClick={() => void select(option)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] outline-none hover:bg-muted focus-visible:bg-muted disabled:cursor-not-allowed disabled:opacity-60">
        {busy === option && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}{option}
      </button>)}
      {error && <p role="alert" className="m-0 px-3 py-2 text-xs text-destructive">{error}</p>}
    </div>, document.body)}
  </div>
}

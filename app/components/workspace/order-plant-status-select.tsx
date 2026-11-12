'use client'

import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'

import { ORDER_ITEM_STATUSES, ORDER_ITEM_STATUS_LABELS } from '@/lib/orders'
import { itemPill } from '@/lib/job-requests'
import { cn } from '@/lib/utils'

/** Local opt-in for editable supplier Order detail rows; other order pickers stay native. */
export function OrderPlantStatusSelect({ value, onChange, label }: {
  value: string; onChange: (value: string) => void; label: string
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const id = useId()
  const selected = Math.max(0, ORDER_ITEM_STATUSES.indexOf(value as typeof ORDER_ITEM_STATUSES[number]))
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(selected)
  const [position, setPosition] = useState({ left: 8, top: 8, width: 196, maxHeight: 322 })
  const typed = useRef({ text: '', at: 0 })
  const text = ORDER_ITEM_STATUS_LABELS[value] ?? value
  const tone = (status: string) => `var(--lps-tone-${itemPill(status, null, null).tone}-fg)`

  const close = () => { setOpen(false); typed.current = { text: '', at: 0 } }
  const show = (index = selected) => { setActive(index); setOpen(true) }
  const choose = (next: string) => {
    close()
    // Like native change: reselecting the current answer does nothing. Keep
    // focus here so the existing answer dialog owns autofocus and its return.
    if (next !== value) onChange(next)
  }

  useLayoutEffect(() => {
    if (!open) return
    const positionMenu = () => {
      const rect = trigger.current?.getBoundingClientRect()
      if (!rect) return
      const viewport = window.visualViewport
      const leftEdge = (viewport?.offsetLeft ?? 0) + 8
      const topEdge = (viewport?.offsetTop ?? 0) + 8
      const rightEdge = leftEdge + (viewport?.width ?? window.innerWidth) - 16
      const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight) - 16
      const width = Math.min(Math.max(196, rect.width), rightEdge - leftEdge)
      const maxHeight = Math.min(322, bottomEdge - topEdge)
      const top = rect.bottom + 6 + maxHeight <= bottomEdge ? rect.bottom + 6 : rect.top - maxHeight - 6
      setPosition({ left: Math.max(leftEdge, Math.min(rect.left, rightEdge - width)), top: Math.max(topEdge, Math.min(top, bottomEdge - maxHeight)), width, maxHeight })
    }
    positionMenu()
    const outside = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('pointerdown', outside)
    window.addEventListener('resize', positionMenu)
    window.addEventListener('scroll', positionMenu, true)
    window.visualViewport?.addEventListener('resize', positionMenu)
    window.visualViewport?.addEventListener('scroll', positionMenu)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', positionMenu)
      window.removeEventListener('scroll', positionMenu, true)
      window.visualViewport?.removeEventListener('resize', positionMenu)
      window.visualViewport?.removeEventListener('scroll', positionMenu)
    }
  }, [open])

  useEffect(() => {
    if (open) menu.current?.querySelector<HTMLElement>(`[id="${id}-${active}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [open, active, id])

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const count = ORDER_ITEM_STATUSES.length
    if (event.key === 'Tab') { close(); return }
    if (event.key === 'Escape') {
      if (open) { event.preventDefault(); event.stopPropagation(); close() }
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open) choose(ORDER_ITEM_STATUSES[active]); else show()
      return
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1
        : ((open ? active : selected) + (event.key === 'ArrowDown' ? 1 : -1) + count) % count
      show(next)
      return
    }
    if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault()
      const key = event.key.toLowerCase()
      const prior = Date.now() - typed.current.at < 500 ? typed.current.text : ''
      const repeated = prior.length > 0 && [...prior].every(char => char === key)
      const query = repeated ? key : prior + key
      const start = repeated ? active + 1 : 0
      const match = Array.from({ length: count }, (_, offset) => (start + offset) % count)
        .find(index => ORDER_ITEM_STATUS_LABELS[ORDER_ITEM_STATUSES[index]].toLowerCase().startsWith(query))
      typed.current = { text: query, at: Date.now() }
      show(match ?? (open ? active : selected))
    }
  }

  return <>
    <button ref={trigger} type="button" role="combobox" aria-label={`${label}, ${text}`} aria-haspopup="listbox"
      aria-expanded={open} aria-controls={`${id}-listbox`} aria-activedescendant={open ? `${id}-${active}` : undefined}
      onClick={() => open ? close() : show()} onKeyDown={onKeyDown} onBlur={close}
      className="inline-flex min-h-11 max-w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 text-[12px] font-medium text-foreground outline-none transition-colors duration-150 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ background: tone(value) }} />
      <span>{text}</span><ChevronDown aria-hidden="true" className="size-3 shrink-0" />
    </button>
    {open && createPortal(<div ref={menu} id={`${id}-listbox`} role="listbox" aria-label={label}
      // Keep actual focus on the combobox for native Tab and dialog restoration.
      onPointerDown={event => event.preventDefault()}
      className="fixed z-[100] overflow-y-auto overscroll-contain rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[var(--lps-shadow)]" style={position}>
      {ORDER_ITEM_STATUSES.map((status, index) => <div key={status} id={`${id}-${index}`} role="option" aria-selected={status === value}
        onPointerMove={() => setActive(index)} onClick={() => choose(status)}
        className={cn('flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-[12px] font-semibold hover:bg-secondary',
          status === value && 'bg-secondary', index === active && 'bg-secondary outline-2 -outline-offset-2 outline-ring')}>
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ background: tone(status) }} />
        <span>{ORDER_ITEM_STATUS_LABELS[status]}</span>{status === value && <Check aria-hidden="true" className="ml-auto size-4 shrink-0" />}
      </div>)}
    </div>, document.body)}
  </>
}

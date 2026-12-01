'use client'

import { Check, LoaderCircle, Share2 } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CopyButton } from '@/components/workspace/copy-button'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { jobRequestToHtmlQuote, type QuoteTemplateOptions } from '@/lib/job-request-html-quote'
import type { JobRequestRow } from '@/lib/rows'
import { errorCopy } from '@/lib/error-copy'
import { useToast } from '@/components/workspace/frame'

type Template = {
  label: string
  html: boolean
  options?: QuoteTemplateOptions
}

// Add future quote templates here; the menu and clipboard handling stay shared.
const TEMPLATES: readonly Template[] = [
  { label: 'Text Quote', html: false },
  { label: 'HTML Quote', html: true },
  { label: 'Text Availability', html: false, options: { includeAvailabilityStatus: true } },
  { label: 'HTML Availability', html: true, options: { includeAvailabilityStatus: true } },
]

export function CopyQuoteMenu({ request, focusedMobile = false }: { request: JobRequestRow; focusedMobile?: boolean }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [copying, setCopying] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ top: number; left: number; maxHeight: number; upwards: boolean } | null>(null)
  const menuId = useId()

  useLayoutEffect(() => {
    if (!open) { setPosition(null); return }
    const rect = root.current!.getBoundingClientRect()
    const height = menu.current?.offsetHeight || 160
    const below = window.innerHeight - rect.bottom - 12
    const above = rect.top - 12
    const upwards = below < height && above > below
    const maxHeight = Math.max(0, upwards ? above : below)
    setPosition({
      top: upwards ? rect.top - Math.min(height, maxHeight) - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.right - 192, window.innerWidth - 200)),
      maxHeight,
      upwards,
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    if (!focusedMobile) menu.current?.querySelector('button')?.focus()
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) setOpen(false)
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
  }, [open, focusedMobile])
  useEffect(() => {
    // A newly opened portal is hidden until its layout position is committed.
    if (open && focusedMobile && position) menu.current?.querySelector('button')?.focus()
  }, [open, focusedMobile, position])
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(null), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  async function copy(template: Template) {
    setCopying(template.label)
    try {
      const quote = jobRequestToHtmlQuote(request, template.options)
      if (template.html && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([quote.html], { type: 'text/html' }),
          'text/plain': new Blob([quote.text], { type: 'text/plain' }),
        })])
      } else {
        await navigator.clipboard.writeText(template.html ? quote.html : quote.text)
      }
      setCopied(template.label)
      setOpen(false)
      toast(`${template.label} copied`)
    } catch (error) {
      toast(errorCopy(error, `Could not copy ${template.label}`), 'error')
    } finally {
      setCopying(null)
    }
  }

  // A Share icon since 2026-11-24, as the AR's and the order's; the templates are unchanged.
  const mark = copied ? <Check aria-hidden="true" className="size-3.5" /> : <Share2 aria-hidden="true" className="size-3.5" />
  const copiedStyle = copied ? 'border-[var(--lps-tone-green-dot)] bg-[var(--lps-tone-green-bg)] text-[var(--lps-tone-green-fg)]' : ''
  return <div ref={root} className="relative flex-none" onKeyDown={(event) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      root.current?.querySelector('button')?.focus()
    }
  }}>
    <CopyButton aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
      title="Share" aria-label="Share quote" onClick={() => setOpen((value) => !value)}
      className={cn('relative', focusedMobile
        ? 'h-11 w-11 border-0 bg-transparent p-0 shadow-none hover:bg-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring dark:bg-transparent dark:hover:bg-transparent'
        : "pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-[''] h-6 gap-0.5 px-1.5 has-[>svg]:px-1.5", !focusedMobile && copiedStyle)}>
      {focusedMobile
        ? <span className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-6 gap-0.5 px-1.5 has-[>svg]:px-1.5 text-[12px] text-muted-foreground', copiedStyle)}>{mark}</span>
        : mark}
    </CopyButton>
    {open && createPortal(<div ref={menu} id={menuId} role="menu" aria-label="Share quote" style={position ? { top: position.top, left: position.left, maxHeight: position.maxHeight } : { visibility: 'hidden' }} className={`lps-pop ${position?.upwards ? 'lps-pop-up' : 'lps-pop-down'} fixed z-[100] w-48 max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-[var(--lps-shadow)]`}>
      {TEMPLATES.map((template) => <button key={template.label} type="button" role="menuitem" disabled={copying != null}
        onClick={() => void copy(template)} className={cn('flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-foreground hover:bg-muted focus-visible:bg-muted disabled:opacity-60', focusedMobile
          ? 'min-h-11 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring'
          : 'min-h-8 outline-none')}>
        {copying === template.label && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
        {copying === template.label ? 'Copying…' : template.label}
      </button>)}
    </div>, document.body)}
  </div>
}

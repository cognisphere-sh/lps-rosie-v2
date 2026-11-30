'use client'

import { useEffect, useRef } from 'react'

import { AREditorBody, AREditorFooter, useAREditor, useARNarrow } from '@/components/workspace/ar-editor'

/**
 * The open supplier tab on a job card: the AR itself, edited in place in the
 * portal's drawing. Its own module so job-request.tsx can load it lazily.
 */
export function SupplierARPanel({ arId }: { arId: number }) {
  const editor = useAREditor(arId)
  const narrow = useARNarrow()
  const panel = useRef<HTMLDivElement>(null)
  // Native focus scrolling must account for the real pinned footer, including
  // safe-area padding and larger text. Never scroll or move focus ourselves.
  useEffect(() => {
    if (!narrow) return
    const scroller = panel.current?.closest<HTMLElement>('main[aria-label="Selected job"]')
    const footer = panel.current?.querySelector<HTMLElement>('.supplier-ar-submit')
    if (!scroller || !footer) return
    const note = panel.current?.querySelector<HTMLTextAreaElement>('textarea[aria-label="Note for this request"]')
    const previous = scroller.style.scrollPaddingBottom
    const update = () => {
      // Native textarea focus may accept a visible caret/centre without moving
      // its lower edge above the sticky footer. Reserve its measured half-box,
      // not a fixed padding guess; text/placeholder wrapping can change it.
      const noteClearance = note ? note.getBoundingClientRect().height / 2 : 0
      scroller.style.scrollPaddingBottom = `${Math.ceil(footer.getBoundingClientRect().height + noteClearance) + 12}px`
    }
    update()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    observer?.observe(footer)
    if (note) observer?.observe(note)
    return () => {
      observer?.disconnect()
      scroller.style.scrollPaddingBottom = previous
    }
  }, [narrow, editor.ar?.status])
  return (
    <div ref={panel} role="tabpanel" data-supplier-ar-panel={arId} className="space-y-2.5 border-t border-border bg-lps-tint p-2.5 sm:p-3">
      <AREditorBody editor={editor} portal mobile={narrow} summaryCard={false} />
      {/* The phone AR hides the unrelated New job FAB; balanced insets center its own action. */}
      <AREditorFooter editor={editor} portal countdown={narrow} className="supplier-ar-submit rounded-xl border max-[899px]:sticky max-[899px]:bottom-0 max-[899px]:z-[3] max-[899px]:shadow-[var(--lps-shadow)]" />
    </div>
  )
}

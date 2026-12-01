'use client'

import { AREditorBody, AREditorFooter, useAREditor, useARNarrow } from '@/components/workspace/ar-editor'

/**
 * The open supplier tab on a job card: the AR itself, edited in place in the
 * portal's drawing. Its own module so job-request.tsx can load it lazily.
 */
export function SupplierARPanel({ arId }: { arId: number }) {
  const editor = useAREditor(arId)
  const narrow = useARNarrow()
  return (
    <div role="tabpanel" data-supplier-ar-panel={arId} className="space-y-2.5 border-t border-border bg-lps-tint p-2.5 sm:p-3">
      <AREditorBody editor={editor} portal mobile={narrow} summaryCard={false} />
      {/* Pinned to the screen's foot on a phone, with the pending countdown (2026-11-23); its right padding clears /jobs' New job button. */}
      <AREditorFooter editor={editor} portal countdown={narrow} className="rounded-xl border max-[899px]:sticky max-[899px]:bottom-0 max-[899px]:z-[3] max-[899px]:shadow-[var(--lps-shadow)] max-[899px]:pr-16" />
    </div>
  )
}

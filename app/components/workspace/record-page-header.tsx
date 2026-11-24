import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** A round icon control in the page header: Back, Share, Print. */
export const headerIconButton = 'inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground no-underline transition-colors duration-150 hover:bg-lps-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

/**
 * The one header of an order or AR page (2026-11-24), the same in every view:
 * the full AR form (List and Cards), Quick AR (List and Cards), the order page
 * and their public links. Back at the left where there is somewhere to go, the
 * job name over the supplier in the middle, and the page's controls at the
 * right: the List / Cards switch on an AR, and Share where the page shares.
 */
export function RecordPageHeader({ back, title, supplier, actions, className }: {
  back?: ReactNode
  title: string
  /** Under the title: the supplier's name. */
  supplier?: string | null
  actions?: ReactNode
  className?: string
}) {
  return (
    // Flex, not a 1fr/auto/1fr grid: Chrome let the grid's 1fr sides shrink below their
    // controls, so the switch slid over the title. Here each side is at least its
    // controls' width (`min-w-max`) and the sides share the rest equally, so the
    // title stays centred while there is room, and only it gives way (truncates).
    <header className={cn('flex flex-none items-center gap-2 px-3 py-2 pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] md:px-4 print:hidden', className)}>
      <div className="flex min-w-max flex-1 basis-0 items-center">{back}</div>
      <div className="flex min-w-0 flex-col items-center text-center">
        <h1 className="m-0 max-w-full truncate text-[16px] font-semibold leading-tight">{title}</h1>
        {supplier && <span className="max-w-full truncate text-[12px] text-muted-foreground">{supplier}</span>}
      </div>
      <div className="flex min-w-max flex-1 basis-0 items-center justify-end gap-2">{actions}</div>
    </header>
  )
}

/** The header's Back: an icon, named for where it goes. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={label} title={label} className={headerIconButton}>
      <ChevronLeft className="size-5" aria-hidden="true" />
    </Link>
  )
}

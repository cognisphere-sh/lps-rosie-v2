import Link from 'next/link'

import { cn } from '@/lib/utils'

export type JobsView = 'jobs' | 'availability' | 'orders'

const VIEWS: [JobsView, string, string][] = [
  ['jobs', 'Jobs', '/requests'],
  ['availability', 'Availability requests', '/requests/availability'],
  ['orders', 'Orders', '/requests/orders'],
]

/** The Jobs pages' views: All jobs (and /jobs), every availability request, every order. */
export function JobsViewTabs({ selected, className }: { selected: JobsView; className?: string }) {
  return <nav aria-label="Jobs views" className={cn('flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}>
    {VIEWS.map(([view, label, href]) => <Link key={view} href={href} aria-current={selected === view ? 'page' : undefined}
      className={cn('flex min-h-9 flex-none items-center whitespace-nowrap rounded-full border px-3 text-[12px] font-semibold transition-colors duration-150 ease-lps',
        selected === view ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted')}>
      {label}
    </Link>)}
  </nav>
}

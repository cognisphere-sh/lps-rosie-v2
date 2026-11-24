import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { QuickAvailability } from '@/components/workspace/quick-availability'
import { PUBLIC_LINK_PATH } from '@/lib/public-link'
import { supabase } from '@/lib/supabase'
import { generateMetadata as availabilityMetadata } from '../../availability/[token]/page'

// A short public link `/<code>` (migration 0158) lands here by the proxy's
// rewrite and goes on to the record's public page. Only a currently public AR
// or order has a code; a revoked or rotated one is a 404 here, and that page
// still applies its own closed/draft checks. `/<code>/quick` arrives with
// `?quick=1` and renders an AR's Quick AR here, so the address bar keeps the
// short link; an order has no quick view and redirects as usual.
export const dynamic = 'force-dynamic'
// Quick AR's dark chrome; a redirect renders nothing, so it is harmless there.
export { viewport } from '../../availability/[token]/page'

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ quick?: string }> }

async function resolve(code: string) {
  if (!PUBLIC_LINK_PATH.test(`/${code}`)) return null
  for (const [table, kind] of [['availability_requests', 'availability'], ['orders', 'orders']] as const) {
    const { data, error } = await supabase.from(table).select('public_token').eq('public_code', code).maybeSingle()
    if (error) throw new Error(error.message)
    if (data?.public_token) return { kind, token: data.public_token as string }
  }
  return null
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  if ((await searchParams).quick !== '1') return {}
  const record = await resolve((await params).code).catch(() => null)
  return record?.kind === 'availability' ? availabilityMetadata({ params: Promise.resolve({ token: record.token }) }) : {}
}

export default async function Page({ params, searchParams }: Props) {
  const record = await resolve((await params).code)
  if (!record) notFound()
  if ((await searchParams).quick === '1' && record.kind === 'availability') return <QuickAvailability token={record.token} />
  redirect(`/public/${record.kind}/${record.token}`)
}

import { notFound, redirect } from 'next/navigation'
import { PUBLIC_LINK_PATH } from '@/lib/public-link'
import { supabase } from '@/lib/supabase'

// A short public link `/<code>` (migration 0158) lands here by the proxy's
// rewrite and goes on to the record's public page. Only a currently public AR
// or order has a code; a revoked or rotated one is a 404 here, and that page
// still applies its own closed/draft checks.
export const dynamic = 'force-dynamic'

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  if (!PUBLIC_LINK_PATH.test(`/${code}`)) notFound()
  for (const [table, kind] of [['availability_requests', 'availability'], ['orders', 'orders']] as const) {
    const { data, error } = await supabase.from(table).select('public_token').eq('public_code', code).maybeSingle()
    if (error) throw new Error(error.message)
    if (data?.public_token) redirect(`/public/${kind}/${data.public_token}`)
  }
  notFound()
}

import { NextResponse } from 'next/server'

import { createCustomerContact } from '@/lib/customer-queries'

// Field edits and removal go through the generic /api/rows handler, which
// allowlists `customer_contacts`. Only creating one needs its company.

/** Body: { fields: { name?, designation?, email?, phone?, notes? } }. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number.parseInt((await params).id, 10)
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 })
  try {
    const body = (await req.json()) as { fields?: Record<string, string> }
    return NextResponse.json({ contact: await createCustomerContact(id, body.fields ?? {}) })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }
}

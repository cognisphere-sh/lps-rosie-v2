import { NextResponse } from 'next/server'

import { harnessFetch } from '@/lib/harness'
import { requirePartnerAccess } from '@/lib/partner-auth'
import { partnerChatFetch, partnerChatMessages, partnerChatTarget } from '@/lib/partner-chat'

/**
 * The portal's chat with Local Plant Supply (rosie), on the supplier's own
 * thread. GET pages the portal-visible transcript or streams one scoped file;
 * POST uploads a file or sends the supplier's text/attachments — or, for an
 * admin in the Supplier view, Chris's (`lpsPost`).
 *
 * Gated like the rest of the portal (`requirePartnerAccess`) — a transcript is
 * the most disclosing thing here, so it is emphatically not readable by
 * another supplier. The harness side stays server-to-server, authed by
 * WEBCHAT_APP_SECRET, and answers 404 here when the chat isn't wired.
 */

/**
 * The admin's Supplier view is Chris's side of the same conversation: what he
 * types goes to the supplier's portal as LPS, the way a supplier tab in the
 * agent panel sends it (rosie's `api/upload` / `api/send`, as the signed-in
 * user; Rosie hears of it silently). Never the portal's `app-send`, which
 * would post it as the supplier.
 */
async function lpsPost(req: Request, threadId: string, username: string) {
  const webchat = '/webhook/rosie/webchat/api'
  if (new URL(req.url).searchParams.get('upload') === '1') {
    const label = req.headers.get('x-file-name')?.trim()
    if (!label || !req.body) return NextResponse.json({ error: 'file required' }, { status: 400 })
    const res = await harnessFetch(`${webchat}/upload`, username, {
      method: 'POST',
      headers: { 'content-type': req.headers.get('content-type') ?? 'application/octet-stream', 'x-file-name': label },
      body: req.body,
      signal: req.signal,
      duplex: 'half',
    } as RequestInit)
    return NextResponse.json(await res.json(), { status: res.status })
  }
  const b = (await req.json().catch(() => ({}))) as { text?: unknown; attachments?: unknown; page?: unknown }
  const res = await harnessFetch(`${webchat}/send`, username, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ threadId, text: b.text, attachments: b.attachments, page: b.page }),
  })
  return NextResponse.json(await res.json(), { status: res.status })
}

/** The gate and the thread in one, since every handler needs both. */
async function target(req: Request, rawSupplier: string) {
  const gate = await requirePartnerAccess(req, rawSupplier)
  if (!gate.ok) return { gate }
  return { gate, t: await partnerChatTarget(gate.supplierId) }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { gate, t } = await target(req, (await params).id)
    if (!gate.ok) return gate.res
    if (!t) return NextResponse.json({ error: 'chat unavailable' }, { status: 404 })
    const search = new URL(req.url).searchParams
    const file = search.get('file')
    if (file) {
      const qs = new URLSearchParams({ thread: t.threadId, name: file })
      const range = req.headers.get('range')
      const res = await partnerChatFetch(`api/app-file?${qs.toString()}`, {
        headers: range ? { range } : undefined,
        signal: req.signal,
      })
      return new Response(res.body, {
        status: res.status,
        headers: {
          'content-type': res.headers.get('content-type') ?? 'application/octet-stream',
          ...(res.headers.get('content-length')
            ? { 'content-length': res.headers.get('content-length')! }
            : {}),
          ...(res.headers.get('content-disposition')
            ? { 'content-disposition': res.headers.get('content-disposition')! }
            : {}),
          ...(res.headers.get('accept-ranges')
            ? { 'accept-ranges': res.headers.get('accept-ranges')! }
            : {}),
          ...(res.headers.get('content-range')
            ? { 'content-range': res.headers.get('content-range')! }
            : {}),
          'x-content-type-options': 'nosniff',
        },
      })
    }

    const lps = gate.user.role === 'admin'
    const qs = new URLSearchParams({ thread: t.threadId })
    // `read` is the supplier's "seen it"; Chris looking must not clear it.
    for (const k of lps ? ['since', 'before', 'limit'] : ['since', 'before', 'limit', 'read']) {
      const v = search.get(k)
      if (v) qs.set(k, v)
    }
    const res = await partnerChatFetch(`api/app-messages?${qs.toString()}`)
    const body = (await res.json()) as Record<string, unknown>
    if (!res.ok) return NextResponse.json(body, { status: res.status })
    const messages = Array.isArray(body.messages)
      ? await partnerChatMessages(t.supplierId, body.messages as Parameters<typeof partnerChatMessages>[1], lps)
      : []
    return NextResponse.json({ ...body, messages, supplierName: t.supplierName, viewer: lps ? 'lps' : 'supplier' })
  } catch {
    return NextResponse.json({ error: 'chat unreachable' }, { status: 502 })
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { gate, t } = await target(req, (await params).id)
    if (!gate.ok) return gate.res
    if (!t) return NextResponse.json({ error: 'chat unavailable' }, { status: 404 })
    if (gate.user.role === 'admin') return await lpsPost(req, t.threadId, gate.user.username)
    const search = new URL(req.url).searchParams
    if (search.get('upload') === '1') {
      const label = req.headers.get('x-file-name')?.trim()
      if (!label || !req.body) return NextResponse.json({ error: 'file required' }, { status: 400 })
      const qs = new URLSearchParams({ thread: t.threadId })
      const res = await partnerChatFetch(`api/app-upload?${qs.toString()}`, {
        method: 'POST',
        headers: {
          'content-type': req.headers.get('content-type') ?? 'application/octet-stream',
          'x-file-name': label,
        },
        body: req.body,
        signal: req.signal,
      })
      return NextResponse.json(await res.json(), { status: res.status })
    }

    const b = (await req.json().catch(() => ({}))) as {
      text?: string
      attachments?: { name: string; label: string; mime: string; size: number; ticket: string }[]
      page?: { path?: string; title?: string }
    }
    const text = String(b.text ?? '').trim()
    const attachments = Array.isArray(b.attachments) ? b.attachments : []
    if (!text && attachments.length === 0) {
      return NextResponse.json({ error: 'text or attachments required' }, { status: 400 })
    }
    const res = await partnerChatFetch('api/app-send', {
      method: 'POST',
      body: JSON.stringify({
        threadId: t.threadId,
        text,
        attachments,
        supplierId: t.supplierId,
        supplierName: t.supplierName,
        senderName: `${t.supplierName} (portal)`,
        ...(b.page && typeof b.page === 'object' ? { page: b.page } : {}),
      }),
    })
    return NextResponse.json(await res.json(), { status: res.status })
  } catch {
    return NextResponse.json({ error: 'chat unreachable' }, { status: 502 })
  }
}

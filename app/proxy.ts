import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { resolveUser } from '@/lib/session'
import { jobLoginReturn } from '@/lib/login-return'
import { PUBLIC_LINK_PATH, QUICK_LINK_PATH } from '@/lib/public-link'

// The app-wide gate. Since 2026-08-30 the app owns its own sign-in: a session
// is the `app_sid` cookie minted by `/api/auth/login` against Supabase Auth,
// verified here by signature (`lib/session.ts`) rather than by asking anyone.
//
// Two populations get through, and they see different halves of the app:
//
//   admin    — the internal team. Everything.
//   partner  — a supplier. The portal and nothing else, and within the portal
//              only their own company's suppliers.
//
// **That last clause is not enforced here.** This file sees a path, not the
// database, and a portal id may be any branch of the partner's company — a
// relation only `suppliers.head_branch_id` can resolve. So the gate below is
// the coarse half (a partner may only be under /partner and /api/partner) and
// `canAccessSupplier()` in `lib/auth.ts` is the real one, applied by every
// `/api/partner/:id` route against the id it is about to read. Both halves are
// needed: this one keeps suppliers out of the internal app, that one keeps
// them out of each other's portals.
// `/api/version` is only the running build id, polled by every open page.
const PUBLIC_PREFIXES = ['/login', '/api/auth', '/api/version']

// Where an account still on a generated password is sent, and the only page it
// may reach. `/api/auth` is already public, which is what lets the form post
// the change and the rail sign out from there.
const CHANGE_PASSWORD = '/change-password'

// Where a partner belongs, and the only thing they may reach.
const PARTNER_PREFIXES = ['/partner', '/api/partner']

// A published artifact is meant to be readable by anyone with the link — that
// is the whole point of its public flag — so this one path shape is exempt from
// the gate. Only `/public/`: the sibling `/a/<agent>/private/...` stays behind
// it, and the harness serves an artifact here only while it is flagged public.
const PUBLIC_AVAILABILITY = /^\/(?:api\/)?public\/(?:availability|orders)\/[0-9a-f-]{36}$/i
// A public order link acts as the supplier's order page (2026-12-08), so its
// plant-status and Rosie-update writes are exempt too: the token scopes them.
const PUBLIC_ORDER_WRITES = /^\/api\/public\/orders\/[0-9a-f-]{36}\/(?:items\/\d+|status-notification)$/i

// A short public link `/<10-character code>` (migration 0158) is rewritten,
// for everyone and before the gate, to the page that resolves it. A rewrite,
// not an exemption: a real route of that shape would be shadowed — visibly
// broken — instead of quietly opened to signed-out visitors.
const SHORT_LINK_PAGE = '/public/link'

const PUBLIC_ARTIFACT = /^\/a\/[a-z0-9][a-z0-9-]*\/public\/artifacts\/[a-z0-9][a-z0-9-]*$/

// The partner onboarding page (a static handbook file, rewritten in
// next.config.ts) is sent to suppliers before they have a login. Exact path
// only: it is not a prefix, and `/partner/...` stays a partner-only area.
// `/terms` and `/privacy` are the Terms of Service and Privacy Policy that the
// Twilio 10DLC A2P campaign links to; carriers and text recipients read them
// signed out.
const PUBLIC_PAGES = new Set(['/partner-onboarding', '/terms', '/privacy'])

// The handbook (`public/docs`) is admin-only: the matcher below pulls `/docs`
// into the gate despite its file extensions. Its `onboarding/` videos are the
// exception, because the public page above plays them to signed-out suppliers.
const PUBLIC_DOCS = '/docs/onboarding/'

const under = (pathname: string, prefixes: string[]) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (PUBLIC_LINK_PATH.test(pathname)) {
    const url = req.nextUrl.clone()
    url.pathname = `${SHORT_LINK_PAGE}${pathname}`
    return NextResponse.rewrite(url)
  }
  // `/<code>/quick` is the same resolver, asked for Quick AR, which it renders
  // in place so the address bar keeps the short link.
  if (QUICK_LINK_PATH.test(pathname)) {
    const url = req.nextUrl.clone()
    url.pathname = `${SHORT_LINK_PAGE}${pathname.slice(0, -'/quick'.length)}`
    url.searchParams.set('quick', '1')
    return NextResponse.rewrite(url)
  }

  if (under(pathname, PUBLIC_PREFIXES) || PUBLIC_PAGES.has(pathname) || pathname.startsWith(PUBLIC_DOCS) || PUBLIC_ARTIFACT.test(pathname) || PUBLIC_AVAILABILITY.test(pathname) || PUBLIC_ORDER_WRITES.test(pathname)) {
    return NextResponse.next()
  }

  const user = await resolveUser(req.headers.get('cookie') ?? '')

  if (!user) {
    // Don't redirect API calls into HTML — a fetch() following the redirect would
    // get the login page back instead of an error it can act on.
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    url.search = ''
    // So a shared deep link survives the sign-in it triggers.
    url.searchParams.set('next', jobLoginReturn(pathname, req.nextUrl.searchParams))
    return NextResponse.redirect(url)
  }

  // A portal login is handed over on a password we generated and read down a
  // phone, so it is not a secret yet: until they replace it the session reaches
  // nothing but the change-password page. The flag rides in the cookie
  // (`lib/session.ts`), and `/api/auth/password` re-mints it on success — this
  // file cannot ask the database, so the cookie is the whole state.
  if (user.mustChangePassword && pathname !== CHANGE_PASSWORD) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'password change required' }, { status: 403 })
    }
    const url = req.nextUrl.clone()
    url.pathname = CHANGE_PASSWORD
    url.search = ''
    return NextResponse.redirect(url)
  }

  // `/change-password` is exempt: it is not under `/partner`, and bouncing a
  // partner off it would ping-pong against the check above forever.
  if (
    user.role === 'partner' &&
    pathname !== CHANGE_PASSWORD &&
    !under(pathname, PARTNER_PREFIXES)
  ) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    const url = req.nextUrl.clone()
    url.pathname = `/partner/${user.supplierId}`
    url.search = ''
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  // Everything except Next internals and static asset files. The trailing
  // extension rule is load-bearing for PWA install: `/manifest.json`, `/sw.js`
  // and the icons must answer 200 to a signed-out browser, because Chrome's
  // installability check follows no redirect and reports no error — it simply
  // never fires `beforeinstallprompt`. `/docs` is the one static tree that is
  // gated anyway (see PUBLIC_DOCS).
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.[^/]+$).*)', '/docs/:path*'],
}

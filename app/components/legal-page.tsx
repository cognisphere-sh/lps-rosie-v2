import Link from 'next/link'
import { Leaf } from 'lucide-react'

/**
 * The frame `/terms` and `/privacy` share. Both are public (proxy.ts
 * `PUBLIC_PAGES`) because carriers reviewing the 10DLC A2P campaign — and
 * anyone who received a text — must be able to read them signed out. The
 * business identity below must match the brand registered with Twilio.
 */
export const LEGAL_ENTITY = 'Local Plant Supply LLC'
export const LEGAL_EMAIL = 'info@localplantsupply.com'
export const LEGAL_PHONE = '512-415-3811'
export const LEGAL_ADDRESS = '443 Bastrop Highway, Unit 2, Austin, TX 78741'
export const LEGAL_EFFECTIVE = 'December 3, 2026'

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border pt-[env(safe-area-inset-top)]">
        <nav className="mx-auto flex max-w-[760px] items-center justify-between gap-4 px-5 py-4">
          <span className="flex items-center gap-2 font-serif text-[18px] font-bold">
            <Leaf className="size-5 text-primary" aria-hidden="true" />
            Local Plant Supply
          </span>
          <span className="flex gap-4 text-[14px]">
            <Link href="/terms" className="underline-offset-4 hover:underline">Terms</Link>
            <Link href="/privacy" className="underline-offset-4 hover:underline">Privacy</Link>
          </span>
        </nav>
      </header>
      <main className="mx-auto max-w-[760px] px-5 pb-16 pt-10 text-[16px] leading-[1.65] [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-bold [&_h2]:leading-[1.3] [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-[16px] [&_h3]:font-semibold [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
        <h1 className="m-0 font-serif text-[40px] font-bold leading-[1.1] tracking-[-0.01em]">{title}</h1>
        <p className="mt-3 text-[14px] text-muted-foreground">Effective {LEGAL_EFFECTIVE}</p>
        {children}
        <footer className="mt-12 border-t border-border pt-6 text-[14px] text-muted-foreground">
          {LEGAL_ENTITY} · {LEGAL_ADDRESS} · <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a> · <a href={`tel:+1${LEGAL_PHONE.replace(/-/g, '')}`}>{LEGAL_PHONE}</a>
        </footer>
      </main>
    </div>
  )
}

/** Contact block both pages end with. */
export function LegalContact() {
  return (
    <address className="not-italic">
      {LEGAL_ENTITY}<br />
      {LEGAL_ADDRESS}<br />
      Email: <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a><br />
      Phone: <a href={`tel:+1${LEGAL_PHONE.replace(/-/g, '')}`}>{LEGAL_PHONE}</a>
    </address>
  )
}

'use client'

import { useState } from 'react'

import { normalizeUsPhone } from '@/lib/sms-consent'

/**
 * The one password-change form. It is drawn twice: on `/change-password`,
 * where an account still on a generated password is held until it completes,
 * and on the portal's Settings page, where it is an ordinary thing to do.
 *
 * Both post the same `/api/auth/password`, which verifies the current password
 * and re-mints the session cookie. It is deliberately unstyled beyond the
 * portal's own tokens and takes no layout of its own — the two callers frame
 * it differently.
 *
 * `requireTerms` (only `/change-password`, the end of a first sign-in) adds an
 * unchecked "I agree to the Terms of Service and Privacy Policy" box that must
 * be ticked before the form can submit, and the optional text-message opt-ins
 * of the Twilio 10DLC campaign: a mobile number and two separate unchecked
 * boxes, transactional and marketing (migration 0160 records them). The links
 * open in a new tab so the typed passwords survive reading them.
 */

/** Matches `MIN_PASSWORD_LENGTH` in `lib/auth.ts`; the server is the real check. */
export const MIN_PASSWORD_LENGTH = 6

const label = 'text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground'
const link = 'text-primary underline underline-offset-2'

/** Twilio's reviewers look for both links inside each consent statement. */
function SmsLinks() {
  return (
    <>
      {' '}See our{' '}
      <a href="/terms#sms" target="_blank" rel="noopener" className={link}>Terms &amp; Conditions</a>
      {' '}and{' '}
      <a href="/privacy#sms" target="_blank" rel="noopener" className={link}>Privacy Policy</a>.
    </>
  )
}

const field =
  'h-11 min-[900px]:h-9 w-full rounded-md border border-input bg-background px-2 text-[16px] md:text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

export function ChangePasswordForm({
  submitLabel = 'Change password',
  requireTerms = false,
  onDone,
}: {
  submitLabel?: string
  /** Show the Terms/Privacy checkbox (required) and the text-message opt-ins. */
  requireTerms?: boolean
  /** Fired after the server accepted the change; gets the path it suggests. */
  onDone?: (next: string) => void
}) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [phone, setPhone] = useState('')
  const [sms, setSms] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  // Checked here only to say so before a round trip; the server checks it too,
  // and a mismatch is the one thing it cannot see.
  const mismatch = confirm.length > 0 && next !== confirm
  const ready = current.length > 0 && next.length >= MIN_PASSWORD_LENGTH && next === confirm
    && (!requireTerms || agreed)
  // A typed number must be a US one, and either opt-in needs it.
  const phoneOk = normalizeUsPhone(phone) !== null
  const phoneProblem = requireTerms && (phone.trim() ? !phoneOk : sms || marketing)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          currentPassword: current,
          newPassword: next,
          ...(requireTerms && { consent: { terms: agreed, phone, sms, marketing } }),
        }),
      })
      const body = (await res.json().catch(() => ({}))) as { next?: string; error?: string }
      if (!res.ok) {
        setError(body.error ?? 'Could not change your password.')
        setBusy(false)
        return
      }
      setCurrent('')
      setNext('')
      setConfirm('')
      setDone(true)
      setBusy(false)
      onDone?.(body.next ?? '/')
    } catch {
      setError('Could not reach the server.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className={label}>Current password</span>
        <input
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password"
          className={field}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className={label}>New password</span>
        <input
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
          className={field}
        />
        <span className="text-[12px] text-muted-foreground">
          At least {MIN_PASSWORD_LENGTH} characters. Pick something only you know.
        </span>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className={label}>Confirm new password</span>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          aria-invalid={mismatch}
          className={field}
        />
        {mismatch && (
          <span className="text-[12px] text-destructive">The two do not match.</span>
        )}
      </label>

      {requireTerms && (
        <label className="flex items-start gap-2.5 text-[13px] leading-[1.45]">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            required
            className="mt-0.5 size-4 shrink-0 accent-primary"
          />
          <span>
            I agree to the{' '}
            <a href="/terms" target="_blank" rel="noopener" className="text-primary underline underline-offset-2">Terms of Service</a>
            {' '}and{' '}
            <a href="/privacy" target="_blank" rel="noopener" className="text-primary underline underline-offset-2">Privacy Policy</a>.
          </span>
        </label>
      )}

      {requireTerms && (
        <fieldset className="flex flex-col gap-3 border-t border-border pt-4">
          <legend className={`${label} float-left mb-1 w-full`}>Text messages (optional)</legend>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="sms-phone" className={label}>Mobile number</label>
            <input
              id="sms-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel-national"
              inputMode="tel"
              placeholder="512-555-0123"
              aria-invalid={phoneProblem}
              aria-describedby={phoneProblem ? 'sms-phone-problem' : undefined}
              className={field}
            />
            {phoneProblem && (
              <span id="sms-phone-problem" className="text-[12px] text-destructive">
                {phone.trim() ? 'Enter a 10-digit US mobile number.' : 'Enter the mobile number to text.'}
              </span>
            )}
          </div>
          <label className="flex items-start gap-2.5 text-[13px] leading-[1.45]">
            <input
              type="checkbox"
              checked={sms}
              onChange={(e) => setSms(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              Text me job, order and account updates (including sign-in codes) from Local Plant Supply LLC at
              this number. Msg frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out, HELP
              for help.<SmsLinks />
            </span>
          </label>
          <label className="flex items-start gap-2.5 text-[13px] leading-[1.45]">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              Also text me occasional offers and new inventory (marketing) from Local Plant Supply LLC.
              Msg frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help.<SmsLinks />
            </span>
          </label>
          <p className="m-0 text-[12px] text-muted-foreground">
            Consent to texts is not a condition of purchase. Terms &amp; Conditions:{' '}
            <a href="/terms#sms" target="_blank" rel="noopener" className={link}>plantsupply.app/terms</a>
            {' '}· Privacy Policy:{' '}
            <a href="/privacy#sms" target="_blank" rel="noopener" className={link}>plantsupply.app/privacy</a>
          </p>
        </fieldset>
      )}

      {error && (
        <p role="alert" className="lps-pop rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-2 text-[12px] text-destructive">
          {error}
        </p>
      )}

      {done && !error && (
        <p role="status" className="lps-pop rounded-md border border-primary/40 bg-accent/40 px-2.5 py-2 text-[12px] text-foreground">
          Password changed.
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={busy || !ready || phoneProblem}
          className="inline-flex min-h-11 min-[900px]:min-h-9 items-center rounded-md bg-primary px-3 text-[13px] font-semibold text-primary-foreground transition-[opacity,transform,scale] duration-100 ease-lps hover:opacity-90 active:scale-[.97] disabled:opacity-50"
        >
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}

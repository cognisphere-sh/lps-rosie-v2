// Consent captured on `/change-password` (migration 0160): acceptance of the
// Terms of Service and Privacy Policy (required there), and two optional,
// separate opt-ins to text messages from the Twilio 10DLC A2P campaign —
// transactional (jobs, orders, account codes) and marketing. Both need a US
// mobile number. Shared by the form and `/api/auth/password`; the server is the
// real check, and the database CHECKs the same shapes.

/** The consent the form sends, as the route records it. */
export type AccountConsent = {
  phone: string | null
  sms: boolean
  marketing: boolean
}

/** A US number as E.164 (`+1XXXXXXXXXX`), or null if it is not one. */
export function normalizeUsPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '')
  const ten = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(ten) ? `+1${ten}` : null
}

/**
 * Validate a request body's `consent`. An account held on `/change-password`
 * must send it with `terms: true`; elsewhere it is optional (the portal
 * Settings form sends none, and nothing is recorded).
 */
export function parseAccountConsent(
  raw: unknown,
  mustChangePassword: boolean,
): { consent: AccountConsent | null } | { error: string } {
  if (raw === undefined || raw === null) {
    return mustChangePassword ? { error: 'accept the Terms of Service and Privacy Policy to continue' } : { consent: null }
  }
  const c = raw as { terms?: unknown; phone?: unknown; sms?: unknown; marketing?: unknown }
  if (c.terms !== true) return { error: 'accept the Terms of Service and Privacy Policy to continue' }
  const sms = c.sms === true
  const marketing = c.marketing === true
  const typed = typeof c.phone === 'string' ? c.phone.trim() : ''
  const phone = typed ? normalizeUsPhone(typed) : null
  if (typed && !phone) return { error: 'enter a 10-digit US mobile number' }
  if ((sms || marketing) && !phone) return { error: 'enter the mobile number to text' }
  return { consent: { phone: sms || marketing ? phone : null, sms, marketing } }
}

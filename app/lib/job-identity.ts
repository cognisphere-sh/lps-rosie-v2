import { contactNames } from '@/lib/customers'

export const JOB_NAME_MAX_LENGTH = 160

export interface StructuredJobIdentity {
  name: string | null
  /** The customer company and the contacts this job is for (0157). */
  customer: { name: string; contacts: { name: string | null }[] } | null
}

export interface StoredJobIdentityComponents {
  company: string | null
  job: string | null
  contact: string | null
}

export const nonblankJobIdentity = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export interface BalancedHeaderGeometry {
  width: number
  edge: number
  flank: number
  identity: number
  identityCenter: number
}

/** Geometry mirrored by both balanced header grids; 44px controls never invade identity. */
export function balancedHeaderGeometry(width: number, edge = 0): BalancedHeaderGeometry | null {
  if (!Number.isFinite(width) || !Number.isFinite(edge) || width < 0 || edge < 0) return null
  const available = width - edge * 2
  if (available < 88) return null
  const flank = Math.max(44, available / 4)
  const identity = available - flank * 2
  if (identity < 0) return null
  return { width, edge, flank, identity, identityCenter: width / 2 }
}

/** Recognize a stored full job name only against a known customer/company name. */
export function jobNameIncludesCustomer(request: StructuredJobIdentity): boolean {
  const job = nonblankJobIdentity(request.name)
  if (!job) return false
  return [request.customer?.name, ...(request.customer?.contacts ?? []).map((c) => c.name)].some((value) => {
    const customer = nonblankJobIdentity(value)
    return customer !== null && (job === customer || job.startsWith(`${customer} | `))
  })
}

/** Keep full job names intact; legacy site-only names retain their separate identity. */
export function storedJobIdentityComponents(
  request: StructuredJobIdentity,
): StoredJobIdentityComponents {
  if (jobNameIncludesCustomer(request)) {
    return { company: null, job: nonblankJobIdentity(request.name), contact: null }
  }
  return {
    company: nonblankJobIdentity(request.customer?.name),
    job: nonblankJobIdentity(request.name),
    contact: request.customer ? contactNames({ ...request.customer, name: request.customer.name.trim() }) : null,
  }
}

/** Exact nonblank value order. Missing values take their adjacent separator with them. */
export function structuredJobIdentitySegments(request: StructuredJobIdentity): string[] {
  const { company, job, contact } = storedJobIdentityComponents(request)
  return [company, job, contact].filter((value): value is string => value !== null)
}

export const structuredJobIdentityLine = (request: StructuredJobIdentity): string =>
  structuredJobIdentitySegments(request).join(' | ')

import { ACTIVE_JOB_STATUSES } from '@/lib/job-requests'
import 'server-only'

import type { CustomerFacets, CustomerRequest, CustomerRow, JobAddress } from '@/lib/rows'
import type { CustomerContact, CustomerType, SharedCustomer } from '@/lib/customers'
import { supabase } from '@/lib/supabase'

export const CUSTOMER_PAGE_SIZE = 25

/** PostgREST caps one response at 1,000 rows; page anything unbounded. */
const CHUNK = 1000

/** Statuses that mean the request is still live — what `openCount` counts. */
const OPEN_STATUSES: readonly string[] = ACTIVE_JOB_STATUSES

interface CustomerRecord {
  id: number
  name: string
  type: CustomerType | null
  address: string | null
  city: string | null
  state: string | null
  zip: string | null
  notes: string | null
  rosie_thread_id: string | null
  created_at: string | null
  updated_at: string | null
}

const COLUMNS =
  'id, name, type, address, city, state, zip, notes, rosie_thread_id, created_at, updated_at'

const CONTACT_COLUMNS = 'id, customer_id, name, email, phone, designation, notes'

/** The editable fields of a `customer_contacts` row — also `/api/rows`' allowlist. */
export const CONTACT_FIELDS = ['name', 'designation', 'email', 'phone', 'notes'] as const

type ContactRecord = CustomerContact & { customer_id: number }

const toContact = ({ customer_id: _customerId, ...contact }: ContactRecord): CustomerContact => contact

/** Each company's active contacts, oldest first (migration 0157). */
export async function contactsByCustomer(customerIds: number[]): Promise<Map<number, CustomerContact[]>> {
  const map = new Map<number, CustomerContact[]>()
  if (!customerIds.length) return map
  const { data, error } = await supabase
    .from('customer_contacts')
    .select(CONTACT_COLUMNS)
    .in('customer_id', [...new Set(customerIds)])
    .eq('is_active', true)
    .order('id', { ascending: true })
    .limit(CHUNK)
  if (error) throw new Error(`customer_contacts: ${error.message}`)
  for (const row of (data ?? []) as ContactRecord[]) {
    const list = map.get(row.customer_id) ?? []
    list.push(toContact(row))
    map.set(row.customer_id, list)
  }
  return map
}

/** Each job's active contacts (`job_request_contacts`), oldest first. */
export async function contactsByJob(jobIds: number[]): Promise<Map<number, CustomerContact[]>> {
  const map = new Map<number, CustomerContact[]>()
  if (!jobIds.length) return map
  const { data, error } = await supabase
    .from('job_request_contacts')
    .select(`job_request_id, customer_contacts!inner(${CONTACT_COLUMNS}, is_active)`)
    .in('job_request_id', [...new Set(jobIds)])
    .eq('customer_contacts.is_active', true)
    .limit(CHUNK)
  if (error) throw new Error(`job_request_contacts: ${error.message}`)
  const rows = (data ?? []) as unknown as { job_request_id: number; customer_contacts: ContactRecord & { is_active: boolean } }[]
  for (const row of rows.sort((a, b) => a.customer_contacts.id - b.customer_contacts.id)) {
    const { is_active: _active, ...contact } = row.customer_contacts
    const list = map.get(row.job_request_id) ?? []
    list.push(toContact(contact))
    map.set(row.job_request_id, list)
  }
  return map
}

/**
 * Job id → its customer as a supplier may see it (company and the job's
 * contacts, no notes). Callers decide whether disclosure is allowed.
 */
export async function sharedCustomersOfJobs(
  jobs: { id: number; customer_id: number | null }[],
): Promise<Map<number, SharedCustomer>> {
  const map = new Map<number, SharedCustomer>()
  const ids = [...new Set(jobs.flatMap((j) => (j.customer_id == null ? [] : [j.customer_id])))]
  if (!ids.length) return map
  const [{ data, error }, contacts] = await Promise.all([
    supabase.from('customers').select('id, name').in('id', ids),
    contactsByJob(jobs.map((j) => j.id)),
  ])
  if (error) throw new Error(`customers: ${error.message}`)
  const names = new Map(((data ?? []) as { id: number; name: string }[]).map((c) => [c.id, c.name]))
  for (const job of jobs) {
    const name = job.customer_id == null ? undefined : names.get(job.customer_id)
    if (name === undefined) continue
    map.set(job.id, {
      name,
      contacts: (contacts.get(job.id) ?? []).map(({ name, email, phone, designation }) => ({ name, email, phone, designation })),
    })
  }
  return map
}

/** Customer ids with an active contact matching the search by name, email or phone. */
async function customerIdsMatchingContact(safe: string): Promise<number[]> {
  const { data, error } = await supabase
    .from('customer_contacts')
    .select('customer_id')
    .eq('is_active', true)
    .or(`name.ilike.%${safe}%,email.ilike.%${safe}%,phone.ilike.%${safe}%`)
    .limit(CHUNK)
  if (error) throw new Error(`customer_contacts: ${error.message}`)
  return [...new Set((data ?? []).map((r) => (r as { customer_id: number }).customer_id))]
}

/** Add a contact at a company. Needs at least a name, email or phone. */
export async function createCustomerContact(
  customerId: number,
  fields: Partial<Record<(typeof CONTACT_FIELDS)[number], string>>,
): Promise<CustomerContact> {
  const values: Record<string, string | null> = {}
  for (const column of CONTACT_FIELDS) {
    const raw = fields[column]
    if (raw !== undefined) values[column] = raw.trim() || null
  }
  if (!values.name && !values.email && !values.phone) {
    throw new Error('a contact needs at least a name, email or phone')
  }
  const { data, error } = await supabase
    .from('customer_contacts')
    .insert({ ...values, customer_id: customerId })
    .select(CONTACT_COLUMNS)
    .single()
  if (error) throw new Error(`customer_contacts insert: ${error.message}`)
  return toContact(data as ContactRecord)
}

export interface CustomerFilters {
  state?: string[]
  /** Only customers with at least one active request. */
  withRequestsOnly?: boolean
}

/**
 * Every active request of the given customers, with its line count and total.
 *
 * Two passes rather than one join: PostgREST aggregates are disabled on this
 * project, so the sum is done here over the item rows. Only `job_request_id`
 * and `total` are fetched for that — the rest of a line item is nothing this
 * page shows.
 */
async function requestsByCustomer(
  customerIds: number[],
): Promise<Map<number, CustomerRequest[]>> {
  const map = new Map<number, CustomerRequest[]>()
  if (!customerIds.length) return map

  const requests: {
    id: number
    customer_id: number
    status: string
    created_at: string | null
  }[] = []
  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await supabase
      .from('job_requests')
      .select('id, customer_id, status, created_at')
      .in('customer_id', customerIds)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + CHUNK - 1)
    if (error) throw new Error(`job_requests: ${error.message}`)
    const page = (data ?? []) as typeof requests
    requests.push(...page)
    if (page.length < CHUNK) break
  }
  if (!requests.length) return map

  const totals = new Map<number, { lines: number; total: number }>()
  const requestIds = requests.map((r) => r.id)
  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await supabase
      .from('job_lines')
      .select('job_request_id, total')
      .in('job_request_id', requestIds)
      .eq('is_active', true)
      .order('id', { ascending: true })
      .range(from, from + CHUNK - 1)
    if (error) throw new Error(`job_lines: ${error.message}`)
    const page = (data ?? []) as { job_request_id: number; total: number | null }[]
    for (const row of page) {
      const acc = totals.get(row.job_request_id) ?? { lines: 0, total: 0 }
      acc.lines += 1
      acc.total += row.total == null ? 0 : Number(row.total)
      totals.set(row.job_request_id, acc)
    }
    if (page.length < CHUNK) break
  }

  for (const r of requests) {
    const acc = totals.get(r.id) ?? { lines: 0, total: 0 }
    const list = map.get(r.customer_id) ?? []
    list.push({
      id: r.id,
      status: r.status,
      itemCount: acc.lines,
      lineTotal: acc.total,
      createdAt: r.created_at,
    })
    map.set(r.customer_id, list)
  }
  return map
}

/** Customer ids owning at least one active request — for the toolbar toggle. */
async function customerIdsWithRequests(): Promise<number[]> {
  const ids = new Set<number>()
  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await supabase
      .from('job_requests')
      .select('customer_id')
      .eq('is_active', true)
      .not('customer_id', 'is', null)
      .order('id', { ascending: true })
      .range(from, from + CHUNK - 1)
    if (error) throw new Error(`job_requests: ${error.message}`)
    const page = (data ?? []) as { customer_id: number }[]
    for (const r of page) ids.add(r.customer_id)
    if (page.length < CHUNK) break
  }
  return [...ids]
}

const addressOf = (r: CustomerRecord): JobAddress => ({
  address: r.address,
  city: r.city,
  state: r.state,
  zip: r.zip,
})

function toRow(r: CustomerRecord, requests: CustomerRequest[], contacts: CustomerContact[]): CustomerRow {
  return {
    id: r.id,
    name: r.name,
    type: r.type,
    address: addressOf(r),
    notes: r.notes,
    contacts,
    rosieThreadId: r.rosie_thread_id,
    requests,
    openCount: requests.filter((req) => OPEN_STATUSES.includes(req.status)).length,
    lineTotal: requests.reduce((sum, req) => sum + req.lineTotal, 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }
}

/** One customer, whole — what their own page is built from. */
export async function customer(id: number): Promise<CustomerRow | null> {
  const { data, error } = await supabase
    .from('customers')
    .select(COLUMNS)
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle()
  if (error) throw new Error(`customers: ${error.message}`)
  if (!data) return null

  const record = data as unknown as CustomerRecord
  const [requests, contacts] = await Promise.all([
    requestsByCustomer([record.id]),
    contactsByCustomer([record.id]),
  ])
  return toRow(record, requests.get(record.id) ?? [], contacts.get(record.id) ?? [])
}

/**
 * One page of customers, each carrying its own job-request rollup.
 *
 * Ordered by name because that is how a person looks a customer up — unlike
 * the request list, which is ordered by what needs attention. A search matches
 * the company name, or any contact's name, email or phone.
 */
export async function listCustomers(
  search: string,
  filters: CustomerFilters,
  page: number,
): Promise<{ customers: CustomerRow[]; total: number; pageCount: number }> {
  const q = search.trim()

  let query = supabase.from('customers').select(COLUMNS, { count: 'exact' }).eq('is_active', true)

  if (q) {
    // `,` and `)` would break out of the or() grammar; PostgREST has no
    // parameter binding for it, so the two characters are simply removed.
    const safe = q.replace(/[,()]/g, ' ')
    const viaContact = await customerIdsMatchingContact(safe)
    query = query.or(
      viaContact.length ? `name.ilike.%${safe}%,id.in.(${viaContact.join(',')})` : `name.ilike.%${safe}%`,
    )
  }
  if (filters.state?.length) query = query.in('state', filters.state)
  if (filters.withRequestsOnly) {
    const ids = await customerIdsWithRequests()
    if (!ids.length) return { customers: [], total: 0, pageCount: 1 }
    query = query.in('id', ids)
  }

  const from = (page - 1) * CUSTOMER_PAGE_SIZE
  const { data, error, count } = await query
    .order('name', { ascending: true })
    .order('id', { ascending: true })
    .range(from, from + CUSTOMER_PAGE_SIZE - 1)
  if (error) throw new Error(`customers: ${error.message}`)

  const records = (data ?? []) as CustomerRecord[]
  const [requestMap, contactMap] = await Promise.all([
    requestsByCustomer(records.map((r) => r.id)),
    contactsByCustomer(records.map((r) => r.id)),
  ])

  const customers = records.map((r) => toRow(r, requestMap.get(r.id) ?? [], contactMap.get(r.id) ?? []))

  const total = count ?? customers.length
  return { customers, total, pageCount: Math.max(1, Math.ceil(total / CUSTOMER_PAGE_SIZE)) }
}

/** The option list the State chip offers, over every active customer. */
export async function customerFacets(): Promise<CustomerFacets> {
  const { data, error } = await supabase
    .from('customers')
    .select('state')
    .eq('is_active', true)
    .not('state', 'is', null)
    .limit(CHUNK)
  if (error) throw new Error(`customers: ${error.message}`)
  return {
    state: [...new Set((data ?? []).map((r) => (r as { state: string }).state).filter(Boolean))].sort(),
  }
}

/** Totals for the header line, over the whole active set rather than a page. */
export async function customerSummary(): Promise<{ customers: number; withRequests: number }> {
  const [{ count }, withRequests] = await Promise.all([
    supabase.from('customers').select('id', { count: 'exact', head: true }).eq('is_active', true),
    customerIdsWithRequests(),
  ])
  return { customers: count ?? 0, withRequests: withRequests.length }
}

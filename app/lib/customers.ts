/**
 * Customer helpers that both halves of the app share — no database access, so
 * a server route and a client page can each import them.
 */

/** `customers.type` CHECK vocabulary. An unset classification is stored as NULL. */
export const CUSTOMER_TYPES = ['Homeowner/Retail', 'Landscape Professional'] as const
export type CustomerType = (typeof CUSTOMER_TYPES)[number]

/**
 * The customer's canonical Rosie thread, when it has been minted and stored.
 *
 * Client code must not derive a slug for a missing thread. Guessing can open a
 * second conversation that is not the customer's recorded contact history.
 */
export const customerThreadId = (customer: { rosieThreadId: string | null }): string | null => {
  const threadId = customer.rosieThreadId?.trim()
  return threadId || null
}

/**
 * One person (or main line) at a customer company — a `customer_contacts` row
 * (migration 0157). At least one of name, email or phone is set.
 */
export interface CustomerContact {
  id: number
  name: string | null
  email: string | null
  phone: string | null
  /** Role or title at the company, as given. */
  designation: string | null
  /** Durable facts about this person. Internal: never shown to a supplier. */
  notes: string | null
}

/** A contact as a supplier may see it: no internal notes, no id. */
export type SharedContact = Pick<CustomerContact, 'name' | 'email' | 'phone' | 'designation'>

/** A job's customer as a supplier may see it: the company and the job's contacts. */
export interface SharedCustomer {
  /** The company name, or the person's own name when there is no company. */
  name: string
  contacts: SharedContact[]
}

/** The contact's name, unless it only repeats the company name (a homeowner). */
export const distinctContactName = (company: string, contact: Pick<CustomerContact, 'name'>): string | null => {
  const name = contact.name?.trim()
  return name && name.toLowerCase() !== company.trim().toLowerCase() ? name : null
}

/** What to call a contact in one line: name, else designation, else a route. */
export const contactLabel = (contact: Pick<CustomerContact, 'name' | 'designation' | 'email' | 'phone'>): string =>
  contact.name?.trim() || contact.designation?.trim() || contact.email?.trim() || contact.phone?.trim() || 'Contact'

/**
 * The contacts' names, comma-separated, leaving out any that only repeat the
 * company name (a homeowner's company is named after them). NULL when none.
 */
export function contactNames(customer: { name: string; contacts: Pick<CustomerContact, 'name'>[] } | null): string | null {
  if (!customer) return null
  const names = customer.contacts.flatMap((c) => distinctContactName(customer.name, c) ?? [])
  return names.length ? names.join(', ') : null
}

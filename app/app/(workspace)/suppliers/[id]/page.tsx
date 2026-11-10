'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AgentChatButton } from '@/components/workspace/agent-chat-button'
import { ARJobSchedules } from '@/components/workspace/ar-job-schedules'
import { ARLineTable, ARStatusPill } from '@/components/workspace/availability'
import {
  ChevronDown, ChevronLeft, ChevronRight, FileIcon, GlobeIcon, MailIcon,
  MapPinIcon, PencilIcon, PhoneIcon, SuppliersIcon, TrashIcon, UploadIcon,
} from '@/components/workspace/icons'
import { OrderCard } from '@/components/workspace/orders'
import { PartnerAccessPanel } from '@/components/workspace/partner-access'
import { PlantHeaderRow, PlantRowLine, plantsWidth } from '@/components/workspace/plant-table'
import { PLANT_SEARCH_LABELS, SearchOverlay } from '@/components/workspace/search-loader'
import { Shell, useIsMobile, useToast } from '@/components/workspace/shell'
import { FilterControl, LpsTag, badgeFor } from '@/components/workspace/table-parts'
import { Badge } from '@/components/ui/badge'
import { supplierAgentThreads } from '@/lib/agents'
import type { ARDetail, ARSummary } from '@/lib/availability'
import {
  AVAILABILITY_SOURCE_TYPES, PLANT_COLS, SUPPLIER_CATEGORIES,
  plantEditPatch, websiteHref, type ColumnDef,
} from '@/lib/columns'
import { requestRef } from '@/lib/job-requests'
import type { Order } from '@/lib/orders'
import { PLANT_FILTERS, filterQuery } from '@/lib/server-filters'
import { PLANT_SORTS, clientOnlySort, sortQuery } from '@/lib/server-sort'
import { formatDate, formatWeekdayMonthDay, money, num } from '@/lib/format'
import type {
  CellValue, Contact, PlantRow, SupplierProfile, SupplierRow, SupplierScopeLocation, SupplierSource,
} from '@/lib/rows'
import { applyFilters, compareOptions, useTableConfig } from '@/lib/table-config'
import { useDebouncedSearch } from '@/lib/use-debounced'
import { cn } from '@/lib/utils'
import { navigate, subjectSeed, switchTab } from '@/lib/view-transitions'
import { EmptyState } from '@/components/workspace/empty-state'
import { confirmDialog } from '@/components/workspace/confirm-dialog'

type Tab =
  | 'notes' | 'contacts' | 'inventory' | 'files' | 'farms'
  | 'requests' | 'orders' | 'access'
const DIMENSION_FILTERS = [
  { key: 'h', label: 'Height (ft)' },
  { key: 'w', label: 'Width (in)' },
  { key: 'cal', label: 'Caliper (in)' },
] as const

/** Width of the farm card beside the Inventory tab's rows, as on Plant search. */
const FARM_PANEL_W = 260

/** One 44px mobile contact target — shared by agent and external routes. */
const MOBILE_QUICK_ACTION_CLASS =
  'inline-flex size-11 flex-none items-center justify-center rounded-lg border border-border text-primary hover:bg-muted'

// `column` marks the field as editable in place and names the `suppliers`
// column it writes to. Derived values (item_count, updated) and `website`
// aren't editable — matching the design's own column definitions.
// No phone or email here: every way of reaching this supplier — the main line
// included — lives in `contacts` and is managed on the Contacts tab, since a
// supplier can have several.
// `options` swaps the text input for a dropdown; blank clears the column.
type ProfileFieldDefinition = {
  key: string
  label: string
  column?: string
  options?: string[]
}

const ADDRESS_FIELDS: ProfileFieldDefinition[] = [
  { key: 'address', label: 'Street address', column: 'address' },
  { key: 'city', label: 'City', column: 'city' },
  { key: 'state', label: 'State', column: 'state' },
  { key: 'zip', label: 'ZIP', column: 'zip' },
]

const FIELDS: ProfileFieldDefinition[] = [
  { key: 'category', label: 'Type', column: 'category', options: SUPPLIER_CATEGORIES },
  { key: 'website', label: 'Website' },
  {
    key: 'availability_source_type', label: 'Availability source',
    column: 'availability_source_type', options: AVAILABILITY_SOURCE_TYPES,
  },
  { key: 'availability_update_days', label: 'Update every (days)', column: 'availability_update_days' },
  { key: 'hosted_availability_url', label: 'Hosted availability', column: 'hosted_availability_url' },
  // The partner flag (migrations 0062/0074): an LPS Partner answers availability
  // requests at /partner/<id>; everyone else is reached through daisy's channels.
  // **Read-only since 2026-08-30** — no `column`, so no editor. It is derived:
  // true exactly while the company has at least one portal login, maintained by
  // the `app_users_sync_lps_partner` trigger (migration 0084). Move it from the
  // Portal access tab, by creating or deleting a login; a dropdown here could
  // only put the flag out of step with who can actually sign in.
  { key: 'is_lps_partner', label: 'LPS Partner' },
  { key: 'item_count', label: 'Active items' },
  { key: 'last_ingestion_date', label: 'Last inventory ingestion' },
  { key: 'updated', label: 'Profile last updated' },
]

const EDITABLE_FIELDS = [...ADDRESS_FIELDS, ...FIELDS].filter((field) => field.column)

/** Profile fields are inert until the whole card enters deliberate edit mode. */
function ProfileField({
  label,
  display,
  value,
  editing,
  href,
  options,
  onChange,
}: {
  label: string
  display: string
  value: string
  editing: boolean
  href?: string
  /** Present = edit through a dropdown of these values; blank clears. */
  options?: string[]
  onChange?: (next: string) => void
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">{label}</span>
      {editing && onChange && options ? (
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 cursor-pointer rounded-md border border-input bg-background px-2 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <option value="">—</option>
          {options.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      ) : editing && onChange ? (
        <Input
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 text-[13px]"
        />
      ) : href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          title={display}
          className="truncate text-[13px] text-primary hover:underline"
        >
          {display}
        </a>
      ) : (
        <span title={display} className="truncate text-[13px]">
          {display}
        </span>
      )}
    </div>
  )
}

/** How one field of a supplier row reads on screen. */
function fieldDisplay(row: SupplierRow, key: string, itemCount?: number | null): string {
  const value = key === 'item_count' && itemCount !== undefined ? itemCount : row.values[key]
  if (key === 'updated' || key === 'created_at' || key === 'last_ingestion_date') {
    return formatDate(value as string | null)
  }
  if (key === 'is_lps_partner') return value ? 'Yes' : 'No'
  if (key === 'item_count') return value == null ? '—' : num(value)
  return Array.isArray(value) ? value.join(', ') : value == null || value === '' ? '—' : String(value)
}

/**
 * The address and detail grids for one location — the profile header and every
 * card on the Farms tab use the same fields over a different row, so a farm's
 * address is as visible and editable as the head office's.
 */
function ProfileFieldGrid({
  row,
  editing,
  draft,
  itemCount,
  onChange,
}: {
  row: SupplierRow
  editing: boolean
  draft: Record<string, string>
  /** Overrides `item_count` where the figure spans a company rather than a row. */
  itemCount?: number | null
  onChange: (column: string, next: string) => void
}) {
  const renderFields = (fields: ProfileFieldDefinition[]) => fields.map((f) => (
    <ProfileField
      key={f.key}
      label={f.label}
      display={fieldDisplay(row, f.key, f.key === 'item_count' ? itemCount : undefined)}
      value={f.column ? draft[f.column] ?? '' : ''}
      editing={editing && !!f.column}
      href={
        row.values[f.key] && (f.key === 'website' || f.key === 'hosted_availability_url')
          ? websiteHref(String(row.values[f.key]))
          : undefined
      }
      options={f.options}
      onChange={f.column ? (next) => onChange(f.column!, next) : undefined}
    />
  ))

  return (
    <div className="flex min-w-[250px] max-w-[760px] flex-1 flex-col gap-4">
      <section className="flex flex-col gap-2" aria-labelledby={`supplier-${row.id}-address`}>
        <h3 id={`supplier-${row.id}-address`} className="m-0 font-serif text-[18px] font-bold text-foreground">
          Address
        </h3>
        <div
          className="grid gap-x-5 gap-y-2.5"
          style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}
        >
          {renderFields(ADDRESS_FIELDS)}
        </div>
      </section>
      <section className="flex flex-col gap-2" aria-labelledby={`supplier-${row.id}-details`}>
        <h3 id={`supplier-${row.id}-details`} className="m-0 font-serif text-[18px] font-bold text-foreground">
          Details
        </h3>
        <div
          className="grid gap-x-5 gap-y-2.5"
          style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(178px,1fr))' }}
        >
          {renderFields(FIELDS)}
        </div>
      </section>
    </div>
  )
}

// The editable fields of a `contacts` row, in card order. `name` is optional:
// plenty of real contacts are a shared inbox (`sales@…`) or an address whose
// owner we can't name, and a guessed name is worse than none. A contact just
// needs one of name / email / phone.
const CONTACT_FIELDS: { column: string; label: string; type?: string; optional?: boolean }[] = [
  { column: 'name', label: 'Name', optional: true },
  { column: 'title_department', label: 'Title / department', optional: true },
  { column: 'email', label: 'Email', type: 'email' },
  { column: 'phone', label: 'Phone', type: 'tel' },
  { column: 'notes', label: 'Notes', optional: true },
]

const contactDraftOf = (c: Contact): Record<string, string> =>
  Object.fromEntries(
    CONTACT_FIELDS.map((f) => [f.column, (c[f.column as keyof Contact] as string | null) ?? '']),
  )

/**
 * Which farm an entry belongs to.
 *
 * The profile is one page per company, so a contact, a file or a note only
 * means something alongside the location it sits at. Shown wherever the page's
 * scope is more than one farm; on a single-site supplier it would be noise.
 */
function LocationTag({ name, head }: { name: string; head: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex flex-none items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold',
        head ? 'bg-secondary text-primary' : 'bg-muted text-muted-foreground',
      )}
    >
      <MapPinIcon size={10} />
      {name}
      {head && ' · head office'}
    </span>
  )
}

/** The add/edit form shared by a new contact and an existing card. */
function ContactForm({
  draft,
  busy,
  saveLabel,
  onChange,
  onSave,
  onCancel,
}: {
  draft: Record<string, string>
  busy: boolean
  saveLabel: string
  onChange: (column: string, value: string) => void
  onSave: () => void
  onCancel: () => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))' }}>
        {CONTACT_FIELDS.map((f) => (
          <label key={f.column} className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">
              {f.label}
              {f.optional && <span className="font-normal normal-case tracking-normal"> · optional</span>}
            </span>
            <Input
              type={f.type}
              value={draft[f.column] ?? ''}
              onChange={(e) => onChange(f.column, e.target.value)}
              className="h-8 text-[13px]"
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={busy} onClick={onSave}>
          {busy ? 'Saving…' : saveLabel}
        </Button>
        <Button variant="outline" size="sm" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <span className="text-[11px] text-muted-foreground">
          A name is optional — email or phone alone is enough.
        </span>
      </div>
    </div>
  )
}

function ContactCard({
  contact,
  location,
  editing,
  draft,
  busy,
  onChange,
  onEdit,
  onSave,
  onCancel,
  onMakePrimary,
  onRemove,
}: {
  contact: Contact
  /** The farm this link is at, where the page covers more than one. */
  location?: { name: string; head: boolean }
  editing: boolean
  draft: Record<string, string>
  busy: boolean
  onChange: (column: string, value: string) => void
  onEdit: () => void
  onSave: () => void
  onCancel: () => void
  onMakePrimary: () => void
  onRemove: () => void
}) {
  const who = contact.name || contact.email || contact.phone || 'Unnamed contact'

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-xl border bg-card p-[13px_14px]',
        contact.is_primary ? 'border-primary' : 'border-border',
      )}
    >
      {editing ? (
        <ContactForm
          draft={draft}
          busy={busy}
          saveLabel="Save contact"
          onChange={onChange}
          onSave={onSave}
          onCancel={onCancel}
        />
      ) : (
        <>
          {location && (
            <div className="flex">
              <LocationTag name={location.name} head={location.head} />
            </div>
          )}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[14px] font-bold">{who}</span>
                {contact.is_primary && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">
                    Primary
                  </span>
                )}
              </div>
              {contact.title_department && (
                <div className="text-[12px] text-muted-foreground">{contact.title_department}</div>
              )}
            </div>
            <div className="flex flex-none items-center gap-1">
              <button
                type="button"
                onClick={onEdit}
                aria-label={`Edit ${who}`}
                title="Edit contact"
                className="relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-[''] inline-flex size-[26px] cursor-pointer items-center justify-center rounded-[7px] border-none bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <PencilIcon size={13} />
              </button>
              <button
                type="button"
                onClick={onRemove}
                aria-label={`Remove ${who}`}
                title="Remove contact"
                className="relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-[''] inline-flex size-[26px] cursor-pointer items-center justify-center rounded-[7px] border-none bg-transparent text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <TrashIcon size={13} />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="flex items-center gap-1.5 truncate text-[13px] text-primary hover:underline"
              >
                <MailIcon size={12} className="flex-none" />
                <span className="truncate">{contact.email}</span>
              </a>
            )}
            {contact.phone && (
              <a
                href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                className="flex items-center gap-1.5 truncate text-[13px] text-primary hover:underline"
              >
                <PhoneIcon size={12} className="flex-none" />
                <span className="truncate">{contact.phone}</span>
              </a>
            )}
            {!contact.email && !contact.phone && (
              <span className="text-[12px] italic text-lps-dim">No email or phone on file</span>
            )}
          </div>

          {contact.notes && (
            <p className="m-0 whitespace-pre-wrap text-[12px] leading-relaxed text-muted-foreground">
              {contact.notes}
            </p>
          )}

          {contact.also_at.length > 0 && (
            <p className="m-0 text-[12px] leading-relaxed text-muted-foreground">
              Also covers{' '}
              {contact.also_at.map((l, i) => (
                <span key={l.supplier_id}>
                  {i > 0 && ', '}
                  <a href={`/suppliers/${l.supplier_id}?tab=contacts`} className="text-primary hover:underline">
                    {l.supplier_name}
                  </a>
                </span>
              ))}
              . Edits here change them there too.
            </p>
          )}

          {!contact.is_primary && (
            <button
              type="button"
              onClick={onMakePrimary}
              disabled={busy}
              className="cursor-pointer self-start border-none bg-transparent p-0 text-[12px] font-semibold text-primary underline disabled:opacity-50"
            >
              Make primary
            </button>
          )}
        </>
      )}
    </div>
  )
}

const DISCARD_SUPPLIER_CHANGES = {
  title: 'Discard your unsaved supplier changes?',
  action: 'Discard changes',
  destructive: true,
}

export default function SupplierProfilePage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = Number.parseInt(params.id, 10)
  const isMobile = useIsMobile()
  const toast = useToast()
  const plantCfg = useTableConfig('plants')

  const [profile, setProfile] = useState<SupplierProfile | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [tab, setTab] = useState<Tab>('inventory')
  const [profileDetailsOpen, setProfileDetailsOpen] = useState(false)

  // Which location's `FIELDS` are in edit mode — the profile header edits the
  // page's own location, the Farms tab edits any of the company's. One state
  // for both, because they are the same grid over the same columns.
  const [editingId, setEditingId] = useState<number | null>(null)
  const [fieldDraft, setFieldDraft] = useState<Record<string, string>>({})
  const [savingFields, setSavingFields] = useState(false)

  const [query, setQuery] = useState('')
  // Column filters and the header sort are both applied as SQL over the result,
  // so the whole state travels with the request instead of narrowing or
  // reordering the page in place. A supplier can carry thousands of rows, so
  // "cheapest first" has to mean cheapest of theirs, not of these hundred.
  const serverQuery = useMemo(
    () =>
      [filterQuery('plant', PLANT_FILTERS, plantCfg.filters), sortQuery(PLANT_SORTS, plantCfg.sort)]
        .filter(Boolean)
        .join('&'),
    [plantCfg.filters, plantCfg.sort],
  )
  const {
    query: debouncedQuery, filters: debouncedServerQuery, settled,
  } = useDebouncedSearch(query, serverQuery)
  const [plants, setPlants] = useState<PlantRow[]>([])
  const [facets, setFacets] = useState<Record<string, string[]>>({})
  const [loadingPlants, setLoadingPlants] = useState(true)
  // The loader covers the debounce window too, so it appears on the first
  // keystroke rather than 300ms later when the fetch actually fires.
  const searchingPlants = loadingPlants || !settled
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [hiddenPlants, setHiddenPlants] = useState<string[]>([])
  const [deleted, setDeleted] = useState<string[]>([])

  // Bumped when a file is retired, so the Inventory tab refetches instead of
  // going on showing rows that deactivation just took with it.
  const [plantsVersion, setPlantsVersion] = useState(0)

  const [editingContact, setEditingContact] = useState<number | null>(null)
  /** The farm a new contact is being added at; null = the add form is closed. */
  const [addingContactAt, setAddingContactAt] = useState<number | null>(null)
  const [contactDraft, setContactDraft] = useState<Record<string, string>>({})
  const [savingContact, setSavingContact] = useState(false)

  // The supplier-side engagement (migration 0062): availability requests,
  // spanning every location of the company.
  const [ars, setArs] = useState<ARSummary[]>([])
  /** The availability request open in the Requests tab; null = the list. */
  const [openArId, setOpenArId] = useState<number | null>(null)
  const [openAr, setOpenAr] = useState<ARDetail | null>(null)
  /** Orders placed with the company's locations (0146: one per job and supplier). */
  const [orders, setOrders] = useState<Order[]>([])

  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({})
  const [savingNote, setSavingNote] = useState<number | null>(null)

  const locations = useMemo(() => profile?.locations ?? [], [profile])
  // Every location of the company on a company page, this farm alone on a farm
  // page. `subject` is the one the header profile describes.
  const subject = useMemo(
    () => locations.find((l) => l.row.id === profile?.subjectId) ?? locations[0] ?? null,
    [locations, profile?.subjectId],
  )
  const multi = locations.length > 1
  const scopeKey = locations.map((l) => l.row.id).join(',')
  const nameOf = useCallback(
    (supplierId: number) =>
      String(locations.find((l) => l.row.id === supplierId)?.row.values.name ?? ''),
    [locations],
  )
  // The Inventory tab and its tab label count the whole scope, not one farm.
  const scopeItemCount = locations.reduce((n, l) => n + Number(l.row.values.item_count ?? 0), 0)

  useEffect(() => {
    const url = new URL(window.location.href)
    const requested = url.searchParams.get('tab')
    if (
      requested === 'notes' || requested === 'contacts' ||
      requested === 'inventory' || requested === 'files' || requested === 'farms' ||
      requested === 'requests' || requested === 'orders' || requested === 'access'
    ) {
      setTab(requested)
    }
    // `?tab=requests&ar=<id>` deep-links one availability request.
    const ar = Number.parseInt(url.searchParams.get('ar') ?? '', 10)
    if (Number.isInteger(ar)) setOpenArId(ar)
  }, [])

  /** The request and order lists, refetched after every write to them. */
  const loadEngagement = useCallback(async () => {
    if (!scopeKey) return
    const [arRes, orderRes] = await Promise.all([
      fetch(`/api/availability-requests?supplier=${scopeKey}`),
      fetch(`/api/orders?supplier=${scopeKey}`, { cache: 'no-store' }),
    ])
    if (arRes.ok) setArs(((await arRes.json()) as { requests: ARSummary[] }).requests)
    if (orderRes.ok) setOrders(((await orderRes.json()) as { orders: Order[] }).orders)
  }, [scopeKey])

  useEffect(() => {
    void loadEngagement().catch(() => {})
  }, [loadEngagement])

  /** The open availability request, whole. */
  const loadOpenAr = useCallback(async () => {
    if (openArId == null) {
      setOpenAr(null)
      return
    }
    const res = await fetch(`/api/availability-requests/${openArId}`)
    if (!res.ok) {
      setOpenAr(null)
      setOpenArId(null)
      return
    }
    setOpenAr(((await res.json()) as { request: ARDetail }).request)
  }, [openArId])

  useEffect(() => {
    void loadOpenAr().catch(() => setOpenAr(null))
  }, [loadOpenAr])


  const editingRow = useMemo(
    () => locations.find((l) => l.row.id === editingId)?.row ?? null,
    [editingId, locations],
  )
  const fieldsDirty = useMemo(
    () =>
      !!editingRow &&
      EDITABLE_FIELDS.some((field) => {
        const current = editingRow.values[field.column!]
        return (fieldDraft[field.column!] ?? '').trim() !== (current == null ? '' : String(current).trim())
      }),
    [editingRow, fieldDraft],
  )

  useEffect(() => {
    if (!fieldsDirty) return
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [fieldsDirty])

  // One request for the whole profile. A contact promotion or removal changes
  // rows this page did not ask about — `is_primary` moves between two links —
  // so every mutation re-reads it rather than reimplementing the rules here.
  const loadProfile = useCallback(async () => {
    if (!Number.isInteger(id)) return
    const res = await fetch(`/api/suppliers/${id}`, { cache: 'no-store' })
    if (res.status === 404) {
      setNotFound(true)
      return
    }
    if (!res.ok) return
    const body = (await res.json()) as SupplierProfile
    setProfile(body)
    setNoteDrafts(
      Object.fromEntries(body.locations.map((l) => [l.row.id, (l.row.values.notes as string | null) ?? ''])),
    )
  }, [id])

  useEffect(() => {
    void loadProfile().catch(() => setNotFound(true))
  }, [loadProfile])

  // Contacts can be added by Daisy while this profile remains mounted. Opening
  // the tab re-reads every active link so the user never needs a browser refresh
  // to see a newly linked person or shared inbox.
  useEffect(() => {
    if (tab === 'contacts') void loadProfile().catch(() => {})
  }, [loadProfile, tab])

  // A new search, filter or sort starts again at page 1 — page 3 of one
  // ordering means nothing under another. Reset while rendering, not in an
  // effect: an effect commits *after* the fetch effect below has already run
  // once against the outgoing page number, costing a request for a page of the
  // result set the search just replaced.
  const searchKey = `${debouncedQuery}\n${debouncedServerQuery}`
  const [pagedFor, setPagedFor] = useState(searchKey)
  if (pagedFor !== searchKey) {
    setPagedFor(searchKey)
    setPage(1)
  }

  // Option lists for this tab, unnarrowed by the active filters. Keyed on the
  // search term only, so changing a filter never refetches them.
  useEffect(() => {
    if (!scopeKey) return
    let cancelled = false
    fetch(`/api/plants?facets=1&supplierId=${scopeKey}&q=${encodeURIComponent(debouncedQuery)}`)
      .then((r) => r.json())
      .then((body: { facets?: Record<string, string[]> }) => {
        if (!cancelled) setFacets(body.facets ?? {})
      })
      .catch(() => !cancelled && setFacets({}))
    return () => {
      cancelled = true
    }
  }, [scopeKey, debouncedQuery])

  useEffect(() => {
    if (!scopeKey) return
    let cancelled = false
    setLoadingPlants(true)
    const filterSuffix = debouncedServerQuery ? `&${debouncedServerQuery}` : ''
    fetch(`/api/plants?supplierId=${scopeKey}&page=${page}&q=${encodeURIComponent(debouncedQuery)}${filterSuffix}`)
      .then((r) => r.json())
      .then((body: { plants?: PlantRow[]; hasMore?: boolean }) => {
        if (cancelled) return
        setPlants(body.plants ?? [])
        setHasMore(!!body.hasMore)
        setLoadingPlants(false)
      })
      .catch(() => !cancelled && setLoadingPlants(false))
    return () => {
      cancelled = true
    }
  }, [scopeKey, debouncedServerQuery, debouncedQuery, page, plantsVersion])

  /** Apply a saved change to one location's row without refetching the page. */
  const patchLocation = useCallback((supplierId: number, values: Record<string, CellValue>) => {
    setProfile((current) =>
      current
        ? {
            ...current,
            locations: current.locations.map((location) =>
              location.row.id === supplierId
                ? { ...location, row: { ...location.row, values: { ...location.row.values, ...values } } }
                : location,
            ),
          }
        : current,
    )
  }, [])

  const savePlant = useCallback(
    async (row: PlantRow, col: ColumnDef, next: string) => {
      if (!col.writes) return
      // Optimistic: the cell shows the new value now; a failed write restores
      // the row's prior values.
      setPlants((prev) =>
        prev.map((p) =>
          p.id === row.id
            ? {
                ...p,
                values: { ...p.values, ...plantEditPatch(p.values, col, next) },
              }
            : p,
        ),
      )
      const res = await fetch('/api/rows', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ table: col.writes.table, id: row.id, column: col.writes.column, value: next }),
      })
      if (!res.ok) {
        setPlants((prev) => prev.map((p) => (p.id === row.id ? { ...p, values: row.values } : p)))
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        toast(body.error ?? `Could not save ${col.label}`, 'error')
        return
      }
      toast(`${col.label} updated`)
    },
    [toast],
  )

  const deletePlant = useCallback(
    async (row: PlantRow) => {
      setDeleted((prev) => [...prev, row.id])
      const res = await fetch('/api/rows', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ table: 'inventory', id: row.id }),
      })
      if (!res.ok) {
        setDeleted((prev) => prev.filter((id) => id !== row.id))
        toast('Could not delete plant', 'error')
        return
      }
      toast('Plant deactivated')
    },
    [toast],
  )

  // Retiring a file retires the plants still attributed to it — the database
  // cascades, the file is their provenance, and leaving them behind would only
  // orphan them. The count comes back from the server because only it knows how
  // many rows still point at this drop rather than a later one.
  const removeSource = async (location: SupplierScopeLocation, file: SupplierSource) => {
    const name = file.file_path.split('/').pop() || 'this file'
    const where = multi ? ` at ${String(location.row.values.name ?? '')}` : ''
    if (!(await confirmDialog({
      title: `Deactivate ${name}${where}?`,
      body: 'Every plant still attributed to it is deactivated too.',
      action: 'Deactivate',
      destructive: true,
    }))) {
      return
    }
    // Optimistic: the file leaves the list now; a failed write re-reads the
    // profile to put it back.
    setProfile((current) =>
      current
        ? {
            ...current,
            locations: current.locations.map((entry) =>
              entry.row.id === location.row.id
                ? { ...entry, sources: entry.sources.filter((s) => s.id !== file.id) }
                : entry,
            ),
          }
        : current,
    )
    const res = await fetch('/api/rows', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ table: 'inventory_sources', id: file.id }),
    })
    const body = (await res.json().catch(() => ({}))) as { error?: string; retired?: number }
    if (!res.ok) {
      void loadProfile().catch(() => {})
      toast(body.error ?? 'Could not deactivate file', 'error')
      return
    }
    const retired = body.retired ?? 0
    setPlantsVersion((v) => v + 1)
    toast(`File deactivated · ${retired} plant${retired === 1 ? '' : 's'} retired`)
  }

  const startFieldEdit = (row: SupplierRow) => {
    setFieldDraft(
      Object.fromEntries(
        EDITABLE_FIELDS.map((field) => {
          const value = row.values[field.column!]
          return [field.column!, value == null ? '' : String(value)]
        }),
      ),
    )
    setProfileDetailsOpen(true)
    setEditingId(row.id)
  }

  const cancelFieldEdit = async () => {
    if (fieldsDirty && !(await confirmDialog(DISCARD_SUPPLIER_CHANGES))) return
    setEditingId(null)
    setFieldDraft({})
  }

  const saveFields = async () => {
    if (!editingRow || !fieldsDirty || savingFields) return
    const changes = Object.fromEntries(
      EDITABLE_FIELDS.filter((field) => {
        const current = editingRow.values[field.column!]
        return (fieldDraft[field.column!] ?? '').trim() !== (current == null ? '' : String(current).trim())
      }).map((field) => [field.column!, fieldDraft[field.column!] ?? '']),
    )

    // Optimistic: the edits land and the editor closes now. A failed write
    // restores the row and reopens the editor with the draft intact.
    const row = editingRow
    const draft = fieldDraft
    setSavingFields(true)
    patchLocation(
      row.id,
      Object.fromEntries(Object.entries(changes).map(([column, value]) => [column, value.trim() || null])),
    )
    setEditingId(null)
    setFieldDraft({})
    const res = await fetch('/api/rows', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ table: 'suppliers', id: row.id, changes }),
    })
    setSavingFields(false)
    if (!res.ok) {
      patchLocation(row.id, row.values)
      setFieldDraft(draft)
      setEditingId(row.id)
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      toast(body.error ?? 'Could not save supplier changes', 'error')
      return
    }
    toast(`${Object.keys(changes).length} supplier field${Object.keys(changes).length === 1 ? '' : 's'} updated`)
    // Re-read the authoritative profile after a type change (and every other
    // staged edit), so the header/detail state cannot drift from Supabase.
    await loadProfile()
  }

  // `notes` holds durable profile facts, so it is edited in place — replaced,
  // not appended to. One editor per location: a quirk is true of a farm, not of
  // the company that owns it.
  const saveNote = async (supplierId: number) => {
    const draft = noteDrafts[supplierId] ?? ''
    const before = locations.find((l) => l.row.id === supplierId)?.row.values.notes ?? null
    setSavingNote(supplierId)
    patchLocation(supplierId, { notes: draft || null })
    const res = await fetch('/api/rows', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ table: 'suppliers', id: supplierId, column: 'notes', value: draft }),
    })
    setSavingNote(null)
    if (!res.ok) {
      patchLocation(supplierId, { notes: before })
      toast('Could not save notes', 'error')
      return
    }
    toast('Notes saved')
  }

  /** Apply `update` to every link of the profile's contacts, in place. */
  const patchContacts = (update: (supplierId: number, contacts: Contact[]) => Contact[]) =>
    setProfile((current) =>
      current
        ? {
            ...current,
            locations: current.locations.map((location) => ({
              ...location,
              row: { ...location.row, contacts: update(location.row.id, location.row.contacts) },
            })),
          }
        : current,
    )

  // With `optimistic`, the change is applied before the request and the form
  // stays usable; either way the profile is re-read after, which also undoes
  // an optimistic change the server refused.
  const contactRequest = async (
    input: RequestInfo,
    init: RequestInit,
    okMessage: string,
    failMessage: string,
    optimistic?: () => void,
  ): Promise<boolean> => {
    if (optimistic) optimistic()
    else setSavingContact(true)
    const res = await fetch(input, {
      ...init,
      headers: { 'content-type': 'application/json', ...init.headers },
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      toast(body.error ?? failMessage, 'error')
      await loadProfile().catch(() => {})
      setSavingContact(false)
      return false
    }
    if (optimistic) toast(okMessage)
    await loadProfile()
    setSavingContact(false)
    if (!optimistic) toast(okMessage)
    return true
  }

  const saveContact = async (contactId: number) => {
    const draft = contactDraft
    const ok = await contactRequest(
      '/api/rows',
      {
        method: 'PATCH',
        body: JSON.stringify({ table: 'contacts', id: contactId, changes: draft }),
      },
      'Contact updated',
      'Could not save contact',
      () => {
        patchContacts((_, contacts) =>
          contacts.map((c) => (c.id === contactId ? { ...c, ...draft } : c)),
        )
        setEditingContact(null)
        setContactDraft({})
      },
    )
    if (ok) return
    setContactDraft(draft)
    setEditingContact(contactId)
  }

  const addContact = async () => {
    const ok = await contactRequest(
      '/api/contacts',
      { method: 'POST', body: JSON.stringify({ supplierId: addingContactAt, fields: contactDraft }) },
      'Contact added',
      'Could not add contact',
    )
    if (!ok) return
    setAddingContactAt(null)
    setContactDraft({})
  }

  const makePrimary = (supplierId: number, contactId: number) =>
    contactRequest(
      '/api/contacts',
      { method: 'PATCH', body: JSON.stringify({ id: contactId, supplierId, primary: true }) },
      'Primary contact updated',
      'Could not set primary contact',
      () =>
        patchContacts((at, contacts) =>
          at === supplierId ? contacts.map((c) => ({ ...c, is_primary: c.id === contactId })) : contacts,
        ),
    )

  // Removal takes the contact off *this* location. Where they also cover other
  // locations, say so — the rest of their links are untouched.
  const removeContact = async (supplierId: number, contact: Contact) => {
    const who = contact.name || contact.email || contact.phone || 'this contact'
    const elsewhere = contact.also_at.length
      ? ` They stay on ${contact.also_at.length} other location${contact.also_at.length > 1 ? 's' : ''}.`
      : ''
    if (!(await confirmDialog({
      title: `Remove ${who} from ${nameOf(supplierId) || 'this supplier'}?`,
      body: elsewhere.trim() || undefined,
      action: 'Remove contact',
      destructive: true,
    }))) return
    void contactRequest(
      '/api/contacts',
      { method: 'DELETE', body: JSON.stringify({ id: contact.id, supplierId }) },
      'Contact removed',
      'Could not remove contact',
      () =>
        patchContacts((at, contacts) =>
          at === supplierId ? contacts.filter((c) => c.id !== contact.id) : contacts,
        ),
    )
  }

  const setArStatus = async (arId: number, status: string) => {
    setOpenAr((current) => (current?.id === arId ? { ...current, status } : current))
    setArs((current) => current.map((ar) => (ar.id === arId ? { ...ar, status } : ar)))
    const res = await fetch(`/api/availability-requests/${arId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (!res.ok) toast('Could not update the request', 'error')
    await Promise.all([loadEngagement(), loadOpenAr()])
  }

  // Filtering and sorting already happened in SQL; what is left here is
  // view-local — rows the user hid, rows deleted in this session, and the
  // columns SQL cannot order (Size, Source, Ingested; see PLANT_SORTS).
  const visiblePlants = useMemo(
    () =>
      applyFilters(
        plants.filter((p) => !hiddenPlants.includes(p.id) && !deleted.includes(p.id)),
        {},
        clientOnlySort(plantCfg.sort, PLANT_SORTS),
      ),
    [plants, hiddenPlants, deleted, plantCfg.sort],
  )

  // Inventory is per farm, so a company page shows it per farm — a card beside
  // its rows, the same shape Plant search uses. Farms with nothing on this page
  // are left out rather than shown empty.
  const plantsByFarm = useMemo(() => {
    const byFarm = new Map<number, PlantRow[]>()
    for (const plant of visiblePlants) {
      if (plant.supplierId == null) continue
      byFarm.set(plant.supplierId, [...(byFarm.get(plant.supplierId) ?? []), plant])
    }
    return locations
      .filter((location) => byFarm.has(location.row.id))
      .map((location) => ({ location, plants: byFarm.get(location.row.id)! }))
  }, [visiblePlants, locations])

  const optionList = useCallback(
    (key: string) => [...(facets[key] ?? [])].sort(compareOptions(key)),
    [facets],
  )

  if (notFound) {
    return (
      <Shell page="suppliers" title="Supplier">
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <p className="text-[14px] font-semibold">That supplier does not exist.</p>
          <Link href="/suppliers" className="text-[13px] font-semibold text-primary underline">
            Back to all suppliers
          </Link>
        </div>
      </Shell>
    )
  }

  const values = subject?.row.values ?? {}
  const fileCount = locations.reduce((n, location) => n + location.sources.length, 0)
  const contactCount = locations.reduce((n, location) => n + location.row.contacts.length, 0)

  const mapHref =
    subject?.row.ref.latitude != null && subject?.row.ref.longitude != null
      ? `https://www.google.com/maps?q=${subject.row.ref.latitude},${subject.row.ref.longitude}`
      : null

  // The threads are the *company's* — one per head branch, copied onto every
  // location row — so they are named after the company however the page was
  // opened.
  const companyName = profile?.company.name ?? String(values.name ?? 'this supplier')
  // The partner's portal from Chris's side (Account → Supplier view): one per
  // company, so a farm page opens its company's.
  const supplierViewHref = values.is_lps_partner ? `/partner/${profile?.company.id ?? id}` : null
  const agentThreads = supplierAgentThreads(values)

  // Read from the location rows, not the search row's primary_contact_* values:
  // the Contacts tab can promote someone else, and this has to follow. Fall
  // back through the list so a supplier whose primary has only an email still
  // offers a call button from another contact.
  const scopeContacts = locations.flatMap((location) => location.row.contacts)
  const quickPhone = scopeContacts.find((c) => c.phone)?.phone
  const quickEmail = scopeContacts.find((c) => c.email)?.email
  const detailsSummary = [
    [values.city, values.state].filter(Boolean).join(', '),
    `${num(scopeItemCount)} items`,
    multi ? `${locations.length} farms` : null,
    subject && !subject.row.ref.is_active ? 'Inactive' : null,
  ].filter(Boolean).join(' · ')
  const profileExpanded = !isMobile || profileDetailsOpen || editingId != null
  const editingHeader = editingId != null && editingId === subject?.row.id

  // A single-site supplier is its own head branch, so there is no other farm to
  // show and the tab is not offered at all.
  const tabs: [Tab, string][] = [
    ['inventory', `Inventory (${num(scopeItemCount)})`],
    ['contacts', `Contacts (${contactCount})`],
    ...(multi ? ([['farms', `Farms (${locations.length})`]] as [Tab, string][]) : []),
    ['requests', `Availability requests (${ars.length})`],
    ['orders', `Orders (${orders.length})`],
    ['notes', 'Notes'],
    ['files', `Files (${fileCount})`],
    ['access', 'Portal access'],
  ]
  // `?tab=farms` on a single-site supplier asks for a tab that isn't there.
  const activeTab = tabs.some(([t]) => t === tab) ? tab : 'inventory'

  /**
   * Guard every navigation away from an open editor with unsaved changes: hold
   * the link, ask, and follow it only if they discard.
   */
  const confirmLeave = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!fieldsDirty) return
    event.preventDefault()
    const href = event.currentTarget.getAttribute('href')
    void confirmDialog(DISCARD_SUPPLIER_CHANGES).then((discard) => {
      if (discard && href) navigate(router, href)
    })
  }

  const farmCard = (location: SupplierScopeLocation, matches: number) => (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-start gap-1.5">
        <Link
          href={`/suppliers/${location.row.id}`}
          onClick={confirmLeave}
          className="min-w-0 flex-1 text-[14px] font-bold text-primary hover:underline"
        >
          {String(location.row.values.name ?? '')}
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {location.is_head && (
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">
            Head office
          </span>
        )}
        {location.row.values.category && (
          <Badge variant={badgeFor(String(location.row.values.category)) as 'default' | 'secondary' | 'outline'}>
            {String(location.row.values.category)}
          </Badge>
        )}
        <span className="whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
          {matches} row{matches === 1 ? '' : 's'}
        </span>
      </div>
      <span className="truncate text-[12px] text-muted-foreground">
        {[location.row.values.city, location.row.values.state].filter(Boolean).join(', ') || 'No city on file'}
      </span>
      <span className="text-[12px] text-muted-foreground">
        {num(location.row.values.item_count)} active items
      </span>
    </div>
  )

  return (
    <Shell
      page="suppliers"
      title={String(values.name ?? subjectSeed(`supplier:${id}`) ?? 'Supplier')}
      titleKey={`supplier:${id}`}
      headerAction={subject ? (editingHeader ? (
        <>
          <Button
            size="sm"
            disabled={!fieldsDirty || savingFields}
            onClick={() => void saveFields()}
          >
            {savingFields ? 'Saving…' : 'Save'}
          </Button>
          <Button variant="outline" size="sm" disabled={savingFields} onClick={cancelFieldEdit}>
            Cancel
          </Button>
        </>
      ) : (
        <>
          {/* Both sides of this supplier: Rosie runs order coordination and
              Daisy onboarding and availability. Their stored per-agent thread
              ids are canonical; a missing id gets no guessed action. The
              company's ids ride on every location row, so a farm page opens
              the same two conversations as its head office. */}
          {!isMobile && agentThreads.map(({ agentId, threadId }) => (
            <AgentChatButton
              key={agentId}
              agentId={agentId}
              threadId={threadId}
              label={companyName}
              subject={companyName}
              labelled
            />
          ))}
          {!isMobile && (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => startFieldEdit(subject.row)}
              aria-label="Edit supplier"
              title="Edit supplier"
            >
              <PencilIcon size={15} />
            </Button>
          )}
        </>
      )) : undefined}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-auto">
        {/* Compact supplier profile: collapsed by default on mobile. */}
        <div className="border-b border-border bg-card">
          {!isMobile && (
            <div className="flex flex-wrap items-center gap-3 px-4 pt-4">
              <Link
                href="/suppliers"
                onClick={confirmLeave}
                data-vt-subject={`supplier:${id}`}
                className="inline-flex min-h-11 min-w-11 w-fit items-center text-[12px] font-semibold text-primary no-underline hover:underline"
              >
                ← All suppliers
              </Link>
              {!!values.is_lps_partner && <LpsTag />}
              {/* A farm's own page. Its company is where the whole picture is. */}
              {profile && subject && profile.company.id !== subject.row.id && (
                <Link
                  href={`/suppliers/${profile.company.id}`}
                  onClick={confirmLeave}
                  className="text-[12px] font-semibold text-primary hover:underline"
                >
                  One farm of {profile.company.name} · open the company →
                </Link>
              )}
            </div>
          )}

          {isMobile && (
            <div className="flex flex-wrap items-center gap-1.5 px-3 py-2">
              <button
                type="button"
                onClick={() => setProfileDetailsOpen((open) => !open)}
                aria-expanded={profileExpanded}
                className="flex min-h-11 min-w-36 flex-1 items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-muted"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold">Supplier details</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{detailsSummary}</span>
                </span>
                <ChevronDown size={14} className={cn('flex-none text-lps-dim transition-transform duration-150 ease-lps', !profileExpanded && '-rotate-90')} />
              </button>

              <div className="ml-auto flex w-fit max-w-full flex-wrap items-center justify-end gap-1">
                {/* On mobile these belong with the supplier's other quick
                    contact routes, not duplicated in the page header. */}
                {agentThreads.map(({ agentId, threadId }) => (
                  <AgentChatButton
                    key={agentId}
                    agentId={agentId}
                    threadId={threadId}
                    label={companyName}
                    subject={companyName}
                    size={26}
                    quickAction
                  />
                ))}
                {quickPhone && (
                  <a
                    href={`tel:${String(quickPhone).replace(/[^\d+]/g, '')}`}
                    aria-label={`Call ${String(quickPhone)}`}
                    title={`Call ${String(quickPhone)}`}
                    className={MOBILE_QUICK_ACTION_CLASS}
                  >
                    <PhoneIcon size={15} />
                  </a>
                )}
                {quickEmail && (
                  <a
                    href={`mailto:${String(quickEmail)}`}
                    aria-label={`Email ${String(quickEmail)}`}
                    title={`Email ${String(quickEmail)}`}
                    className={MOBILE_QUICK_ACTION_CLASS}
                  >
                    <MailIcon size={15} />
                  </a>
                )}
                {supplierViewHref && (
                  <a
                    href={supplierViewHref}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open Supplier view"
                    title="Open Supplier view"
                    className={MOBILE_QUICK_ACTION_CLASS}
                  >
                    <SuppliersIcon size={15} />
                  </a>
                )}
                {values.website && (
                  <a
                    href={websiteHref(String(values.website))}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open supplier website"
                    title="Open supplier website"
                    className={MOBILE_QUICK_ACTION_CLASS}
                  >
                    <GlobeIcon size={15} />
                  </a>
                )}
                {mapHref && (
                  <a
                    href={mapHref}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open supplier on map"
                    title="Open supplier on map"
                    className={MOBILE_QUICK_ACTION_CLASS}
                  >
                    <MapPinIcon size={15} />
                  </a>
                )}
              </div>
            </div>
          )}

          {profileExpanded && subject && (
            <div className="flex flex-wrap items-start gap-4 p-4 pt-3">
              <ProfileFieldGrid
                row={subject.row}
                editing={editingHeader}
                draft={fieldDraft}
                // The head office holds no stock of its own; the figure a
                // company page reports is the company's.
                itemCount={multi ? scopeItemCount : undefined}
                onChange={(column, next) => setFieldDraft((current) => ({ ...current, [column]: next }))}
              />

              {isMobile && !editingHeader && (
                <div className="flex w-full justify-end">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    className="size-11"
                    onClick={() => startFieldEdit(subject.row)}
                    aria-label="Edit supplier"
                    title="Edit supplier"
                  >
                    <PencilIcon size={15} />
                  </Button>
                </div>
              )}

              {!isMobile && (
                <div className="flex min-w-[196px] flex-col gap-2">
                  <Button variant="outline" size="sm" asChild={!!mapHref} disabled={!mapHref} className="w-full">
                    {mapHref ? (
                      <a href={mapHref} target="_blank" rel="noreferrer">Open on map</a>
                    ) : (
                      <span>No coordinates</span>
                    )}
                  </Button>
                  {supplierViewHref && (
                    <Button variant="outline" size="sm" asChild className="w-full">
                      <a href={supplierViewHref} target="_blank" rel="noreferrer">Supplier view</a>
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tabs */}
        <div data-vt-tabs role="tablist" className="lps-tab-scroll flex min-w-0 max-w-full flex-none flex-nowrap items-center gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain border-b border-border bg-card px-3 py-2.5 touch-pan-x sm:gap-1.5 sm:px-4">
          {tabs.map(([id_, label]) => (
            <button
              key={id_}
              type="button"
              role="tab"
              aria-selected={activeTab === id_}
              data-vt-tab={activeTab === id_ ? 'active' : ''}
              onClick={(e) => switchTab(e.currentTarget, () => setTab(id_))}
              className={cn(
                "relative shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-2 py-1 text-[12px] font-semibold transition-colors duration-150 ease-lps sm:px-3.5 sm:py-1.5 sm:text-[13px] pointer-coarse:after:absolute pointer-coarse:after:-inset-y-2.5 pointer-coarse:after:inset-x-0 pointer-coarse:after:content-['']",
                activeTab === id_ ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* One panel box, so a tab switch can slide it (lib/view-transitions.ts). */}
        <div data-vt-panel className="flex min-h-0 flex-1 flex-col">
        {activeTab === 'notes' && (
          <div className="flex max-w-[720px] flex-col gap-4 p-4">
            <p className="text-[12px] text-muted-foreground">
              What stays <em>true about</em> {multi ? 'each farm' : 'this supplier'} — quirks, preferences,
              ordering constraints, price-list format. Anything the schema has no column for. Edited in
              place; contact history lives in the supplier's agent chats.
            </p>
            {locations.map((location) => {
              const draft = noteDrafts[location.row.id] ?? ''
              const saved = (location.row.values.notes as string | null) ?? ''
              const dirty = draft !== saved
              return (
                <div key={location.row.id} className="flex flex-col gap-2">
                  {multi && (
                    <div className="flex">
                      <LocationTag name={String(location.row.values.name ?? '')} head={location.is_head} />
                    </div>
                  )}
                  <textarea
                    aria-label={`Notes for ${String(location.row.values.name ?? '')}`}
                    value={draft}
                    onChange={(e) =>
                      setNoteDrafts((current) => ({ ...current, [location.row.id]: e.target.value }))
                    }
                    placeholder="e.g. Won't quote under 10 units. Prices exclude freight. Sends XLSX with two header rows."
                    rows={multi ? 5 : 10}
                    className="w-full resize-y rounded-xl border border-input bg-background p-3 text-[13px] leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => void saveNote(location.row.id)}
                      disabled={savingNote === location.row.id || !dirty}
                    >
                      {savingNote === location.row.id ? 'Saving…' : 'Save notes'}
                    </Button>
                    {dirty && (
                      <button
                        type="button"
                        onClick={() =>
                          setNoteDrafts((current) => ({ ...current, [location.row.id]: saved }))
                        }
                        className="cursor-pointer border-none bg-transparent text-[12px] text-muted-foreground underline"
                      >
                        Discard changes
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {activeTab === 'contacts' && (
          <div className="flex max-w-[760px] flex-col gap-2.5 p-4">
            <p className="text-[12px] text-muted-foreground">
              People at {multi ? 'this company' : 'this supplier'}. The <strong>primary</strong> is the one
              the supplier tables and Daisy reach for by default — promote whoever actually answers about
              availability. Notes here describe the <em>person</em>; what was said to them belongs in
              the agent chats.{multi && ' A contact is linked to one farm, and the tag says which.'}
            </p>

            {addingContactAt != null ? (
              <div className="flex flex-col gap-2 rounded-xl border border-primary bg-card p-[13px_14px]">
                {multi && (
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">
                      Farm
                    </span>
                    <select
                      value={addingContactAt}
                      onChange={(e) => setAddingContactAt(Number(e.target.value))}
                      className="h-8 cursor-pointer rounded-md border border-input bg-background px-2 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {locations.map((location) => (
                        <option key={location.row.id} value={location.row.id}>
                          {String(location.row.values.name ?? '')}
                          {location.is_head ? ' · head office' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <ContactForm
                  draft={contactDraft}
                  busy={savingContact}
                  saveLabel="Add contact"
                  onChange={(column, value) =>
                    setContactDraft((current) => ({ ...current, [column]: value }))
                  }
                  onSave={() => void addContact()}
                  onCancel={() => {
                    setAddingContactAt(null)
                    setContactDraft({})
                  }}
                />
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => {
                  setEditingContact(null)
                  setContactDraft({})
                  setAddingContactAt(subject?.row.id ?? null)
                }}
              >
                Add contact
              </Button>
            )}

            {contactCount === 0 && addingContactAt == null && (
              <EmptyState art="seed" title={<>No contacts on file for {multi ? 'any of these farms' : 'this supplier'} yet.</>} />
            )}

            <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))' }}>
              {locations.flatMap((location) =>
                location.row.contacts.map((c) => (
                  <ContactCard
                    key={`${location.row.id}:${c.id}`}
                    contact={c}
                    location={
                      multi
                        ? { name: String(location.row.values.name ?? ''), head: location.is_head }
                        : undefined
                    }
                    editing={editingContact === c.id}
                    draft={contactDraft}
                    busy={savingContact}
                    onChange={(column, value) =>
                      setContactDraft((current) => ({ ...current, [column]: value }))
                    }
                    onEdit={() => {
                      setAddingContactAt(null)
                      setContactDraft(contactDraftOf(c))
                      setEditingContact(c.id)
                    }}
                    onSave={() => void saveContact(c.id)}
                    onCancel={() => {
                      setEditingContact(null)
                      setContactDraft({})
                    }}
                    onMakePrimary={() => void makePrimary(location.row.id, c.id)}
                    onRemove={() => removeContact(location.row.id, c)}
                  />
                )),
              )}
            </div>
          </div>
        )}

        {activeTab === 'farms' && (
          <div className="flex max-w-[900px] flex-col gap-2.5 p-4">
            <p className="text-[12px] text-muted-foreground">
              Every site this company operates. Each one is its own supplier row with its own stock,
              prices and pickup, so a buyer picks a farm, not a company — the head office is where the
              switchboard and company-level contacts sit. Fields here are the farm&rsquo;s own; edit them
              in place, or open a farm for its own page.
            </p>

            {locations.map((location) => {
              const editing = editingId === location.row.id
              return (
                <div
                  key={location.row.id}
                  className={cn(
                    'flex flex-col gap-2.5 rounded-xl border bg-card p-[13px_14px]',
                    location.is_head ? 'border-primary' : 'border-border',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <Link
                        href={`/suppliers/${location.row.id}`}
                        onClick={confirmLeave}
                        className="text-[14px] font-bold text-primary hover:underline"
                      >
                        {String(location.row.values.name ?? '')}
                      </Link>
                      {location.is_head && (
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">
                          Head office
                        </span>
                      )}
                      {location.row.values.category && (
                        <Badge variant={badgeFor(String(location.row.values.category)) as 'default' | 'secondary' | 'outline'}>
                          {String(location.row.values.category)}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-none items-center gap-1.5">
                      {editing ? (
                        <>
                          <Button size="sm" disabled={!fieldsDirty || savingFields} onClick={() => void saveFields()}>
                            {savingFields ? 'Saving…' : 'Save'}
                          </Button>
                          <Button variant="outline" size="sm" disabled={savingFields} onClick={cancelFieldEdit}>
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => startFieldEdit(location.row)}
                          aria-label={`Edit ${String(location.row.values.name ?? '')}`}
                          title="Edit this farm"
                        >
                          <PencilIcon size={14} />
                        </Button>
                      )}
                    </div>
                  </div>
                  <ProfileFieldGrid
                    row={location.row}
                    editing={editing}
                    draft={fieldDraft}
                    onChange={(column, next) => setFieldDraft((current) => ({ ...current, [column]: next }))}
                  />
                </div>
              )
            })}
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="flex max-w-[980px] flex-col gap-2.5 p-4">
            {openAr == null ? (
              <>
                <p className="text-[12px] text-muted-foreground">
                  Availability requests sent to {multi ? 'this company' : 'this supplier'} from job
                  requests — they answer them in their portal. Create one from the Jobs page
                  by selecting lines.
                </p>
                {ars.length === 0 && (
                  <EmptyState art="seed" title="No availability requests yet." />
                )}
                {/* One divided list, not a stack of cards: the status slot is a
                    fixed width on wider screens so names start on one line,
                    and the answered count and date sit right-aligned in fixed
                    slots so they read down as columns. Phones put the meta
                    under the name. */}
                {ars.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border bg-card">
                    {ars.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setOpenArId(r.id)}
                        className="flex w-full cursor-pointer items-center gap-3 border-b border-lps-hair bg-transparent px-3.5 py-2.5 text-left transition-colors last:border-b-0 hover:bg-lps-tint"
                      >
                        <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                          <span className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span className="flex flex-none sm:w-[6.5rem]">
                              <ARStatusPill status={r.status} />
                            </span>
                            <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-foreground">
                              {r.jobName ?? (r.jobRequestId != null ? requestRef(r.jobRequestId) : 'Archived source job')}
                            </span>
                            {multi && <LocationTag name={r.supplierName} head={false} />}
                          </span>
                          <span className="flex flex-none flex-wrap items-center gap-x-3 gap-y-1">
                            {r.shareCustomerDetails && (
                              <span className="whitespace-nowrap rounded-full border border-border px-1.5 py-px text-[11px] font-semibold text-muted-foreground">
                                Customer shared
                              </span>
                            )}
                            <span className="whitespace-nowrap text-[12px] tabular-nums text-muted-foreground sm:w-[6.5rem] sm:text-right">
                              {r.answeredCount}/{r.itemCount} answered
                            </span>
                            <span className="whitespace-nowrap text-[11px] tabular-nums text-lps-dim sm:w-[4.5rem] sm:text-right">
                              {formatWeekdayMonthDay(r.createdAt)}
                            </span>
                          </span>
                        </span>
                        <ChevronRight size={15} className="flex-none text-lps-dim" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setOpenArId(null)}
                  className="inline-flex min-h-11 min-w-11 w-fit cursor-pointer items-center gap-1 border-none bg-transparent text-[12px] font-semibold text-primary hover:underline"
                >
                  <ChevronLeft size={13} /> All availability requests
                </button>

                {/* Identity on the first row; dates, schedules and the
                    request's actions on the second. */}
                <header className="flex flex-col gap-2 rounded-xl border border-border bg-card px-3.5 py-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                    <ARStatusPill status={openAr.status} />
                    <span className="min-w-0 break-words text-[14px] font-bold text-foreground">
                      {openAr.jobName ?? (openAr.jobRequestId != null ? requestRef(openAr.jobRequestId) : 'Archived source job')}
                    </span>
                    {multi && <LocationTag name={openAr.supplierName} head={false} />}
                    {openAr.shareCustomerDetails && (
                      <span className="whitespace-nowrap rounded-full border border-border px-1.5 py-px text-[11px] font-semibold text-muted-foreground">
                        Customer shared
                      </span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="text-[11px] text-lps-dim">
                      Created on {formatWeekdayMonthDay(openAr.createdAt) || '—'}
                      {openAr.submittedAt && ` · Submitted ${formatWeekdayMonthDay(openAr.submittedAt)}`}
                    </span>
                    <ARJobSchedules schedules={openAr.jobSchedules} showJobNames />
                    <div className="ml-auto flex items-center gap-2">
                      <a
                        href={`/partner/${openAr.supplierId}/requests/${openAr.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[12px] font-semibold text-primary underline"
                        title="The request as the supplier sees it"
                      >
                        Portal view
                      </a>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void setArStatus(openAr.id, openAr.status === 'closed' ? 'new' : 'closed')
                        }
                      >
                        {openAr.status === 'closed' ? 'Reopen' : 'Close'}
                      </Button>
                      <Button variant="outline" size="sm"
                        onClick={() => void setArStatus(openAr.id, openAr.status === 'draft' ? 'new' : 'draft')}>
                        {openAr.status === 'draft' ? 'Publish' : 'Move to draft'}
                      </Button>
                    </div>
                  </div>
                </header>

                {openAr.noteForSupplier && (
                  <p className="m-0 rounded-lg border border-lps-hair bg-lps-bubble px-2.5 py-2 text-[13px] text-foreground">
                    <span className="mr-1.5 text-[11px] font-bold uppercase tracking-[.05em] text-lps-dim">
                      Note for supplier
                    </span>
                    {openAr.noteForSupplier}
                  </p>
                )}
                <ARLineTable items={openAr.items} editable={false} mobileCards={isMobile} />

                {/* No per-request chat — supplier conversations live outside
                    the app (the transcript table was dropped 2026-08-23). */}
              </>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="flex max-w-[980px] flex-col gap-2.5 p-4">
            <p className="text-[12px] text-muted-foreground">
              Orders placed with {multi ? 'this company' : 'this supplier'} — they confirm them in their
              portal. Create one from a job&apos;s Orders tab.
            </p>
            {orders.length === 0 && <EmptyState art="seed" title="No orders yet." />}
            {orders.map((order) => (
              <div key={order.id} className="flex flex-col gap-1">
                {multi && <div className="flex"><LocationTag name={order.supplierName} head={false} /></div>}
                <OrderCard order={order} canEdit onChanged={loadEngagement} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card p-[12px_16px]">
              <div className="w-[300px] max-w-full">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={multi ? "Search this company's list…" : "Search this supplier's list…"}
                  className="h-9"
                />
              </div>
              {isMobile && (
                <div className="grid w-full grid-cols-3 gap-2">
                  {DIMENSION_FILTERS.map(({ key, label }) => {
                    const col = PLANT_COLS.find((candidate) => candidate.key === key)!
                    return (
                      <div key={key} className="flex min-w-0 flex-col gap-1">
                        <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">
                          {label}
                        </span>
                        <FilterControl
                          col={col}
                          value={plantCfg.filters[key]}
                          options={[]}
                          largeTargets
                          onFilter={(value) => plantCfg.setColFilter(key, value)}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
              <span className="text-[12px] text-muted-foreground">
                {searchingPlants
                  ? 'Searching…'
                  : `${visiblePlants.length} shown${multi ? ` from ${plantsByFarm.length} farm${plantsByFarm.length === 1 ? '' : 's'}` : ''} · ${query.trim() || Object.keys(plantCfg.filters).length > 0
                    ? `filtered page ${page}`
                    : `page ${page} of ${Math.max(1, Math.ceil(scopeItemCount / 100))}`}`}
              </span>
              <div className="ml-auto flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1 || loadingPlants}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!hasMore || loadingPlants}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col">
              {isMobile ? (
                <div className="flex flex-col">
                  {plantsByFarm.map(({ location, plants: farmPlants }) => (
                    <div key={location.row.id} className="flex flex-col">
                      {multi && (
                        <div className="flex items-center gap-2 border-b border-lps-hair bg-lps-tint px-3 py-2">
                          <LocationTag name={String(location.row.values.name ?? '')} head={location.is_head} />
                          <span className="text-[11px] text-muted-foreground">
                            {farmPlants.length} row{farmPlants.length === 1 ? '' : 's'}
                          </span>
                        </div>
                      )}
                      {farmPlants.map((p) => (
                        <div key={p.id} className="flex items-start gap-3 border-b border-lps-hair p-3">
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-semibold">{String(p.values.name ?? '')}</div>
                            {(p.values.size || p.values.cal) && (
                              <div className="mt-1 flex flex-wrap gap-x-2 text-[12px] text-muted-foreground">
                                {p.values.size && <span>{String(p.values.size)}</span>}
                                {p.values.cal && (
                                  <span><span className="text-lps-dim">Cal </span>{String(p.values.cal)}</span>
                                )}
                              </div>
                            )}
                            <div className="mt-0.5 text-[11px] text-lps-dim">
                              Ingested {formatDate(p.values.ingestion_date as string | null) || '—'}
                            </div>
                          </div>
                          <div className="flex-none text-right">
                            <div className={cn('text-[14px] tabular-nums', p.values.price == null ? 'text-[11px] italic text-lps-dim' : 'font-bold')}>
                              {p.values.price == null ? 'Price unavailable' : money(p.values.price)}
                            </div>
                            <div className="text-[11px] text-muted-foreground tabular-nums">
                              {p.values.qty == null ? '—' : `${num(p.values.qty)} avail`}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                  {!searchingPlants && visiblePlants.length === 0 && (
                    <EmptyState art="tag" className="py-11" title="No plants match this search" />
                  )}
                </div>
              ) : (
                <div className="relative min-h-0 flex-1 overflow-auto">
                  {/* Farm card on the left, its rows beside it — the same shape
                      Plant search uses, because inventory is per farm. */}
                  <div
                    style={{
                      width: (multi ? FARM_PANEL_W : 0) + plantsWidth(plantCfg, true),
                      minWidth: '100%',
                    }}
                  >
                    <div className="sticky top-0 z-30 flex items-stretch border-b border-border">
                      {multi && (
                        <div
                          className="flex flex-none items-start border-r border-border bg-lps-headrow p-[8px_10px]"
                          style={{ width: FARM_PANEL_W, minWidth: FARM_PANEL_W }}
                        >
                          <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">
                            Farm
                          </span>
                        </div>
                      )}
                      <PlantHeaderRow cfg={plantCfg} options={optionList} showDelete />
                    </div>
                    {plantsByFarm.map(({ location, plants: farmPlants }) => (
                      <div key={location.row.id} className="flex items-stretch border-b border-border bg-card">
                        {multi && (
                          <div
                            className="sticky left-0 z-[14] flex flex-none flex-col border-r border-border bg-card p-[11px_14px]"
                            style={{ width: FARM_PANEL_W, minWidth: FARM_PANEL_W }}
                          >
                            {farmCard(location, farmPlants.length)}
                          </div>
                        )}
                        <div className="flex min-w-0 flex-1 flex-col">
                          {farmPlants.map((p) => (
                            <PlantRowLine
                              key={p.id}
                              row={p}
                              cfg={plantCfg}
                              onHide={() => setHiddenPlants((prev) => [...prev, p.id])}
                              onDelete={() => void deletePlant(p)}
                              onEdit={(col, next) => savePlant(p, col, next)}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  {!searchingPlants && visiblePlants.length === 0 && (
                    <EmptyState art="tag" className="py-11" title="No plants match this search" />
                  )}
                </div>
              )}
              <SearchOverlay show={searchingPlants} labels={PLANT_SEARCH_LABELS} />
            </div>
          </div>
        )}

        {activeTab === 'access' && subject && (
          <div className="max-w-[560px] p-4">
            <PartnerAccessPanel
              supplierId={subject.row.id}
              supplierName={companyName}
              defaultUsername={quickEmail ? String(quickEmail) : undefined}
              onChanged={() => void loadProfile().catch(() => {})}
            />
          </div>
        )}

        {activeTab === 'files' && (
          <div className="flex max-w-[720px] flex-col gap-2.5 p-4">
            <div
              title="Uploads happen through the agents, not this app"
              className="flex cursor-not-allowed items-center justify-center gap-2.5 rounded-2xl border border-dashed border-lps-edge bg-card p-5 text-[13px] font-semibold text-muted-foreground opacity-70"
            >
              <UploadIcon size={16} />
              Availability lists and price sheets are ingested by Daisy
            </div>
            {fileCount === 0 && (
              <EmptyState art="seed" title="No price lists ingested yet." />
            )}
            {locations.flatMap((location) =>
              location.sources.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-[12px_14px] hover:border-primary"
                >
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <span className="inline-flex size-8 flex-none items-center justify-center rounded-[9px] bg-secondary text-secondary-foreground">
                      <FileIcon size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold">{f.file_path.split('/').pop()}</div>
                      <div className="text-[11px] text-muted-foreground">
                        Ingested {formatDate(f.created_at)}
                        {f.notes ? ` · ${f.notes}` : ''}
                      </div>
                    </div>
                  </a>
                  {multi && (
                    <LocationTag name={String(location.row.values.name ?? '')} head={location.is_head} />
                  )}
                  <button
                    type="button"
                    onClick={() => void removeSource(location, f)}
                    className="cursor-pointer whitespace-nowrap border-none bg-transparent p-0 text-[12px] font-semibold text-destructive underline disabled:opacity-50"
                  >
                    Deactivate
                  </button>
                </div>
              )),
            )}
          </div>
        )}
        </div>
      </div>
    </Shell>
  )
}

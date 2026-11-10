import { useMemo, useState } from 'react'

import type { Chip } from '@/components/workspace/toolbar'
import { REQUEST_STATUS_OPTIONS } from '@/lib/job-requests'
import { DEFAULT_REQUEST_STATUSES, REQUEST_DATE_RANGES } from '@/lib/request-list-state'

/** What the All availability requests / All orders filters read off one record. */
export interface RecordFacts {
  status: string
  /** Its job's status label (`requestStatusLabel`); null once the job is deleted. */
  jobStatus: string | null
  supplier: string
  createdAt: string
  /** One per linked job; null = not set yet. */
  methods: ('pickup' | 'delivery' | null)[]
  /** Everything the search box matches. */
  text: string
}

export interface RecordSelection {
  query: string
  /** As All jobs' Status chip: empty shows nothing; every option shows everything, archived and deleted jobs too. */
  jobStatus: string[]
  status: string[]
  supplier: string[]
  method: string[]
  created: string[]
}

export const METHOD_OPTIONS = ['Pickup', 'Delivery', 'Not set']
const JOB_STATUS_OPTIONS = REQUEST_STATUS_OPTIONS.map((option) => option.label)
const methodLabel = (method: RecordFacts['methods'][number]) =>
  method === 'pickup' ? 'Pickup' : method === 'delivery' ? 'Delivery' : 'Not set'

/** Job status as All jobs' Status; every other chip narrows (empty = all); Created is "the last N days", as on All jobs. */
export function filterRecords<T>(rows: T[], facts: (row: T) => RecordFacts, selection: RecordSelection, now = Date.now()): T[] {
  const words = selection.query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const days = REQUEST_DATE_RANGES.find((range) => range.label === selection.created[0])?.days
  const everyJobStatus = JOB_STATUS_OPTIONS.every((label) => selection.jobStatus.includes(label))
  return rows.filter((row) => {
    const f = facts(row)
    if (!everyJobStatus && !(f.jobStatus != null && selection.jobStatus.includes(f.jobStatus))) return false
    if (selection.status.length && !selection.status.includes(f.status)) return false
    if (selection.supplier.length && !selection.supplier.includes(f.supplier)) return false
    if (selection.method.length && !(f.methods.length ? f.methods : [null]).some((m) => selection.method.includes(methodLabel(m)))) return false
    if (days != null && Date.parse(f.createdAt) < now - days * 86_400_000) return false
    const text = f.text.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

/** The filter state, chips and filtered rows for one of the two record lists. */
export function useRecordFilters<T>(rows: T[], facts: (row: T) => RecordFacts, statusOptions: string[]) {
  const [query, setQuery] = useState('')
  const [jobStatus, setJobStatus] = useState<string[]>(DEFAULT_REQUEST_STATUSES)
  const [status, setStatus] = useState<string[]>([])
  const [supplier, setSupplier] = useState<string[]>([])
  const [method, setMethod] = useState<string[]>([])
  const [created, setCreated] = useState<string[]>([])
  const suppliers = useMemo(() => [...new Set(rows.map((row) => facts(row).supplier))].sort((a, b) => a.localeCompare(b)), [rows, facts])
  const shown = useMemo(() => filterRecords(rows, facts, { query, jobStatus, status, supplier, method, created }), [rows, facts, query, jobStatus, status, supplier, method, created])
  const chips: Chip[] = [
    { label: 'Job status', values: jobStatus, options: JOB_STATUS_OPTIONS, onChange: setJobStatus, allLabel: 'All job statuses', selectAllActions: true, baseline: DEFAULT_REQUEST_STATUSES },
    { label: 'Status', values: status, options: statusOptions, onChange: setStatus, allLabel: 'All statuses' },
    { label: 'Supplier', values: supplier, options: suppliers, onChange: setSupplier, allLabel: 'All suppliers' },
    { label: 'Pickup/Delivery', values: method, options: METHOD_OPTIONS, onChange: setMethod, allLabel: 'Pickup and delivery' },
    { label: 'Created', values: created, options: REQUEST_DATE_RANGES.map((range) => range.label), onChange: setCreated, allLabel: 'All time', single: true },
  ]
  // As on All jobs, "Clear all" returns to how the page opens: the default Job status pick.
  const hasFilters = query !== '' || chips.some((chip) => chip.baseline
    ? chip.values.length !== chip.baseline.length || chip.values.some((value) => !chip.baseline!.includes(value))
    : chip.values.length > 0)
  const clear = () => { setQuery(''); setJobStatus(DEFAULT_REQUEST_STATUSES); setStatus([]); setSupplier([]); setMethod([]); setCreated([]) }
  return { query, setQuery, chips, shown, hasFilters, clear }
}

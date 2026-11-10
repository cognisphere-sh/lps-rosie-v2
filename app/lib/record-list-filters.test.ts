import assert from 'node:assert/strict'
import test from 'node:test'

import { REQUEST_STATUS_OPTIONS } from './job-requests'
import { filterRecords, type RecordFacts, type RecordSelection } from './record-list-filters'
import { DEFAULT_REQUEST_STATUSES } from './request-list-state'

const NOW = Date.parse('2026-11-10T12:00:00Z')
const rows: (RecordFacts & { id: number })[] = [
  { id: 1, status: 'New', jobStatus: 'Availability', supplier: 'Alpha Farm', createdAt: '2026-11-10T08:00:00Z', methods: ['pickup'], text: 'Lake house JR-1 Alpha Farm' },
  { id: 2, status: 'Closed', jobStatus: 'Won', supplier: 'Beta Nursery', createdAt: '2026-10-01T08:00:00Z', methods: ['delivery', null], text: 'Ranch JR-2 Beta Nursery' },
  { id: 3, status: 'Processing', jobStatus: null, supplier: 'Alpha Farm', createdAt: '2026-11-05T08:00:00Z', methods: [], text: 'Office JR-3 Alpha Farm' },
]
const none: RecordSelection = { query: '', jobStatus: REQUEST_STATUS_OPTIONS.map((option) => option.label), status: [], supplier: [], method: [], created: [] }
const ids = (selection: Partial<RecordSelection>) => filterRecords(rows, (row) => row, { ...none, ...selection }, NOW).map((row) => row.id)

test('every job status, and no other selection, keeps every record — deleted jobs too', () => {
  assert.deepEqual(ids({}), [1, 2, 3])
})

test('job status defaults to All jobs: Availability and Committed; none picked shows nothing', () => {
  assert.deepEqual(ids({ jobStatus: DEFAULT_REQUEST_STATUSES }), [1])
  assert.deepEqual(ids({ jobStatus: ['Won'] }), [2])
  assert.deepEqual(ids({ jobStatus: [] }), [])
})

test('status and supplier chips narrow to the picked values', () => {
  assert.deepEqual(ids({ status: ['New', 'Closed'] }), [1, 2])
  assert.deepEqual(ids({ supplier: ['Alpha Farm'] }), [1, 3])
  assert.deepEqual(ids({ supplier: ['Alpha Farm'], status: ['Processing'] }), [3])
})

test('pickup/delivery matches any linked job; no schedule counts as not set', () => {
  assert.deepEqual(ids({ method: ['Delivery'] }), [2])
  assert.deepEqual(ids({ method: ['Not set'] }), [2, 3])
})

test('created is the last N days, as on All jobs', () => {
  assert.deepEqual(ids({ created: ['Today'] }), [1])
  assert.deepEqual(ids({ created: ['Last 7 days'] }), [1, 3])
})

test('search needs every word', () => {
  assert.deepEqual(ids({ query: 'alpha jr-3' }), [3])
  assert.deepEqual(ids({ query: 'beta office' }), [])
})

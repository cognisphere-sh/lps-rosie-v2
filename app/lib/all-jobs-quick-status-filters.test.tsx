import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { afterEach, beforeEach } from 'node:test'
import React, { useEffect, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RequestCardHeader } from '../components/workspace/request-list-card.tsx'
import { JSDOM } from 'jsdom'
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RequestsToolbar, requestAdvancedFilterSummaries } from '../components/workspace/requests-toolbar.tsx'
import type { Chip } from '../components/workspace/toolbar.tsx'
import { DeleteRequestDialog } from '../components/workspace/request-delete.tsx'
import type { JobRequestRow } from './rows.ts'
import { REQUEST_STATUS_OPTIONS, ITEM_STATUS_OPTIONS } from './job-requests.ts'
import { buildRequestFilterQuery, buildRequestListUrl, normalizeStoredRequestStatusLabels } from './request-list-state.ts'

const statuses = REQUEST_STATUS_OPTIONS.map((o) => o.label)
const items = ITEM_STATUS_OPTIONS.map((o) => o.label)
const defaults = ['Availability', 'Committed']
const customerName = 'Example customer with an exceptionally long company name — synthetic only'
let dom: JSDOM
beforeEach(() => {
  dom = new JSDOM('<html><body></body></html>', { url: 'http://localhost/requests' })
  const win = dom.window
  for (const [key, value] of Object.entries({ window: win, self: win, document: win.document, navigator: win.navigator,
    HTMLElement: win.HTMLElement, Node: win.Node, MouseEvent: win.MouseEvent, getComputedStyle: win.getComputedStyle,
    requestAnimationFrame: (fn: FrameRequestCallback) => setTimeout(() => fn(Date.now()), 0),
    cancelAnimationFrame: clearTimeout, IS_REACT_ACT_ENVIRONMENT: true })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  }
  Object.defineProperty(win.HTMLElement.prototype, 'attachEvent', { value() {}, configurable: true })
  Object.defineProperty(win.HTMLElement.prototype, 'detachEvent', { value() {}, configurable: true })
})
afterEach(() => { cleanup(); dom.window.close() })

function Harness({ mobile = false, saved = defaults }: { mobile?: boolean; saved?: string[] }) {
  const [status, setStatus] = useState(() => normalizeStoredRequestStatusLabels(saved, REQUEST_STATUS_OPTIONS, defaults))
  const [item, setItem] = useState(items)
  const [customer, setCustomer] = useState<string[]>([])
  const [created, setCreated] = useState<string[]>([])
  const [updated, setUpdated] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const chips: Chip[] = [
    { label: 'Status', values: status, options: statuses, onChange: setStatus, allLabel: 'All statuses', selectAllActions: true },
    { label: 'Item status', values: item, options: items, onChange: setItem, allLabel: 'All item statuses', selectAllActions: true },
    { label: 'Customer', values: customer, options: [customerName], onChange: setCustomer, allLabel: 'All customers' },
    { label: 'Created', values: created, options: ['Today', 'Last 7 days', 'Last 14 days', 'Last 30 days'], onChange: setCreated, allLabel: 'All time', single: true },
    { label: 'Updated', values: updated, options: ['Today', 'Last 7 days', 'Last 14 days', 'Last 30 days'], onChange: setUpdated, allLabel: 'All time', single: true },
  ]
  const filter = buildRequestFilterQuery({ status, itemStatus: mobile ? [] : item, itemStatusEmptyMeansNone: !mobile,
    customer, created, updated, customerIds: new Map([[customerName, 900001]]), requestStatusOptions: REQUEST_STATUS_OPTIONS, itemStatusOptions: ITEM_STATUS_OPTIONS })
  useEffect(() => { window.sessionStorage.setItem('lps.requests.visit.v1', JSON.stringify({ status, itemStatus: item, customer, created, updated, query, page: 1, explicitItemStatusSelection: true })) }, [status, item, customer, created, updated, query])
  return <>
    <RequestsToolbar salesStatusFilters resolvedMobile={mobile} placeholder="Search plants, customers, JR-…"
      query={query} onQuery={setQuery} chips={chips} statusBaseline={defaults} controls={!mobile && <button>Expand all</button>}
      rightActions={<button>New job</button>} hasFilters onClear={() => { setStatus(defaults); if (!mobile) setItem(items); setCustomer([]); setCreated([]); setUpdated([]); setQuery('') }} summary=""
      pagination={{ page: 2, pageCount: 3, onPage: () => {} }} />
    <output data-testid="query">{buildRequestListUrl(filter, query, 2)}</output>
  </>
}
// While the modal is open its background trigger is correctly inert/aria-hidden.
const advanced = () => document.querySelector<HTMLButtonElement>('button[aria-controls="request-filter-surface"]')!
const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(advanced())
  return within(document.body).getByRole('dialog', { name: 'Advanced filters' })
}
const params = () => new URL(within(document.body).getByTestId('query').textContent!, 'http://localhost').searchParams

test('mobile quick choices are text only, retain independent pressed state and keyboard full reset', async () => {
  const user = userEvent.setup({ document })
  for (const saved of [['Won'], ['Lost'], ['Lost', 'Won'], statuses, []]) {
    const view = render(<Harness mobile saved={saved} />)
    const group = view.getByRole('group', { name: 'Sales status' })
    const buttons = within(group).getAllByRole('button')
    assert.equal(buttons.length, 5)
    assert.deepEqual(buttons.slice(0, 4).map((b) => b.textContent), ['Quote', 'Avail', 'Committed', 'Won'])
    for (const label of ['Quote', 'Availability', 'Committed', 'Won']) {
      const button = within(group).getByRole('button', { name: label })
      assert.equal(button.getAttribute('aria-pressed'), String(saved.includes(label)))
      assert.equal(button.querySelector('svg,input,[aria-hidden]'), null)
      assert.doesNotMatch(button.textContent!, /✓|☐|☑/)
      assert.match(button.className, /min-h-11/)
    }
    const clear = within(group).getByRole('button', { name: 'Clear all' })
    assert.equal(clear.textContent, '')
    assert.equal(clear.title, 'Clear all')
    assert.match(clear.className, /size-11/)
    clear.focus()
    await user.keyboard('{Enter}')
    assert.equal(params().get('status'), 'availability,committed')
    const won = within(group).getByRole('button', { name: 'Won' })
    won.focus()
    await user.keyboard(' ')
    assert.equal(params().get('status'), 'availability,committed,closed_won')
    assert.equal(within(group).getByRole('button', { name: 'Availability' }).getAttribute('aria-pressed'), 'true')
    clear.focus()
    await user.keyboard(' ')
    assert.equal(params().get('status'), 'availability,committed')
    view.unmount()
  }
})

test('compact card is explicit mobile-only opt-in: ref, stage, total and Rosie, then the title, then date and mode; no per-card count', () => {
  const request: JobRequestRow = { id: 900001, name: 'Synthetic long garden name', status: 'committed', customer: null,
    billing: { address: null, city: null, state: null, zip: null }, shipping: { address: null, city: null, state: null, zip: null },
    noteForCustomer: null, notes: [], noteInternal: null, itemCount: 78,
    statusCounts: { pending: 0, available: 0, diff_size_sub: 0, unavailable: 0 }, lineTotal: 1234567.89,
    supplierLinks: [], items: [], createdAt: '2026-11-10T12:00:00Z', updatedAt: '2026-11-10T12:00:00Z' }
  const props = { request, expanded: false, onToggle: () => {}, onDelete: () => {}, onSaved: () => {} }
  for (const expectedInstallDate of [null, '2026-11-19']) {
    const view = render(<RequestCardHeader {...props} request={{ ...request, expectedInstallDate }} mobile compactMobile />)
    const head = view.container.querySelector('[data-request-card-head]')!
    const [summary, title, facts] = [...head.children] as HTMLElement[]
    // Row 1: ref, stage, total, Rosie.
    assert.ok(summary.hasAttribute('data-job-compact-summary'))
    assert.equal(summary.firstElementChild!.textContent, 'JR-900001')
    assert.ok(summary.textContent!.includes('Committed'))
    assert.match(summary.textContent!, /\$1,234,567\.89/)
    assert.ok(within(summary).getByRole('button', { name: 'Chat with Rosie about JR-900001' }))
    // Row 2: the name, opening the job, with its editor.
    assert.ok(title.querySelector('a[href="/jobs?jr=900001"]'))
    assert.ok(title.querySelector('[data-job-name-editor]'))
    // Row 3: date and mode.
    assert.ok(facts.hasAttribute('data-job-compact-facts'))
    assert.ok(facts.querySelector('input[aria-label="Edit EDD"]'))
    assert.ok(facts.querySelector('select[aria-label="Pickup or delivery"]'))
    assert.match(facts.textContent!, expectedInstallDate ? /Thu, 11\/19/ : /Set date/)
    assert.match(facts.textContent!, /Set mode/)
    assert.doesNotMatch(head.textContent!, /78 items/)
    view.unmount()
  }
  const normalDesktop = renderToStaticMarkup(<RequestCardHeader {...props} mobile={false} />)
  assert.equal(renderToStaticMarkup(<RequestCardHeader {...props} mobile={false} compactMobile />), normalDesktop)
  assert.match(normalDesktop, /78<!-- --> items|78 items|78/)
  const legacy = render(<RequestCardHeader {...props} mobile />)
  assert.equal(legacy.container.querySelector('[data-job-compact-summary]'), null)
  assert.match(legacy.container.textContent!, /78 items/)
  assert.match(readFileSync(new URL('../app/(workspace)/requests/page.tsx', import.meta.url), 'utf8'), /<RequestCard compactMobile/)
})

test('four independent quick statuses preserve restored Lost-only and mixed Lost/Won; keyboard and whole-five controls keep the same set', async () => {
  const user = userEvent.setup({ document })
  const view = render(<Harness saved={['Lost']} />)
  const group = view.getByRole('group', { name: 'Sales status' })
  assert.deepEqual(within(group).getAllByRole('button').map((b) => b.textContent?.replace('✓', '')), ['Quote', 'Avail', 'Committed', 'Won'])
  assert.ok(within(group).getAllByRole('button').every((b) => b.getAttribute('aria-pressed') === 'false'))
  assert.match(advanced().getAttribute('aria-label')!, /1 active: Lost/)
  assert.ok(view.getByText('Lost included · Advanced filters'))
  assert.equal(params().get('status'), 'closed_lost')
  const won = within(group).getByRole('button', { name: 'Won' })
  won.focus()
  await user.keyboard('{Enter}')
  assert.equal(params().get('status'), 'closed_lost,closed_won')
  await user.keyboard(' ')
  assert.equal(params().get('status'), 'closed_lost')
  const dialog = await open(user)
  assert.equal(document.activeElement, within(dialog).getByRole('button', { name: 'Close advanced filters' }))
  assert.equal(within(dialog).getAllByRole('checkbox', { name: 'Lost' }).length, 1)
  assert.equal((within(dialog).getByRole('checkbox', { name: 'Lost' }) as HTMLInputElement).checked, true)
  for (const label of ['Quote', 'Availability', 'Committed', 'Won']) assert.equal(within(dialog).queryByRole('checkbox', { name: label }), null)
  await user.click(within(dialog).getByRole('button', { name: 'Select all five Sales statuses' }))
  assert.equal(params().get('status'), 'quoted,availability,committed,closed_won,closed_lost')
  assert.ok([...group.querySelectorAll('button')].every((b) => b.getAttribute('aria-pressed') === 'true'))
  await user.click(within(dialog).getByRole('button', { name: 'Deselect all five Sales statuses' }))
  assert.equal(params().get('status'), 'none')
  assert.ok(within(dialog).getByText('No statuses selected'))
  await user.keyboard('{Escape}')
  await waitFor(() => assert.equal(document.activeElement, advanced()))
  await user.click(view.getByRole('button', { name: 'Clear all' }))
  assert.equal(params().get('status'), 'availability,committed')
  assert.equal(within(group).getByRole('button', { name: 'Availability' }).getAttribute('aria-pressed'), 'true')
  assert.equal(within(group).getByRole('button', { name: 'Quote' }).getAttribute('aria-pressed'), 'false')
  assert.equal(advanced().getAttribute('aria-label'), 'Advanced filters')
})

test('restored Won/mixed/all/none stay canonical and selected without layout-side resets or query/page changes', () => {
  for (const saved of [['Won'], ['Lost'], ['Lost', 'Won'], statuses, []]) {
    const view = render(<Harness saved={saved} />)
    for (const label of ['Quote', 'Availability', 'Committed', 'Won']) {
      assert.equal(view.getByRole('button', { name: label }).getAttribute('aria-pressed'), String(saved.includes(label)))
    }
    const expected = saved.length ? saved.map((label) => REQUEST_STATUS_OPTIONS.find((o) => o.label === label)!.value).join(',') : 'none'
    assert.equal(params().get('status'), expected)
    assert.equal(params().get('page'), '2')
    assert.equal(params().get('q'), '')
    assert.deepEqual(JSON.parse(window.sessionStorage.getItem('lps.requests.visit.v1')!).status, saved)
    view.unmount()
  }
})

test('nested badge counts effective groups, parked Item is absent/ignored on mobile and survives mobile reset', async () => {
  const user = userEvent.setup({ document })
  const view = render(<Harness />)
  assert.equal(advanced().getAttribute('aria-label'), 'Advanced filters')
  let dialog = await open(user)
  const itemGroup = within(dialog).getByText('Item status', { selector: 'legend' }).closest('fieldset')!
  await user.click(within(itemGroup).getByRole('button', { name: 'Deselect all' }))
  assert.equal(params().get('itemStatus'), 'none')
  assert.match(advanced().getAttribute('aria-label')!, /1 active: Item status: none/)
  await user.click(within(dialog).getByRole('checkbox', { name: customerName }))
  for (const label of ['Created', 'Updated']) {
    const fieldset = within(dialog).getByText(label, { selector: 'legend' }).closest('fieldset')!
    await user.click(within(fieldset).getByRole('radio', { name: 'Last 14 days' }))
  }
  assert.match(advanced().getAttribute('aria-label')!, /4 active/)
  assert.equal(params().get('customer'), '900001')
  assert.equal(params().get('created'), '14')
  assert.equal(params().get('updated'), '14')
  await user.keyboard('{Escape}')
  view.rerender(<Harness mobile />)
  assert.match(advanced().getAttribute('aria-label')!, /3 active/)
  assert.equal(params().has('itemStatus'), false)
  dialog = await open(user)
  assert.equal(within(dialog).queryByText('Item status'), null)
  await user.click(within(dialog).getByRole('button', { name: 'Clear all filters' }))
  assert.equal(advanced().getAttribute('aria-label'), 'Advanced filters')
  await user.keyboard('{Escape}')
  view.rerender(<Harness />)
  assert.equal(params().get('itemStatus'), 'none')
  assert.match(advanced().getAttribute('aria-label')!, /1 active/)
  dialog = await open(user)
  const item = within(dialog).getByText('Item status', { selector: 'legend' }).closest('fieldset')!
  await user.click(within(item).getByRole('button', { name: 'Select all' }))
  assert.equal(params().has('itemStatus'), false)
  assert.equal(advanced().getAttribute('aria-label'), 'Advanced filters')
  const lost = within(dialog).getByRole('checkbox', { name: 'Lost' })
  await user.click(lost)
  assert.equal(document.activeElement, lost)
  assert.match(advanced().getAttribute('aria-label')!, /1 active: Lost/)
  await user.keyboard('{Escape}')
  assert.ok(view.getByRole('button', { name: 'Expand all' }))
  assert.ok(view.getByRole('button', { name: 'New job' }))
  assert.ok(view.getByText('Page 2 of 3'))
})

test('opted-in breakpoint crossings never steal focus from the real whole-request Delete dialog', async () => {
  const request: JobRequestRow = { id: 900001, name: 'Synthetic job', status: 'quoted', customer: null,
    billing: { address: null, city: null, state: null, zip: null }, shipping: { address: null, city: null, state: null, zip: null },
    noteForCustomer: null, notes: [], noteInternal: null, itemCount: 0,
    statusCounts: { pending: 0, available: 0, diff_size_sub: 0, unavailable: 0 }, lineTotal: 0,
    supplierLinks: [], items: [], createdAt: '2026-11-10T12:00:00Z', updatedAt: '2026-11-10T12:00:00Z' }
  function WithDelete({ mobile }: { mobile: boolean }) {
    const returnFocus = useRef<HTMLElement | null>(null)
    return <><Harness mobile={mobile} saved={['Lost', 'Won']} /><DeleteRequestDialog request={request} busy={false} error=""
      returnFocus={returnFocus} onCancel={() => {}} onConfirm={() => {}} /></>
  }
  const user = userEvent.setup({ document })
  const view = render(<WithDelete mobile={false} />)
  const cancel = view.getByRole('button', { name: 'Cancel' })
  assert.equal(document.activeElement, cancel)
  for (const mobile of [true, false, true]) {
    view.rerender(<WithDelete mobile={mobile} />)
    await waitFor(() => assert.equal(document.activeElement, cancel))
    await user.tab({ shift: true })
    assert.equal(document.activeElement, view.getByRole('button', { name: 'Delete permanently' }))
    await user.tab()
    assert.equal(document.activeElement, cancel)
  }
})

test('selected All jobs quick labels use paired secondary foreground, not low-contrast primary ink', () => {
  const view = render(<Harness />)
  for (const label of defaults) {
    const button = view.getByRole('button', { name: label })
    assert.equal(button.getAttribute('aria-pressed'), 'true')
    assert.ok(button.classList.contains('bg-secondary'))
    assert.ok(button.classList.contains('text-secondary-foreground'))
    assert.equal(button.classList.contains('text-primary'), false)
    assert.match(button.textContent!, /✓/)
  }
  const off = view.getByRole('button', { name: 'Quote' })
  assert.ok(off.classList.contains('text-muted-foreground'))
  assert.equal(off.getAttribute('aria-pressed'), 'false')
})

test('All jobs Advanced scrolls only choices, keeping header and reset outside the keyboard-focus scrollport', async () => {
  const user = userEvent.setup({ document })
  render(<Harness mobile saved={['Lost', 'Won']} />)
  const dialog = await open(user)
  const header = dialog.firstElementChild as HTMLElement
  const body = dialog.children[1] as HTMLElement
  const footer = dialog.lastElementChild as HTMLElement
  assert.match(dialog.className, /flex flex-col overflow-y-hidden/)
  assert.doesNotMatch(header.className, /\bsticky\b/)
  assert.match(header.className, /flex-none/)
  assert.match(body.className, /min-h-0 overflow-y-auto overscroll-contain/)
  assert.match(footer.className, /flex-none/)
  assert.ok(footer.contains(within(dialog).getByRole('button', { name: 'Clear all filters' })))
  assert.equal(body.contains(within(dialog).getByRole('button', { name: 'Close advanced filters' })), false)
  await user.tab({ shift: true })
  assert.equal(document.activeElement, within(dialog).getByRole('button', { name: 'Clear all filters' }))
  await user.tab()
  await user.tab()
  assert.equal(document.activeElement, within(dialog).getByRole('checkbox', { name: 'Lost' }))
  await user.tab()
  assert.equal(document.activeElement, within(dialog).getByRole('button', { name: 'Select all five Sales statuses' }))
})

test('Advanced all-seven Item baseline ignores explicit primary differences and honors every nested group', () => {
  const noop = () => {}
  const chips: Chip[] = [
    { label: 'Status', values: ['Quote', 'Won'], options: statuses, onChange: noop, allLabel: '' },
    { label: 'Item status', values: items, options: items, onChange: noop, allLabel: '' },
  ]
  assert.deepEqual(requestAdvancedFilterSummaries(chips, false), [])
  chips[0].values.push('Lost')
  chips[1].values = items.slice(1)
  assert.equal(requestAdvancedFilterSummaries(chips, false).length, 2)
  assert.deepEqual(requestAdvancedFilterSummaries(chips, true), ['Lost'])
})

test('All jobs opt-in leaves sibling RequestsToolbar callers and generic Toolbar intact', () => {
  const chips: Chip[] = [{ label: 'Status', values: ['New'], options: ['New', 'Closed'], onChange: () => {}, allLabel: 'All statuses' }]
  const view = render(<RequestsToolbar resolvedMobile={false} placeholder="Search" query="" onQuery={() => {}} chips={chips}
    statusBaseline={[]} controls={null} hasFilters={false} onClear={() => {}} summary="" />)
  assert.equal(view.queryByRole('group', { name: 'Sales status' }), null)
  assert.ok(view.getByRole('button', { name: 'New' }))
  assert.equal(view.queryByRole('button', { name: /Advanced filters/ }), null)
  for (const route of ['orders', 'availability']) {
    const src = readFileSync(new URL(`../app/(workspace)/requests/${route}/page.tsx`, import.meta.url), 'utf8')
    assert.doesNotMatch(src, /salesStatusFilters/)
  }
})

test('open/close only affects surface state; breakpoint crossing tears down portal and preserves quick selections', async () => {
  const user = userEvent.setup({ document })
  const view = render(<Harness saved={['Lost', 'Won']} />)
  const before = params().toString()
  let dialog = await open(user)
  const close = within(dialog).getByRole('button', { name: 'Close advanced filters' })
  close.focus()
  await user.tab({ shift: true })
  assert.equal(document.activeElement, within(dialog).getByRole('button', { name: 'Clear all filters' }))
  await user.tab()
  assert.equal(document.activeElement, close)
  fireEvent.pointerDown(document.querySelector('[data-request-filter-backdrop]')!)
  await waitFor(() => assert.equal(document.querySelector('[data-request-filter-portal]'), null))
  assert.equal(params().toString(), before)
  dialog = await open(user)
  view.rerender(<Harness mobile />)
  await waitFor(() => assert.equal(document.querySelector('[data-request-filter-portal]'), null))
  assert.equal(document.body.style.overflow, '')
  assert.equal(view.getByRole('button', { name: 'Won' }).getAttribute('aria-pressed'), 'true')
  assert.match(advanced().getAttribute('aria-label')!, /Lost/)
  await waitFor(() => assert.equal(document.activeElement, view.getByRole('textbox')))
  view.rerender(<Harness />)
  assert.equal(params().toString(), before)
})

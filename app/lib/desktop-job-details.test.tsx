import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { afterEach, beforeEach } from 'node:test'
import React, { useEffect, useRef, useState } from 'react'
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { JSDOM } from 'jsdom'

import { DemandSummary } from '../components/workspace/demand-summary.tsx'
import { SummaryStrip } from '../components/workspace/partner-summary-strip.tsx'
import { ITEM_STATUS_OPTIONS } from './job-requests.ts'
import { EditableText, EditableTextarea } from '../components/workspace/editable.tsx'
import { FocusedJobRecord } from '../components/workspace/focused-job-record.tsx'
import { FocusedJobsRailRow } from '../components/workspace/focused-jobs-rail.tsx'
import { DeleteRequestDialog, requestDeletionCounts } from '../components/workspace/request-delete.tsx'
import { StatusPill } from '../components/workspace/job-request.tsx'
import { Markdown } from '../components/workspace/chat-kit.tsx'
import { RequestCard, RequestCardHeader, focusConnectedJobNameTrigger } from '../components/workspace/request-list-card.tsx'
import {
  balancedHeaderGeometry,
  structuredJobIdentityLine,
} from './job-identity.ts'
import { contactNames } from './customers.ts'
import { jobInboxRowAriaLabel, orderJobInbox, type JobInboxRow } from './job-inbox.ts'
import type { JobRequestRow } from './rows.ts'
import { onOpenAvailabilityRequest } from './chat-bus.ts'

let dom: JSDOM
const originalFetch = globalThis.fetch

beforeEach(() => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/jobs?jr=19' })
  const win = dom.window
  Object.defineProperty(win.HTMLElement.prototype, 'attachEvent', { configurable: true, value() {} })
  Object.defineProperty(win.HTMLElement.prototype, 'detachEvent', { configurable: true, value() {} })
  for (const [key, value] of Object.entries({
    window: win,
    self: win,
    document: win.document,
    navigator: win.navigator,
    HTMLElement: win.HTMLElement,
    HTMLButtonElement: win.HTMLButtonElement,
    Node: win.Node,
    MouseEvent: win.MouseEvent,
    KeyboardEvent: win.KeyboardEvent,
    CustomEvent: win.CustomEvent,
    getComputedStyle: win.getComputedStyle,
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(callback, 0),
    IS_REACT_ACT_ENVIRONMENT: true,
  })) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
})

afterEach(() => {
  cleanup()
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: originalFetch })
  dom.window.close()
})

function request(overrides: Partial<JobRequestRow> = {}): JobRequestRow {
  return {
    id: 19,
    name: 'Oak Grove Rd. planting',
    status: 'quoted',
    customer: {
      type: null,
      id: 4,
      name: 'Urban Landscape Group',
      rosieThreadId: 'customer-johnathan',
      contacts: [{ id: 6, name: 'Johnathan', email: 'johnathan@example.com', phone: '+1 512 555 0100', designation: null, notes: null }],
    },
    billing: { address: '401 Billing Ave', city: 'Austin', state: 'TX', zip: '78701' },
    shipping: { address: '16202 Oak Grove Rd.', city: 'Buda', state: 'TX', zip: '78610' },
    noteForCustomer: "Use the south entrance.\n\nShare delivery updates.",
    notes: [{ kind: 'customer', stamp: '2026-09-01 09:00', text: 'Use the south entrance.' }],
    noteInternal: 'Call before loading.',
    itemCount: 0,
    statusCounts: { pending: 0, available: 0, substituted: 0, unavailable: 0 },
    lineTotal: 0,
    supplierLinks: [],
    items: [],
    createdAt: '2026-09-01T12:00:00Z',
    updatedAt: '2026-09-01T13:00:00Z',
    ...overrides,
  }
}

/** The live focused Job header: the stacked request card head /jobs renders. */
function stackedHeader(value: JobRequestRow, mobile: boolean) {
  return <RequestCardHeader request={value} mobile={mobile} expanded onToggle={() => undefined}
    onDelete={() => undefined} onSaved={() => undefined} showActions={false} stacked />
}

test('collapsed, expanded and mobile job cards show adjacent created/install dates without fulfillment', () => {
  for (const [mobile, expanded] of [[false, false], [false, true], [true, false], [true, true]]) {
    const view = render(
      <RequestCard request={request({ expectedInstallDate: '2026-09-20', fulfillmentMethod: 'delivery' })}
        expanded={expanded} mobile={mobile} selected={new Set()} version={0}
        onToggle={() => {}} onSelect={() => {}} onDelete={() => {}} onDeleteItem={() => {}} onSaved={() => {}} />,
    )
    const head = view.container.querySelector('[data-request-card-head]')!
    assert.deepEqual([...head.querySelectorAll('[data-job-metadata] dd')].map((node) => node.textContent), ['Sun, 09/20'])
    assert.ok(head.querySelector('[data-job-metadata]')?.parentElement?.querySelector('a[href="/jobs?jr=19"]'))
    assert.equal(view.container.querySelector('[data-compact-job-details]'), null)
    view.unmount()
  }
})

const sourcingMarkdown = '**<u>Austin Plant Supply</u>**\n$105 · 15 G · Qty 12 · [AR-42](ar:42) · Pending\n\n**<u>Acosta</u>**\n$98 · Qty 20 · Completed · Selected by Chris'
const sourcingItem = {
  id: 51, name: 'Live Oak', size: '15 G', quantity: 12, availableQuantity: null,
  unitPrice: 105, total: 1260, status: 'pending', notes: [], noteForCustomer: '**Customer note stays plain**', noteInternal: sourcingMarkdown, updatedAt: null,
}

for (const mobile of [false, true]) {
  test(`focused Job ${mobile ? 'mobile' : 'desktop'} renders item and job sourcing Markdown with usable AR links`, () => {
    const opened: number[] = []
    const stop = onOpenAvailabilityRequest((id) => opened.push(id))
    const view = render(<FocusedJobRecord request={request({ items: [sourcingItem], itemCount: 1, noteInternal: sourcingMarkdown })}
      mobile={mobile} version={0} onSaved={() => {}} />)
    // Phones draw the lines as cards; desktop as the table.
    const table = view.container.querySelector<HTMLElement>(mobile ? '[data-request-line-cards]' : '[data-request-line-table]')!
    if (mobile) fireEvent.click(within(table).getByRole('button', { name: 'More' }))
    assert.deepEqual([...table.querySelectorAll('strong > u')].map((node) => node.textContent), ['Austin Plant Supply', 'Acosta'])
    assert.equal(table.querySelectorAll('hr').length, 0)
    assert.equal(table.querySelector('table'), null)
    assert.ok(within(table).getByText('**Customer note stays plain**'))
    const ar = within(table).getByRole('button', { name: 'AR-42' })
    assert.equal(ar.parentElement?.closest('button'), null)
    fireEvent.click(ar)
    assert.deepEqual(opened, [42])
    assert.equal(table.querySelector('.lps-pop'), null)
    assert.ok(within(table).getByRole('button', { name: /Edit internal note for Live Oak/ }).classList.contains('sr-only'))

    fireEvent.click(view.getByRole('button', { name: 'Job details & notes' }))
    const details = view.container.querySelector<HTMLElement>('[data-compact-job-details]')!
    assert.equal(details.querySelectorAll('strong > u').length, 2)
    assert.equal(details.querySelectorAll('hr').length, 0)
    assert.ok(within(details).getByRole('button', { name: 'Edit job internal note' }))
    stop()
  })
}

test('job and item sourcing editors preserve raw Markdown and save it through their own fields', async () => {
  const writes: Array<{ table: string; id: number; column: string; value: string }> = []
  globalThis.fetch = async (_input, init) => {
    writes.push(JSON.parse(String(init?.body)))
    return Response.json({ ok: true })
  }
  const user = userEvent.setup({ document })
  let saved = 0
  const initial = request({ items: [sourcingItem], itemCount: 1, noteInternal: sourcingMarkdown })
  const view = render(<FocusedJobRecord request={initial} mobile={false} version={0} onSaved={() => { saved++ }} />)
  await user.click(view.getByRole('button', { name: 'Job details & notes' }))
  await user.click(view.getByRole('button', { name: 'Edit job internal note' }))
  const jobInput = view.getByRole('textbox', { name: 'Edit job internal note' }) as HTMLTextAreaElement
  assert.equal(jobInput.value, sourcingMarkdown)
  await user.keyboard('{Escape}')
  assert.equal(writes.length, 0)
  await user.click(view.getByRole('button', { name: 'Edit job internal note' }))
  const edited = '**<u>Austin Plant Supply</u>**\n$110 · Qty 15 · Follow-up'
  const editor = view.getByRole('textbox', { name: 'Edit job internal note' })
  await user.clear(editor)
  await user.type(editor, edited)
  await user.keyboard('{Control>}{Enter}{/Control}')
  await waitFor(() => assert.equal(saved, 1))
  assert.deepEqual(writes[0], { table: 'job_requests', id: 19, column: 'note_internal', value: edited })
  view.rerender(<FocusedJobRecord request={{ ...initial, noteInternal: edited }} mobile={false} version={0} onSaved={() => { saved++ }} />)
  const details = view.container.querySelector<HTMLElement>('[data-compact-job-details]')!
  assert.equal(details.querySelector('strong > u')?.textContent, 'Austin Plant Supply')
  assert.ok(within(details).getByText('$110 · Qty 15 · Follow-up'))

  const table = view.container.querySelector<HTMLElement>('[data-request-line-table]')!
  await user.click(within(table).getByText('Acosta'))
  assert.equal(table.querySelector('.lps-pop'), null)
  const itemInput = within(table).getByRole('textbox', { name: /Edit internal note for Live Oak/ }) as HTMLTextAreaElement
  assert.equal(itemInput.value, sourcingMarkdown)
  await user.clear(itemInput)
  await user.type(itemInput, edited)
  fireEvent.blur(itemInput)
  await waitFor(() => assert.equal(saved, 2))
  assert.deepEqual(writes[1], { table: 'job_request_items', id: 51, column: 'note_internal', value: edited })
})

test('Markdown renders separators and safe underline without executing arbitrary HTML or formatting fenced code', () => {
  const view = render(<Markdown text={'**<u>Supplier</u>**\n----\n<u onclick="alert(1)">Unsafe</u>\n<img src=x onerror="alert(1)">\n[unsafe](javascript:alert(1))\n```text\n**<u>Literal</u>**\n----\n```'} />)
  assert.equal(view.container.querySelectorAll('strong > u').length, 1)
  assert.equal(view.container.querySelectorAll('hr').length, 1)
  assert.equal(view.container.querySelector('img, script, [onclick], [onerror], a[href^="javascript:"]'), null)
  assert.match(view.container.textContent ?? '', /<u onclick="alert\(1\)">Unsafe<\/u>/)
  assert.equal(view.container.querySelector('pre code')?.textContent, '**<u>Literal</u>**\n----')
})

test('structured identity is exact nonblank Company | Job/Site | Contact values with honest omission', () => {
  const exact = structuredJobIdentityLine(request())
  assert.equal(exact, 'Urban Landscape Group | Oak Grove Rd. planting | Johnathan')
  assert.doesNotMatch(exact, /(?:Contractor|Company|Job|Contact)\s*:/i)
  assert.equal(structuredJobIdentityLine(request({
    id: 34,
    name: 'Ox Eye Phase II',
    customer: { ...request().customer!, name: 'Land Water Light', contacts: [{ id: 1, name: 'Dior Goodwin', email: null, phone: null, designation: null, notes: null }] },
  })), 'Land Water Light | Ox Eye Phase II | Dior Goodwin')
  assert.equal(structuredJobIdentityLine(request({
    id: 36,
    name: '803 Redbud',
    customer: { ...request().customer!, name: 'Outdoor Renovations', contacts: [{ id: 1, name: 'Kyle Stoutenger', email: null, phone: null, designation: null, notes: null }] },
  })), 'Outdoor Renovations | 803 Redbud | Kyle Stoutenger')

  const blank = request({ name: '  ' })
  assert.equal(structuredJobIdentityLine(blank), 'Urban Landscape Group | Johnathan')
  const hostile: JobRequestRow = {
    ...blank,
    customer: { ...blank.customer!, name: '  ', contacts: [{ id: 1, name: ' Johnathan ', email: null, phone: null, designation: null, notes: null }] },
    shipping: { address: 'must not infer site', city: 'Buda', state: 'TX', zip: '78610' },
    createdAt: '2026-09-01T12:00:00Z',
    updatedAt: '2026-09-01T13:00:00Z',
    billing: { address: 'must never become identity', city: 'Austin', state: 'TX', zip: null },
    noteInternal: 'Install date 9/8; pickup; PO-44',
  }
  assert.equal(structuredJobIdentityLine(hostile), 'Johnathan')
  assert.equal(structuredJobIdentityLine({ ...blank, customer: null }), '')
})

test('full job names keep the customer or company prefix once in headers and inbox labels', () => {
  for (const name of ['Urban Landscape Group | Oak Grove', 'Johnathan | 12 Live Oaks', 'Urban Landscape Group']) {
    const value = request({ name })
    assert.equal(structuredJobIdentityLine(value), name)
    const inbox: JobInboxRow = {
      id: value.id, name, status: value.status, customer: null,
      customerCompany: value.customer!.name, customerContact: contactNames(value.customer),
      createdAt: null, updatedAt: null, thread: null,
    }
    const aria = jobInboxRowAriaLabel(orderJobInbox([inbox])[0], 'Quote')
    assert.equal(aria.split(name).length - 1, 1)
    for (const mobile of [false, true]) {
      const view = render(stackedHeader(value, mobile))
      assert.equal(view.getByRole('button', { name: 'Edit job name for JR-19' }).textContent, name)
      assert.equal(view.container.textContent!.split(name).length - 1, 1)
      view.unmount()
    }
    const card = render(<RequestCard request={value} expanded selected={new Set()} version={0}
      onToggle={() => {}} onSelect={() => {}} onDelete={() => {}} onDeleteItem={() => {}} onSaved={() => {}} mobile={false} />)
    const link = card.getByRole('link', { name: `Open JR-19 — ${name}` })
    assert.equal(link.textContent, `JR-19 - ${name}`)
    card.unmount()
  }
  assert.equal(structuredJobIdentityLine(request({ name: 'Urban | Oak Grove' })),
    'Urban Landscape Group | Urban | Oak Grove | Johnathan')
  assert.equal(structuredJobIdentityLine(request({ name: 'Jane Smith | Oak Grove', customer: null })),
    'Jane Smith | Oak Grove')
})

test('balanced geometry helper keeps symmetric flanks around a bounded identity', () => {
  for (const viewport of [900, 1024, 1440]) {
    const focusedWidth = viewport - 292
    const focused = balancedHeaderGeometry(focusedWidth)
    const expanded = balancedHeaderGeometry(viewport, 44)
    assert.ok(focused)
    assert.ok(expanded)
    for (const geometry of [focused, expanded]) {
      assert.ok(geometry.flank >= 44)
      assert.ok(geometry.identity > 0)
      assert.equal(geometry.edge * 2 + geometry.flank * 2 + geometry.identity, geometry.width)
      assert.equal(geometry.identityCenter, geometry.width / 2)
    }
  }
  assert.equal(balancedHeaderGeometry(87), null)
})

test('focused header, expanded desktop card and Active Jobs rail share exact stored identity while Job editor stays atomic', () => {
  const value = request({
    id: 34,
    name: 'Ox Eye Phase II',
    customer: { ...request().customer!, name: 'Land Water Light', contacts: [{ id: 1, name: 'Dior Goodwin', email: null, phone: null, designation: null, notes: null }] },
  })
  const expected = 'Land Water Light | Ox Eye Phase II | Dior Goodwin'

  let view = render(stackedHeader(value, false))
  assert.equal(view.getByRole('button', { name: 'Edit job name for JR-34' }).textContent, 'Ox Eye Phase II')
  assert.ok(view.getByText('Land Water Light'))
  view.unmount()

  view = render(<RequestCard request={value} expanded selected={new Set()} version={0} onToggle={() => undefined} onSelect={() => undefined} onDelete={() => undefined} onDeleteItem={() => undefined} onSaved={() => undefined} mobile={false} />)
  assert.equal(view.getByRole('link', { name: 'Open JR-34 — Land Water Light — Ox Eye Phase II' }).textContent, 'JR-34 - Land Water Light - Ox Eye Phase II')
  assert.ok(view.getByRole('button', { name: 'Edit job name for JR-34' }))
  view.unmount()

  const inbox: JobInboxRow = {
    id: 34, name: value.name, status: value.status, customer: 'legacy must stay unused',
    customerCompany: value.customer?.name ?? null, customerContact: contactNames(value.customer),
    createdAt: value.createdAt, updatedAt: value.updatedAt, thread: null,
  }
  const row = orderJobInbox([inbox])[0]
  const aria = jobInboxRowAriaLabel(row, 'Quote')
  view = render(<FocusedJobsRailRow row={row} selected statusLabel="Quote" ariaLabel={aria} onSelect={() => undefined} />)
  assert.equal(view.container.querySelector('[data-focused-job-rail-primary]')?.textContent, value.name)
  assert.ok(view.getByTitle('Land Water Light'))
  assert.equal(view.container.querySelector('[data-focused-job-rail-primary]')?.getAttribute('title'), `JR-34 · ${expected} · Created Tue, 09/01`)
})

test('rendered missing and invalid identity candidates stay honest in the focused header', () => {
  const missing = request({
    name: '  ',
    customer: null,
    shipping: { address: null, city: null, state: null, zip: null },
    billing: { address: 'Ignored Billing', city: 'Austin', state: 'TX', zip: null },
    createdAt: 'invalid',
    updatedAt: '2026-09-01T13:00:00Z',
    noteInternal: 'PO-44 | Pickup | Install 9/9',
  })
  for (const mobile of [false, true]) {
    const view = render(stackedHeader(missing, mobile))
    assert.ok(view.getByRole('button', { name: 'Edit job name for JR-19' }))
    assert.doesNotMatch(view.container.textContent ?? '', /Ignored Billing|PO-44|Install 9\/9/)
    view.unmount()
  }
  const named = render(stackedHeader({ ...missing, customer: { ...request().customer!, name: 'Company only', contacts: [{ id: 1, name: 'Contact only', email: null, phone: null, designation: null, notes: null }] } }, true))
  const add = named.getByRole('button', { name: 'Edit job name for JR-19' })
  assert.doesNotMatch(add.textContent ?? '', /Company only|Contact only/)
  assert.ok(named.getByText('Company only'))
})

test('expanded desktop All Jobs removes Request boxes and keeps totals/table before a keyboard-operable compact tray', async () => {
  const value = request()
  const view = render(
    <RequestCard
      request={value}
      expanded
      selected={new Set()}
      version={0}
      onToggle={() => undefined}
      onSelect={() => undefined}
      onDelete={() => undefined}
      onDeleteItem={() => undefined}
      onSaved={() => undefined}
      mobile={false}
    />,
  )
  const head = view.container.querySelector<HTMLElement>('[data-request-card-head]')
  assert.ok(head)
  assert.ok(within(head).getByRole('link', { name: 'Open JR-19 — Urban Landscape Group — Oak Grove Rd. planting' }))
  assert.equal(view.queryByText('Request'), null)
  assert.equal(view.queryByText('Billing & payment'), null)
  assert.ok(view.getByText('Total items'))
  assert.ok(view.getByText('Plant Name'))

  const disclosure = view.getByRole('button', { name: 'Job details & notes' })
  assert.equal(disclosure.getAttribute('aria-expanded'), 'false')
  assert.match(disclosure.className, /min-h-11/)
  assert.match(disclosure.className, /focus-visible:ring-2/)
  assert.equal(view.container.querySelector('[data-compact-job-details]'), null)
  assert.equal(view.queryByText('Payment contact / billing'), null)
  assert.equal(disclosure.textContent?.trim(), 'Job details & notes')
  const summary = view.container.querySelector<HTMLElement>('[data-demand-summary]')
  const table = view.container.querySelector<HTMLElement>('[data-request-line-table]')
  const disclosureRegion = view.container.querySelector<HTMLElement>('[data-compact-job-details-disclosure]')
  assert.ok(summary)
  assert.ok(table)
  assert.ok(disclosureRegion)
  assert.ok(summary.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING)
  assert.ok(table.compareDocumentPosition(disclosureRegion) & Node.DOCUMENT_POSITION_FOLLOWING)
  assert.ok(disclosureRegion.compareDocumentPosition(view.getByRole('button', { name: /Change history/ })) & Node.DOCUMENT_POSITION_FOLLOWING)

  const expandedHeader = view.container.querySelector<HTMLElement>('[data-request-card-head]')
  assert.ok(expandedHeader)
  assert.ok(expandedHeader.querySelector('[data-job-metadata]'))
  assert.ok(within(expandedHeader).getByRole('button', { name: 'Quote' }))
  assert.match(view.getByRole('button', { name: 'Chat with Rosie about JR-19' }).className, /min-h-11/)
  assert.equal(view.getByRole('button', { name: 'More actions for JR-19' }).getAttribute('aria-haspopup'), 'menu')

  disclosure.focus()
  await userEvent.setup({ document }).keyboard('{Enter}')
  assert.equal(disclosure.getAttribute('aria-expanded'), 'true')
  assert.equal(document.activeElement, disclosure)
  const tray = view.container.querySelector<HTMLElement>('[data-compact-job-details]')
  assert.ok(tray)
  assert.match(tray.className, /grid-cols-1/)
  // Columns follow the card's width (container queries), not the viewport's.
  assert.match(tray.className, /@\[640px\]:grid-cols-2/)
  assert.match(tray.className, /@\[1180px\]:grid-cols-4/)
  for (const label of ['Contact', 'Payment contact / billing', 'Delivery', 'Other / notes']) {
    assert.ok(within(tray).getByRole('heading', { name: label }))
  }
  assert.ok(within(tray).getByText('Johnathan'))
  assert.ok(within(tray).getByText('+1 512 555 0100 · johnathan@example.com'))
  assert.ok(within(tray).getByText('Last updated'))
  assert.equal(within(tray).queryByText(/Payment method|Gate code|Tax status|Delivery\/Pickup/i), null)
  assert.equal(within(tray).queryByText('Oak Grove Rd. planting'), null)
  assert.equal(within(tray).queryByText('JR-19'), null)
})

test('focused mobile uses the compact post-table tray and switching JR closes it', async () => {
  const view = render(<FocusedJobRecord request={request()} mobile version={0} onSaved={() => undefined} />)
  assert.ok(view.getByRole('tab', { name: /^Request$/, selected: true }))
  assert.equal(view.getAllByText('Request').every(node => node.getAttribute('role') === 'tab'), true)
  assert.equal(view.queryByRole('heading', { name: /^Request$/ }) === null, true)
  assert.equal(view.container.querySelector('[data-request-line-table]'), null)
  const table = view.container.querySelector<HTMLElement>('[data-request-line-cards]')
  const disclosureRegion = view.container.querySelector<HTMLElement>('[data-compact-job-details-disclosure]')
  assert.ok(table)
  assert.ok(disclosureRegion)
  assert.ok(table.compareDocumentPosition(disclosureRegion) & Node.DOCUMENT_POSITION_FOLLOWING)
  const disclosure = view.getByRole('button', { name: 'Job details & notes' })
  await userEvent.setup({ document }).click(disclosure)
  assert.equal(disclosure.getAttribute('aria-expanded'), 'true')
  view.rerender(<FocusedJobRecord request={request({ id: 20, name: 'Second Job' })} mobile version={0} onSaved={() => undefined} />)
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(view.getByRole('button', { name: 'Job details & notes' }).getAttribute('aria-expanded'), 'false')
})

test('phone line cards fold notes and candidates behind one More / Less toggle', async () => {
  const view = render(<FocusedJobRecord request={request({ items: [sourcingItem], itemCount: 1 })} mobile version={0} onSaved={() => undefined} />)
  const card = view.container.querySelector<HTMLElement>('[data-line-card]')!
  assert.ok(card)
  assert.equal(card.querySelector('[data-line-card-more]'), null, 'closed by default')
  assert.equal(within(card).queryByText('Total'), null, 'no line total on the phone card')
  const toggle = within(card).getByRole('button', { name: 'More' })
  await userEvent.setup({ document }).click(toggle)
  assert.equal(toggle.getAttribute('aria-expanded'), 'true')
  assert.equal(toggle.textContent, 'Less')
  const sections = [...card.querySelectorAll('[data-line-card-more] [data-line-card-section]')].map((node) => node.getAttribute('data-line-card-section'))
  assert.equal(sections[0], 'note_for_customer')
  assert.equal(sections.at(-1), 'note_internal')
  assert.equal(within(card).getAllByRole('button', { name: /^(More|Less)$/ }).length, 1, 'one toggle per card')
})

test('closed compact disclosure label stays neutral for every independently stored tray fact', () => {
  const empty = request({
    customer: null,
    billing: { address: null, city: null, state: null, zip: null },
    shipping: { address: null, city: null, state: null, zip: null },
    notes: [], noteForCustomer: null, noteInternal: null, supplierLinks: [], updatedAt: null,
  })
  const variants: JobRequestRow[] = [
    { ...empty, noteInternal: 'Exact sourcing fact' },
    { ...empty, updatedAt: '2026-09-01T13:00:00Z' },
    { ...empty, customer: { ...request().customer!, rosieThreadId: 'customer-johnathan' } },
    { ...empty, supplierLinks: [{ supplierId: 8, name: 'Supplier', lpsPartner: true, availabilityRequests: [{ id: 81, status: 'new' }], rosieThreadId: 'supplier-8' }] },
    { ...empty, notes: [{ kind: 'customer', stamp: null, text: 'Exact note' }] },
    { ...empty, shipping: { address: '1 Main', city: null, state: null, zip: null } },
  ]
  for (const value of variants) {
    const view = render(<FocusedJobRecord request={value} mobile={false} version={0} onSaved={() => undefined} />)
    const disclosure = view.getByRole('button', { name: 'Job details & notes' })
    assert.equal(disclosure.textContent?.trim(), 'Job details & notes')
    assert.doesNotMatch(disclosure.textContent ?? '', /No secondary|No address|saved details/i)
    view.unmount()
  }
})

test('focused header opens the job chat, not the customer chat; supplier ARs are body tabs, not header pills', async () => {
  const linked = request({
    lineTotal: 1250.5, itemCount: 7, statusCounts: { pending: 3, available: 4 },
    supplierLinks: [{ supplierId: 8, name: 'Hill Country', lpsPartner: true, availabilityRequests: [{ id: 81, status: 'new' }], rosieThreadId: 'supplier-8' }],
  })
  const chatRoutes: unknown[] = []
  const ars: unknown[] = []
  window.addEventListener('lps:open-chat', (event) => chatRoutes.push((event as CustomEvent).detail))
  window.addEventListener('lps:open-ar', (event) => ars.push((event as CustomEvent).detail))
  const view = render(<FocusedJobRecord request={linked} mobile={false} version={0} onSaved={() => undefined} />)
  assert.equal(view.getByRole('button', { name: 'Job details & notes' }).getAttribute('aria-expanded'), 'false')
  const header = view.container.querySelector<HTMLElement>('[data-request-card-head]')!
  const summary = view.container.querySelector<HTMLElement>('[data-demand-summary]')!
  assert.ok(within(header).getByRole('button', { name: 'More actions for JR-19' }))
  assert.equal(view.container.querySelectorAll('[data-demand-summary]').length, 1)
  assert.ok(within(summary).getByText('$1,250.50'))
  assert.ok(within(summary).getByText('3'))
  assert.ok(within(summary).getByText('4'))
  for (const label of ['Pending', 'Available', 'Partial Qty', 'Unavailable', 'Diff Sz/Sub', 'Can Order', 'Arriving Soon', 'Total items']) {
    assert.ok(within(summary).getByText(label))
  }
  // The header's Rosie avatar is this job's thread whatever customer is linked;
  // the customer conversation stays in Job details → Related.
  const jobChat = within(header).getByRole('button', { name: 'Chat with Rosie about JR-19' })
  assert.equal(within(header).queryByRole('button', { name: 'Chat with Johnathan' }), null)
  assert.equal(within(header).queryByRole('button', { name: /AR-81/ }), null)
  assert.equal(view.container.querySelector('[data-supplier-pill]'), null)
  assert.equal(view.queryByRole('button', { name: /Open the supplier conversation/ }), null)
  const tabs = view.getByRole('tablist', { name: 'Job request' })
  assert.deepEqual(within(tabs).getAllByRole('tab').map((tab) => tab.getAttribute('aria-label') ?? tab.textContent),
    ['Request items', 'Orders', 'AR-81 · Hill Country — New'])
  await userEvent.setup({ document }).click(jobChat)
  assert.deepEqual(chatRoutes, [{ agentId: 'rosie', threadId: 'jr-19', label: linked.name }])
  assert.deepEqual(ars, [])
  view.unmount()
})

test('focused mobile status disclosure retains every filter, totals and shown items across folding and breakpoint rerenders', async () => {
  const items = ITEM_STATUS_OPTIONS.map((option, index) => ({ ...sourcingItem, id: 100 + index, name: `Synthetic plant ${index}`, status: option.value }))
  const value = request({ items, itemCount: items.length, lineTotal: 8820.25,
    statusCounts: Object.fromEntries(ITEM_STATUS_OPTIONS.map(option => [option.value, 1])) })
  const props = { request: value, version: 0, onSaved: () => undefined }
  const view = render(<FocusedJobRecord {...props} mobile />)
  // The phone opens on Pending (2026-11-23): its one line asks for a status, the countdown rides the panel's foot.
  assert.equal(view.getByRole('tab', { name: 'Pending 1' }).getAttribute('aria-selected'), 'true')
  const pendingCards = view.container.querySelectorAll('[data-request-line-cards] [data-line-card]')
  assert.equal(pendingCards.length, 1)
  assert.equal(pendingCards[0].querySelector('[data-set-status] button')?.textContent, 'Set status')
  assert.ok(pendingCards[0].querySelector('[data-set-status]')!.closest('label')!.textContent!.startsWith('Status'))
  const countdownBar = view.container.querySelector<HTMLElement>('[data-pending-countdown-bar]')!
  assert.ok(countdownBar.classList.contains('sticky') && countdownBar.classList.contains('bottom-0'))
  // One row, compact (2026-11-24): the bar clears /jobs' New job button.
  assert.match(countdownBar.textContent!, /^1 of 7 pendingSubtotal \$8,820\.25$/)
  assert.match(countdownBar.querySelector("[data-pending-countdown] > div")!.className, /flex-nowrap/)
  // Every line, not only Pending's.
  fireEvent.click(view.getByRole('tab', { name: `All ${items.length}` }))
  const summary = view.container.querySelector<HTMLElement>('[data-demand-summary]')!
  const totals = view.container.querySelector<HTMLElement>('[data-focused-request-amount-target]')!
  const trigger = view.getByRole('button', { name: 'Show request-item status filters' })
  const panel = document.getElementById(trigger.getAttribute('aria-controls')!)!
  const amount = within(totals).getByText('$8,820.25')
  assert.equal(trigger.closest('[role="tab"]'), null)
  assert.equal(trigger.closest('[role="tablist"]'), null)
  assert.ok(view.getByRole('tab', { name: 'Request', selected: true }))
  assert.ok(totals.closest('[data-request-card-head]'))
  assert.equal(view.container.querySelector('[data-vt-tabs] [data-focused-request-amount]'), null)
  assert.equal(view.container.querySelector('[data-focused-request-totals]'), null)
  assert.equal(trigger.closest('[data-vt-tabs]')?.lastElementChild, trigger)
  assert.equal(trigger.textContent, '')
  assert.equal(trigger.querySelectorAll('svg').length, 1)
  assert.ok(trigger.querySelector('svg.lucide-funnel'))
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(panel.className, 'hidden min-[900px]:block print:block')
  assert.ok(within(totals).getByText('Subtotal').classList.contains('sr-only'))
  assert.ok(summary.firstElementChild?.classList.contains('[@media(max-width:899px)]:hidden'))
  const user = userEvent.setup({ document })
  trigger.focus()
  await user.keyboard(' ')
  assert.equal(trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(document.activeElement, trigger)
  assert.equal(panel.className, 'block')
  const tiles = within(panel).getAllByRole('button')
  assert.deepEqual(tiles.map(tile => tile.textContent), ITEM_STATUS_OPTIONS.map(option => `1${option.label}`))
  for (const [index, tile] of tiles.entries()) {
    await user.click(tile)
    assert.equal(tile.getAttribute('aria-pressed'), 'true')
    const cards = view.container.querySelector('[data-request-line-cards]')!
    assert.deepEqual([...cards.querySelectorAll('[data-line-card]')].length || cards.children.length, 1)
    assert.ok(cards.textContent?.includes(`Synthetic plant ${index}`))
    trigger.focus()
    await user.keyboard('{Enter}')
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(tile.getAttribute('aria-pressed'), 'true')
    assert.match(amount.textContent ?? '', /\$8,820\.25$/)
    assert.ok(cards.textContent?.includes(`Synthetic plant ${index}`))
    await user.keyboard(' ')
    assert.equal(tile.getAttribute('aria-pressed'), 'true')
    await user.click(tile)
    assert.equal(tile.getAttribute('aria-pressed'), 'false')
  }
  await user.click(tiles[0])
  await user.click(tiles[6])
  trigger.focus()
  await user.keyboard('{Enter}')
  view.rerender(<FocusedJobRecord {...props} mobile={false} />)
  assert.equal(tiles[0].getAttribute('aria-pressed'), 'true')
  assert.equal(tiles[6].getAttribute('aria-pressed'), 'true')
  assert.ok(view.container.querySelector('[data-request-line-table]'))
  view.rerender(<FocusedJobRecord {...props} mobile />)
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  await user.click(trigger)
  assert.equal(tiles[0].getAttribute('aria-pressed'), 'true')
  assert.equal(tiles[6].getAttribute('aria-pressed'), 'true')
})

test('focused mobile header amount uses the current DTO only while Request is active, without an Orders summary or extra fetch', async () => {
  const calls: string[] = []
  globalThis.fetch = async (input) => {
    calls.push(String(input))
    assert.equal(String(input), '/api/orders?job=19')
    return new Response(JSON.stringify({ orders: [], lines: [], additionalDetails: null }), { headers: { 'content-type': 'application/json' } })
  }
  const value = request({ lineTotal: 9876.54, itemCount: 123,
    supplierLinks: [{ supplierId: 8, name: 'Demo supplier', lpsPartner: true, availabilityRequests: [{ id: 81, status: 'new' }], rosieThreadId: 'supplier-8' }] })
  const props = { version: 0, mobile: true, onSaved: () => undefined }
  const view = render(<FocusedJobRecord {...props} request={value} />)
  const target = () => view.container.querySelector('[data-focused-request-amount-target]')!
  assert.equal(target().textContent, 'Subtotal $9,876.54')
  // It ends the date / mode chips row (2026-11-23); row 1 has no room beside the status and actions on a phone.
  assert.ok(within(target().parentElement!).getByRole('combobox', { name: 'Pickup or delivery' }))
  const copy = view.getByRole('button', { name: 'Share quote' })
  assert.equal(copy.querySelector('.lucide-chevron-down') === null, true)
  assert.equal(copy.classList.contains('h-11') && copy.classList.contains('w-11'), true)
  assert.equal(view.container.querySelector('[data-vt-tabs]')?.textContent?.includes('$9,876.54'), false)
  assert.deepEqual(within(view.getByRole('tablist', { name: 'Job request' })).getAllByRole('tab').map(tab => tab.getAttribute('aria-label') ?? tab.textContent),
    ['Request', 'Orders', 'AR-81 · Demo supplier — New'])
  view.rerender(<FocusedJobRecord {...props} request={{ ...value, lineTotal: 0 }} />)
  assert.equal(target().textContent, 'Subtotal $0.00')
  assert.deepEqual(calls, [])
  const user = userEvent.setup({ document })
  await user.click(copy)
  assert.deepEqual(view.getAllByRole('menuitem').map(item => item.textContent), ['Text Quote', 'HTML Quote', 'Text Availability', 'HTML Availability'])
  await user.keyboard('{Escape}')
  assert.equal(document.activeElement === copy, true)
  assert.deepEqual(calls, [])
  await user.click(view.getByRole('tab', { name: 'Orders' }))
  assert.equal(target().textContent, '')
  assert.equal(view.queryByRole('button', { name: /request-item status filters/ }), null)
  await waitFor(() => assert.deepEqual(calls, ['/api/orders?job=19']))
  await user.click(view.getByRole('tab', { name: /^Request$/ }))
  assert.equal(target().textContent, 'Subtotal $0.00')
  assert.ok(view.getByRole('button', { name: 'Show request-item status filters' }))
  view.rerender(<FocusedJobRecord {...props} mobile={false} request={value} />)
  assert.equal(view.container.querySelector('[data-focused-request-amount-target]'), null)
  assert.ok(view.getByRole('tab', { name: 'Request items' }))
  // A Share icon (2026-11-24), no chevron.
  assert.equal(view.getByRole('button', { name: 'Share quote' }).querySelector('.lucide-chevron-down'), null)
})

test('shared summaries keep visible Subtotal and their legacy disclosure/default without focused opt-in', () => {
  const cells = ITEM_STATUS_OPTIONS.map(option => ({ ...option, count: 1, color: '#123456' }))
  const ordinary = render(<DemandSummary lineTotal={8820.25} itemCount={7} cells={cells} />)
  assert.equal(ordinary.queryByRole('button', { name: /request-item status filters/ }), null)
  assert.equal(ordinary.getByText('Subtotal').classList.contains('max-[899px]:sr-only'), false)
  ordinary.unmount()
  const portal = render(<SummaryStrip items={[]} subtotal={0} collapseOnMobile />)
  assert.ok(portal.getByRole('button', { name: 'Expand counts by status' }))
  assert.equal(portal.queryByRole('button', { name: /request-item status filters/ }), null)
  assert.equal(portal.getByText('Subtotal').classList.contains('max-[899px]:sr-only'), false)
})

test('focused header keeps the job chat when no customer is linked', async () => {
  const routes: unknown[] = []
  window.addEventListener('lps:open-chat', (event) => routes.push((event as CustomEvent).detail))
  const view = render(<FocusedJobRecord request={request({ id: 121, customer: null })} mobile={false} version={0} onSaved={() => undefined} />)
  const header = view.container.querySelector<HTMLElement>('[data-request-card-head]')!
  await userEvent.setup({ document }).click(within(header).getByRole('button', { name: 'Chat with Rosie about JR-121' }))
  assert.deepEqual(routes, [{ agentId: 'rosie', threadId: 'jr-121', label: 'Oak Grove Rd. planting' }])
  view.unmount()
})

test('shared editable defaults stay compact while focused work explicitly opts into 44px controls', () => {
  const source = readFileSync(new URL('../components/workspace/editable.tsx', import.meta.url), 'utf8')
  assert.match(source, /touchTarget = false/)
  assert.match(source, /touchTarget && 'min-h-11'/)
  const normal = render(<EditableText table="customers" id={4} column="name" value="Jamie" onSaved={() => undefined} />)
  assert.doesNotMatch(normal.getByRole('button').className, /min-h-11/)
  normal.unmount()
  const focused = render(<EditableText table="job_requests" id={19} column="name" value="Patio" touchTarget onSaved={() => undefined} />)
  assert.match(focused.getByRole('button').className, /min-h-11/)
  focused.unmount()
  const textareaDefault = render(<EditableTextarea table="customers" id={4} column="notes" value="Note" placeholder="Add" onSaved={() => undefined} />)
  assert.doesNotMatch(textareaDefault.getByRole('button').className, /min-h-11/)
  textareaDefault.unmount()
  const textareaFocused = render(<EditableTextarea table="job_requests" id={19} column="note_internal" value="Note" placeholder="Add" touchTarget onSaved={() => undefined} />)
  assert.match(textareaFocused.getByRole('button').className, /min-h-11/)
  textareaFocused.unmount()
  const statusDefault = render(<StatusPill table="customers" id={4} column="status" value="active" label="Active" tone="green" options={[{ value: 'active', label: 'Active' }]} onSaved={() => undefined} />)
  assert.doesNotMatch(statusDefault.getByRole('button').className, /min-h-11|min-w-11|size-11/)
  statusDefault.unmount()
  const statusFocused = render(<StatusPill table="job_requests" id={19} column="status" value="sourcing" label="Sourcing" tone="amber" options={[{ value: 'sourcing', label: 'Sourcing' }]} touchTarget onSaved={() => undefined} />)
  assert.match(statusFocused.getByRole('button').className, /min-h-11/)
  assert.match(source, /if \(e\.key === 'Escape'\)[\s\S]*setEditing\(false\)[\s\S]*restoreTrigger\(\)/)
  assert.match(source, /target\?\.isConnected && !target\.closest\('\[inert\]'\)/)
})

test('Job inbox orders by recency and the rows route trims and bounds Job names', () => {
  const older = { ...({ id: 19, name: 'Old', status: 'quoted', customer: null, customerCompany: null, customerContact: null, createdAt: '2026-09-01T10:00:00Z', updatedAt: '2026-09-01T10:00:00Z', thread: null } satisfies JobInboxRow) }
  const newer = { ...older, id: 20, name: 'New', updatedAt: '2026-09-01T11:00:00Z' }
  assert.deepEqual(orderJobInbox([older, newer]).map((row) => row.id), [20, 19])
  const rowsRoute = readFileSync(new URL('../app/api/rows/route.ts', import.meta.url), 'utf8')
  assert.match(rowsRoute, /body\.table === 'job_requests' && body\.column === 'name'/)
  assert.match(rowsRoute, /value\.trim\(\)\.length > JOB_NAME_MAX_LENGTH/)
})

test('parent refetch lifecycle updates both detail and rail before restoring the live Job-name trigger on mobile and desktop', async () => {
  for (const mobile of [true, false]) {
    let savedName = ''
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true,
      writable: true,
      value: async (_url: string, init: RequestInit) => {
        savedName = JSON.parse(String(init.body)).value
        return { ok: true, json: async () => ({}) }
      },
    })
    function Parent() {
      const [value, setValue] = useState(request())
      const root = useRef<HTMLDivElement>(null)
      const pending = useRef<number | null>(null)
      useEffect(() => {
        if (pending.current !== value.id) return
        requestAnimationFrame(() => {
          if (focusConnectedJobNameTrigger(root.current, value.id)) pending.current = null
        })
      }, [value])
      const inbox = orderJobInbox([{
        id: value.id, name: value.name, status: value.status, customer: 'legacy',
        customerCompany: value.customer?.name ?? null, customerContact: contactNames(value.customer),
        createdAt: value.createdAt, updatedAt: value.updatedAt, thread: null,
      }])[0]
      return <div ref={root}>
        <FocusedJobsRailRow row={inbox} selected statusLabel="Sourcing" ariaLabel="Focused row" onSelect={() => undefined} />
        <FocusedJobRecord request={value} mobile={mobile} version={0} onSaved={() => undefined} onNameSaved={(id) => {
          pending.current = id
          setValue(request({ id, name: savedName, updatedAt: '2026-09-01T14:00:00Z' }))
        }} />
      </div>
    }
    const view = render(<Parent />)
    const user = userEvent.setup({ document })
    await user.click(view.getByRole('button', { name: 'Edit job name for JR-19' }))
    const textbox = view.getByRole('textbox')
    await user.clear(textbox)
    await user.type(textbox, mobile ? 'Mobile rename' : 'Desktop rename')
    fireEvent.keyDown(textbox, { key: 'Enter' })
    const expected = mobile ? 'Mobile rename' : 'Desktop rename'
    await waitFor(() => assert.equal(view.container.querySelector('[data-focused-job-rail-primary]')?.textContent, expected))
    await waitFor(() => assert.equal(document.activeElement, view.getByRole('button', { name: 'Edit job name for JR-19' })))
    assert.ok(view.getByRole('link', { name: `Open JR-19 — Urban Landscape Group — ${expected}` }))
    view.unmount()
  }
  const page = readFileSync(new URL('../app/(workspace)/jobs/page.tsx', import.meta.url), 'utf8')
  assert.match(page, /pendingNameFocus\.current = id[\s\S]*Promise\.all\(\[loadDetail\(id, true\), refreshList\(\)\]\)[\s\S]*focusConnectedJobNameTrigger/)
})

test('expanded desktop Delete opens the real confirmation and Cancel returns focus', async () => {
  function Harness() {
    const [open, setOpen] = useState(false)
    const returnFocus = useRef<HTMLElement | null>(null)
    return <><RequestCard request={request()} expanded selected={new Set()} version={0} onToggle={() => undefined} onSelect={() => undefined} onDelete={(target) => { returnFocus.current = target; setOpen(true) }} onDeleteItem={() => undefined} onSaved={() => undefined} mobile={false} />{open && <DeleteRequestDialog request={request()} busy={false} error="" returnFocus={returnFocus} onCancel={() => setOpen(false)} onConfirm={() => undefined} />}</>
  }
  const view = render(<Harness />)
  const trigger = view.getByRole('button', { name: 'More actions for JR-19' })
  await userEvent.setup({ document }).click(trigger)
  await userEvent.setup({ document }).click(view.getByRole('menuitem', { name: 'Delete JR-19' }))
  assert.ok(view.getByRole('dialog', { name: /Permanently delete JR-19/ }))
  await userEvent.setup({ document }).click(view.getByRole('button', { name: 'Cancel' }))
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(document.activeElement, trigger)
})

test('focused compact Delete keeps the permanent confirmation, focus return and success return callback', async () => {
  const user = userEvent.setup({ document })
  let deleted = 0
  const view = render(<FocusedJobRecord request={request()} mobile version={0} onSaved={() => undefined} onDeleted={() => { deleted += 1 }} />)
  assert.ok(!view.queryByRole('button', { name: 'More actions for JR-19' }))
  await user.click(view.getByRole('button', { name: 'Job details & notes' }))
  let trigger = view.getByRole('button', { name: 'Delete job request' })
  await user.click(trigger)
  let dialog = view.getByRole('dialog', { name: /Permanently delete JR-19/ })
  assert.match(dialog.textContent ?? '', /change history/i)
  assert.match(dialog.textContent ?? '', /Rosie chat, availability requests and orders are also permanently deleted/)
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
  await new Promise((resolve) => setTimeout(resolve, 0))
  trigger = view.getByRole('button', { name: 'Delete job request' })
  assert.ok(document.activeElement === trigger)

  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    writable: true,
    value: async (url: string, init: RequestInit) => {
      assert.equal(url, '/api/requests/19')
      assert.equal(init.method, 'DELETE')
      return { ok: true, json: async () => ({ ok: true, deleted: { items: 0, availabilityRequests: 0, availabilityRequestItems: 0, changelog: 0, answers: 0 } }) }
    },
  })
  await user.click(trigger)
  dialog = view.getByRole('dialog', { name: /Permanently delete JR-19/ })
  await user.click(within(dialog).getByRole('button', { name: /Delete permanently/ }))
  await waitFor(() => assert.equal(deleted, 1))
  assert.equal(view.queryByRole('dialog'), null)
})

test('focused Delete rejects network, 403, malformed and duplicate confirms, then accepts truthful nonzero counts', async () => {
  const user = userEvent.setup({ document })
  let navigations = 0
  const response = (ok: boolean, status: number, body: object) => ({ ok, status, json: async () => body })

  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: async () => { throw new Error('offline') } })
  let view = render(<FocusedJobRecord request={request()} mobile version={0} onSaved={() => undefined} onDeleted={() => { navigations += 1 }} />)
  await user.click(view.getByRole('button', { name: 'Job details & notes' }))
  await user.click(view.getByRole('button', { name: 'Delete job request' }))
  await user.click(view.getByRole('button', { name: 'Delete permanently' }))
  await waitFor(() => assert.match(view.getByRole('alert').textContent ?? '', /check your connection/))
  assert.equal(navigations, 0)
  view.unmount()

  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: async () => response(false, 403, { error: 'Forbidden' }) })
  view = render(<FocusedJobRecord request={request()} mobile version={0} onSaved={() => undefined} onDeleted={() => { navigations += 1 }} />)
  await user.click(view.getByRole('button', { name: 'Job details & notes' }))
  await user.click(view.getByRole('button', { name: 'Delete job request' }))
  await user.click(view.getByRole('button', { name: 'Delete permanently' }))
  await waitFor(() => assert.equal(view.getByRole('alert').textContent, 'Could not delete JR-19 — Forbidden'))
  assert.equal(navigations, 0)
  view.unmount()

  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: async () => response(true, 200, { ok: true, deleted: { items: '2' } }) })
  view = render(<FocusedJobRecord request={request()} mobile version={0} onSaved={() => undefined} onDeleted={() => { navigations += 1 }} />)
  await user.click(view.getByRole('button', { name: 'Job details & notes' }))
  await user.click(view.getByRole('button', { name: 'Delete job request' }))
  await user.click(view.getByRole('button', { name: 'Delete permanently' }))
  await waitFor(() => assert.match(view.getByRole('alert').textContent ?? '', /invalid response/))
  assert.equal(navigations, 0)
  view.unmount()

  let calls = 0
  let resolveDelete!: (value: ReturnType<typeof response>) => void
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: () => {
    calls += 1
    return new Promise((resolve) => { resolveDelete = resolve })
  } })
  view = render(<FocusedJobRecord request={request()} mobile version={0} onSaved={() => undefined} onDeleted={() => { navigations += 1 }} />)
  await user.click(view.getByRole('button', { name: 'Job details & notes' }))
  await user.click(view.getByRole('button', { name: 'Delete job request' }))
  const confirm = view.getByRole('button', { name: 'Delete permanently' })
  fireEvent.click(confirm)
  fireEvent.click(confirm)
  assert.equal(calls, 1)
  resolveDelete(response(true, 200, { ok: true, deleted: { items: 2, availabilityRequests: 1, availabilityRequestItems: 4, changelog: 3, answers: 0 } }))
  await waitFor(() => assert.equal(navigations, 1))
  assert.equal(view.queryByRole('dialog'), null)
  assert.deepEqual(requestDeletionCounts({ deleted: { items: 2, availabilityRequests: 1, availabilityRequestItems: 4, changelog: 3, answers: 0 } }), { items: 2, availabilityRequests: 1, availabilityRequestItems: 4, changelog: 3, answers: 0 })
  assert.equal(requestDeletionCounts({ deleted: { items: -1, availabilityRequests: 0, availabilityRequestItems: 0, changelog: 0, answers: 0 } }), null)
})

test('sidebar cards show identity, status and Created/EDD dates without chat or activity text', () => {
  const base: JobInboxRow = {
    id: 34,
    name: 'Courtyard 🌿'.repeat(20),
    status: 'quoted',
    customer: 'must not be used',
    customerCompany: 'Land Water Light',
    customerContact: 'Dior Goodwin',
    createdAt: '2026-09-02T01:00:00Z',
    expectedInstallDate: '2026-09-20',
    updatedAt: '2026-09-01T13:00:00Z',
    thread: { lastId: 5, lastAt: '2026-09-01T14:00:00Z', lastText: 'Long snippet '.repeat(20), webReadId: 4 },
  }
  const row = orderJobInbox([base])[0]
  const expected = `JR-34 · Land Water Light | ${base.name} | Dior Goodwin`
  for (const selected of [false, true]) {
    const label = jobInboxRowAriaLabel(row, 'Quote')
    const view = render(
      <div style={{ width: 292 }}>
        <FocusedJobsRailRow
          row={row}
          selected={selected}
          statusLabel="Quote"
          ariaLabel={label}
          onSelect={() => undefined}
        />
      </div>,
    )
    const button = view.getByRole('button', { name: label })
    const primary = view.container.querySelector<HTMLElement>('[data-focused-job-rail-primary]')
    assert.ok(primary)
    assert.equal(primary.textContent, base.name)
    assert.equal(primary.title, `${expected} · Created Tue, 09/01`)
    assert.match(primary.className, /truncate/)
    assert.ok(view.getByTitle('Land Water Light'))
    const status = view.container.querySelector<HTMLElement>('[data-job-status="quoted"]')!
    assert.match(status.style.background, /--lps-tone-teal-bg/)
    assert.equal(status.textContent, 'Quote')
    assert.equal(status.title, 'Quote')
    assert.equal(button.getAttribute('aria-current'), selected ? 'page' : null)
    assert.equal(button.querySelector('[data-focused-job-rail-dates]')?.textContent, 'Sun, 09/20')
    assert.doesNotMatch(button.textContent ?? '', /Long snippet|New web chat|Sep 1, 2:00 PM|Unread in team web chat/)
    assert.ok(button.querySelector('[title="Unread messages"]'))
    view.unmount()
  }
})


test('job schedule saves the customer expected delivery / installation date and fulfillment method', async () => {
  const writes: unknown[] = []
  globalThis.fetch = async (_url, init) => {
    writes.push(JSON.parse(String(init?.body)))
    return new Response('{}', { status: 200 })
  }
  const view = render(<FocusedJobRecord request={request({ expectedInstallDate: '2026-10-01', fulfillmentMethod: 'delivery' })}
    mobile={false} version={0} onSaved={() => undefined} />)
  fireEvent.click(view.getByRole('button', { name: 'Job details & notes' }))
  const date = view.getByLabelText('Expected delivery / installation date') as HTMLInputElement
  assert.equal(date.value, '2026-10-01')
  fireEvent.change(date, { target: { value: '2026-10-02' } })
  fireEvent.blur(date)
  await waitFor(() => assert.equal(writes.length, 1))
  await waitFor(() => assert.equal((view.getByLabelText('Pickup / Delivery') as HTMLSelectElement).disabled, false))
  fireEvent.change(view.getByLabelText('Pickup / Delivery'), { target: { value: 'pickup' } })
  await waitFor(() => assert.equal(writes.length, 2))
  assert.deepEqual(writes, [
    { table: 'job_requests', id: 19, column: 'expected_install_date', value: '2026-10-02' },
    { table: 'job_requests', id: 19, column: 'fulfillment_method', value: 'pickup' },
  ])
})


test('line table Tab saves edits, traverses cells and rows, and Shift+Tab reverses', async () => {
  const writes: unknown[] = []
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    if (init?.method === 'PATCH') writes.push(JSON.parse(String(init.body)))
    return { ok: true, json: async () => ({}) } as Response
  }) as typeof fetch
  const user = userEvent.setup({ document: dom.window.document })
  const view = render(<FocusedJobRecord
    request={request({ items: [sourcingItem, { ...sourcingItem, id: 52 }], itemCount: 2 })}
    mobile={false} version={0} onSaved={() => {}} />)
  const rows = view.container.querySelectorAll<HTMLElement>('[data-line-row]')
  const cells = Array.from(rows[0].children) as HTMLElement[]
  const demand = cells.findIndex((cell) => !!cell.querySelector('[title="Demand — what the customer asked for"]'))
  await user.click(cells[demand].querySelector('button')!)
  await user.clear(cells[demand].querySelector('input')!)
  await user.type(cells[demand].querySelector('input')!, '25')
  await user.tab()
  assert.equal(document.activeElement, cells[demand + 1].querySelector('input'))
  await waitFor(() => assert.deepEqual(writes, [{ table: 'job_request_items', id: 51, column: 'demanded_quantity', value: '25' }]))
  await user.tab({ shift: true })
  assert.equal(document.activeElement, cells[demand].querySelector('input'))
  for (let index = demand + 1; index < cells.length; index++) {
    await user.tab()
    assert.ok(cells[index].contains(document.activeElement), `Tab should reach cell ${index}`)
  }
  await user.tab()
  assert.ok(rows[1].firstElementChild!.contains(document.activeElement))
  await user.tab({ shift: true })
  assert.ok(cells.at(-1)!.contains(document.activeElement))
})

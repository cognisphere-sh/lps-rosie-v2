import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { JSDOM } from 'jsdom'

import type { ARDetail, ARItem } from './availability.ts'

const line = (id: number, changes: Partial<ARItem> = {}): ARItem => ({
  id, name: `Plant ${id}`, size: `${id} G`, demandedQuantity: id * 10, status: null, availableQuantity: null,
  unitPrice: null, noteForSupplier: null, noteFromSupplier: null, ...changes,
})

function setup(width: number, initial: Partial<ARDetail> = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://lps.example/QtdXWdL3g4/quick' })
  const win = dom.window
  Object.defineProperty(win, 'matchMedia', { configurable: true, value: (query: string) => ({
    matches: query.includes('max-width: 899px') && width <= 899, media: query,
    addEventListener() {}, removeEventListener() {},
  }) })
  for (const [key, value] of Object.entries({ window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement,
    HTMLInputElement: win.HTMLInputElement, Node: win.Node, KeyboardEvent: win.KeyboardEvent, IS_REACT_ACT_ENVIRONMENT: true })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  }
  const request: ARDetail = { id: 9, supplierId: 3, supplierName: 'Grower', status: 'new', publicToken: 'tok', jobRequestId: null,
    jobName: 'Courtyard', customer: null, shipping: null, shareCustomerDetails: false, itemCount: 3, answeredCount: 1,
    noteForSupplier: null, submittedAt: null, createdAt: '2026-11-23',
    items: [line(1, { status: 'available', availableQuantity: 10, unitPrice: 4 }), line(2, { noteForSupplier: 'Full canopy only' }), line(3)], ...initial }
  const posts: unknown[] = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (_url, init) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(String(init.body))
      posts.push(body)
      if (body.submit) { request.submittedAt = '2026-11-24'; return Response.json({ ok: true }) }
      const item = request.items.find((candidate) => candidate.id === body.itemId)!
      if ('status' in body.changes) item.status = body.changes.status || null
      if (body.changes.available_quantity) item.availableQuantity = Number(body.changes.available_quantity)
      if (body.changes.unit_price) item.unitPrice = Number(body.changes.unit_price)
      if (body.changes.note_from_supplier != null) item.noteFromSupplier = body.changes.note_from_supplier
      return Response.json({ ok: true })
    }
    return Response.json({ request: { ...structuredClone(request), answeredCount: request.items.filter((item) => item.status).length } })
  }) as typeof fetch
  return { posts, restore: () => { globalThis.fetch = originalFetch; dom.window.close() } }
}

test('Quick AR: one card per line, answers through the full form\'s pop-ups, holds the new status, then moves on — no prices, Pending or Submit', async () => {
  const { posts, restore } = setup(390)
  const { render, fireEvent, cleanup, waitFor, within } = await import('@testing-library/react/pure')
  const { QuickAvailability } = await import('../components/workspace/quick-availability.tsx')
  try {
    const view = render(<QuickAvailability token="tok" />)
    // Opens on the first pending line.
    const card = await view.findByRole('region', { name: 'Line 2 of 3' })
    assert.equal(within(card).getByRole('heading').textContent, 'Plant 2')
    assert.ok(within(card).getByText('20'))
    assert.ok(within(card).getByText('2 G'))
    assert.ok(within(card).getByText('Full canopy only'))
    assert.match(view.getAllByRole('banner')[0].textContent!, /^Courtyard/)
    assert.doesNotMatch(view.getAllByRole('banner')[0].textContent!, /Grower/, 'No supplier under the job name (2026-11-24)')
    // The job details card heads the deck too (2026-11-24): status, date, mode — no count or money.
    assert.match(view.getByRole('region', { name: 'Job details' }).textContent!, /^New/)
    assert.match(view.getByRole('status').textContent!, /1 of 3 answered/)
    assert.equal(view.queryByRole('button', { name: /^Complete/ }), null, 'No Submit')
    // A pending card has the Note field, as the full form's (2026-12-08), but no Avail qty or price field.
    assert.deepEqual(within(card).getAllByRole('textbox').map((box) => box.getAttribute('placeholder')), ['Substitute, ETA, conditions…'])
    assert.doesNotMatch(card.textContent!, /Avail qty/, 'A pending card hides Avail qty')
    assert.doesNotMatch(view.container.textContent!, /\$|Price/, 'No price anywhere')
    assert.deepEqual(Array.from(view.getByRole('group', { name: 'Status' }).querySelectorAll('button')).map((button) => button.getAttribute('aria-label')),
      ['Unavailable', 'Can Order/Arriving Soon', 'Partial Qty', 'Diff Sz/Sub', 'Available'], 'Five answers, no Pending')

    // The strip: one segment per line in its status's colour, the current one marked.
    const segments = () => within(view.getByRole('group', { name: 'Lines by status' })).getAllByRole('button')
    assert.deepEqual(segments().map((segment) => segment.getAttribute('aria-label')), ['Line 1: Plant 1, Available', 'Line 2: Plant 2, Pending', 'Line 3: Plant 3, Pending'])
    assert.equal(segments()[0].style.background, 'var(--lps-tone-green-dot)')
    assert.equal(segments()[1].style.background, 'var(--lps-tone-grey-dot)')
    assert.equal(segments()[1].getAttribute('aria-current'), 'step')

    // Partial Qty asks for the quantity; the card shows the new status first, then the next card comes.
    fireEvent.click(view.getByRole('button', { name: 'Partial Qty' }))
    const qty = view.getByPlaceholderText('Qty') as HTMLInputElement
    assert.equal(qty.value, '', 'No prefill: never the demanded qty')
    fireEvent.change(qty, { target: { value: '12' } })
    fireEvent.click(view.getByRole('button', { name: 'Save answer' }))
    const held = view.getByRole('region', { name: 'Line 2 of 3' })
    assert.match(held.textContent!, /Partial Qty/, 'The answered card shows its new status first')
    assert.equal(segments()[1].style.background, 'var(--lps-tone-yellow-dot)')
    assert.ok(await view.findByRole('region', { name: 'Line 3 of 3' }, { timeout: 2000 }))
    assert.deepEqual(posts, [{ itemId: 2, changes: { status: 'partial_qty', note_from_supplier: '', available_quantity: '12' } }])

    // Available saves straight through and, after the hold, reaches the closing card.
    fireEvent.click(view.getByRole('button', { name: 'Available' }))
    assert.ok(await view.findByRole('heading', { name: 'All 3 lines have a status' }, { timeout: 2000 }))
    assert.deepEqual(posts.at(-1), { itemId: 3, changes: { status: 'available' } })

    // Tapping a segment jumps to its card; an answered card shows avail qty, never a price.
    fireEvent.click(within(view.getByRole('group', { name: 'Lines by status' })).getByRole('button', { name: /^Line 2:/ }))
    const second = view.getByRole('region', { name: 'Line 2 of 3' })
    await waitFor(() => assert.match(second.textContent!, /Partial Qty.*Avail qty12/))
    assert.equal(view.getByRole('button', { name: 'Partial Qty' }).getAttribute('aria-pressed'), 'true')
    // Once answered: Avail qty is plain text, the Note is a field saved on blur (2026-11-24).
    assert.equal(within(second).queryByRole('textbox', { name: 'Avail qty' }), null, 'Avail qty is not a field')
    const note = within(second).getByRole('textbox', { name: 'Note' })
    fireEvent.change(note, { target: { value: 'Ready Friday' } })
    fireEvent.blur(note)
    await waitFor(() => assert.deepEqual(posts.at(-1), { itemId: 2, changes: { note_from_supplier: 'Ready Friday' } }))
    fireEvent.click(within(view.getByRole('group', { name: 'Lines by status' })).getByRole('button', { name: /^Line 1:/ }))
    assert.doesNotMatch(view.getByRole('region', { name: 'Line 1 of 3' }).textContent!, /\$|Price/)

    // Swipes only move: left = next, right = back; a vertical drag does neither.
    const first = view.getByRole('region', { name: 'Line 1 of 3' })
    fireEvent.pointerDown(first, { clientX: 200, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerMove(first, { clientX: 100, clientY: 104, pointerType: 'touch' })
    fireEvent.pointerUp(first, { clientX: 100, clientY: 104, pointerType: 'touch' })
    const swiped = view.getByRole('region', { name: 'Line 2 of 3' })
    fireEvent.pointerDown(swiped, { clientX: 200, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerMove(swiped, { clientX: 190, clientY: 220, pointerType: 'touch' })
    fireEvent.pointerUp(swiped, { clientX: 100, clientY: 220, pointerType: 'touch' })
    assert.ok(view.getByRole('region', { name: 'Line 2 of 3' }))
    fireEvent.pointerDown(swiped, { clientX: 100, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerMove(swiped, { clientX: 200, clientY: 104, pointerType: 'touch' })
    fireEvent.pointerUp(swiped, { clientX: 200, clientY: 104, pointerType: 'touch' })
    assert.ok(view.getByRole('region', { name: 'Line 1 of 3' }))
    fireEvent.click(view.getByRole('button', { name: 'Next' }))
    assert.equal(posts.length, 3, 'Moving never answers')

    // Unavailable saves at once, no pop-up (2026-11-24). Moving during the hold cancels the auto-advance.
    fireEvent.click(view.getByRole('button', { name: 'Unavailable' }))
    assert.equal(view.queryByRole('dialog'), null)
    await waitFor(() => assert.deepEqual(posts.at(-1), { itemId: 2, changes: { status: 'unavailable', offered_candidate_id: '', offer_description: '' } }))
    fireEvent.click(view.getByRole('button', { name: 'Prev' }))
    await new Promise((resolve) => setTimeout(resolve, 1000))
    assert.ok(view.getByRole('region', { name: 'Line 1 of 3' }))

    // Quick AR has a List too, switched in the same header: status pickers only — no price, Submit or request note.
    fireEvent.click(view.getByRole('radio', { name: 'List' }))
    assert.equal(view.queryByRole('region', { name: /Line \d of/ }), null)
    fireEvent.click(view.getByRole('tab', { name: /^All/ }))
    assert.equal(view.getAllByRole('article').length, 3)
    // The full form's line card with no Price cell: an answered line shows Status and Avail.
    assert.deepEqual([...view.getAllByRole('article')[0].querySelectorAll('label > span:first-child')].map((cell) => cell.textContent), ['Avail', 'Status'])
    assert.doesNotMatch(view.container.textContent!, /\$|Price|Subtotal/, 'No price anywhere')
    assert.ok(view.getByRole('button', { name: 'Complete' }), 'Quick AR List has Complete too (2026-11-24)')
    assert.equal(view.queryByRole('textbox', { name: 'Note for this request' }), null)
    assert.ok(view.getByRole('button', { name: /Line 3, .* status/ }))

    // The choice is not kept: Quick AR always opens on Cards.
    view.unmount()
    assert.ok(await render(<QuickAvailability token="tok" />).findByRole('region', { name: /^Line \d of 3$/ }))
  } finally { cleanup(); restore() }
})

test('Quick AR submits from the closing card only, with Make changes beside it, and plays the received animation', async () => {
  const { posts, restore } = setup(390, { items: [line(1, { status: 'available', availableQuantity: 10 }), line(2)], itemCount: 2 })
  const { render, fireEvent, cleanup, waitFor } = await import('@testing-library/react/pure')
  const { QuickAvailability } = await import('../components/workspace/quick-availability.tsx')
  try {
    const view = render(<QuickAvailability token="tok" />)
    await view.findByRole('region', { name: 'Line 2 of 2' })
    assert.equal(view.queryByRole('button', { name: /^Complete/ }), null, 'No Submit on a line card')
    fireEvent.click(view.getByRole('button', { name: 'Available' }))
    assert.ok(await view.findByRole('heading', { name: 'All 2 lines have a status' }, { timeout: 2000 }))
    // Make changes goes back to the cards.
    fireEvent.click(view.getByRole('button', { name: 'Make changes' }))
    assert.ok(view.getByRole('region', { name: 'Line 1 of 2' }))
    fireEvent.click(view.getByRole('button', { name: 'Next' }))
    fireEvent.click(view.getByRole('button', { name: 'Next' }))
    fireEvent.click(view.getByRole('button', { name: 'Complete' }))
    await waitFor(() => assert.deepEqual(posts.at(-1), { submit: true, supplierNote: '' }))
    assert.ok(await view.findByText('Availability received'), 'The received animation plays')
    assert.ok(await view.findByRole('button', { name: 'Complete' }))
  } finally { cleanup(); restore() }
})

test('Quick AR is read-only once closed, and the full form from 900px', async () => {
  const closed = setup(390, { status: 'closed' })
  const { render, cleanup } = await import('@testing-library/react/pure')
  const { QuickAvailability } = await import('../components/workspace/quick-availability.tsx')
  try {
    const view = render(<QuickAvailability token="tok" />)
    assert.ok(await view.findByText(/This request is closed/))
    assert.equal((view.getByRole('button', { name: 'Available' }) as HTMLButtonElement).disabled, true)
  } finally { cleanup(); closed.restore() }

  const desktop = setup(1280)
  try {
    const view = render(<QuickAvailability token="tok" />)
    assert.ok(await view.findByRole('button', { name: 'Complete' }), 'Desktop gets the full form')
    assert.equal(view.queryByRole('region', { name: /Line \d of/ }), null)
  } finally { cleanup(); desktop.restore() }
})

test('the full form on a phone switches between List and Cards; a card edits qty, price and note and shows the price', async () => {
  const { posts, restore } = setup(390)
  const { render, fireEvent, cleanup, waitFor, within } = await import('@testing-library/react/pure')
  const { PublicAvailability } = await import('../components/workspace/public-availability.tsx')
  try {
    const view = render(<PublicAvailability token="tok" />)
    const cards = await view.findByRole('radio', { name: 'Cards' })
    assert.equal(view.getByRole('radio', { name: 'List' }).getAttribute('aria-checked'), 'true', 'List is the default')
    fireEvent.click(cards)
    assert.equal(window.localStorage.getItem('lps.ar.view'), 'cards')
    const card = view.getByRole('region', { name: 'Line 2 of 3' })
    const price = within(card).getByRole('textbox', { name: 'Unit price' }) as HTMLInputElement
    fireEvent.change(price, { target: { value: '7.5' } })
    fireEvent.blur(price)
    const avail = within(card).getByRole('textbox', { name: 'Avail qty' })
    fireEvent.change(avail, { target: { value: '18' } })
    fireEvent.blur(avail)
    const note = within(card).getByRole('textbox', { name: 'Note' })
    fireEvent.change(note, { target: { value: 'Ready Friday' } })
    fireEvent.blur(note)
    await waitFor(() => assert.equal(posts.length, 3))
    assert.deepEqual(posts, [
      { itemId: 2, changes: { unit_price: '7.5' } },
      { itemId: 2, changes: { available_quantity: '18' } },
      { itemId: 2, changes: { note_from_supplier: 'Ready Friday' } },
    ])
    await waitFor(() => assert.match(view.getByRole('region', { name: 'Line 2 of 3' }).textContent!, /Line total\$135\.00/))
    assert.ok(view.getByRole('region', { name: 'Line 2 of 3' }), 'Field edits do not move the card')
    // Cards has no Submit; List brings it back.
    assert.equal(view.queryByRole('button', { name: /^Complete/ }), null)
    fireEvent.click(view.getByRole('radio', { name: 'List' }))
    assert.equal(view.queryByRole('region', { name: /Line \d of/ }), null)
    assert.ok(view.getByRole('button', { name: 'Complete' }))
  } finally { cleanup(); restore() }
})

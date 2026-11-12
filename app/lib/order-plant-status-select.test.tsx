import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { JSDOM } from 'jsdom'
import { readFileSync } from 'node:fs'
import type { Order } from './orders'

const sample: Order = {
  id: 11, supplierId: 7, supplierName: 'Synthetic Nursery', status: 'new', fulfillmentMethod: null,
  confirmationDate: null, createdAt: '2026-11-12T12:00:00Z', additionalDetails: null, changeLog: null,
  noteFromSupplier: null, availabilityRequestId: null,
  items: [{ id: 110, name: 'Synthetic fern', status: 'pending', size: '5 G', quantity: 3, unitPrice: 20, total: 60, noteForSupplier: null, noteFromSupplier: 'Existing reply' }],
}

test('local supplier Order line picker preserves selection, gates and existing staged save controller', async t => {
  const dom = new JSDOM('<html><body></body></html>', { url: 'http://localhost' })
  let mobile = false
  const win = dom.window
  Object.defineProperty(win, 'matchMedia', { value: (query: string) => ({ matches: query.includes('max-width') ? mobile : !mobile, addEventListener() {}, removeEventListener() {} }) })
  Object.defineProperty(win.HTMLDialogElement.prototype, 'showModal', { value() { this.setAttribute('open', ''); this.querySelector('select')?.focus() } })
  for (const [key, value] of Object.entries({ window: win, self: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement, Element: win.Element, Node: win.Node, getComputedStyle: win.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  }
  const originalFetch = globalThis.fetch
  const { render, fireEvent, cleanup, act, within } = await import('@testing-library/react/pure')
  const { OrderCard, OrderLineGroups } = await import('../components/workspace/orders')
  const { OrderPlantStatusSelect } = await import('../components/workspace/order-plant-status-select')
  t.afterEach(() => { cleanup(); globalThis.fetch = originalFetch; mobile = false })

  await t.test('seven exact options, keyboard/typeahead, dismissal and same-value native parity', () => {
    const changes: string[] = []
    const view = render(<><OrderPlantStatusSelect value="pending" onChange={value => changes.push(value)} label="Plant status for synthetic fern" /><button>Next</button></>)
    const trigger = view.getByRole('combobox')
    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'Enter' })
    assert.equal(document.activeElement, trigger)
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    assert.deepEqual(view.getAllByRole('option').map(option => option.textContent), ['Pending', 'Available', 'Partial Qty', 'Unavailable', 'Diff Sz/Sub', 'Need to Order', 'Arriving Soon'])
    assert.equal(view.getByRole('option', { name: 'Pending' }).getAttribute('aria-selected'), 'true')
    fireEvent.pointerMove(view.getByRole('option', { name: 'Available' }))
    fireEvent.keyDown(trigger, { key: 'Escape' })
    assert.equal(document.activeElement, trigger)
    assert.deepEqual(changes, [])
    fireEvent.click(trigger)
    fireEvent.click(view.getByRole('option', { name: 'Pending' }))
    assert.deepEqual(changes, [])
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    assert.equal(trigger.getAttribute('aria-activedescendant'), view.getByRole('option', { name: 'Available' }).id)
    fireEvent.keyDown(trigger, { key: 'n' })
    assert.equal(trigger.getAttribute('aria-activedescendant'), view.getByRole('option', { name: 'Need to Order' }).id)
    fireEvent.keyDown(trigger, { key: 'Enter' })
    assert.deepEqual(changes, ['need_to_order'])
    fireEvent.keyDown(trigger, { key: 'End' })
    assert.equal(trigger.getAttribute('aria-activedescendant'), view.getByRole('option', { name: 'Arriving Soon' }).id)
    fireEvent.keyDown(trigger, { key: 'Tab' })
    assert.equal(view.queryByRole('listbox'), null)
    assert.deepEqual(changes, ['need_to_order'])
  })

  await t.test('explicit opt-in only; supplierId alone, internal and grouped callers unchanged; read-only/closed not editable', () => {
    for (const props of [{ supplierId: 7, canEdit: true }, { canEdit: true }]) {
      const view = render(<OrderCard order={sample} {...props} />)
      if (!props.supplierId) fireEvent.click(view.getByRole('button', { name: 'Expand order O-11' }))
      assert.equal(view.getByRole('combobox', { name: 'Update plant status' }).tagName, 'SELECT')
      cleanup()
    }
    const grouped = render(<OrderLineGroups orders={[sample]} groupBy="status" supplierId={7} />)
    assert.equal(grouped.queryByRole('combobox'), null)
    cleanup()
    for (const props of [{ canEdit: false, order: sample }, { canEdit: true, order: { ...sample, closed: true } }, { canEdit: true, order: { ...sample, status: 'closed_won' as const } }]) {
      const view = render(<OrderCard supplierId={7} supplierStatusPicker {...props} />)
      assert.equal(view.queryByRole('combobox'), null)
      assert.equal(view.queryByRole('listbox'), null)
      cleanup()
    }
    const route = readFileSync(new URL('../app/partner/[id]/orders/[orderId]/page.tsx', import.meta.url), 'utf8')
    assert.match(route, /canEdit=\{canEdit\} supplierStatusPicker/)
  })

  await t.test('phone disclosure uses same local picker with line label, default caller stays native', () => {
    mobile = true
    for (const enabled of [false, true]) {
      const view = render(<OrderCard order={sample} supplierId={7} canEdit supplierStatusPicker={enabled} />)
      assert.equal(view.queryByRole('combobox'), null)
      fireEvent.click(view.getByRole('button', { name: 'Expand status and note for Line 1, Synthetic fern' }))
      assert.equal(view.getByRole('combobox').tagName, enabled ? 'BUTTON' : 'SELECT')
      if (enabled) assert.match(view.getByRole('combobox').getAttribute('aria-label')!, /Line 1, Synthetic fern, Pending/)
      cleanup()
    }
  })

  await t.test('same dialog/note staging, explicit Save, refused-write retry, notification and busy guards', async () => {
    const calls: { url: string; body: unknown }[] = []
    let reject = true
    let release: (() => void) | undefined
    globalThis.fetch = (async (input, init) => {
      const url = String(input)
      assert.ok(['/api/partner/7/orders/11/items/110', '/api/partner/7/orders/11/status-notification'].includes(url), `Unexpected fetch ${url}`)
      calls.push({ url, body: JSON.parse(String(init?.body)) })
      if (url.endsWith('/110') && !reject) await new Promise<void>(resolve => { release = resolve })
      return new Response(JSON.stringify(reject ? { error: 'Synthetic refusal' } : {}), { status: reject ? 400 : 200, headers: { 'content-type': 'application/json' } })
    }) as typeof fetch
    const view = render(<OrderCard order={sample} supplierId={7} canEdit supplierStatusPicker />)
    const trigger = view.getByRole('combobox')
    trigger.focus()
    fireEvent.click(trigger)
    fireEvent.click(view.getByRole('option', { name: 'Available' }))
    let dialog = view.getByRole('dialog')
    assert.ok(dialog.contains(document.activeElement))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    assert.equal(document.activeElement, trigger)
    assert.equal(calls.length, 0)
    fireEvent.click(trigger)
    fireEvent.click(view.getByRole('option', { name: 'Need to Order' }))
    dialog = view.getByRole('dialog')
    const note = within(dialog).getByRole('textbox')
    assert.equal((note as HTMLTextAreaElement).value, 'Existing reply')
    fireEvent.change(note, { target: { value: 'Synthetic ETA' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save status' }))
    assert.equal(document.activeElement, trigger)
    assert.match(trigger.textContent!, /Need to Order/)
    assert.equal(calls.length, 0)
    await act(async () => { fireEvent.click(view.getByRole('button', { name: 'Save 1 status change' })) })
    assert.match(view.getByRole('alert').textContent!, /Synthetic refusal/)
    assert.deepEqual(calls, [{ url: '/api/partner/7/orders/11/items/110', body: { status: 'need_to_order', noteFromSupplier: 'Synthetic ETA' } }])
    reject = false
    await act(async () => { fireEvent.click(view.getByRole('button', { name: 'Save 1 status change' })) })
    assert.equal((view.getByRole('button', { name: 'Acknowledge Received' }) as HTMLButtonElement).disabled, true)
    // Existing status callback is editable-only even while busy; its dialog
    // remains guarded and may not stage/save until the in-flight write ends.
    fireEvent.click(trigger)
    fireEvent.click(view.getByRole('option', { name: 'Unavailable' }))
    assert.equal((within(view.getByRole('dialog')).getByRole('button', { name: 'Saving…' }) as HTMLButtonElement).disabled, true)
    await act(async () => { release!() })
    assert.equal(calls.length, 3)
    assert.equal(calls[2].url, '/api/partner/7/orders/11/status-notification')
    assert.deepEqual(calls[2].body, { changes: [{ itemId: 110, status: 'need_to_order', note: 'Synthetic ETA' }] })
  })
})

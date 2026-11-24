import assert from 'node:assert/strict'
import test from 'node:test'
import React, { useState } from 'react'
import { JSDOM } from 'jsdom'
import type { ARDetail, ARItem } from './availability'
import type { Order, OrderItem } from './orders'

// The phone layout of 2026-11-23: Pending / All tabs, Set status on pending lines, a countdown at the foot.
async function phone() {
  const dom = new JSDOM('', { url: 'https://synthetic.example/' })
  for (const [key, value] of Object.entries({ window: dom.window, self: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, getComputedStyle: dom.window.getComputedStyle,
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 0),
    cancelAnimationFrame: (id: number) => clearTimeout(id), IS_REACT_ACT_ENVIRONMENT: true })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  }
  // jsdom has no modal dialogs; the order status dialog opens with showModal.
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  Object.defineProperty(dom.window, 'matchMedia', { configurable: true, value: (media: string) => ({
    matches: true, media, addEventListener() {}, removeEventListener() {} }) })
  return { dom, ...(await import('@testing-library/react/pure')) }
}

const arItem = (id: number, name: string, status: string | null): ARItem => ({
  id, name, size: '1 G', demandedQuantity: 2, availableQuantity: status ? 2 : null, status, unitPrice: 10,
  noteForSupplier: null, noteFromSupplier: null,
})

test('AR phone: Pending first, an answered line stays until Pending is chosen again, then the empty state', async () => {
  const { dom, render, fireEvent, act, cleanup, within } = await phone()
  const { AvailabilityRequestView } = await import('../components/workspace/availability-request-view')
  function Fixture() {
    const [items, setItems] = useState([arItem(1, 'Sage', null), arItem(2, 'Oak', 'available'), arItem(3, 'Muhly', null)])
    const request: ARDetail = { id: 5, jobRequestId: 1, jobName: 'Synthetic job', supplierId: 1, supplierName: 'Nursery', status: 'new',
      createdAt: '2026-11-01T12:00:00Z', submittedAt: null, shareCustomerDetails: false, customer: null, shipping: null,
      itemCount: items.length, answeredCount: items.filter((item) => item.status).length, noteForSupplier: null, items }
    return <AvailabilityRequestView request={request} loading={false} error="" saving={false} onSubmit={async () => false}
      onPatch={async (id, changes) => setItems((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item))} />
  }
  try {
    const view = render(<Fixture />)
    const names = () => within(view.getByTestId('availability-mobile-lines')).queryAllByRole('article').map((card) => card.getAttribute('aria-label'))
    const countdown = () => view.container.querySelector('[data-pending-countdown]')!.textContent
    assert.equal(view.getByRole('tab', { name: 'Pending 2' }).getAttribute('aria-selected'), 'true')
    assert.deepEqual(names(), ['Line 1, Sage', 'Line 2, Muhly'])
    assert.match(countdown()!, /2 of 3 still pending/)
    assert.equal(view.getAllByText('Set status').length, 2)
    // Available writes straight through; the line keeps its place on Pending.
    fireEvent.click(view.getByRole('button', { name: 'Line 1, Sage status, Pending' }))
    // Set status is Pending already: its menu offers only answers.
    assert.equal(view.queryByRole('option', { name: 'Pending' }), null)
    await act(async () => { fireEvent.click(view.getByRole('option', { name: 'Available' })) })
    assert.deepEqual(names(), ['Line 1, Sage', 'Line 2, Muhly'])
    assert.equal(view.getAllByText('Set status').length, 1)
    assert.match(countdown()!, /1 of 3 still pending/)
    assert.equal(view.getByRole('progressbar').getAttribute('aria-valuenow'), '2')
    fireEvent.click(view.getByRole('tab', { name: 'All 3' }))
    assert.equal(names().length, 3)
    fireEvent.click(view.getByRole('tab', { name: 'Pending 1' }))
    assert.deepEqual(names(), ['Line 1, Muhly'])
    fireEvent.click(view.getByRole('button', { name: 'Line 1, Muhly status, Pending' }))
    await act(async () => { fireEvent.click(view.getByRole('option', { name: 'Available' })) })
    fireEvent.click(view.getByRole('tab', { name: 'All 3' }))
    fireEvent.click(view.getByRole('tab', { name: 'Pending 0' }))
    assert.ok(view.container.querySelector('[data-nothing-pending]'))
    assert.match(countdown()!, /All 3 have a status/)
  } finally { cleanup(); dom.window.close() }
})

test('supplier order phone: tabs replace the strip row, pending lines get Set status, the countdown sits over the footer', async () => {
  const { dom, render, fireEvent, cleanup, within } = await phone()
  const { OrderCard } = await import('../components/workspace/orders')
  const line = (id: number, name: string, status: string): OrderItem => ({ id, name, size: '3 G', quantity: 1, unitPrice: 20, total: 20, status, noteForSupplier: null, noteFromSupplier: null })
  const order: Order = { id: 11, recordName: 'O-11', jobNames: ['Garden'], status: 'processing', supplierId: 7, supplierName: 'APS', availabilityRequestId: null, noteFromSupplier: null,
    fulfillmentMethod: 'pickup', confirmationDate: null, createdAt: '2026-11-01T12:00:00Z', additionalDetails: null, changeLog: null,
    items: [line(1, 'Sage', 'pending'), line(2, 'Oak', 'available')] }
  try {
    const view = render(<OrderCard order={order} supplierId={7} canEdit />)
    const lines = within(view.getByTestId('order-mobile-lines'))
    assert.deepEqual(lines.getAllByRole('article').map((card) => card.getAttribute('aria-label')), ['Line 1, Sage'])
    assert.ok(view.container.querySelector('[data-demand-summary] > div')!.classList.contains('max-[899px]:hidden'))
    // A pending line's row is its Set status alone, across the card (2026-11-24); Price comes with a status.
    assert.equal(within(lines.getByRole('article', { name: 'Line 1, Sage' })).queryByText('Price'), null)
    const set = lines.getByRole('combobox', { name: 'Set plant status' })
    assert.ok(set.closest('[data-set-status]'))
    assert.match(set.closest('[data-set-status]')!.firstElementChild!.className, /w-full/)
    assert.ok(![...set.querySelectorAll('option')].some((option) => !option.hidden && option.value === 'pending'))
    assert.match(view.container.querySelector('[data-pending-countdown]')!.textContent!, /1 of 2 still pendingSubtotal so far \$40\.00/)
    // Picking stages through the status dialog, as the pill does.
    fireEvent.change(set, { target: { value: 'available' } })
    assert.ok(view.getByRole('dialog'))
    fireEvent.click(view.getByRole('tab', { name: 'All 2' }))
    assert.equal(within(view.getByTestId('order-mobile-lines')).getAllByRole('article').length, 2)
  } finally { cleanup(); dom.window.close() }
})

test('compact countdown: one row of N of M pending and the subtotal, for the job page\'s narrow AR and request bars', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { PendingCountdown } = await import('../components/workspace/pending-progress')
  const dom = new JSDOM(renderToStaticMarkup(<PendingCountdown compact pending={12} total={33} subtotal={13929.2} />))
  try {
    const row = dom.window.document.querySelector('[data-pending-countdown] > div')!
    assert.equal(row.textContent, '12 of 33 pendingSubtotal $13,929.20')
    assert.match(row.className, /flex-nowrap/)
    assert.doesNotMatch(row.className, /flex-wrap/)
  } finally { dom.window.close() }
})

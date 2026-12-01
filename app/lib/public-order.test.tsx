import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { JSDOM } from 'jsdom'
import type { Order } from './orders'

const snapshot = (name = 'Saved plant', overrides: Partial<Order> = {}): Order => ({
  id: 901, supplierId: 77, supplierName: 'Synthetic nursery', status: 'new', closed: false,
  fulfillmentMethod: 'delivery', confirmationDate: null, createdAt: '2026-12-01T12:00:00Z',
  jobNames: ['Synthetic public Order'], jobSchedules: [{ expectedInstallDate: '2026-12-04', fulfillmentMethod: 'delivery' }],
  additionalDetails: [{ field: 'Delivery address', value: 'Synthetic garden' }], changeLog: 'Do not print change log',
  noteFromSupplier: 'Do not print supplier reply', availabilityRequestId: null,
  items: [{ id: 1, name, size: '5 G', quantity: 3, unitPrice: 0, total: 0, status: 'available', noteForSupplier: 'Yard note', noteFromSupplier: 'Do not print row reply' },
    { id: 2, name: 'Pending saved plant', size: null, quantity: 2, unitPrice: null, total: null, status: 'pending', noteForSupplier: null, noteFromSupplier: null }],
  ...overrides,
})
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const deferred = () => { let resolve!: (value: Response) => void; const promise = new Promise<Response>(r => { resolve = r }); return { promise, resolve } }

test('public Order Print uses the current permitted snapshot, without writes or stale output', async t => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/public/orders/synthetic-a' })
  const win = dom.window
  Object.defineProperty(win, 'matchMedia', { value: (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) })
  const originalFetch = globalThis.fetch
  for (const [key, value] of Object.entries({ window: win, self: win, document: win.document, navigator: win.navigator,
    HTMLElement: win.HTMLElement, Node: win.Node, CustomEvent: win.CustomEvent, getComputedStyle: win.getComputedStyle,
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 0),
    cancelAnimationFrame: clearTimeout, IS_REACT_ACT_ENVIRONMENT: true,
  })) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  const { render, fireEvent, waitFor, cleanup, act } = await import('@testing-library/react/pure')
  const { PublicOrder } = await import('../components/workspace/public-order')
  const reads: string[] = []
  let next: () => Promise<Response> = async () => json({ order: snapshot() })
  let prints: string[] = []
  globalThis.fetch = (async (url, options) => {
    assert.equal(options?.method ?? 'GET', 'GET')
    assert.equal(options?.cache, 'no-store')
    assert.match(String(url), /^\/api\/public\/orders\/synthetic-[ab]$/)
    reads.push(String(url))
    return next()
  }) as typeof fetch
  win.print = () => { prints.push(win.document.querySelector('#order-print-sheet')?.textContent ?? ''); win.dispatchEvent(new win.Event('afterprint')) }
  t.afterEach(() => { cleanup(); reads.length = 0; prints = []; next = async () => json({ order: snapshot() }) })
  t.after(() => { globalThis.fetch = originalFetch; win.close() })

  await t.test('visible labelled native button; fresh read is committed before print, all saved rows and null/zero preserved', async () => {
    const view = render(<PublicOrder token="synthetic-a" />)
    const button = await view.findByRole('button', { name: 'Print' })
    assert.match(button.getAttribute('aria-describedby') ?? '', /order-print-help/)
    assert.match(view.getByText(/choose Save as PDF/).textContent ?? '', /where supported/)
    await waitFor(() => assert.ok(win.document.querySelector('#order-print-sheet')))
    next = async () => json({ order: snapshot('Freshly permitted plant') })
    button.focus()
    fireEvent.click(button)
    await waitFor(() => assert.equal(prints.length, 1))
    assert.equal(reads.length, 2)
    assert.match(prints[0], /Freshly permitted plant/)
    assert.doesNotMatch(prints[0], /Saved plant|Do not print/)
    assert.match(prints[0], /Pending saved plant/)
    assert.match(prints[0], /Yard note/)
    assert.match(prints[0], /\$0\.00/)
    assert.match(prints[0], /—/)
    assert.equal(win.document.querySelectorAll('#order-print-sheet').length, 1)
    assert.equal(win.document.activeElement === button, true)
    assert.equal(view.queryByRole('button', { name: /acknowledge|share|copy/i }), null)
  })

  for (const [name, failure] of [
    ['revoked', () => Promise.resolve(json({ error: 'Unavailable' }, 404))],
    ['server failure', () => Promise.resolve(json({ error: 'Unavailable' }, 500))],
    ['network failure', () => Promise.reject(new Error('Network unavailable. Try again.'))],
    ['malformed JSON', () => Promise.resolve(new Response('not json'))],
    ['missing order', () => Promise.resolve(json({}))],
    ['malformed rows', () => Promise.resolve(json({ order: snapshot('bad', { items: [null] as never }) }))],
    ['different Order', () => Promise.resolve(json({ order: snapshot('wrong', { id: 902 }) }))],
    ['different supplier', () => Promise.resolve(json({ order: snapshot('wrong', { supplierId: 78 }) }))],
  ] as const) await t.test(`${name} after earlier success clears old sheet and never calls print`, async () => {
    const view = render(<PublicOrder token="synthetic-a" />)
    const button = await view.findByRole('button', { name: 'Print' })
    await waitFor(() => assert.ok(win.document.querySelector('#order-print-sheet')))
    next = failure
    fireEvent.click(button)
    await view.findByRole('alert')
    assert.equal(win.document.querySelector('#order-print-sheet'), null)
    assert.equal(view.queryByRole('button', { name: 'Print' }), null)
    assert.equal(prints.length, 0)
  })

  await t.test('loading and unavailable initial reads never offer Print', async () => {
    const pending = deferred(); next = () => pending.promise
    const view = render(<PublicOrder token="synthetic-a" />)
    assert.match(view.getByRole('status').textContent ?? '', /Loading/)
    assert.equal(view.queryByRole('button', { name: 'Print' }), null)
    await act(async () => pending.resolve(json({ order: { items: [] } })))
    await view.findByRole('alert')
    assert.equal(prints.length, 0)
    assert.equal(win.document.querySelector('#order-print-sheet'), null)
  })

  await t.test('duplicate clicks and focus/poll refresh cannot race a print validation', async () => {
    const view = render(<PublicOrder token="synthetic-a" />)
    const button = await view.findByRole('button', { name: 'Print' })
    const pending = deferred(); next = () => pending.promise
    fireEvent.click(button); fireEvent.click(button)
    act(() => { win.dispatchEvent(new win.Event('focus')) })
    assert.equal(reads.length, 2)
    assert.equal((view.getByRole('button', { name: 'Checking…' }) as HTMLButtonElement).disabled, true)
    await act(async () => pending.resolve(json({ order: snapshot('Newest print') })))
    await waitFor(() => assert.equal(prints.length, 1))
    assert.match(prints[0], /Newest print/)
  })

  await t.test('an older background response cannot overwrite a newer permitted print or revocation', async () => {
    const view = render(<PublicOrder token="synthetic-a" />)
    const button = await view.findByRole('button', { name: 'Print' })
    const older = deferred(); next = () => older.promise
    act(() => { win.dispatchEvent(new win.Event('focus')) })
    next = async () => json({ error: 'revoked' }, 404)
    fireEvent.click(button)
    await view.findByRole('alert')
    await act(async () => older.resolve(json({ order: snapshot('Stale response') })))
    assert.equal(win.document.querySelector('#order-print-sheet'), null)
    assert.equal(prints.length, 0)
  })

  await t.test('token navigation rejects an in-flight Print and initial read from the previous token', async () => {
    const view = render(<PublicOrder token="synthetic-a" />)
    const button = await view.findByRole('button', { name: 'Print' })
    const older = deferred(); next = () => older.promise
    fireEvent.click(button)
    next = async () => json({ order: snapshot('Other permitted Order', { id: 902 }) })
    view.rerender(<PublicOrder token="synthetic-b" />)
    await view.findByRole('button', { name: 'Print' })
    await waitFor(() => assert.match(win.document.querySelector('#order-print-sheet')?.textContent ?? '', /Other permitted Order/))
    await act(async () => older.resolve(json({ order: snapshot('Old token data') })))
    assert.equal(prints.length, 0)
    assert.doesNotMatch(win.document.querySelector('#order-print-sheet')?.textContent ?? '', /Old token data/)
    assert.equal(reads.at(-1), '/api/public/orders/synthetic-b')
  })
})

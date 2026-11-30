import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { afterEach, beforeEach } from 'node:test'
import React from 'react'
import { JSDOM } from 'jsdom'
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { SupplierARPanel } from '../components/workspace/supplier-ar-panel'
import { AREditorFooter, type AREditor } from '../components/workspace/ar-editor'
import { ARLineTable } from '../components/workspace/availability'
import type { ARDetail, ARItem } from './availability'

// DOM/source scope regressions only; native geometry and media are browser QA.
const item: ARItem = { id: 1, name: 'Synthetic Artemisia', size: '1 G', demandedQuantity: 9,
  availableQuantity: null, status: null, unitPrice: null, noteForSupplier: null, noteFromSupplier: null }
const ar: ARDetail = { id: 1, jobRequestId: 1, jobName: 'Synthetic courtyard', supplierId: 1,
  supplierName: 'Demo nursery', status: 'draft', createdAt: '2026-11-30T12:00:00Z', submittedAt: null,
  shareCustomerDetails: false, customer: null, shipping: null, itemCount: 1, answeredCount: 0,
  noteForSupplier: null, items: [item] }
let dom: JSDOM
let previous: PropertyDescriptorMap
const keys = ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'getComputedStyle',
  'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT', 'fetch', 'ResizeObserver']
beforeEach(() => {
  previous = Object.getOwnPropertyDescriptors(globalThis)
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://synthetic.example/' })
  Object.defineProperty(dom.window, 'matchMedia', { value: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) })
  const values = { window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, getComputedStyle: dom.window.getComputedStyle,
    requestAnimationFrame: (fn: FrameRequestCallback) => setTimeout(() => fn(Date.now()), 0),
    cancelAnimationFrame: (id: number) => clearTimeout(id), IS_REACT_ACT_ENVIRONMENT: true }
  for (const [key, value] of Object.entries(values)) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
})
afterEach(() => {
  cleanup(); dom.window.close()
  for (const key of keys) {
    if (previous[key]) Object.defineProperty(globalThis, key, previous[key])
    else Reflect.deleteProperty(globalThis, key)
  }
})

test('only the active Job AR panel owns balanced compact footer; opening and dismissing status never writes', async () => {
  const calls: string[] = []
  globalThis.fetch = async (input, init) => {
    const call = `${init?.method ?? 'GET'} ${input}`; calls.push(call)
    assert.equal(call, 'GET /api/availability-requests/1')
    return new Response(JSON.stringify({ request: ar }), { headers: { 'content-type': 'application/json' } })
  }
  const view = render(<SupplierARPanel arId={1} />)
  await waitFor(() => assert.ok(view.getByRole('button', { name: 'Publish' })))
  const panel = view.container.querySelector('[data-supplier-ar-panel="1"]')!
  const footer = panel.querySelector('.supplier-ar-submit')!
  assert.ok(footer)
  assert.equal(footer.className.includes('pr-16'), false)
  const status = within(panel as HTMLElement).getByRole('button', { name: 'Line 1, Synthetic Artemisia status, Pending' })
  assert.ok(status.closest('[data-set-status]'))
  assert.equal(status.textContent, 'Set status')
  fireEvent.click(status)
  const menu = view.getByRole('listbox', { name: 'Line 1, Synthetic Artemisia status' })
  assert.deepEqual(within(menu).getAllByRole('option').map(option => option.textContent),
    ['Available', 'Unavailable', 'Diff Sz/Sub', 'Can Order/Arriving Soon', 'Partial Qty'])
  fireEvent.keyDown(within(menu).getAllByRole('option')[0], { key: 'Escape' })
  // Focus returns on the next animation frame. Compare identity as a boolean:
  // a transient miss must not serialize React's cyclic DOM/fiber graph.
  await waitFor(() => assert.ok(document.activeElement === status))
  assert.equal(status.getAttribute('aria-expanded'), 'false')
  assert.deepEqual(calls, ['GET /api/availability-requests/1'])
})

test('phone AR measures the real footer for native focus clearance and restores its scroller on exit', async () => {
  let resize = () => {}
  let disconnected = false
  globalThis.ResizeObserver = class {
    constructor(callback: () => void) { resize = callback }
    observe() {}
    disconnect() { disconnected = true }
  } as unknown as typeof ResizeObserver
  globalThis.fetch = async () => new Response(JSON.stringify({ request: ar }), { headers: { 'content-type': 'application/json' } })
  const view = render(<main aria-label="Selected job" style={{ scrollPaddingBottom: '7px' }}><SupplierARPanel arId={1} /></main>)
  await waitFor(() => assert.ok(view.getByRole('button', { name: 'Publish' })))
  const scroller = view.getByRole('main', { name: 'Selected job' })
  const footer = view.container.querySelector<HTMLElement>('.supplier-ar-submit')!
  const note = view.getByRole('textbox', { name: 'Note for this request' })
  let height = 114
  let noteHeight = 90
  footer.getBoundingClientRect = () => ({ height } as DOMRect)
  note.getBoundingClientRect = () => ({ height: noteHeight } as DOMRect)
  resize()
  assert.equal(scroller.style.scrollPaddingBottom, '171px')
  height = 178
  resize()
  assert.equal(scroller.style.scrollPaddingBottom, '235px')
  noteHeight = 354
  resize()
  assert.equal(scroller.style.scrollPaddingBottom, '367px')
  view.rerender(<main aria-label="Selected job" style={{ scrollPaddingBottom: '7px' }} />)
  assert.ok(disconnected)
  assert.equal(scroller.style.scrollPaddingBottom, '7px')
})

test('shared portal controls remain unscoped; unchanged admin action labels, disabled and closed gates', () => {
  const shared = render(<ARLineTable items={[item]} editable mobileCards design="portal" />)
  assert.equal(shared.container.querySelector('[data-supplier-ar-panel], .supplier-ar-submit'), null)
  assert.ok(shared.getByRole('button', { name: 'Line 1, Synthetic Artemisia status, Pending' }))
  shared.unmount()
  let submits = 0
  for (const [status, submittedAt, saving, label] of [
    ['draft', null, false, 'Publish'], ['draft', null, true, 'Publishing…'],
    ['new', null, false, 'Submit request'], ['new', '2026-11-29', false, 'Submit again'],
    ['new', null, true, 'Submitting…'],
  ] as const) {
    const editor = { ar: { ...ar, status, submittedAt }, saving, saveNotice: '', submit: () => { submits++ } } as unknown as AREditor
    const view = render(<AREditorFooter editor={editor} portal />)
    const button = view.getByRole('button', { name: label }) as HTMLButtonElement
    assert.equal(button.disabled, saving)
    assert.equal(view.container.querySelector('.supplier-ar-submit'), null)
    view.unmount()
  }
  const closed = render(<AREditorFooter editor={{ ar: { ...ar, status: 'closed' } } as AREditor} portal />)
  assert.equal(closed.queryByRole('button'), null)
  assert.equal(submits, 0)
})

test('phone-only styles require the active AR ancestry and never globally change shared controls or creation', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
  const scoped = css.slice(css.indexOf('/* Only the focused Job\'s active supplier AR phone tab.'), css.indexOf('@media print {'))
  assert.match(scoped, /@media \(max-width: 899px\)/)
  assert.match(scoped, /\[data-vt-page\]:has\(\[data-supplier-ar-panel\]\) > #jobs-new-trigger\s*\{\s*display: none/)
  assert.match(scoped, /\[data-supplier-ar-panel\] > \.supplier-ar-submit > button/)
  assert.match(scoped, /\.supplier-ar-submit\s*\{\s*position: sticky;\s*bottom: 0/)
  assert.match(scoped, /\[data-supplier-ar-panel\] \[data-set-status\] > button/)
  assert.match(scoped, /min-height: 44px/)
  assert.match(scoped, /button:focus-visible\s*\{\s*outline: 2px solid var\(--ring\)/)
  assert.match(scoped, /forced-colors: active/)
  assert.equal(/font-size:|transform:|zoom:/.test(scoped), false)
  const shell = readFileSync(new URL('../components/workspace/shell.tsx', import.meta.url), 'utf8')
  assert.match(shell, /<NewJobRequestButton fab fromSelectedEntry=\{replaceNewJobEntry\}/)
  assert.match(shell, /<NewJobRequestButton compact fromSelectedEntry/)
})

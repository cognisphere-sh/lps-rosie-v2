import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { afterEach, beforeEach } from 'node:test'
import React, { useState } from 'react'
import { JSDOM } from 'jsdom'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { MultiFilter } from '../components/workspace/table-parts.tsx'

let dom: JSDOM
beforeEach(() => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/photos' })
  const win = dom.window
  for (const [key, value] of Object.entries({
    window: win, document: win.document, navigator: win.navigator,
    HTMLElement: win.HTMLElement, Node: win.Node, MouseEvent: win.MouseEvent,
    KeyboardEvent: win.KeyboardEvent, getComputedStyle: win.getComputedStyle,
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 0),
    cancelAnimationFrame: (id: number) => clearTimeout(id), IS_REACT_ACT_ENVIRONMENT: true,
  })) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  Object.defineProperty(win.HTMLElement.prototype, 'attachEvent', { configurable: true, value() {} })
  Object.defineProperty(win.HTMLElement.prototype, 'detachEvent', { configurable: true, value() {} })
})
afterEach(() => { cleanup(); dom.window.close() })

function PhotosHarness({ consume = true }: { consume?: boolean }) {
  const [selected, setSelected] = useState(['Demo Nursery'])
  const [actions, setActions] = useState(0)
  return <>
    <MultiFilter allLabel="All suppliers" selectionLabel="Supplier" accessibleName="Supplier"
      options={['Demo Nursery', 'Example Growers', 'Sample Trees']} selected={selected} onChange={setSelected}
      consumeOutsideClick={consume} restoreFocusOnClose />
    <output data-testid="results">{selected.join('|')}</output>
    <output data-testid="actions">{actions}</output>
    <button onPointerDown={() => setActions((n) => n + 100)} onPointerUp={() => setActions((n) => n + 10)} onClick={() => setActions((n) => n + 1)}>Photo</button>
    <button onClick={() => setActions((n) => n + 1)}>Delete photo</button>
    <button onClick={() => setActions((n) => n + 1)}>Attach</button>
  </>
}
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)) })

for (const action of ['Photo', 'Delete photo', 'Attach']) {
  test(`outside gesture dismisses without activating ${action}; next click works`, async () => {
    const user = userEvent.setup({ document })
    const view = render(<PhotosHarness />)
    const trigger = view.getByRole('button', { name: 'Supplier, 1 selected' })
    await user.click(trigger)
    const target = view.getByRole('button', { name: new RegExp(`^${action}$`) })
    assert.equal(fireEvent.pointerDown(target, { pointerType: 'touch', cancelable: true }), false)
    assert.equal(trigger.getAttribute('aria-expanded'), 'true', 'do not remove before the completing click')
    assert.equal(fireEvent.pointerUp(target, { pointerType: 'touch', cancelable: true }), false)
    assert.equal(fireEvent.click(target), false)
    await settle()
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(document.activeElement, trigger)
    assert.equal(view.getByTestId('actions').textContent, '0')
    assert.equal(view.getByTestId('results').textContent, 'Demo Nursery')
    fireEvent.click(target)
    assert.equal(view.getByTestId('actions').textContent, '1', 'no leftover suppression')
    await user.click(trigger)
    assert.equal(view.getByRole('button', { name: 'Demo Nursery' }).getAttribute('aria-pressed'), 'true')
  })
}

test('search, multi-selection, trigger, keyboard Escape and explicit Clear retain their semantics', async () => {
  const user = userEvent.setup({ document })
  const view = render(<PhotosHarness />)
  let trigger = view.getByRole('button', { name: 'Supplier, 1 selected' })
  await user.click(trigger)
  await user.type(view.getByRole('textbox', { name: 'Filter suppliers…' }), 'Example')
  assert.equal(view.queryByRole('button', { name: 'Sample Trees' }), null)
  const option = view.getByRole('button', { name: 'Example Growers' })
  option.focus()
  await user.keyboard(' ')
  trigger = view.getByRole('button', { name: 'Supplier, 2 selected' })
  assert.equal(trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(view.getByTestId('results').textContent, 'Demo Nursery|Example Growers')
  await user.keyboard('{Escape}')
  await settle()
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(document.activeElement, trigger)
  await user.click(trigger)
  await user.click(trigger)
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(view.getByTestId('results').textContent, 'Demo Nursery|Example Growers')
  await user.click(trigger)
  await user.click(view.getByRole('button', { name: 'Clear selection' }))
  assert.equal(view.getByTestId('results').textContent, '')
  assert.equal(trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(view.queryByRole('button', { name: /Done|Apply|Save/ }), null)
})

test('ordinary shared callers retain mousedown dismissal and background activation', async () => {
  const user = userEvent.setup({ document })
  const view = render(<PhotosHarness consume={false} />)
  const trigger = view.getByRole('button', { name: 'Supplier, 1 selected' })
  await user.click(trigger)
  const target = view.getByRole('button', { name: 'Attach' })
  fireEvent.mouseDown(target)
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  fireEvent.click(target)
  assert.equal(view.getByTestId('actions').textContent, '1')
  await settle()
})

test('Photos opts in only its supplier menu, without changing query/results or sibling defaults', () => {
  const page = readFileSync(new URL('../app/(workspace)/photos/page.tsx', import.meta.url), 'utf8')
  const menus = [...page.matchAll(/<MultiFilter\b[\s\S]*?\/>/g)].map((m) => m[0])
  assert.equal(menus.length, 4)
  assert.match(menus[0], /selected=\{supplierPick\}/)
  assert.match(menus[0], /onChange=\{setSupplierPick\}/)
  assert.match(menus[0], /consumeOutsideClick/)
  assert.match(menus[0], /restoreFocusOnClose/)
  for (const menu of menus.slice(1)) assert.doesNotMatch(menu, /consumeOutsideClick|restoreFocusOnClose/)
})

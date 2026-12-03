import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { JSDOM } from 'jsdom'
import type { JobRequestRow } from './rows'
import { availabilityItem, availabilityRequest, edgeAvailabilityItems, edgeAvailabilityText, primaryAvailabilityText } from './test-fixtures/text-availability'
import legacy from './test-fixtures/text-availability-legacy.json'

test('quote templates escape card clipping and dismiss from the portal', async () => {
  const dom = new JSDOM('', { url: 'http://localhost' })
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  }
  const { render, fireEvent, cleanup } = await import('@testing-library/react/pure')
  const { CopyQuoteMenu } = await import('../components/workspace/copy-quote-menu')
  try {
    const view = render(<div style={{ overflow: 'hidden', height: 40 }}><CopyQuoteMenu request={{} as JobRequestRow} /></div>)
    const trigger = view.getByRole('button', { name: 'Share quote' })
    fireEvent.click(trigger)
    const menu = view.getByRole('menu', { name: 'Share quote' })
    assert.equal(menu.parentElement, document.body, 'Menu must escape the clipping card')
    assert.equal(view.getAllByRole('menuitem').length, 4)
    fireEvent.pointerDown(view.getByRole('menuitem', { name: 'HTML Quote' }))
    assert.equal(trigger.getAttribute('aria-expanded'), 'true', 'Portal interaction is not an outside click')
    fireEvent.keyDown(menu, { key: 'Escape' })
    assert.equal(view.queryByRole('menu'), null)
    assert.equal(document.activeElement, trigger)
    fireEvent.click(trigger)
    fireEvent.scroll(window)
    assert.equal(view.queryByRole('menu'), null)
    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    assert.equal(view.queryByRole('menu'), null)
  } finally { cleanup(); dom.window.close() }
})

test('focused-mobile quote menu waits for visible placement before keyboard focus', async () => {
  const dom = new JSDOM('', { url: 'http://localhost' })
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  }
  const placements: boolean[] = []
  const focus = dom.window.HTMLElement.prototype.focus
  // JSDOM otherwise permits focus on visibility:hidden portals, unlike a browser.
  Object.defineProperty(dom.window.HTMLElement.prototype, 'focus', { configurable: true, value(this: HTMLElement, options?: FocusOptions) {
    const menu = this.closest<HTMLElement>('[role="menu"]')
    if (menu) {
      const placed = menu.style.visibility !== 'hidden'
      placements.push(placed)
      if (!placed) return
    }
    focus.call(this, options)
  } })
  const { render, fireEvent, cleanup } = await import('@testing-library/react/pure')
  const { CopyQuoteMenu } = await import('../components/workspace/copy-quote-menu')
  try {
    const view = render(<CopyQuoteMenu request={{} as JobRequestRow} focusedMobile />)
    const trigger = view.getByRole('button', { name: 'Share quote' })
    fireEvent.click(trigger)
    assert.deepEqual(placements, [true])
    assert.equal(document.activeElement === view.getByRole('menuitem', { name: 'Text Quote' }), true)
    assert.equal(trigger.querySelector('.lucide-chevron-down') === null, true)
    assert.equal(trigger.firstElementChild?.tagName === 'SPAN' && trigger.firstElementChild.classList.contains('h-6'), true)
    assert.equal(trigger.classList.contains('h-11') && trigger.classList.contains('bg-transparent') && trigger.classList.contains('focus-visible:outline-solid'), true)
    fireEvent.keyDown(view.getByRole('menu'), { key: 'Escape' })
    assert.equal(document.activeElement === trigger, true)
    assert.equal(view.queryByRole('menu') === null, true)
  } finally { cleanup(); dom.window.close() }
})

for (const rich of [false, true]) {
  test(`clipboard routes preserve the other three templates byte-for-byte (${rich ? 'rich MIME' : 'raw HTML fallback'})`, async () => {
    const dom = new JSDOM('', { url: 'http://localhost' })
    for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
      HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true })) {
      Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
    }
    class MockClipboardItem {
      constructor(readonly data: Record<string, Blob>) {}
    }
    Object.defineProperty(globalThis, 'ClipboardItem', { configurable: true, writable: true, value: rich ? MockClipboardItem : undefined })
    const textWrites: string[] = []
    const mimeWrites: MockClipboardItem[][] = []
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (text: string) => { textWrites.push(text) },
      ...(rich ? { write: async (items: MockClipboardItem[]) => { mimeWrites.push(items) } } : {}),
    } })
    const { render, fireEvent, cleanup, waitFor } = await import('@testing-library/react/pure')
    const { CopyQuoteMenu } = await import('../components/workspace/copy-quote-menu')
    try {
      for (const [key, request, availability] of [
        ['primary', availabilityRequest(), primaryAvailabilityText],
        ['edge', availabilityRequest(edgeAvailabilityItems()), edgeAvailabilityText],
      ] as const) {
        const saved = legacy[key]
        const view = render(<CopyQuoteMenu request={request} />)
        for (const [label, expected] of [
          ['Text Quote', saved.quote], ['HTML Quote', saved.quote],
          ['Text Availability', { text: availability, html: '' }], ['HTML Availability', saved.availability],
        ] as const) {
          textWrites.length = 0; mimeWrites.length = 0
          fireEvent.click(view.getByRole('button', { name: 'Share quote' }))
          assert.deepEqual(view.getAllByRole('menuitem').map((item) => item.textContent), ['Text Quote', 'HTML Quote', 'Text Availability', 'HTML Availability'])
          fireEvent.click(view.getByRole('menuitem', { name: label }))
          await waitFor(() => assert.equal(view.queryByRole('menu') === null, true))
          if (rich && label.startsWith('HTML')) {
            assert.equal(mimeWrites.length, 1)
            assert.equal(textWrites.length, 0)
            assert.deepEqual(Object.keys(mimeWrites[0][0].data), ['text/html', 'text/plain'])
            assert.equal(await mimeWrites[0][0].data['text/html'].text(), expected.html)
            assert.equal(await mimeWrites[0][0].data['text/plain'].text(), expected.text)
          } else {
            assert.equal(mimeWrites.length, 0)
            assert.deepEqual(textWrites, [label.startsWith('HTML') ? expected.html : expected.text])
          }
        }
        view.unmount()
      }
    } finally { cleanup(); dom.window.close(); Reflect.deleteProperty(globalThis, 'ClipboardItem') }
  })
}

test('incomplete input or clipboard rejection never reports a successful copy or changes the menu contract', async () => {
  const dom = new JSDOM('', { url: 'http://localhost' })
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  }
  let attempts = 0
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: async () => { attempts++; throw new Error('Mock clipboard denied') },
  } })
  const { render, fireEvent, cleanup, waitFor } = await import('@testing-library/react/pure')
  const { CopyQuoteMenu } = await import('../components/workspace/copy-quote-menu')
  try {
    for (const [request, expectedAttempts] of [
      [availabilityRequest([availabilityItem({ unitPrice: null })]), 0],
      [availabilityRequest([availabilityItem({ selectedCandidateId: 101, candidates: [] })]), 0],
      [availabilityRequest(), 1],
    ] as const) {
      attempts = 0
      const view = render(<CopyQuoteMenu request={request} />)
      fireEvent.click(view.getByRole('button', { name: 'Share quote' }))
      fireEvent.click(view.getByRole('menuitem', { name: 'Text Availability' }))
      await waitFor(() => assert.equal(view.getByRole('menuitem', { name: 'Text Availability' }).hasAttribute('disabled'), false))
      assert.equal(attempts, expectedAttempts)
      assert.equal(view.queryByRole('menu') !== null, true)
      assert.equal(view.getByRole('button', { name: 'Share quote' }).querySelector('.lucide-check') === null, true)
      view.unmount()
    }
  } finally { cleanup(); dom.window.close() }
})

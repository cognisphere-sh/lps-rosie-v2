import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { JSDOM } from 'jsdom'
import type { JobRequestRow } from './rows'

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
    const trigger = view.getByRole('button', { name: 'Copy quote' })
    fireEvent.click(trigger)
    const menu = view.getByRole('menu', { name: 'Copy quote template' })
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
    const trigger = view.getByRole('button', { name: 'Copy quote' })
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

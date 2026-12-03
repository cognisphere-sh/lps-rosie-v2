import assert from 'node:assert/strict'
import test, { afterEach, beforeEach } from 'node:test'
import React, { useRef } from 'react'
import { JSDOM } from 'jsdom'
import { act, cleanup, fireEvent, render } from '@testing-library/react'

import { usePhotoViewer } from './use-photo-viewer.ts'

let dom: JSDOM
beforeEach(() => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/plants' })
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document,
    history: dom.window.history, HTMLElement: dom.window.HTMLElement,
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(0), 0),
    IS_REACT_ACT_ENVIRONMENT: true })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  }
  history.replaceState({ external: 'prior' }, '', '/plants')
  history.pushState({ __NA: true, tree: ['genuine-next-metadata'], lpsView: null, other: 7 }, '', '/photos?q=palm')
})
afterEach(() => { cleanup(); dom.window.close() })

function Harness({ search = 'palm\nsize=15', ids = ['a', 'b', 'c'] }: { search?: string; ids?: string[] }) {
  const results = useRef<HTMLDivElement>(null)
  const viewer = usePhotoViewer(search, ids, results)
  return <div ref={results} tabIndex={-1} data-testid="results">
    {ids.map(id => <button key={id} onClick={event => viewer.open(id, event.currentTarget)}>Open {id}</button>)}
    <output>{viewer.id ?? 'closed'}</output>
    <button onClick={() => viewer.change('c')}>Next</button>
    <button onClick={viewer.close}>Close</button>
  </div>
}
const traverse = async (direction: 'back' | 'forward') => {
  await act(async () => {
    const popped = new Promise<void>(resolve => dom.window.addEventListener('popstate', () => resolve(), { once: true }))
    history[direction]()
    await popped
    await new Promise(resolve => setTimeout(resolve, 5))
  })
}
const close = async (button: HTMLElement) => {
  await act(async () => {
    const popped = new Promise<void>(resolve => dom.window.addEventListener('popstate', () => resolve(), { once: true }))
    fireEvent.click(button)
    await popped
  })
}

test('one Back closes the viewer over retained results; second traverses real prior history; Forward restores only this mount', async () => {
  const view = render(<Harness />)
  const grid = view.getByTestId('results')
  fireEvent.click(view.getByText('Open b'))
  fireEvent.click(view.getByText('Open b')) // repeated tap before a modal could paint
  assert.equal(view.container.querySelector('output')?.textContent, 'b')
  assert.equal(history.length, 3)
  assert.deepEqual(history.state.tree, ['genuine-next-metadata'])
  assert.equal(history.state.__NA, true)
  assert.equal(history.state.other, 7)
  await traverse('back')
  assert.equal(view.container.querySelector('output')?.textContent, 'closed')
  assert.equal(view.getByTestId('results') === grid, true)
  assert.equal(document.activeElement === view.getByText('Open b'), true)
  assert.equal(locationPath(), '/photos')
  const outside = document.createElement('button')
  document.body.append(outside)
  outside.focus()
  await traverse('back')
  assert.equal(locationPath(), '/plants')
  assert.equal(document.activeElement === outside, true)
  await traverse('forward')
  assert.equal(view.container.querySelector('output')?.textContent, 'closed')
  await traverse('forward')
  assert.equal(view.container.querySelector('output')?.textContent, 'b')
})
const locationPath = () => dom.window.location.pathname

test('gallery replaces only its own entry; close is one Back; repeated opens truncate Forward rather than growing a stack', async () => {
  const view = render(<Harness />)
  for (let n = 0; n < 3; n++) {
    fireEvent.click(view.getByText('Open a'))
    fireEvent.click(view.getByText('Next'))
    assert.equal(view.container.querySelector('output')?.textContent, 'c')
    assert.equal(history.length, 3)
    await close(view.getByText('Close'))
    assert.equal(view.container.querySelector('output')?.textContent, 'closed')
  }
  await traverse('forward')
  assert.equal(view.container.querySelector('output')?.textContent, 'c')
})

test('double Close cannot accidentally traverse the underlying route', async () => {
  const view = render(<Harness />)
  fireEvent.click(view.getByText('Open a'))
  await act(async () => {
    const popped = new Promise<void>(resolve => dom.window.addEventListener('popstate', () => resolve(), { once: true }))
    fireEvent.click(view.getByText('Close')); fireEvent.click(view.getByText('Close'))
    await popped
  })
  assert.equal(locationPath(), '/photos')
  assert.equal(view.container.querySelector('output')?.textContent, 'closed')
})

test('a changed search invalidates stale Forward even if the old photo id is present again', async () => {
  const view = render(<Harness />)
  fireEvent.click(view.getByText('Open a'))
  await traverse('back')
  view.rerender(<Harness search="different" />)
  view.rerender(<Harness />)
  await traverse('forward')
  assert.equal(view.container.querySelector('output')?.textContent, 'closed')
  assert.equal(history.state.lpsPhotoViewer, undefined)
  assert.equal(history.state.other, 7)
})

test('missing photos are not restored by Forward; missing opener falls back to the mounted results', async () => {
  const view = render(<Harness />)
  fireEvent.click(view.getByText('Open b'))
  view.rerender(<Harness ids={['a', 'c']} />)
  await traverse('back')
  assert.equal(document.activeElement === view.getByTestId('results'), true)
  await traverse('forward')
  assert.equal(view.container.querySelector('output')?.textContent, 'closed')
})

test('remount and unrelated chat entries do not restore expired photos or erase their other metadata', async () => {
  const view = render(<Harness />)
  fireEvent.click(view.getByText('Open a'))
  const viewerState = history.state
  view.unmount()
  assert.equal(history.state.lpsPhotoViewer, undefined)
  history.replaceState({ ...viewerState, lpsView: { view: { name: 'chat' }, depth: 1 } }, '')
  const next = render(<Harness />)
  assert.equal(next.container.querySelector('output')?.textContent, 'closed')
  assert.deepEqual(history.state.lpsView, { view: { name: 'chat' }, depth: 1 })
  assert.deepEqual(history.state.tree, ['genuine-next-metadata'])
})

test('direct /photos and external-source history still get exactly one local dismissal boundary', async () => {
  history.replaceState({ source: 'external' }, '', '/photos')
  const view = render(<Harness search="" />)
  const before = history.length
  fireEvent.click(view.getByText('Open c'))
  assert.equal(history.length, before + 1)
  assert.equal(history.state.source, 'external')
  await traverse('back')
  assert.equal(locationPath(), '/photos')
  assert.equal(view.container.querySelector('output')?.textContent, 'closed')
})

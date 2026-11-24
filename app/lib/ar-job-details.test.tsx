import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { JSDOM } from 'jsdom'
import { ARRequestHeader } from '../components/workspace/availability-request-view'
import type { ARDetail } from './availability'

// The AR's job details card is the order page's at every width (2026-11-24):
// one row — status, EDD, mode, items, total — then the Additional details.
const request = (changes: Partial<ARDetail> = {}) => ({
  id: 42, status: 'new', shareCustomerDetails: true, jobName: 'Aster Studio | Courtyard renovation',
  items: [{ id: 1, name: 'Oak', size: '30 G', demandedQuantity: 2, status: 'available', availableQuantity: 2, unitPrice: 30, noteForSupplier: null, noteFromSupplier: null }],
  customer: { name: 'Aster Studio', contacts: [{ name: 'Casey Reed', phone: '202-555-0148', email: 'casey@example.invalid', designation: null }] },
  shipping: { address: '24 Demo Lane', city: 'Sampletown', state: 'TX', zip: '00000' },
  jobSchedules: [{ fulfillmentMethod: 'delivery', expectedInstallDate: '2026-11-16' }],
  ...changes,
} as ARDetail)
function render(request: ARDetail, props: { detailsOpen?: boolean } = {}) {
  return new JSDOM(renderToStaticMarkup(<ARRequestHeader request={request} {...props} />))
}
const card = (dom: JSDOM) => dom.window.document.querySelector('section[aria-label="Job details"]')!
const additionalDetails = (dom: JSDOM) => dom.window.document.querySelector('section[aria-label="Additional details"]')

test('one row like the order page: status, EDD, mode — no name (the page header), count or total (the pending bar)', () => {
  const dom = render(request())
  try {
    assert.equal(card(dom).querySelector('header')!.textContent, 'NewEDDMon, 11/16Delivery')
    assert.doesNotMatch(card(dom).textContent!, /Aster Studio \| Courtyard|item|\$/)
    assert.equal(dom.window.document.querySelector('h1'), null)
  } finally { dom.window.close() }
})

test('each linked job has its own date and mode; a closed request reads Closed, read-only', () => {
  const dom = render(request({ status: 'closed', jobSchedules: [
    { fulfillmentMethod: 'pickup', expectedInstallDate: '2026-11-16' },
    { fulfillmentMethod: 'delivery', expectedInstallDate: '2026-11-17' },
  ] }))
  try {
    assert.equal(card(dom).querySelector('[aria-label="Job schedules"]')!.children.length, 2)
    assert.match(card(dom).textContent!, /^ClosedEDDMon, 11\/16PickupEDDTue, 11\/17Delivery/)
    assert.equal(card(dom).querySelector('header button, header select'), null)
  } finally { dom.window.close() }
})

test('shared details are the order page\'s Additional details: same fields, list and section', () => {
  const open = render(request())
  const closed = render(request(), { detailsOpen: false })
  try {
    const section = additionalDetails(open)!
    const fields = [...section.querySelectorAll('dl > div')].map((row) => [row.querySelector('dt')!.textContent, row.querySelector('dd')!.textContent])
    assert.deepEqual(fields, [
      ['Customer', 'Aster Studio'],
      ['Delivery address', '24 Demo Lane, Sampletown, TX, 00000'],
      ['Delivery contact', 'Casey Reed, casey@example.invalid, 202-555-0148'],
    ])
    assert.equal(section.querySelector('button')!.getAttribute('aria-expanded'), 'true')
    const toggle = additionalDetails(closed)!.querySelector('button')!
    assert.equal(toggle.getAttribute('aria-expanded'), 'false')
    assert.ok(closed.window.document.getElementById(toggle.getAttribute('aria-controls')!)!.hidden)
  } finally { open.window.close(); closed.window.close() }
})

test('privacy off omits the customer, address and contacts, even if a caller holds those values', () => {
  const dom = render(request({ shareCustomerDetails: false }))
  try {
    assert.equal(additionalDetails(dom), null)
    assert.doesNotMatch(dom.window.document.body.textContent ?? '', /Casey|Demo Lane|casey@|202-555/)
  } finally { dom.window.close() }
})

test('shared missing details keep the inclusion condition and the order fallbacks', () => {
  const text = (dom: JSDOM) => additionalDetails(dom)?.querySelector('dl')?.textContent ?? null
  const addressOnly = render(request({ customer: null }))
  const noDetails = render(request({ customer: null, shipping: null }))
  const missingAddress = render(request({ shipping: null }))
  try {
    assert.equal(text(addressOnly), 'CustomerNot providedDelivery address24 Demo Lane, Sampletown, TX, 00000')
    assert.equal(text(noDetails), null)
    assert.equal(text(missingAddress), 'CustomerAster StudioDelivery contactCasey Reed, casey@example.invalid, 202-555-0148')
  } finally { addressOnly.window.close(); noDetails.window.close(); missingAddress.window.close() }
})

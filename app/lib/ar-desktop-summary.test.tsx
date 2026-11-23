import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { JSDOM } from 'jsdom'
import { ARRequestHeader } from '../components/workspace/availability-request-view'
import { PartnerDetailHeader, PartnerFulfillment } from '../components/workspace/partner-detail-header'
import type { ARDetail } from './availability'

const request = (changes: Partial<ARDetail> = {}) => ({
  status: 'new', shareCustomerDetails: true,
  customer: { name: 'Aster Studio', contacts: [{ name: 'Casey Reed', phone: '202-555-0148', email: 'casey@example.invalid', designation: null }] },
  shipping: { address: '24 Demo Lane', city: 'Sampletown', state: 'TX', zip: '00000' },
  jobSchedules: [{ fulfillmentMethod: 'delivery', expectedInstallDate: '2026-11-16' }],
  ...changes,
} as ARDetail)
const name = 'Aster Studio | Courtyard renovation'
const status = <span>New</span>
function render(request: ARDetail, detailsOpen = true) {
  return new JSDOM(renderToStaticMarkup(<ARRequestHeader request={request} name={name} status={status} detailsOpen={detailsOpen} />))
}
const additionalDetails = (document: Document) => document.querySelector('section[aria-label="Additional details"]')

// The opt-in must only add hooks/display:contents. This structural equivalence
// and browser pixel/geometry comparison protect the existing phone presentation.
// The Additional details card under the header is the order page's (2026-11-23).
function withoutDesktopHooks(document: Document) {
  const root = document.querySelector('section')!
  additionalDetails(document)?.remove()
  const wrapper = root.querySelector('.ar-summary-layout')!
  wrapper.replaceWith(...wrapper.childNodes)
  for (const el of root.querySelectorAll('*')) {
    for (const token of [...el.classList]) if (token.startsWith('ar-summary-')) el.classList.remove(token)
    if (el.hasAttribute('class') && !el.className) el.removeAttribute('class')
  }
  root.classList.remove('ar-summary-header')
  return root.outerHTML
}
for (const shared of [true, false]) {
  test(`AR adds only desktop presentation hooks; legacy markup remains (${shared})`, () => {
    const actual = render(request({ shareCustomerDetails: shared }))
    const legacy = new JSDOM(renderToStaticMarkup(<PartnerDetailHeader name={name} status={status}
      schedule={<div aria-label="Job schedules" className="flex flex-col gap-1.5"><PartnerFulfillment method="delivery" date="2026-11-16" /></div>} />))
    try {
      assert.equal(withoutDesktopHooks(actual.window.document), legacy.window.document.querySelector('section')!.outerHTML)
    } finally { actual.window.close(); legacy.window.close() }
  })
}

test('generic shared helper and fulfillment defaults do not opt in', () => {
  const html = renderToStaticMarkup(<PartnerDetailHeader name="Existing Order" status={<span>Confirmed</span>}
    schedule={<PartnerFulfillment method="pickup" date="2026-11-16" />} />)
  assert.doesNotMatch(html, /ar-summary-/)
  assert.match(html, /Pickup/)
  assert.match(html, /Mon, 11\/16/)
})

test('shared details are the order page\'s Additional details: same fields, list and section', () => {
  const open = render(request())
  const closed = render(request(), false)
  try {
    const section = additionalDetails(open.window.document)!
    const fields = [...section.querySelectorAll('dl > div')].map((row) => [row.querySelector('dt')!.textContent, row.querySelector('dd')!.textContent])
    assert.deepEqual(fields, [
      ['Customer', 'Aster Studio'],
      ['Delivery address', '24 Demo Lane, Sampletown, TX, 00000'],
      ['Delivery contact', 'Casey Reed, casey@example.invalid, 202-555-0148'],
    ])
    assert.equal(section.querySelector('button')!.getAttribute('aria-expanded'), 'true')
    const toggle = additionalDetails(closed.window.document)!.querySelector('button')!
    assert.equal(toggle.getAttribute('aria-expanded'), 'false')
    assert.ok(closed.window.document.getElementById(toggle.getAttribute('aria-controls')!)!.hidden)
  } finally { open.window.close(); closed.window.close() }
})

test('privacy off omits the customer, address and contacts, even if a caller holds those values', () => {
  const dom = render(request({ shareCustomerDetails: false }))
  try {
    const d = dom.window.document
    assert.equal(additionalDetails(d), null)
    assert.equal(d.querySelectorAll('a,button').length, 0)
    assert.doesNotMatch(d.body.textContent ?? '', /Casey|Demo Lane|casey@|202-555/)
  } finally { dom.window.close() }
})

test('shared missing details keep the existing inclusion condition and the order fallbacks', () => {
  const addressOnly = render(request({ customer: null }))
  const noDetails = render(request({ customer: null, shipping: null }))
  const missingAddress = render(request({ shipping: null }))
  const text = (dom: JSDOM) => additionalDetails(dom.window.document)?.querySelector('dl')?.textContent ?? null
  try {
    assert.equal(text(addressOnly), 'CustomerNot providedDelivery address24 Demo Lane, Sampletown, TX, 00000')
    assert.equal(text(noDetails), null)
    assert.equal(text(missingAddress), 'CustomerAster StudioDelivery contactCasey Reed, casey@example.invalid, 202-555-0148')
  } finally { addressOnly.window.close(); noDetails.window.close(); missingAddress.window.close() }
})

test('schedule source, unknown wording and each linked job remain unchanged', () => {
  const dom = render(request({ jobSchedules: [
    { fulfillmentMethod: 'pickup', expectedInstallDate: '2026-11-16' },
    { fulfillmentMethod: 'delivery', expectedInstallDate: '2026-11-17' },
    { fulfillmentMethod: null, expectedInstallDate: null },
  ] }))
  const empty = render(request({ jobSchedules: [] }))
  try {
    const schedules = [...dom.window.document.querySelectorAll('.ar-summary-fulfillment')]
    assert.deepEqual(schedules.map(el => el.textContent), ['Job 1PickupMon, 11/16', 'Job 2DeliveryTue, 11/17', 'Job 3Mode to be confirmedDate to be confirmed'])
    assert.equal(empty.window.document.querySelector('.ar-summary-fulfillment')?.textContent, 'Mode to be confirmedDate to be confirmed')
    assert.doesNotMatch(dom.window.document.body.textContent ?? '', /ETA|EDD|deadline/)
  } finally { dom.window.close(); empty.window.close() }
})

test('long content remains intact; status remains supplied read-only content', () => {
  const long = 'Very long synthetic company and job '.repeat(12)
  const dom = new JSDOM(renderToStaticMarkup(<ARRequestHeader request={request({ status: 'closed' })} name={long} status={<span>Closed</span>} />))
  try {
    const d = dom.window.document
    assert.equal(d.querySelector('h1')?.textContent, long)
    assert.equal(d.querySelector('.ar-summary-status')?.textContent, 'Closed')
    assert.equal(d.querySelector('.ar-summary-status button'), null)
  } finally { dom.window.close() }
})

test('layout is opt-in, screen-desktop-only and uses actual available width for three zones', () => {
  const css = readFileSync(new URL('../app/ar-summary.css', import.meta.url), 'utf8')
  assert.match(css, /@media screen and \(min-width: 900px\)/)
  assert.match(css, /@container ar-summary \(min-width: 44rem\)/)
  assert.match(css, /grid-template-columns: minmax\(12rem, 1fr\) minmax\(0, 1\.7fr\) minmax\(12rem, 1fr\)/)
  assert.doesNotMatch(css, /text-overflow|line-clamp|overflow:\s*hidden|!important/)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { jobRequestToHtmlQuote, quoteLineTotal, quoteQuantity, quoteSubtotal } from './job-request-html-quote'
import { itemStatusOf } from './job-requests'
import { jobRequestToTextAvailability } from './job-request-text-availability'
import { availabilityCandidate, availabilityItem, availabilityRequest, edgeAvailabilityItems, edgeAvailabilityText, primaryAvailabilityText } from './test-fixtures/text-availability'
import legacy from './test-fixtures/text-availability-legacy.json'

const copy = (overrides: Parameters<typeof availabilityItem>[0]) => jobRequestToTextAvailability(availabilityRequest([availabilityItem(overrides)]))

test('Text Availability matches the complete invented 601 payload using current quantities, not demand or header totals', () => {
  const request = availabilityRequest()
  const before = structuredClone(request)
  assert.equal(jobRequestToTextAvailability(request), primaryAvailabilityText)
  assert.equal(quoteQuantity(request.items[2]), 3)
  assert.equal(quoteLineTotal(request.items[2]), 120)
  assert.equal(quoteSubtotal(request.items), 601)
  assert.equal(request.items.reduce((sum, item) => sum + item.unitPrice!, 0), 273)
  assert.deepEqual(request, before, 'Formatting must not mutate quantities, selection or any business field')
  assert.doesNotMatch(primaryAvailabilityText, /PRIVATE|Different requested|Dwarf Viburnum|Wrong first|99999|88888/)
})

test('Text Availability matches the complete 68 unknown/zero/unavailable payload', () => {
  const request = availabilityRequest(edgeAvailabilityItems())
  assert.equal(jobRequestToTextAvailability(request), edgeAvailabilityText)
  assert.equal(quoteSubtotal(request.items), 68)
})

test('legacy HTML and plain-text bytes stay identical for Quote and HTML Availability', () => {
  for (const [key, request] of Object.entries({ primary: availabilityRequest(), edge: availabilityRequest(edgeAvailabilityItems()) })) {
    const saved = legacy[key as keyof typeof legacy]
    assert.deepEqual(jobRequestToHtmlQuote(request), saved.quote, 'Text Quote and HTML Quote retain their original bytes')
    assert.deepEqual(jobRequestToHtmlQuote(request, { includeAvailabilityStatus: true }), saved.availability, 'HTML Availability retains HTML, text/plain and raw-HTML fallback bytes')
  }
})

for (const [status, expected] of [
  ['available', '◐ 1/2 available'], ['partial_qty', '◐ 1/2 available'],
  ['need_to_order', '🗓️ Can Order'], ['arriving_soon', '🚚 Arriving Soon'],
  ['diff_size_sub', '🔄 Diff Sz/Sub'], ['unavailable', 'Unavailable'], ['pending', 'Pending'],
] as const) {
  test(`short quantities preserve ${status} semantics`, () => {
    const text = copy({ status, quantity: 2, availableQuantity: 1 })
    assert.ok(text.includes(` - ${expected} - $18.00`))
    assert.ok(text.startsWith(status === 'unavailable' ? '0 x ' : '1 x '))
  })
}

test('the existing candidate can_order spelling normalizes to item Can Order, never stock', () => {
  const text = copy({ status: itemStatusOf('can_order'), quantity: 4, availableQuantity: null })
  assert.match(text, /^4 x .* - 🗓️ Can Order - \$18\.00/)
  assert.doesNotMatch(text, /available|4\/4/)
  assert.match(copy({ status: 'can_order', availableQuantity: 1 }), /🗓️ Can Order/)
})

for (const [quantity, availableQuantity, expected] of [
  [5, 0, '0/5 available'], [0, 0, '0/0 available'], [null, 3, 'Partial Qty (3 available; requested quantity unknown)'],
  [0, 3, '3/0 available'], [5, null, 'Partial Qty (available quantity unknown)'],
  [5, Number.NaN, 'Partial Qty (available quantity unknown)'], [Number.POSITIVE_INFINITY, 3, 'Partial Qty (3 available; requested quantity unknown)'],
] as const) {
  test(`explicit partial counts remain honest: ${String(availableQuantity)}/${String(quantity)}`, () => {
    const text = copy({ status: 'partial_qty', quantity, availableQuantity })
    assert.ok(text.includes(` - ◐ ${expected} - `))
    assert.ok(text.startsWith(`${availableQuantity != null && Number.isFinite(availableQuantity) ? availableQuantity : quantity} x `))
  })
}

test('known zero availability never falls back to demand, and unknown available does not fabricate stock', () => {
  const zero = copy({ quantity: 5, availableQuantity: 0 })
  assert.match(zero, /^0 x .* - ◐ 0\/5 available - \$18\.00\n\nSubtotal: \$0\.00$/)
  assert.match(copy({ quantity: 5, availableQuantity: null }), /^5 x .* - ✅ Available - \$18\.00/)
  assert.doesNotMatch(copy({ quantity: 5, availableQuantity: null }), /5\/5/)
  assert.match(copy({ quantity: 0, availableQuantity: null, unitPrice: 0 }), /^0 x .* - \$0\.00\n\nSubtotal: \$0\.00$/)
})

test('saved selected ID binds structured name/size, while item selling price and effective note remain authoritative', () => {
  const text = copy({
    name: 'Requested name', size: '3 G', selectedCandidateId: 201, unitPrice: 65, status: 'diff_size_sub',
    noteForCustomer: 'Customer exception',
    candidates: [availabilityCandidate({ id: 999, name: 'Wrong first' }), availabilityCandidate({ id: 201, name: 'Selected name', size: '7 G', unitPrice: 1 })],
  })
  assert.equal(text, '2 x 7 G Selected name - 🔄 Diff Sz/Sub - $65.00 | Customer exception\n\nSubtotal: $130.00')
  assert.doesNotMatch(text, /PRIVATE|Requested|Wrong first|\$1\.00/)
})

for (const [requestedSize, selectedSize, expected] of [
  ['3 G', null, '3 G Selected'], ['3 G', '', 'Selected'], ['3 G', '  ', 'Selected'],
  [null, null, 'Selected'], [null, '7 G', '7 G Selected'],
] as const) {
  test(`size inheritance is null-only (${String(requestedSize)}, ${String(selectedSize)})`, () => {
    const text = copy({ size: requestedSize, selectedCandidateId: 101, candidates: [availabilityCandidate({ name: 'Selected', size: selectedSize })] })
    assert.ok(text.startsWith(`2 x ${expected} - `))
    assert.doesNotMatch(text, /null|undefined| x —/)
  })
}

test('manual/unselected rows use their own structured identity, never an arbitrary candidate', () => {
  const text = copy({ name: 'Manual charge', size: null, selectedCandidateId: null, candidates: [availabilityCandidate()] })
  assert.match(text, /^2 x Manual charge - ✅ Available/)
  assert.doesNotMatch(text, /Salvia|PRIVATE/)
})

test('an inconsistent saved selection is a technical binding error, not permission to choose a fallback', () => {
  for (const candidates of [undefined, [], [availabilityCandidate({ id: 999 })], [availabilityCandidate({ name: '  ' })]]) {
    assert.throws(() => copy({ selectedCandidateId: 101, candidates }), /saved selected candidate metadata is missing for line 1/)
  }
})

test('notes remain complete and customer-only, with no dangling separator for absent or intentionally blank notes', () => {
  for (const noteForCustomer of [null, '', '   ']) {
    const text = copy({ noteForCustomer, selectedCandidateId: 101, candidates: [availabilityCandidate()] })
    assert.doesNotMatch(text, /\||PRIVATE/)
  }
  const note = 'Long customer exception. '.repeat(40) + '\nRetain this final instruction.'
  assert.ok(copy({ noteForCustomer: note }).includes(` | ${note}\n\nSubtotal:`))
})

test('current passed list and signs stay intact; no name-based charge footer or checkbox filtering', () => {
  const items = [
    availabilityItem({ id: 3, name: 'Discount', size: null, quantity: 1, availableQuantity: 1, unitPrice: -5 }),
    availabilityItem({ id: 2, name: 'Delivery', size: null, quantity: 2, availableQuantity: 2, unitPrice: 10 }),
    availabilityItem({ id: 1, name: 'Tax label only', size: null, quantity: -1, availableQuantity: -1, unitPrice: 2.345, status: 'pending' }),
  ]
  assert.equal(jobRequestToTextAvailability(availabilityRequest(items)), '1 x Discount - ✅ Available - -$5.00\n2 x Delivery - ✅ Available - $10.00\n-1 x Tax label only - Pending - $2.35\n\nSubtotal: $12.66')
  assert.equal(jobRequestToTextAvailability(availabilityRequest([items[1]])), '2 x Delivery - ✅ Available - $10.00\n\nSubtotal: $20.00')
})

test('completeness messages, intentional free price and Unavailable exemption match the existing quote guard', () => {
  const incomplete = [
    availabilityRequest([]),
    availabilityRequest([availabilityItem({ quantity: null, availableQuantity: null })]),
    availabilityRequest([availabilityItem({ quantity: Number.NaN, availableQuantity: Number.POSITIVE_INFINITY })]),
    availabilityRequest([availabilityItem({ unitPrice: null })]),
    availabilityRequest([availabilityItem({ unitPrice: Number.NaN })]),
    availabilityRequest([availabilityItem({ unitPrice: Number.POSITIVE_INFINITY })]),
  ]
  for (const request of incomplete) {
    let existingMessage = ''
    try { jobRequestToHtmlQuote(request) } catch (error) { existingMessage = (error as Error).message }
    assert.ok(existingMessage)
    assert.throws(() => jobRequestToTextAvailability(request), (error: Error) => error.message === existingMessage)
  }
  assert.match(copy({ unitPrice: 0 }), / - \$0\.00\n\nSubtotal: \$0\.00$/)
  assert.equal(copy({ status: 'unavailable', quantity: null, availableQuantity: null, unitPrice: null }), '0 x 1 G Requested plant - Unavailable - —\n\nSubtotal: $0.00')
})

import type { Candidate, JobRequestItem, JobRequestRow } from '../rows'

/** Invented fixtures only: no customer, supplier or live job records. */
export function availabilityItem(overrides: Partial<JobRequestItem> = {}): JobRequestItem {
  return {
    id: 1, name: 'Requested plant', size: '1 G', quantity: 2, availableQuantity: 2,
    unitPrice: 18, total: 99999, status: 'available', notes: [], noteForCustomer: null,
    noteInternal: 'PRIVATE INTERNAL NOTE', updatedAt: null, ...overrides,
  }
}

export function availabilityCandidate(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: 101, supplierId: 900, supplierName: 'PRIVATE SUPPLIER', name: 'Meadow Blue Salvia', size: '1 G',
    description: 'PRIVATE DESCRIPTION', isOriginal: false, unitPrice: 7, availableQuantity: 99,
    status: 'unavailable', arId: null, arStatus: null, noteForSupplier: 'PRIVATE SUPPLIER NOTE',
    noteFromSupplier: 'PRIVATE REPLY', noteForCustomer: 'PRIVATE CANDIDATE NOTE', ...overrides,
  }
}

export function availabilityRequest(items: JobRequestItem[] = primaryAvailabilityItems()): JobRequestRow {
  return {
    id: 404, name: 'Invented courtyard', status: 'availability', customer: null,
    billing: { address: null, city: null, state: null, zip: null },
    shipping: { address: null, city: null, state: null, zip: null },
    noteForCustomer: 'PRIVATE HEADER NOTE', notes: [], noteInternal: 'PRIVATE JOB NOTE',
    itemCount: items.length, statusCounts: {}, lineTotal: 88888, supplierLinks: [],
    createdAt: null, updatedAt: null, items,
  }
}

export function primaryAvailabilityItems(): JobRequestItem[] {
  const selected = (id: number, name: string, size: string | null, overrides: Partial<JobRequestItem>) => availabilityItem({
    id, name: 'Different requested name', size: '3 G', selectedCandidateId: id + 100,
    candidates: [availabilityCandidate({ id: 9999, name: 'Wrong first candidate' }), availabilityCandidate({ id: id + 100, name, size })],
    ...overrides,
  })
  return [
    selected(1, 'Meadow Blue Salvia', '1 G', {}),
    availabilityItem({ id: 2, name: 'Delivery', size: null, quantity: 1, availableQuantity: 1, unitPrice: 45, selectedCandidateId: null }),
    selected(3, 'Silver Mist Tea Olive', '3 G', { quantity: 5, availableQuantity: 3, unitPrice: 40, status: 'partial_qty' }),
    selected(4, 'Copperleaf Viburnum', '7 G', { name: 'Dwarf Viburnum', unitPrice: 65, status: 'diff_size_sub', noteForCustomer: '7 G offered instead of 3 G.' }),
    selected(5, 'Coastal Wax Myrtle', '5 G', { quantity: 4, availableQuantity: null, unitPrice: 30, status: 'need_to_order' }),
    selected(6, 'Winter Bloom Camellia', '15 G', { unitPrice: 75, status: 'arriving_soon' }),
  ]
}

export function edgeAvailabilityItems(): JobRequestItem[] {
  return [
    availabilityItem({ name: 'Roseglow Sedum', availableQuantity: null, unitPrice: 0, status: 'partial_qty' }),
    availabilityItem({ id: 2, name: 'Golden Blanket Daisy', quantity: 4, availableQuantity: null, unitPrice: 12, status: 'pending' }),
    availabilityItem({ id: 3, name: 'Moonbeam Nandina', size: '3 G', availableQuantity: null, unitPrice: null, status: 'unavailable' }),
    availabilityItem({ id: 4, name: 'Delivery', size: null, quantity: 1, availableQuantity: 1, unitPrice: 20 }),
  ]
}

export const primaryAvailabilityText = `2 x 1 G Meadow Blue Salvia - ✅ Available - $18.00
1 x Delivery - ✅ Available - $45.00
3 x 3 G Silver Mist Tea Olive - ◐ 3/5 available - $40.00
2 x 7 G Copperleaf Viburnum - 🔄 Diff Sz/Sub - $65.00 | 7 G offered instead of 3 G.
4 x 5 G Coastal Wax Myrtle - 🗓️ Can Order - $30.00
2 x 15 G Winter Bloom Camellia - 🚚 Arriving Soon - $75.00

Subtotal: $601.00`

export const edgeAvailabilityText = `2 x 1 G Roseglow Sedum - ◐ Partial Qty (available quantity unknown) - $0.00
4 x 1 G Golden Blanket Daisy - Pending - $12.00
0 x 3 G Moonbeam Nandina - Unavailable - —
1 x Delivery - ✅ Available - $20.00

Subtotal: $68.00`

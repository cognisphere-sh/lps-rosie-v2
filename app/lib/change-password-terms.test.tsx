import assert from 'node:assert/strict'
import test, { afterEach, beforeEach } from 'node:test'
import React from 'react'
import { JSDOM } from 'jsdom'
import { cleanup, render, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ChangePasswordForm } from '../components/change-password-form.tsx'

let dom: JSDOM

beforeEach(() => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/change-password' })
  const win = dom.window
  for (const [key, value] of Object.entries({
    window: win,
    self: win,
    document: win.document,
    navigator: win.navigator,
    HTMLElement: win.HTMLElement,
    Node: win.Node,
    MouseEvent: win.MouseEvent,
    KeyboardEvent: win.KeyboardEvent,
    getComputedStyle: win.getComputedStyle,
    IS_REACT_ACT_ENVIRONMENT: true,
  })) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  // React's legacy input-event fallback probes these IE hooks in JSDOM.
  Object.defineProperty(win.HTMLElement.prototype, 'attachEvent', { configurable: true, value() {} })
  Object.defineProperty(win.HTMLElement.prototype, 'detachEvent', { configurable: true, value() {} })
})

afterEach(() => {
  cleanup()
  dom.window.close()
})

async function fillPasswords(user: ReturnType<typeof userEvent.setup>, view: ReturnType<typeof render>) {
  const [current, next, confirm] = view.container.querySelectorAll<HTMLInputElement>('input[type=password]')
  await user.type(current, 'generated1')
  await user.type(next, 'mine-now')
  await user.type(confirm, 'mine-now')
}

test('/change-password holds submit until the unchecked Terms/Privacy box is ticked', async () => {
  const user = userEvent.setup({ document: dom.window.document })
  const view = render(<ChangePasswordForm submitLabel="Save and continue" requireTerms />)
  await fillPasswords(user, view)

  const box = view.getByRole('checkbox', { name: /I agree to the Terms/ }) as HTMLInputElement
  const submit = view.getByRole('button', { name: 'Save and continue' }) as HTMLButtonElement
  assert.equal(box.checked, false)
  assert.equal(submit.disabled, true)
  assert.equal(view.getByRole('link', { name: 'Terms of Service' }).getAttribute('href'), '/terms')
  assert.equal(view.getAllByRole('link', { name: 'Privacy Policy' })[0].getAttribute('href'), '/privacy')

  await user.click(box)
  assert.equal(submit.disabled, false)
})

test('the portal Settings form (no requireTerms) has no checkbox and is unchanged', async () => {
  const user = userEvent.setup({ document: dom.window.document })
  const view = render(<ChangePasswordForm />)
  await fillPasswords(user, view)
  assert.equal(view.queryByRole('checkbox'), null)
  assert.equal(view.queryByRole('textbox', { name: 'Mobile number' }), null)
  assert.equal((view.getByRole('button', { name: 'Change password' }) as HTMLButtonElement).disabled, false)
})

test('text-message opt-ins start unchecked, are optional, and need a valid US number', async () => {
  const user = userEvent.setup({ document: dom.window.document })
  const view = render(<ChangePasswordForm submitLabel="Save and continue" requireTerms />)
  await fillPasswords(user, view)
  await user.click(view.getByRole('checkbox', { name: /I agree to the Terms/ }))
  const submit = view.getByRole('button', { name: 'Save and continue' }) as HTMLButtonElement
  const sms = view.getByRole('checkbox', { name: /Text me job, order and account updates/ }) as HTMLInputElement
  const marketing = view.getByRole('checkbox', { name: /offers and new inventory \(marketing\)/ }) as HTMLInputElement
  assert.equal(sms.checked, false)
  assert.equal(marketing.checked, false)
  assert.equal(submit.disabled, false, 'texts are optional')

  // Twilio: a visible, direct Terms & Conditions and Privacy Policy link wherever people opt in.
  for (const box of [sms, marketing]) {
    const statement = box.closest('label')!
    assert.equal(within(statement).getByRole('link', { name: 'Terms & Conditions' }).getAttribute('href'), '/terms#sms')
    assert.equal(within(statement).getByRole('link', { name: 'Privacy Policy' }).getAttribute('href'), '/privacy#sms')
  }
  assert.ok(view.getByRole('link', { name: 'plantsupply.app/terms' }))
  assert.ok(view.getByRole('link', { name: 'plantsupply.app/privacy' }))

  await user.click(marketing)
  assert.equal(submit.disabled, true, 'an opt-in needs a number')
  const phone = view.getByRole('textbox', { name: 'Mobile number' })
  await user.type(phone, '12345')
  assert.equal(submit.disabled, true)
  assert.ok(view.getByText('Enter a 10-digit US mobile number.'))
  await user.clear(phone)
  await user.type(phone, '(512) 415-3811')
  assert.equal(submit.disabled, false)
})

test('the form posts the consent it shows', async () => {
  const sent: unknown[] = []
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)))
    return new Response(JSON.stringify({ next: '/partner/4' }), { status: 200 })
  }) as typeof fetch
  const user = userEvent.setup({ document: dom.window.document })
  const view = render(<ChangePasswordForm submitLabel="Save and continue" requireTerms />)
  await fillPasswords(user, view)
  await user.click(view.getByRole('checkbox', { name: /I agree to the Terms/ }))
  await user.type(view.getByRole('textbox', { name: 'Mobile number' }), '512-415-3811')
  await user.click(view.getByRole('checkbox', { name: /Text me job, order and account updates/ }))
  await user.click(view.getByRole('button', { name: 'Save and continue' }))
  assert.deepEqual(sent, [{
    currentPassword: 'generated1', newPassword: 'mine-now',
    consent: { terms: true, phone: '512-415-3811', sms: true, marketing: false },
  }])
})

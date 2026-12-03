import assert from 'node:assert/strict'
import test from 'node:test'

import { normalizeUsPhone, parseAccountConsent } from './sms-consent.ts'

test('US numbers normalize to E.164; anything else is refused', () => {
  for (const ok of ['512-415-3811', '(512) 415-3811', '5124153811', '+1 512 415 3811', '1-512-415-3811']) {
    assert.equal(normalizeUsPhone(ok), '+15124153811', ok)
  }
  for (const bad of ['', '415-3811', '012-415-3811', '512-015-3811', '+44 20 7946 0958', '512-415-38111']) {
    assert.equal(normalizeUsPhone(bad), null, bad)
  }
})

test('an account held on /change-password must accept the Terms', () => {
  assert.ok('error' in parseAccountConsent(undefined, true))
  assert.ok('error' in parseAccountConsent({ terms: false }, true))
  assert.deepEqual(parseAccountConsent(undefined, false), { consent: null })
  assert.deepEqual(parseAccountConsent({ terms: true }, true), { consent: { phone: null, sms: false, marketing: false } })
})

test('opt-ins need a valid number; a number without an opt-in is not kept', () => {
  assert.ok('error' in parseAccountConsent({ terms: true, sms: true }, true))
  assert.ok('error' in parseAccountConsent({ terms: true, marketing: true, phone: '' }, true))
  assert.ok('error' in parseAccountConsent({ terms: true, phone: '12345' }, true))
  assert.deepEqual(parseAccountConsent({ terms: true, phone: '512-415-3811' }, true),
    { consent: { phone: null, sms: false, marketing: false } })
  assert.deepEqual(parseAccountConsent({ terms: true, phone: '(512) 415-3811', sms: true, marketing: 'yes' }, true),
    { consent: { phone: '+15124153811', sms: true, marketing: false } })
  assert.deepEqual(parseAccountConsent({ terms: true, phone: '5124153811', marketing: true }, false),
    { consent: { phone: '+15124153811', sms: false, marketing: true } })
})

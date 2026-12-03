import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextRequest } from 'next/server'

import proxy from '../proxy.ts'
import TermsPage from '../app/terms/page.tsx'
import PrivacyPage from '../app/privacy/page.tsx'

test('/terms and /privacy are reachable signed out, and only those exact paths', async () => {
  for (const path of ['/terms', '/privacy']) {
    const res = await proxy(new NextRequest(`https://lps.example${path}`))
    assert.equal(res.headers.get('location'), null, `${path} should not redirect to sign-in`)
  }
  const nested = await proxy(new NextRequest('https://lps.example/terms/anything'))
  assert.equal(new URL(nested.headers.get('location')!).pathname, '/login')
})

// The disclosures a 10DLC A2P campaign reviewer looks for.
test('Terms carry the SMS program disclosures', () => {
  const html = renderToStaticMarkup(<TermsPage />)
  for (const phrase of [
    'Local Plant Supply LLC',
    'Message frequency varies',
    'Message and data rates may apply',
    'Reply STOP',
    'Reply HELP',
    'Carriers are not liable for delayed or undelivered messages',
    'not a condition of any purchase',
    'Twilio',
    'href="/privacy"',
  ]) assert.ok(html.toLowerCase().includes(phrase.toLowerCase()), `Terms missing: ${phrase}`)
})

test('Privacy Policy states mobile opt-in data is never shared', () => {
  const html = renderToStaticMarkup(<PrivacyPage />)
  for (const phrase of [
    'No mobile information will be shared with third parties or affiliates for marketing or promotional purposes',
    'Text messaging originator opt-in data and consent will not be shared with any third parties',
    'We do not sell your personal information',
    'href="/terms"',
  ]) assert.ok(html.includes(phrase), `Privacy missing: ${phrase}`)
})

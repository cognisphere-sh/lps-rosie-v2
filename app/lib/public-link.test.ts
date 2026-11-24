import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import test from 'node:test'
import { NextRequest } from 'next/server'

import proxy from '../proxy.ts'
import { createSession, SESSION_COOKIE } from './session.ts'
import { PUBLIC_LINK_PATH, publicLinkCode, publicLinkUrl, quickLinkUrl } from './public-link.ts'

test('the short code matches public.public_link_code (migration 0158 asserts share these vectors)', () => {
  assert.equal(publicLinkCode('00000000-0000-4000-8000-000000000000'), '0000000000')
  assert.equal(publicLinkCode('ffffffff-ffff-4fff-bfff-ffffffffffff'), 'gaCAoPNZQF')
  assert.equal(publicLinkCode('3f2504e0-4f89-41d3-9a0c-0305e82c3301'), 'AVE5HMaHPt')
  assert.equal(publicLinkCode('a1b2c3d4-e5f6-4789-8abc-def012345678'), 'QtdXWdL3g4')
  assert.equal(publicLinkUrl('a1b2c3d4-e5f6-4789-8abc-def012345678', 'https://plantsupply.app'), 'https://plantsupply.app/QtdXWdL3g4')
  assert.throws(() => publicLinkCode('not-a-token'))
})

test('a short link is rewritten to its resolver before the gate, signed out or in', async () => {
  const signedOut = await proxy(new NextRequest('https://lps.example/QtdXWdL3g4'))
  assert.equal(new URL(signedOut.headers.get('x-middleware-rewrite')!).pathname, '/public/link/QtdXWdL3g4')
  const previous = process.env.APP_SESSION_SECRET
  process.env.APP_SESSION_SECRET = 'test-public-link-session-secret'
  try {
    const token = await createSession({ id: 'admin', username: 'admin', role: 'admin', supplierId: null, mustChangePassword: false })
    const signedIn = await proxy(new NextRequest('https://lps.example/QtdXWdL3g4', { headers: { cookie: `${SESSION_COOKIE}=${token}` } }))
    assert.equal(new URL(signedIn.headers.get('x-middleware-rewrite')!).pathname, '/public/link/QtdXWdL3g4')
  } finally {
    if (previous === undefined) delete process.env.APP_SESSION_SECRET
    else process.env.APP_SESSION_SECRET = previous
  }
  // Other one-segment paths stay behind the gate.
  const settings = await proxy(new NextRequest('https://lps.example/settings'))
  assert.equal(new URL(settings.headers.get('location')!).pathname, '/login')
})

test('no top-level app route has the short-link shape, so none is shadowed', () => {
  const routes = readdirSync(new URL('../app', import.meta.url), { withFileTypes: true }).filter((entry) => entry.isDirectory())
    .flatMap((entry) => /^\(.*\)$/.test(entry.name)
      ? readdirSync(new URL(`../app/${entry.name}`, import.meta.url), { withFileTypes: true }).filter((child) => child.isDirectory()).map((child) => child.name)
      : [entry.name])
  assert.ok(routes.includes('suppliers'))
  assert.deepEqual(routes.filter((route) => PUBLIC_LINK_PATH.test(`/${route}`)), [])
})

test('a Quick AR link is the short link plus /quick, rewritten to the resolver before the gate', async () => {
  assert.equal(quickLinkUrl('a1b2c3d4-e5f6-4789-8abc-def012345678', 'https://plantsupply.app'), 'https://plantsupply.app/QtdXWdL3g4/quick')
  const rewrite = new URL((await proxy(new NextRequest('https://lps.example/QtdXWdL3g4/quick'))).headers.get('x-middleware-rewrite')!)
  assert.equal(rewrite.pathname, '/public/link/QtdXWdL3g4')
  assert.equal(rewrite.searchParams.get('quick'), '1')
  // Quick AR is served at the short link itself; paths under a long token stay gated.
  const long = await proxy(new NextRequest('https://lps.example/public/availability/a1b2c3d4-e5f6-4789-8abc-def012345678/quick'))
  assert.equal(new URL(long.headers.get('location')!).pathname, '/login')
})

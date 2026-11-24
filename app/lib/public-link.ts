// Short public links (migration 0158, 2026-11-23): a public AR or order is
// shared as `https://<app>/<code>`, where the code is derived from its
// `public_token` — the token's 59 random leading bits in base62, always ten
// characters. `public.public_link_code(uuid)` computes the same code and
// stores it as `public_code`, which `/<code>` resolves (proxy.ts). Keep the
// two in step; `public-link.test.ts` and the 0158 asserts share vectors.

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

/** The path shape of a short link. */
export const PUBLIC_LINK_PATH = /^\/[0-9A-Za-z]{10}$/

export function publicLinkCode(token: string): string {
  const hex = token.replace(/-/g, '')
  if (!/^[0-9a-f]{32}$/i.test(hex)) throw new Error('A public link needs a valid token')
  // Hex digits 1-12 and 14-16: digit 13 is the UUID version, not random.
  let n = BigInt(`0x${hex.slice(0, 12)}${hex.slice(13, 16)}`) >> 1n
  let code = ''
  for (let i = 0; i < 10; i++) {
    code = ALPHABET[Number(n % 62n)] + code
    n /= 62n
  }
  return code
}

/** The short URL anyone with it can open: `<origin>/<code>`. */
export const publicLinkUrl = (token: string, origin: string) => new URL(`/${publicLinkCode(token)}`, origin).href

/** The path shape of a Quick AR link: a short link with `/quick` after it. */
export const QUICK_LINK_PATH = /^\/[0-9A-Za-z]{10}\/quick$/

/**
 * Quick AR (2026-11-23): `<origin>/<code>/quick` opens a public availability
 * request as one card per line on a phone, for someone on the ground to set
 * statuses fast; prices, the note and Submit stay on the full form.
 */
export const quickLinkUrl = (token: string, origin: string) => `${publicLinkUrl(token, origin)}/quick`

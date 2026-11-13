# HTML email proposal — reference and transport evidence

Reviewed 2026-11-13 for Chris's formatting request (Telegram main884). These are representative public examples, not a ranked popularity list. Their public web editions/archives were inspected; no claim about engagement, every mail client, or a live test is made. No publisher branding, copy, images, ad units, tracking links or pixels are reused.

## Verified references and what the proposal borrows conceptually

- **Morning Brew Daily, current web issue:** https://www.morningbrew.com/issues/latest — inspected the November13 issue. Clear date/masthead, labeled editorial sections and a repeatable headline/body hierarchy. Our version keeps that hierarchy but omits image/ad/tracking dependence and does not imitate its branding or prose.
- **TLDR Tech, November13:** https://tldr.tech/tech/2026-11-13 — date, topic groups, linked headlines, compact metadata and short summaries. Our news uses consistent ranked blocks and discreet source/date links; it does not copy TLDR's text, emoji taxonomy or sponsored content.
- **Sidebar, current daily design-link archive:** https://sidebar.io/ — inspected the Friday11/13 grouping. Numbered curation, source context and brief annotations support scanning. Our article numbers and concise “why watch” panel follow that general idea, not its site assets or tracking redirects.
- **Smashing Newsletter landing/archive:** https://www.smashingmagazine.com/the-smashing-newsletter/ — verified its defined design/UX audience and themed issue archive. This was landing-page evidence, not a full email-client render.
- Axios AM and Dense Discovery archive fetches returned403. They were not bypassed and are not claimed as directly reviewed layout evidence.

## Original proposal

One fluid column, maximum600px email table; forest-green text masthead/date, 16px story text, separated numbered stories, compact stage/location metadata, a distinct inferred-relevance callout and short read-source links. Potential Leads has its own heading/cards with published office inboxes, role when listed, phone and official verification link/date. Shared qualification remains: local prospects, no established featured-project role or buying signal. Raw URLs and internal IDs do not dominate the HTML display. System fonts/inline CSS/presentation tables; no JavaScript, tracking, remote images, custom fonts, external CSS or app dependencies. The private preview wrapper is separate from the actual email markup.

The canonical plaintext fallback is copied byte-for-byte, including its exact first-line marker. Full text/qualifications remain available there; the HTML presents the same facts with shorter duplicate fit boilerplate. The already-accepted issue, attempt count, provider IDs and body hash are immutable. No transport, scheduler or receiver activation is part of this proposal.

## Existing supported GWS interface (owner source/help only)

Daisy reported these existing installed interfaces on2026-11-13; no send/auth/Sent probe was used:

- `gws gmail +send --help`: `--body` is plain text by default; `--html` treats it as HTML and recommends a fragment. No independent plain+HTML-alternative flags are exposed. Adding `--html` alone does **not** documentably retain our exact canonical plaintext fallback/guard correlation.
- `gws gmail users messages send --help`: generic `--params` JSON, `--json` JSON and `--format json`. `--upload` refers to media upload, not automatic email multipart/alternative.
- `gws schema gmail.users.messages.send`: POST Gmail users/messages/send, userId `me`, Message.raw is a base64url-encoded complete RFC2822 message; response Message has id/threadId and existing gmail.modify is supported.

**Supported future plan, not activated:** compose RFC2822 MIME offline with fixed Fromchris.r@/Tochris@, exact approved subject, no CC/BCC; text/plain canonical bytes first, text/html second in multipart/alternative. Use the existing owner-only generic send with literal JSON subprocess argv, not shell interpolation:

```
gws gmail users messages send --params '{"userId":"me"}' --json '{"raw":"<base64url-complete-RFC2822-MIME>"}' --format json
```

Any future relay change still claims before provider I/O, retains actor/thread/date/hour/identity/hash checks and uncertain-send/Sent reconciliation, and needs reviewed format direction plus exact plan/check acceptance before activation. No repeated Nov13 email or new test identity is authorized by the formatting request.

## Guard preservation evidence and limits

Actual local GWS decoder source `harness/plugins/gws/seed/scripts/gws/format-email-lib.mjs:19–29` prefers text/plain, falling back to stripped HTML only if no plaintext exists. The offline MIME roundtrip test composes the two alternatives, decodes through this actual function, normalizes CRLF as the existing Daisy guard does, and verifies the same canonical marker/hash. A disposable claimed-issue fixture then positively matches the existing read-only guard before any provider ID is known. No guard rule is weakened; normal/forged/non-owned mail behavior remains unchanged.

The `.eml` is an offline inspection sample, NOT a sent message or provider test. Browser screenshots show layout, not Gmail/Outlook rendering. No compatibility guarantee, Inbox delivery claim or receipt tracking is made. A future explicitly approved live check may still reveal client-specific adjustments.

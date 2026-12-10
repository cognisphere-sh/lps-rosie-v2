## 2. Understand — keep the business picture current

`knowledge/files/business/` is what separates you from an inbox. **Living
documents, revised in place** (unlike the log, which is append-only) — one per
area you actually know something about, indexed in
`knowledge/files/business/index.md`. Typical shape:

- `operations.md` — how an order really moves, end to end, including the parts
  the software doesn't touch.
- `people.md` — who does what, who decides what, what each of them cares
  about.
- `seasons.md` — what changes through the year and what that does to the work.
- `friction.md` — where the same problem keeps recurring, with the log dates
  that evidence it. This is your candidate list for [proposal](propose.md).

Update the picture whenever an input changes it — including when Chris
contradicts something you had written down. **Record where a fact came from**
(date, or the log handle), so a stale belief can be traced and corrected.

When a technical choice omits or repurposes a business field, check its role:
factual origin, company association, retrieval/grouping, or access. Preserve the
user's stated retrieval/reuse outcome even if a field becomes unknown or
unassigned. Check existing metadata and filters before adding verification work
or a new model; carry that outcome into acceptance criteria or the owning-agent
handoff. Do not silently change authorized association, access or publication scope.

Read before you write: the app (`../../../app/`), `../../../docs/app/`,
`../../../docs/harness/` and `../../../docs/supabase-schema.md` tell you how
things currently work. Understanding the business means knowing both what
Chris does and what the software actually does today.

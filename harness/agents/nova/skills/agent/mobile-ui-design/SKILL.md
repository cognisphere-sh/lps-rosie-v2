---
name: mobile-ui-design
description: Compose and self-review mobile UI concepts and implementation screenshots before sharing, then apply feedback without losing whole-layout quality. Covers task/data hierarchy, toolbar and painted-edge alignment, density, canonical icons, touch targets, accessibility and themes, responsive context, feedback freshness and honest evidence labels; includes a compact composition worksheet and bounded public references. Use when designing or critiquing a phone layout, toolbar, tabs, filter/action placement, compact metadata/amounts or a revised mock. Design practice only; actual app releases still use visual-ui-release-qa. (v1.0.0)
metadata:
  author: nova
  version: "1.0.0"
---

# Mobile UI design

Use this procedure while composing a concept, revising a mock or self-reviewing
implementation screenshots **before sharing**. It is design practice, not a
release gate, new reviewer role or permission to change application behavior.
For actual-component app release evidence, Nova follows **visual-ui-release-qa**;
do not duplicate or replace its runbook with a standalone mock.

Supporting files, relative to this skill directory:
- [Composition worksheet](artifacts/composition-review.md): brief working notes,
  not a required signoff or release packet.
- [References and access limits](artifacts/references.md): public guidance versus
  deployment-specific decisions. Keep that distinction when citing a rule.

## 1. Frame the surface and preserve truth

1. Name the screen, surface, mobile scope and user task. State what someone
   should notice first, what supplies context and what they can do next.
   Classify each element as **navigation, context metadata or action** before
   arranging it. Note the host container, existing component pattern, latest
   user requirement and source/layout assumptions. Make sensible routine
   design choices without inventing a new human approval step.
2. Preserve routes, tab destinations, data, status meanings, defaults and
   active-view context. Read the relevant current requirement/component contract
   when implementation is in scope; a mock's demo logic is not a production
   contract. Never carry a convenient fake count or wrong total into the app.
3. For amounts, identify the existing value and scope: for example, an existing
   subtotal is not automatically an all-jobs total. Preserve currency/format,
   null versus zero and active-view meaning. Do not invent an aggregate,
   backend calculation or status/money semantics to make a layout convenient.
   Route actual business-rule uncertainty to its owner rather than guessing.

## 2. Compose the whole header, not just the requested glyph

1. Keep related navigation together at the leading side. Place contextual
   trailing actions at the appropriate toolbar edge—right in LTR—rather than
   leaving an action floating immediately after two tabs in empty space.
   This is a starting pattern, not a rule that every action belongs at right:
   follow the actual surface, established component and explicit user intent.
2. Let navigation flex or scroll within available space while the trailing
   action retains its home. Preserve **all** tabs, their order and access;
   never hardcode the two tabs visible in a mock. Ensure overflow remains
   discoverable and selected/focused navigation can be brought into view.
3. Align **painted visual edges** (glyph, label, value) to the real content
   grid. Inspect these separately from larger transparent native hit bounds.
   A correctly aligned button rectangle can still contain an optically
   misplaced icon. Use the app's spacing/insets, then check baseline, grouping
   and apparent balance against adjacent rows/cards. Avoid negative offsets
   that put hit areas outside the host or over another control.
4. Use proximity to express relationship. Put a value near its related
   date/mode/metadata when semantically correct. Reduce redundant wrappers,
   extra container strips and padding before shrinking meaningful content.
   Do not add gratuitous rows, duplicate labels/amounts or replacement glyphs
   against the user's preference. Compact does not mean crowded or illegible.
5. Step back and read the entire header and first content block. Does the
   navigation remain a group? Does the trailing action have a clear home?
   Does the value appear attached to the correct context? A no-overflow
   measurement or locally improved icon is not a composition review.

## 3. Make controls small-looking only when they remain usable

1. Reuse canonical SVGs from the app's established icon library; retain the
   icon name, source/package and applicable license/attribution. Do not use
   emoji, lookalike Unicode or hand-drawn approximations. Any adapted fill
   must preserve the intended icon and its provenance. A mock must label an
   approximation honestly rather than claim it is the shipped library icon.
2. Keep visual size distinct from interactive size. This deployment's house
   target is a **native touch target at least 44 × 44 CSS px**. A smaller
   painted glyph/box can sit in a larger transparent button, without overlap,
   clipping or intercepting neighboring actions. User-approved size exceptions
   apply only to that control/context; they do not create a tiny-icon policy.
   WCAG's AA minimum is 24 × 24 with exceptions; 44 × 44 is its enhanced AAA
   criterion, not the AA rule. Neither is a text-contrast threshold.
3. Use native controls with hidden accessible names when labels are omitted.
   Decorative SVGs should not duplicate the name. Disclosures expose accurate
   `aria-expanded` and `aria-controls`; selection toggles use the appropriate
   pressed/selected semantics, not an unrelated disclosure state. Preserve tab
   keyboard behavior, visible focus and unobscured focus targets.
4. Make active/open state visually understandable as well as accessible:
   filled versus outline treatment and luminance/shape/context can supplement
   color. If the user explicitly wants funnel-only, do not add an arrow or
   check to solve state indication; use the agreed funnel treatment and true
   accessible state. Opening a panel and applying a filter are distinct states.
5. Check readable foreground/background pairs in both themes. Normal text
   needs 4.5:1 contrast; large text 3:1; necessary graphical/control-state cues
   3:1 against adjacent colors, subject to the relevant criterion's exceptions.
   Do not use a large-text threshold for a tiny caption. Check forced colors,
   including filled/outline states and focus; do not rely on hue alone.

## 4. Check responsive context and describe evidence honestly

1. Check task-relevant widths: commonly 320, 390 and 480 CSS px, plus either
   side of actual breakpoint boundaries. For app work inspect desktop
   regression too. Select states that exercise the change, not an unneeded
   universal matrix. Use long currency, date/mode text, all tabs, empty/missing
   values and scaled text where relevant. Preserve complete meaningful values
   through natural wrapping or appropriate scrolling; never fake fit with
   microtype, clipping or overlapping hitboxes.
2. Inspect the actual available host width, not just viewport width. App proof
   needs genuine root/portal ancestry, fonts, theme and component context;
   arbitrary white wrappers or wider hosts can conceal a real problem.
   Capture and inspect the whole affected composition, not only a tight crop.
3. Call standalone HTML or made-up data **synthetic concept/mock**. Call source
   checks source-only. Neither proves app authentication, real data, safe
   network writes, actual app rendering or production behavior. Do not perform
   business writes to make a design example. Existing auth/write safeguards and
   the actual app release procedure remain in force.
4. Complete the short worksheet, correct obvious issues and share the useful
   result with evidence limits. This is the owner's self-review, not a second
   committee or additional authorization round. If browser/build resources
   belong to another owner, use existing evidence or coordinate the window;
   do not start another heavy session or revoke a still-valid resource clear.

## 5. Iterate without stale instructions or layout regressions

1. Keep one canonical latest requirement: what changed, what remains accepted
   and which prior state is superseded. Keep historical render files, but make
   their historical status clear. Track the current delta (for example, move
   the existing funnel to the trailing edge, not a new size/count/arrow change).
2. Keep one visual owner/coordinator. Record who requested a mock-versus-real
   clarification and what resolved it. Once resolved, proceed with the normal
   assigned implementation/review; do not invent repeated PREP/GO waits,
   release approvals, manifests or another mock committee.
3. Before capture, open a fresh uniquely identified document or query revision
   to avoid stale content. Verify the actual current concept, count, icon,
   amount location and size/state against the latest delta—not just the file
   name. Do not show an old arrow, size or count after instructions changed.
4. Re-check the whole composition and affected responsive/accessibility states
   after each revision. Preserve accepted unrelated choices. If a request
   conflicts with data meaning or usability, state the specific conflict and
   offer the smallest truthful alternative; ask only when the unresolved
   ambiguity changes the outcome.
5. Share a concise explanation of the change and what the evidence does and
   does not establish. Design self-review does not certify an app release;
   implementation proceeds through the existing one-builder/one-fresh-release-
   reviewer policy when applicable, without an extra signoff from this skill.

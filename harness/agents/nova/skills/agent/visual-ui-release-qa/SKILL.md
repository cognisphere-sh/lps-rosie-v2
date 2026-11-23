---
name: visual-ui-release-qa
description: Visual check before deploying a UI change — preview the committed primary checkout, screenshot affected states at 320/390/480/1440 in a real browser, and have one fresh task thread review the PNGs against Chris's reference and record PASS/FAIL. Covers the primary dev preview, login/capture helpers, browser-only synthetic states, the review template, deployment blockers, and CLI/geometry/theme/input/retained-CDP forced-colors troubleshooting. Use for any app change that can affect what is rendered; skip for non-UI changes. (v2.2.0)
metadata:
  author: nova
  version: "2.2.0"
---

# Visual UI release QA

Chris's requirement (Lily `requirements/visual-ui-qa-gate.md`): before a UI
change goes live, someone other than the builder looks at real screenshots at
phone and desktop widths. A FAIL blocks the deploy. That is the whole gate.
Expect it to take minutes.

Run from the app-home root. `skill=harness/agents/nova/skills/agent/visual-ui-release-qa`.

## 1. Preview the committed primary checkout (builder)

Finish the targeted checks, then commit only your changes in the primary
checkout. Check the index as well as the working tree: a bare commit can capture
another writer's already-staged files. Use explicit own-path commits (and only
own hunks in shared files), leaving foreign staged work intact. Coordinate
overlapping operator edits first: do not include them in
your commit or silently preview/deploy a different dirty app. Run the existing
dev command on an unused local preview port in a terminal you own:

```bash
sha=$(git rev-parse HEAD)
pnpm --dir app dev --hostname 127.0.0.1 --port 3100
```

Keep that terminal running for capture. Next's development output is
`.next/dev`; this is not a separate production build. Do not create a worktree,
install dependencies, override production environment/fonts, or run
`server.sh dev` (it also generates secrets and starts the harness). The old
`scripts/preview` helper is retained for history, **not the current procedure**:
neither its start nor stop command is used.

Run one heavy step at a time: no typecheck, other build or operator test suite
alongside preview startup/compilation. Check actual available memory rather
than forcing past pressure (see *Shipping a change* §Memory).

## 2. Capture screenshots (builder)

```bash
evidence=harness/agents/nova/workspace/threads/<parent>/files/visual-qa/${sha:0:12}
mkdir -p "$evidence" && cp "$skill/artifacts/review-template.md" "$evidence/review.md"
# Skip login if this preview already has a legitimate authorized session.
"$skill/scripts/login" 3100 visual-ui-qa   # supplied QA credentials in env; never echo them
"$skill/scripts/capture" --evidence "$evidence" --screen <screen> --state <state> \
  --path <route> --width 390 --port 3100 --session visual-ui-qa
```

Reuse a legitimate authorized browser session or use the normal login helper
with supplied QA credentials; never forge a cookie or record credentials.
For synthetic states, use existing browser/CDP request interception with a
finite set of synthetic responses. Fulfill only expected mocked business
writes and deny all unexpected business POST/PATCH/PUT/DELETE requests before
interaction. Do not edit real jobs/orders, add production fixture routes, or
expose private data in screenshots. Keep disposable setup under `/tmp`.
If the existing tools cannot safely intercept the needed states, report the
concrete limitation rather than building a new QA framework.

For each affected screen and state (open/closed, expanded/collapsed, wherever
the change shows), capture at widths **320, 390, 480 and 1440**. Use the
browser to reach each state; don't infer it from source. Then close the browser:

```bash
harness/agents/nova/scripts/agent/agent-browser --session visual-ui-qa --json close
```

Stop **only your preview dev server**, with Ctrl-C in its owned terminal (or
terminate its known owned process group if launched in the background).
Do not stop the live app/harness or another operator's process. The preview
and browser must both be stopped before the deployment build.

## 3. Independent review (one fresh task thread)

Spawn one task thread that did not build the change. Give it the evidence dir,
the requirement and Chris's reference image (if any). It looks at the PNGs and
fills in `review.md`: spacing, hierarchy, truncation, labels, control
placement, touch targets of about 44px on phones, and match to the reference.
It replies **PASS**, or **FAIL** with a list of fixes. It does not run builds
or tests.

## 4. Decide

- **PASS:** deploy (`sudo ./scripts/server.sh restart app`). Keep the evidence
  dir and attach one screenshot to the report.
- **FAIL:** fix, commit, re-capture only the affected views, and send them to
  the same reviewer thread. Escalate to the human after a second FAIL.
- A preview that won't build or start is a FAIL. Fix the build; don't skip
  the check.

## Troubleshooting and evidence fidelity

These are capture clarifications, not extra gates, mandatory matrices, or
permission for a different preview/auth mode. The four-width, one-reviewer
workflow above is unchanged.

- **CLI lookup and error payloads:** use native CSS, supported semantic
  locators or current snapshot `@refs` as documented by the CLI actually running. Do not assume a
  Playwright-style extension is accepted by that CLI: in one All jobs capture,
  `:has-text(...)` returned "Element not found" despite an existing button.
  That observation is not a universal selector/version claim. Preserve full
  stdout/stderr/JSON on failure, with the selector and safe synthetic target
  context; a wrapper's exception/exit code alone may omit the actual error.
  Do not log credentials, cookies, environment dumps or private business data.
  A default visible-selector wait is not readiness proof for a hidden
  diagnostic output; use an appropriate documented wait or a visible anchor.
- **Native action versus readiness:** settle animations/geometry and scope to
  the visible surface. Check that the actual target is unobscured before a
  native pointer action, and check the real selection/query/postcondition
  afterward; a CLI `success:true` click is not an application-state change.
  For controlled inputs (including native dates), record the final DOM value
  and the actual callback/model postcondition needed by that case, not just
  attempted keystrokes. Evidence labels/metadata must describe what completed;
  a requested device/input mode is not proof that a touch or date path ran.
  Legitimate user-equivalent scrolling can expose an offscreen pointer target.
  Separately exercise keyboard focus without manual scrolling to rescue it:
  an obscured focused control is a UI defect, not something to hide with a
  fixture scroll or forced click/state assignment. One capture's pointer hit
  trace identified a sticky header instead of its intended button; the
  independent keyboard-only check established which correction belonged in UI.
- **Rendering context:** an isolated actual-component fixture is evidence only
  when already owner-authorized and adequate for the changed surface; this
  addendum grants no auth/backend/business-flow permission or replacement
  release procedure. Use the actual component, genuine current CSS/fonts and
  source-coupled ancestor styles, not fake app environment values or Next
  component replacements. Descendant Frame accent mixes and a body portal's
  root tokens can differ. Measure the actual inherited/composited colours,
  rather than passing root-token estimates as full-context contrast. Desktop
  media viewport is not necessarily available content width: model the
  relevant current frame-column deductions/offsets without switching a narrow
  desktop host to a mobile viewport. Read the actual route's Frame flags and
  sidebar/chat defaults rather than inheriting an ordinary list's deductions;
  a focused route can hide the global nav and open a chat column. Bound coverage
  to the task; do not turn
  these examples into fixed column sizes or a new all-theme/layout gate.
- **Hover capability:** a native `:hover` match alone does not prove that
  `@media (hover: hover)` styles are active. Record actual media/pointer
  capabilities and computed colours for the affected states. Ordinary existing
  browser input emulation may exercise a reachable hover rule without
  certifying a named physical device; retain that limitation. For example,
  primary-hover capability was enabled in one capture while `any-hover` and
  fine-pointer capability remained false. Neither a requested device name nor
  a selector match substitutes for observing the rule actually applied.
- **Forced colors, when relevant to the changed surface:** a command ACK is not
  proof. Use the existing browser/CDP capability for the current owned page and
  verify real `matchMedia('(forced-colors: active)').matches`, computed colours
  and actual screenshots while the override is in effect. A JS MQL shim is not
  evidence. No new mandatory theme matrix or auth/control permission is added.
  With raw CDP, get the current browser endpoint via the documented CLI, select
  the exact intended page from `Target.getTargets`, attach using
  `Target.attachToTarget` with `flatten:true`, and send
  `Emulation.setEmulatedMedia` with
  `features:[{name:'forced-colors',value:'active'}]` on that returned session.
  **Keep that connection/session attached through the MQL/style/capture checks.**
  Detaching it immediately can remove the emulation before a later CLI check;
  a stale/detached target or false real MQL must never be reported PASS. Keep
  controls within the existing bounded recovery/resource rules, not session
  rotation or a new framework. Reset media features and close only the owned
  CDP connection on cleanup, then observe that the real MQL returns to normal.
  Inspect actual focus, not just a class: forced colors can remove box shadows,
  and an outline can have nonzero width while its computed style is `none`.
  Confirm visible style/width/colour in the image; preserve shared defaults.

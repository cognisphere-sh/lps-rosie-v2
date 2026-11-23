# visual-ui-release-qa — changelog

## 2.2.0

- Capture observed forced-colors CDP lifecycle: retain the exact current-page session through real MQL/style/screenshots, then reset/close; command acknowledgment or detached-session state is not proof. Include actual visible focus rather than class/shadow assumptions.
- Clarify route-specific Frame/sidebar/chat host deductions and path-scoped commits when other writers have staged work. Existing one-reviewer workflow, viewport minimum, permissions and bounded failure/resource rules are unchanged; no new framework, mandatory matrix or approval stage.

## 2.1.1

- Clarify capture troubleshooting from observed CLI lookup/wait/error-payload, native hit-test/postcondition and keyboard-focus failures; distinguish readiness fixes from genuine UI defects.
- Clarify evidence fidelity for already-authorized isolated components: actual ancestor versus root-portal colours, available desktop content width, genuine CSS/fonts and observed hover/input capabilities. No script changes, new preview/auth authorization, capture matrix or release gate; existing workflow unchanged.

## 2.1.0

- Use the committed primary checkout's existing Next dev server for preview, matching Nova's no-worktrees rule. Remove temporary-worktree/offline-install preview commands from the current procedure; retain the old helper as unused history. Stop only the owned dev process before deployment.
- Preserve the existing login/capture helpers, four viewport screenshots and one independent PASS/FAIL review. Document legitimate session use and finite browser-only synthetic responses with unexpected business writes denied; no production fixture routes or new QA framework.

## 2.0.0

- Cut to Chris's requirement: preview the commit, capture at 320/390/480/1440, have one fresh reviewer thread record PASS/FAIL, and a FAIL blocks the deploy. Dropped the exact-commit identity proofs, the separate technical-review thread, the exhaustive state matrix and the dual-approval naming. Between Oct 2 and Oct 3 2026, the old process kept a 38-line UI change undeployed for 30+ hours across 45 task threads (`docs/harness/nova-session-review-2026-10-05.md`). Helper scripts unchanged.

## 1.0.1

- Corrected login/capture browser-wrapper resolution so documented app-home-root invocations work independently of the caller's current directory.

## 1.0.0

- Initial release-blocking visual QA process: independent real-browser review at four required viewports, isolated exact-commit preview tooling, secret-safe login, retained evidence template, and explicit PASS/FAIL handling.

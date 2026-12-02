---
name: repair-local-python-cli-wrappers
description: Repair an agent-local Python CLI wrapper whose existing console entrypoint retains a stale copied-venv interpreter. Covers diagnosis versus missing commands/dependencies, ownership, bounded shebang inspection, local-interpreter/entrypoint or supported-module invocation, preserved selection/arguments/fallbacks, offline checks and scoped documentation/commit/report. Use when a known wrapper fails with a bad interpreter or exit 126 after an agent directory or venv copy; not for package installation, provider authentication or global tool discovery. (v1.0.0)
metadata:
  author: nova
  version: "1.0.0"
---

# Repair local Python CLI wrappers

## Scope

Use only for an identified wrapper and an already-installed local Python CLI.
The wrapper owner may repair their own `scripts/agent/` tool; another agent's
wrapper or deployment-owned code needs an explicit owner/developer handoff.
This procedure does not authorize installs, environment changes, service
restarts, provider requests or changes to unrelated wrappers.

## Procedure

1. **Establish the narrow failure and ownership.** Record the wrapper path,
   actual error/exit status, owner and intended command. Inspect fresh branch,
   working-tree and index diffs for that path before editing; an already healthy
   or committed repair needs verification/documentation, not another rewrite.
   Preserve unrelated staged and unstaged work, especially shared docs.

2. **Distinguish the causes.** Read the known wrapper's selection logic and the
   first lines of its selected local console launcher, using bounded file reads.
   Do not scan venvs, read environment/secret values or search other agents' tools.
   A launcher may be executable but name an absent interpreter in its shebang;
   `bad interpreter`/`cannot execute` with exit 126 is consistent with that case.
   Exit codes alone are not a diagnosis: shell/platform errors can vary.
   No selected binary/`command not found` (often 127) is a discovery problem;
   `ModuleNotFoundError` or a dependency traceback is a package problem. If the
   evidence is not a stale Python shebang, stop this repair and report the actual
   cause rather than disguising it with a new fallback or install.

3. **Confirm the existing local route.** Check that the same agent's known
   `.venv/bin/python` is executable and that the selected launcher is Python.
   Prefer running that existing console entrypoint through this interpreter;
   it preserves the installed CLI entry function. An existing, documented and
   locally verified `python -m <module>` CLI is also valid. Do not guess a module
   from a distribution name: not every package has a supported `__main__`.
   If the local interpreter or required installed package is unavailable, report
   the block; do not install, recreate the venv or borrow another agent's Python.

4. **Insert only a local dispatch guard.** Retain the wrapper's selection order,
   missing-binary behavior, PATH/user/system fallbacks and final direct `exec`.
   Restrict the bypass to its exact selected agent-local launcher and executable
   local Python. For a Bash wrapper that already defines `agent_dir` and `bin`,
   this generic insertion immediately before its unchanged final exec illustrates
   the entrypoint form (replace `example-cli` with the known CLI):

   ```bash
   if [ "$bin" = "$agent_dir/.venv/bin/example-cli" ] && [ -x "$agent_dir/.venv/bin/python" ]; then
     exec "$agent_dir/.venv/bin/python" "$bin" "$@"
   fi

   exec "$bin" "$@"
   ```

   For an independently established module CLI, only the guarded exec becomes
   `exec "$agent_dir/.venv/bin/python" -m example_module "$@"`.
   Preserve `exec` exit/signal behavior, quoting and argument boundaries (`"$@"`,
   not `$*`). Keep existing `set -u` safety, including `${1:-}` for optional args.
   Do not edit the console launcher's shebang, installed package, venv, global
   PATH or discovery rules; do not generalize this into a wrapper framework.

5. **Verify locally first.** Run the wrapper's shell syntax check (`bash -n` for
   Bash) and its existing local `--help`; ensure underlying CLI help appears,
   since some wrappers return zero for their own help even if the CLI is missing.
   Review the exact diff for unchanged selection/fallbacks and argument forwarding.
   If useful, use a tiny non-sensitive local conversion fixture. A small bounded
   public search/read smoke is optional only when already authorized; a credible
   owner-reported successful through-wrapper smoke may be reused and labelled as
   such. Do not probe provider authentication, read credentials, send messages or
   invoke private APIs to validate a local interpreter repair. Failure is a
   reason to report the actual blocker, not widen scope or retry indefinitely.

6. **Document and close the owned change.** Update matching deployment docs with
   factual wrapper behavior and a pointer to this skill, not another runbook;
   add the repo changelog entry if required. Run `git diff --check` and review
   staged hunks. Stage only explicitly owned paths/hunks; do not adopt foreign
   edits in a shared file or commit unrelated pre-staged changes. If isolation
   is unsafe, report the precise overlap without resetting/stashing others' work.
   Commit per repo policy and report paths, commit, direct checks versus reused
   smoke evidence, and limits. An agent script is used on its next invocation;
   skill discovery occurs at session spawn. Neither alone requires an app build
   or harness restart, and local CLI success proves no app/integration/device
   behavior. Any broader change needs its own authorization and checks.

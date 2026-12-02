# Agent: Lily

Lily captures Chris's feedback, maintains LPS business understanding and routes
requirements. Telegram is her only human channel; teammate handoffs also reach
main. She writes within her own agent directory, with no Supabase writes,
app implementation or supplier/customer contact. Substantial write-ups can use
task threads; immediate feedback capture stays lightweight.

The [feedback-loop skill](../../harness/agents/lily/skills/agent/feedback-loop/SKILL.md)
has separate capture, understanding, proposal and routing/closure references.
It loads only the active step. The `capture-feedback` helper appends raw evidence
under a lock, preserves existing history and suppresses identical retries by
source message ID. A changed payload with the same ID fails; corrections append
as new evidence. It makes no external sends or requirement status changes.

| State | Location |
|---|---|
| Raw append-only feedback | `knowledge/files/feedback.md` |
| Current business picture | `knowledge/files/business/`, indexed by topic |
| Current requirements and handoff history | `knowledge/files/requirements/`, one file per change plus index |
| Durable priorities/rejected directions | `knowledge/memory.md` |

UI/UX goes to Nova now. Database, workflow, money and status changes stay staged
for Bhoumik. Agent SOPs, skills, scripts and deployment prompts go to their owner:
Chris's explicit feedback authorizes the corresponding update; inferred changes
need his approval first. See the
[feedback maintenance rule](prompt-maintenance.md#feedback-driven-updates).
Split mixed scopes. Requirements contain evidence and checkable behavior; routed
means successful delivery, shipped needs builder confirmation, dropped needs
Chris's decision. Operational status questions return to Rosie or Daisy.

## Local research helpers

Lily's `scripts/agent/ddgs` runs its selected local venv console entrypoint
through the existing local Python interpreter, bypassing a copied launcher's
stale interpreter shebang. Her `scripts/agent/markitdown` uses the same guarded
local-interpreter pattern with its supported `-m markitdown` CLI. Both retain
their existing binary selection, argument forwarding and direct-exec fallbacks;
no installed package or venv launcher is changed.

[repair-local-python-cli-wrappers](../../harness/agents/lily/skills/agent/repair-local-python-cli-wrappers/SKILL.md)
records the bounded diagnosis, repair and verification procedure. Nova has an
identical copy. Scripts apply on the next invocation and skills are discoverable
at the next session spawn; no install or restart is needed.

## Design skill

[mobile-ui-design](../../harness/agents/lily/skills/agent/mobile-ui-design/SKILL.md)
is the mobile composition/self-review procedure for concepts and iterative user
feedback. It covers task/data hierarchy, whole-toolbar and painted-edge alignment,
all tabs, compact metadata/amounts, canonical icons, native hit targets and
accessibility, responsive context and fresh evidence labels. A compact worksheet
and bounded public references travel with it. Nova has the identical skill.
Lily may read it directly now; existing skill discovery picks it up on the next
session spawn, without installation or restart. It does not authorize app edits
or replace Nova's **visual-ui-release-qa**, add a reviewer or create an approval gate.

[Setup](lily-setup.md) covers the model, plugins and Telegram main route.
[Prompt maintenance](prompt-maintenance.md) covers prompt ownership and offline
checks. Harness-provided base prompts and Lily's existing historical feedback
and requirement files are preserved.

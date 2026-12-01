---
name: setup-pstack
description: Configure pstack's user-selected role overrides for GitHub Copilot CLI, using only models and reasoning efforts exposed by the current host.
---

# Setup pstack

In GitHub Copilot CLI, read [the GitHub Copilot CLI adapter](../../docs/harness/github-copilot.md) once per session before you follow this skill. It maps the Cursor names in pstack skills to GitHub Copilot CLI.

Configure pstack without changing Cursor settings, Copilot's global model, or unrelated instructions.

1. Read the bundled GitHub Copilot adapter. Use the current native `task` schema as the source of valid models and reasoning efforts. If no schema is available, offer only `inherit-parent`; do not run another CLI or guess model IDs.
2. Read `~/.copilot/pstack-models.md` if it exists. Preserve existing choices for the user's review. The old Cursor `.mdc` file is not an active Copilot configuration; do not silently migrate its model slugs.
3. Use the host's question tool to let the user keep host defaults or explicitly choose overrides. Default every role to `inherit-parent`, which omits model and effort fields and respects Copilot's `/subagents` configuration. Offer effort choices only when the host exposes them. In unattended mode, retain current settings or host defaults; do not invent user preferences or overwrite the file.
4. Present the proposed role map before writing. Use the roles below. Panel lists contain one entry per requested independent reviewer; do not claim model diversity when entries inherit the same model. Keep parallelism within the user's requested scope and the host's limits.
5. Validate every selected model and effort against the current schema. On a mismatch, keep the current file unchanged and explain the invalid choice.
6. After confirmation, write only `~/.copilot/pstack-models.md`. Use this Markdown format, with optional explicit overrides as shown:

```markdown
# pstack model configuration for GitHub Copilot CLI

feature, refactoring: inherit-parent
bug-fix: inherit-parent
perf-issue: inherit-parent
hillclimb: inherit-parent
judgment and prose: inherit-parent
arena runners: inherit-parent
arena cross-judge pool: inherit-parent
swarm workers: inherit-parent
interrogate reviewers: inherit-parent
```

An explicit role value is a model ID offered by this host, optionally followed by `; reasoning_effort=<supported-effort>`. Panel roles may contain comma-separated entries. Never write the example placeholder as a real value. `auto` and `inherit-parent` always mean omit both fields. The cross-judge must be a different available vendor where the playbook requires one; otherwise report that cross-vendor judging is unavailable.

Read the written file back and report its path and the chosen overrides. The adapter reads it once per session; a new session picks up later edits. Do not write to `.cursor`, `.claude`, `AGENTS.md`, or Copilot's authentication/configuration files.

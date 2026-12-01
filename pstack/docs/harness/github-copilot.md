# pstack in GitHub Copilot CLI

These mappings override Cursor-specific instructions in this bundle, not the host's instructions, repository rules, permissions, or the user's scope. `<pstack>` is the installed folder containing `skills/` and `docs/`. Read this adapter once per session, including in each delegate. Use only fields and model IDs exposed by the current tool schema.

## Install and invoke

From the repository root, generate and install the Copilot tree:

```powershell
node scripts/generate-pstack-harness-trees.mjs
copilot plugin install .\harness\pstack\github-copilot
```

In the Copilot prompt, run `/skills reload`, then `/skills list`. Invoke `/poteto-mode <task>`, `/poteto-help <question>`, or `/setup-pstack`. These are Copilot commands, not shell commands. If an already running session still lacks the commands, use `/restart`. Reinstall the local tree after regenerating it: Copilot caches local plugin installs.

The generated manifest uses Agent Plugins 1.0. Skills live in `skills/`; native agents live in `com.github.copilot/agents/*.agent.md`, not Cursor's `agents/`.

The installed agent names are `pstack:poteto-agent` and `pstack:comment-sicko`. For example, `copilot --agent pstack:poteto-agent` selects the delegate. Task calls still use only agent types accepted by the current tool schema.

## Tools

| Cursor | GitHub Copilot CLI |
| --- | --- |
| `Task` | `task` when available. Delegate only when the host permits it; otherwise perform the bounded work directly and explain the limitation. |
| `AskQuestion` | `ask_user` when available. Honor unattended-mode instructions; never invent an interactive tool or wait on unavailable input. |
| Open a todolist | Use `sql` with the session's existing `todos` and `todo_deps` tables when available. Otherwise keep a compact checklist in the current work context. |
| Run another pstack skill | Use `skill` with the catalog's exact skill name. If it is absent or not model-invocable, read `<pstack>/skills/<name>/SKILL.md` directly and follow it. User commands are `/name`, not `/pstack:name`. |
| `Read`, `Grep`, `Glob`, `Edit`, `Write`, `Bash` | Prefer `view`, `rg`, `glob`, and `apply_patch`; use the offered shell for commands. On Windows use PowerShell and Windows filesystem paths. Translate shell syntax rather than sending Bash syntax to PowerShell. |

## Subagent fields

| Cursor | GitHub Copilot CLI |
| --- | --- |
| `subagent_type: generalPurpose` | `agent_type: "general-purpose"` for the native `task` tool. |
| `poteto-agent`, `comment-sicko` | Use `pstack:poteto-agent` or `pstack:comment-sicko` only if the offered tool accepts that custom agent. Otherwise use `general-purpose` and include the bundled agent file's instructions and absolute skill path in the brief. Do not send an unsupported `agent_type`. |
| `readonly: true` | `agent_type: "explore"` only for substantial independent read-only work when permitted. Otherwise inspect directly. Tell the worker not to edit. |
| `readonly: false` | `agent_type: "general-purpose"`. |
| `environment: "cloud"` | No automatic cloud or worktree isolation. Use a separate Git worktree only when required and permitted; give its exact path to the worker. |
| `environment: "local"` | Omit. |
| `cloud_base_branch` | Resolve the intended base before dispatch. Never change a shared or dirty checkout to simulate isolation. |
| `run_in_background: true` | `mode: "background"` only while the parent has independent work. Otherwise omit `mode` or use `"sync"`. |
| `resume` | Use `write_agent` for a same-task follow-up to a known running or idle agent. For an independent task, start fresh with the needed evidence. |
| `file_attachments` | Put exact accessible paths in the brief. |
| Project workers | Use bounded native tasks when permitted, not an invented Project API or workflow. Preserve separate workspaces when workers may write. |

Wait for background notifications, then use `read_agent` with the known ID. Do not poll, substitute a new worker for unfinished work, or claim a missing capability ran.

## Models and setup-pstack

Cursor model names such as `claude-*`, `grok-*`, `gpt-*`, and Gemini slugs are not portable. The generated agents omit their Cursor `model:` and background metadata. By default omit `model`, `reasoning_effort`, and `context_tier` on native tasks so Copilot's own subagent settings apply. `auto` and `inherit-parent` mean this omission, not literal API model values.

Read `~/.copilot/pstack-models.md` if it exists. Only explicit user-selected role overrides in that file or the current request may override host defaults. Validate each model and effort against the current tool schema; never guess a translation from a Cursor slug. If a saved choice is unavailable, report it and inherit the host defaults rather than sending an invalid value.

The native `/setup-pstack` writes this plugin-specific file, not `~/.cursor/rules/pstack-models.mdc`. It is read explicitly by this adapter; it need not be added to global instructions. A requested panel needs distinct available models to claim a multi-model result. If it runs on one model, report it as same-model independent review, not cross-model verification.

## Paths and history

| Cursor | GitHub Copilot CLI |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | Project `.github/skills/` or personal `~/.copilot/skills/`. Prefer the installed plugin's own files when routing bundled skills. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | Resolve the installed plugin root from the loaded skill's absolute path. Its manifest is `plugin.json`; do not guess the cache directory. |
| `.cursor/rules/`, always-applied rules | Follow existing `AGENTS.md` and `.github/copilot-instructions.md`. Personal instructions use `~/.copilot/copilot-instructions.md`. Do not overwrite any of them to install this plugin. |
| `agent-transcripts` in `.cursor/projects/` | Use `session_store_sql` for bounded history queries when available, or the current session's supplied transcript path. Do not enumerate unrelated sessions or invent Cursor transcript locations. |
| Links to pstack sources on GitHub | Read the bundled local equivalent when present. Keep the URL only for a user-facing citation. |

## Cursor-only features

Cursor Automations, routine APIs, `SendToUser`, Bugbot triggers, Cursor cloud agents, and `cursor-team-kit` commands are not installed by pstack. Never call them as if they were Copilot tools.

Skip an optional unsupported step with `Skipped in GitHub Copilot CLI: <step>. <reason>.` If a required result depends on it, mark that result unavailable or blocked; do not claim the playbook passed. Existing Bugbot review comments are ordinary review evidence. Use an authenticated forge tool or installed forge CLI for PR work, within the user's authorization; never treat a playbook as merge or deployment permission.

For `/loop` or Cursor automation schedules, use a native scheduler only when exposed and explicitly requested. Do not create a recurring task merely because a playbook mentions one. Bundled Bash helpers require a real Bash interpreter; use native equivalents on Windows where feasible and report a missing runtime rather than claiming success.

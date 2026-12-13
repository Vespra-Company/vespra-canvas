---
type: concept
title: Agent-host backends
description: AgentBackend unifies Claude Agent SDK and Codex appserver harnesses; sessions are per Project.
tags: [agent-host, claude, codex, appserver]
---

`apps/studio/src/main/agent-host/backend.ts` defines **`AgentBackend`**: one interface over two harnesses.

## Harness surface

| `SessionHarness` | Meaning |
|---|---|
| `claude` | Claude Agent SDK path |
| `appserver` | Codex app-server protocol |

`HarnessId` (product choice the user picks) is distinct from `SessionHarness` (which SDK actually ran) — see comment on `SessionHarness` in `backend.ts`.

Codex/appserver transport and session code live under `apps/studio/src/main/agent-host/appserver/` (`transport.ts`, `session.ts`, `index.ts`). Claude connection helpers include `claude-connection.ts` and related connector modules in `agent-host/`. CLI/login plumbing for the products also sits under `apps/studio/src/main/claude/` and `apps/studio/src/main/codex/`.

## Hosting rules

- Sessions are **per Project**.
- The host façade is wired from `agent-host/index.ts` (IPC `handle`, session map, tools).
- Agent work runs only in workspace registry worktrees — never the user's connected checkout (`AGENTS.md`, `architecture/agent-and-workspace.md`).
- Agent SDK output becomes `StudioEvent` values (`packages/events/src/events.ts`); the UI never sees raw SDK message objects.

When changing harness behavior, start at `backend.ts`, then the matching `claude-*` or `appserver/` modules, then event projection.

Evidence: `apps/studio/src/main/agent-host/backend.ts`, `appserver/`, `AGENTS.md`.

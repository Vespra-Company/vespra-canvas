---
type: concept
title: Agent and workspace
description: AgentBackend unifies Claude/Codex harnesses; workspace worktrees keep agent edits off the user's connected checkout.
tags: [agent, workspace, git]
---

`main/agent-host/backend.ts` defines **AgentBackend** — one interface over Claude Agent SDK and Codex app-server (**two harnesses, one API**). Sessions are **per Project**.

`main/workspace/` registers projects and creates a **git worktree** for every Project a person makes in Onlook. `agent-host` refuses to start unless the path is in the workspace registry, with no override.

The exception is a folder an outside agent opened, which is shown **in place**:

- Project Chat runs there only with the `in-place-chat` flag on, and then without setup, server or new-Project tools; the agent keeps the person's branch name.
- Onlook changes nothing in that folder on its own, except `git init` in an empty folder and one empty first commit in a repository with none, both named in the reply.
- Its record lives in `in-place-projects.json`, never `workspaces.json`.

The full rule, with the git-gate differences between Claude and Codex, is in `CODING.md` (Guardrails).

Dev servers are tracked in `main/server/`; ports enter the registry via the agent `server_running` tool or `main/starter`.

When changing agent behavior, read `backend.ts`, workspace registry modules, and event projection in `packages/events/src/events.ts`.

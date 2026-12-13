---
type: concept
title: Agent and workspace
description: AgentBackend unifies Claude/Codex harnesses; workspace worktrees keep agent edits off the user's connected checkout.
tags: [agent, workspace, git]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T17:54:19.324Z
sources:
  - id: openwiki-source-59bc33d8e203dc7dd7d4b260
    resource: repo://apps/studio/src/main/agent-host/backend.ts
generated: { by: "cursor", at: "2026-12-13T17:54:19.324Z" }
---

`main/agent-host/backend.ts` defines **AgentBackend** — one interface over Claude Agent SDK and Codex app-server (**two harnesses, one API**). Sessions are **per Project**.

`main/workspace/` registers projects and creates a **git worktree** per Project. `agent-host` refuses to start unless the path is in the workspace registry, so the Onlook Agent never mutates the directory the user connected.

Dev servers are tracked in `main/server/`; ports enter the registry via the agent `server_running` tool or `main/starter`.

When changing agent behavior, read `backend.ts`, workspace registry modules, and event projection in `packages/events/src/events.ts`.

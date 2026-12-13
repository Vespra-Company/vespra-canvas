---
type: guide
title: Onlook agent quickstart
description: Where to look in this wiki and in source when changing Onlook (Electron design IDE).
tags: [onlook, agents, navigation]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T17:54:19.324Z
sources:
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
generated: { by: "cursor", at: "2026-12-13T17:54:19.324Z" }
---

Use this wiki before spelunking the whole monorepo. Retrieval order for unfamiliar architecture: OpenWiki → CodeGraph → Read/grep (see `AGENTS.md`). MCP pins: [MCP and index](ops/mcp-and-index.md).

- **New to the codebase** → [Architecture overview](architecture/overview.md)
- **Monorepo map** → [Packages and apps](architecture/packages-and-apps.md)
- **Adding IPC or bridge APIs** → [IPC bridge](architecture/ipc-bridge.md) and `packages/events/src/channels.ts`
- **Window chrome, tabs, activation** → [Tabs and views](architecture/tabs-and-views.md)
- **Renderer canvas / Frames** → [Renderer and canvas](architecture/renderer-and-canvas.md)
- **Onlook Agent sessions / worktrees** → [Agent and workspace](architecture/agent-and-workspace.md)
- **Claude vs Codex harnesses** → [Agent-host backends](architecture/agent-host-backends.md)
- **PR checks** → [Verify and CI](ops/verify-and-ci.md)
- **Vespra fork notes** → [Fork deltas](vespra/fork-deltas.md)

Verification command from repo root: `bun run verify`.

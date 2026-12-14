---
type: guide
title: Agent quickstart
description: Where to look in this wiki and in source when changing Vespra Canvas, the Onlook-based Electron design IDE.
tags: [onlook, vespra, agents, navigation]
---

Use this wiki before searching the whole monorepo. The retrieval order for unfamiliar architecture is OpenWiki, then CodeGraph, then source (`AGENTS.md`). Versions and MCP setup: [MCP and index](ops/mcp-and-index.md).

- **New to the codebase** → [Architecture overview](architecture/overview.md)
- **Monorepo map** → [Packages and apps](architecture/packages-and-apps.md)
- **Adding IPC or bridge APIs** → [IPC bridge](architecture/ipc-bridge.md) and `packages/events/src/channels.ts`
- **Window chrome, tabs, activation** → [Tabs and views](architecture/tabs-and-views.md)
- **Canvas, Frames, inspector, Design System and Stack panels** → [Renderer and canvas](architecture/renderer-and-canvas.md)
- **Onlook Agent sessions and worktrees** → [Agent and workspace](architecture/agent-and-workspace.md)
- **Claude vs Codex harnesses** → [Agent-host backends](architecture/agent-host-backends.md)
- **The app's own MCP server for outside agents** → [Studio MCP server](architecture/studio-mcp-server.md)
- **Browser build and Cloudflare deploy** → [Web build and deploy](ops/web-build-and-deploy.md)
- **PR checks** → [Verify and CI](ops/verify-and-ci.md)
- **Shared knowledge MCP for every Vespra repo** → [Remote MCP](ops/remote-mcp.md)
- **What differs from upstream Onlook** → [Fork deltas](vespra/fork-deltas.md)

Verification command from the repo root: `bun run verify`.

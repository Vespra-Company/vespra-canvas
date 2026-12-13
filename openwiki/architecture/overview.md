---
type: concept
title: Architecture overview
description: Onlook is an Electron desktop app where designers edit their own codebase on a canvas with an AI agent.
tags: [architecture, electron, onlook]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T17:54:19.324Z
sources:
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
generated: { by: "cursor", at: "2026-12-13T17:54:19.324Z" }
---

Onlook (**vespra-canvas** / upstream **onlook-dev/onlook**) is a designer-facing Electron app. The user's application runs in **Frames** on an infinite canvas; the **Onlook Agent** performs design work through Project Chat.

Three runtime roles (see `AGENTS.md`):

1. **Main** — filesystem, processes, network, persisted state; enforces every request against the sending Tab's Project.
2. **Renderer** — React UI per Tab; holds ephemeral UI state; reaches the OS only through **preload bridges**.
3. **Frames** — the user's dev app in embedded Chromium; guest preload talks to the renderer only.

Cross-cutting patterns:

- **Typed event log** — agent SDK output becomes `StudioEvent` values; the renderer projects the log into props (never raw SDK objects).
- **Single IPC contract** — `packages/events` declares channels once; main registers handlers in `main/ipc/bridge.ts`.
- **Agent isolation** — each Project gets a git **worktree**; the agent refuses to run outside the workspace registry so the connected folder stays untouched.

Related: [IPC bridge](ipc-bridge.md), [Tabs and views](tabs-and-views.md), [Agent and workspace](agent-and-workspace.md).

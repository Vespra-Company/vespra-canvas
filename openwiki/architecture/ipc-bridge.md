---
type: concept
title: IPC bridge
description: channels.ts is the single source of truth for invoke, send, and emit IPC; bridge.ts registers scoped handlers.
tags: [ipc, bridge, events]
---

All cross-process APIs are declared in `packages/events/src/channels.ts` as one of:

- **invoke** — renderer asks; main answers once
- **send** — renderer → main, no reply
- **emit** — main streams events to renderer(s)

Each row includes payload types, which **views** may call it, and whether the handler is **scoped** to the sending Tab's resolved Project.

`ipc.ts` derives TypeScript bridge interfaces; preload builds the concrete bridges; `apps/studio/src/main/ipc/bridge.ts` registers handlers via `handle` / `on`.

**Invariant:** the renderer must not bypass the bridge to reach disk, network, or other apps.

Evidence: `packages/events/src/channels.ts`, `apps/studio/src/main/ipc/bridge.ts`, `AGENTS.md` ("How it fits together").

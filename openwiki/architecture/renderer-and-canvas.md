---
type: concept
title: Renderer and canvas
description: React 19 + React Flow (@xyflow/react) canvas; Frames are guest pages talking only to the renderer.
tags: [renderer, canvas, frames, react-flow]
---

The renderer draws one screen per Tab and holds ephemeral UI state (selection, layout, unsaved text). It reaches the OS only through preload bridges (`bridge.ts`); it never opens disk, network, or other processes itself (`AGENTS.md`).

## Canvas stack

- Primary canvas shell: `apps/studio/src/renderer/src/canvas/Canvas.tsx` — uses `@xyflow/react` (React Flow).
- Composition / read model helpers: `canvas/compose.ts`, `canvas/readModel.ts`, store under `canvas/`.
- Toolbar, modes, connect flow, and selection helpers live beside `Canvas.tsx` in the same directory.

## Frames

Frames run the **user's** app inside Chromium. Onlook's guest script (`preload/guest.ts`) draws outlines and reads the page; it talks **only to the renderer**, never to main.

Dev-server Frames share Chromium session `persist:studio-frames`; Artifacts use `persist:studio-artifacts` (`AGENTS.md`, ONL-2568). Plan for many Frames (connection limits apply per session).

## Related main-side canvas

Thumbnail / electron image ops and some canvas apply helpers live under `apps/studio/src/main/canvas/` (used by agent-host tools), separate from the renderer React Flow tree.

Evidence: `apps/studio/src/renderer/src/canvas/Canvas.tsx`, `AGENTS.md` How it fits together.

---
type: concept
title: Renderer and canvas
description: React 19 + React Flow canvas, the design panels around it, and the two ways a Frame's guest page is mounted.
tags: [renderer, canvas, frames, react-flow, inspector]
---

The renderer draws one screen per Tab and holds ephemeral UI state: the selection, the layout, text not yet saved. It reaches the OS only through the preload bridge (`renderer/src/bridge.ts`); it never opens disk, network or another process itself (`AGENTS.md`).

## Canvas stack

- `apps/studio/src/renderer/src/canvas/Canvas.tsx` is the canvas shell, built on `@xyflow/react` (React Flow).
- `canvas/store.ts` is the canvas store; `canvas/compose.ts` and `canvas/readModel.ts` compose the document, overlay, gesture and selection into React Flow nodes. A direct write to `nodes` is overwritten by the next composition.
- `canvas/elementPicking.ts` holds element selections and their source mappings (`elementSelections`, `elementMappings`).
- `canvas/frame/FrameNode.tsx` renders one Frame: its toolbar, its guest page, and the shield that turns pointer events into picks.

## Frames

Frames run the user's app. Onlook's guest script (`preload/guest.ts`) draws outlines and reads the page, and talks only to the renderer, never to main.

`FrameNode.tsx` mounts the guest one of two ways:

| Runtime | Guest element | Picking |
|---|---|---|
| Electron (default) | `<webview partition="persist:studio-frames">` | `useFramePicker` drives `preload/guest.ts` through the webview |
| Browser build (`<html data-studio-runtime="web">`) | sandboxed `<iframe>` | the shield posts the guest-space point into the iframe with `postMessage`; the guest answers with a `vespra-lab-select` message |

Dev-server Frames share the `persist:studio-frames` session and Artifacts use `persist:studio-artifacts` (ONL-2568), so connection limits apply per session across every Frame.

## Design panels

`App.tsx` composes the panels around the canvas. Each lives in its own feature folder:

| Folder | Surface | What it does |
|---|---|---|
| `inspector/` | Right dock, Design tab | Selector chips, breakpoint and state slots, layout, spacing box model, size, fill, type and spring controls. Compiles them to Tailwind classes and writes them back to the mapped JSX element |
| `design-system/` | Left rail, System | Discovers components and `:root` CSS color variables, and writes edited variables back to their stylesheet |
| `stack/` | Left rail, Stack | Detects the framework and lists API routes, Server Actions, Drizzle or Prisma tables and `.env` references; shows dev servers from the server book |

Two traps:

- **JSX writeback** goes through `inspector/jsxClassWriter.ts`. It parses the file with `@babel/parser`, rewrites only the `className` string literal of the opening element at the mapped line, rejects any class token outside its allow-list, and re-parses the result. Never replace it with a string or regex edit: preview-supplied class names are untrusted.
- **Token writes** in `DesignSystemPanel.tsx` are serialized and re-read the file before each write, retrying once on a stale snapshot. A second write path that skips this chain loses edits under fast changes.

## Browser build

`apps/studio/src/renderer/lab/` is the entry for the browser build and the design lab: it installs a fake `window.studio` (`lab/bridge.ts`) before anything else imports the renderer, mounts `App` directly, and serves demo guest pages from `lab/framePages.ts`. See [Web build and deploy](../ops/web-build-and-deploy.md).

## Main-side canvas

Thumbnails and the canvas document store live under `apps/studio/src/main/canvas/`, used by agent-host tools, separate from the renderer's React Flow tree.

Evidence: `apps/studio/src/renderer/src/App.tsx`, `canvas/frame/FrameNode.tsx`, `inspector/jsxClassWriter.ts`, `design-system/DesignSystemPanel.tsx`, `renderer/lab/main.tsx`.

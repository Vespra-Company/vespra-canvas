---
type: guide
title: Web build and deploy
description: The browser build of the editor, how it differs from the Electron build, and its Cloudflare Workers deployment.
tags: [web, build, cloudflare, workers, ops]
---

The editor also builds as a plain browser app, with no Electron. It is a design lab: anything that would touch a repo, a shell or a real agent is answered by a fake bridge.

## Commands

| Command | Output |
|---|---|
| `bun run dev:lab` | Vite dev server on `localhost:5273`, or the next free port; `LAB_PORT` overrides. Never 3000, which belongs to the user's own dev server |
| `bun run build:web` | Static build in `apps/studio/dist-web/` (gitignored) |

Both use `apps/studio/vite.lab.config.ts`, plain Vite rather than electron-vite, so the browser build never sits in the path of the desktop build. Vendor code is split into `vendor-*` chunks there.

## How it differs from the Electron build

- `lab/main.tsx` imports `lab/bridge.ts` first: it installs `window.studio` as a side effect, and every later import expects a bridge.
- `lab/index.html` sets `data-studio-runtime="web"`, which makes `FrameNode.tsx` mount `<iframe>` guests instead of `<webview>`.
- `lab/bridge.ts` answers file reads and writes from an in-memory map, attaches each Frame to a demo page built by `lab/framePages.ts`, and pushes token and class edits to those pages live.
- On viewports narrower than 860px, only one side panel is open at a time.

## Cloudflare Workers deploy

| File | Role |
|---|---|
| `apps/studio/wrangler.jsonc` | Worker `vespra-canvas`: static assets from `dist-web` with single-page-application routing, Workers Logs and Traces on |
| `apps/studio/cloudflare/worker.mjs` | Answers `/api/health` and serves every other path from the `ASSETS` binding |

Deploy after `bun run build:web` with Wrangler from `apps/studio`. The account's Cloudflare Access policy decides who can open the URL; the Worker itself does no authentication.

Evidence: `apps/studio/package.json` scripts, `apps/studio/vite.lab.config.ts`, `apps/studio/wrangler.jsonc`, `apps/studio/src/renderer/lab/`.

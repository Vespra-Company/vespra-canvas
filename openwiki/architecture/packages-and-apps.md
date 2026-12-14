---
type: concept
title: Packages and apps
description: Monorepo map — apps/studio Electron app and workspace packages under packages/.
tags: [monorepo, packages, layout]
---

Bun workspaces (`package.json` `workspaces`: `apps/*`, `packages/*`, `tests/apparatus`). Package manager: `bun@1.4.2`.

## Apps

| Path | Package name | Role |
|---|---|---|
| `apps/studio` | `@studio/app` | Electron desktop app (main, preload, renderer) and the browser build (`renderer/lab/`, `vite.lab.config.ts`). `productName` is Onlook; the window title is Vespra Canvas. |

Studio entry: Electron main under `apps/studio/src/main/`; renderer under `apps/studio/src/renderer/`; guest Frame script at `apps/studio/src/preload/guest.ts`; Cloudflare Worker for the browser build under `apps/studio/cloudflare/`.

## Packages

| Path | Package name | Role |
|---|---|---|
| `packages/events` | `@studio/events` | Shared types and pure helpers for main, preload, renderer, Playwright. Owns `channels.ts` / `ipc.ts` / `events.ts`. No `electron`, `window`, or `node:*`. |
| `packages/chat-ui` | `@studio/chat-ui` | Astryx chat UI; `@studio/events` in, JSX out. |
| `packages/onboarding-ui` | `@studio/onboarding-ui` | Onboarding UI components (same rule). |
| `packages/git-ui` | `@studio/git-ui` | Git status pill/card UI. |
| `packages/i18n` | `@studio/i18n` | Locales under `src/locales/`, typed via `strings.ts`. |

## Tests and scripts

- `tests/apparatus` — fixtures and Electron launch library (workspace package).
- `tests/e2e` — Playwright against the built app.
- `tests/live` — token-spending live tests.
- `scripts/` — packaging (`cut-dmg.ts`, `cut-windows.ts`) and `verify` checks.

Evidence: root `package.json`, `AGENTS.md` Layout, each package's `package.json`.

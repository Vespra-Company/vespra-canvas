---
type: concept
title: Vespra fork deltas
description: How vespra-canvas differs from upstream onlook-dev/onlook, with the path for each difference.
tags: [vespra, fork]
---

`Vespra-Company/vespra-canvas` is a fork of `onlook-dev/onlook`. It tracks upstream `main` by merge; a change that also fits upstream belongs in a small, separate commit so it can be offered back.

## Differences

| Area | Vespra | Where |
|---|---|---|
| Window title | "Vespra Canvas". The package's `productName`, data folders and most strings still say Onlook | `apps/studio/src/renderer/index.html`, `apps/studio/package.json` |
| Icons | `lucide-react` (ISC) in place of upstream's commercially licensed icon set | `apps/studio/src/renderer/src/icons/glyphs.tsx`, `icons/registry.tsx` |
| Right dock | A Design / Agent switcher; Design opens the inspector, Agent opens Project Chat | `apps/studio/src/renderer/src/App.tsx` |
| Design inspector | Breakpoint and state slots, box model, layout and spring controls, with AST-checked JSX class writeback | `renderer/src/inspector/` |
| Design System panel | Component and CSS variable discovery with two-way variable writes | `renderer/src/design-system/` |
| Stack panel | Framework, routes, Server Actions, schema and `.env` discovery | `renderer/src/stack/` |
| Panel strings | One catalog file for the new panels, in every language | `packages/i18n/src/locales/*/studioPanels.json` |
| Browser build | `build:web`, iframe guests, and a Cloudflare Workers deploy | [Web build and deploy](../ops/web-build-and-deploy.md) |
| Knowledge stack | Committed `openwiki/`, gitignored `.codegraph/`, and the retrieval order in `AGENTS.md` | [MCP and index](../ops/mcp-and-index.md) |

## Rules for this page

- Every row names a path. A claim that can't name one does not go here.
- A difference that upstream later ships comes off this page in the merge that brings it in.
- Licensing: dependencies stay MIT, Apache-2.0 or similarly permissive. A dependency change also updates `compliance/dependencies.json` and `NOTICE`.

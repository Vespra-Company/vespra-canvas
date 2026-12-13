---
type: concept
title: Tabs and views
description: TabHost composes chrome, tab strip, view pool, and presentation so one BaseWindow hosts many WebContentsViews.
tags: [tabs, electron, ui-chrome]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T17:54:19.324Z
sources:
  - id: openwiki-source-cdf7f033c3ec5de0fa92292f
    resource: repo://apps/studio/src/main/tabs/host.ts
generated: { by: "cursor", at: "2026-12-13T17:54:19.324Z" }
---

`main/tabs/host.ts` exports **TabHost**, the façade the rest of main calls for tab lifecycle. **`compose.ts`** is the only module that knows how pieces fit: `book`, `window`, `view-pool`, `presentation`, `activation`, open/close/strip helpers.

A **BaseWindow** contains:

- **Chrome band** (top) — height `WINDOW_BAR_HEIGHT` from `@studio/events`
- **One WebContentsView per Tab** — renderer for that project

TabHost methods such as `state()`, `activate`, `contentsFor`, and `everyRenderer()` delegate to composed pieces while keeping other main code ignorant of view wiring.

CodeGraph indexes ~45k symbols here; start reading at `createTabHost` in `host.ts` and `compose.ts`.

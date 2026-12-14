---
type: concept
title: Tabs and views
description: TabHost composes chrome, tab strip, view pool, and presentation so one BaseWindow hosts many WebContentsViews.
tags: [tabs, electron, ui-chrome]
---

`main/tabs/host.ts` exports **TabHost**, the façade the rest of main calls for tab lifecycle. **`compose.ts`** is the only module that knows how pieces fit: `book`, `window`, `view-pool`, `presentation`, `activation`, open/close/strip helpers.

A **BaseWindow** contains:

- **Chrome band** (top) — height `WINDOW_BAR_HEIGHT` from `@studio/events`
- **One WebContentsView per Tab** — renderer for that project

TabHost methods such as `state()`, `activate`, `contentsFor`, and `everyRenderer()` delegate to composed pieces while keeping other main code ignorant of view wiring.

Start reading at `createTabHost` in `host.ts`, then `compose.ts`.

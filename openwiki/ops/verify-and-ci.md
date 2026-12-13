---
type: guide
title: Verify and CI
description: bun run verify steps and GitHub workflows agents must not break.
tags: [verify, ci, ops]
---

## Local gate

From repo root: **`bun run verify`**.

Order (stops at first failure): Node version check → `check:secrets` → `check:publication` → `typecheck` → `test:unit` → `test:pty` → `check:strings` → `check:imports` → `check:unused` → `check:scratch` → `check:lint` → `check:react` → `build`. Needs Node 24 on `PATH`, network for some scans, and full Git history for secrets.

Details: `scripts/README.md`, root `package.json` `scripts.verify`.

## GitHub Actions

| Workflow | Path | Role |
|---|---|---|
| CI | `.github/workflows/ci.yml` | Same checks as `verify`, as named steps |
| OpenWiki update | `.github/workflows/openwiki-update.yml` | `workflow_dispatch` + daily cron; opens a docs PR; needs API secrets for a real update |
| Source build | `.github/workflows/source-build.yml` | Source/build-related automation |

A check added to `verify` but not CI (or the reverse) leaves them out of step — keep them aligned.

## Agent notes

- Every PR into `main` needs a new `.changeset/*.md` (`bun run changeset`, or `--empty` when users see nothing).
- English string changes require the same key in every other locale (`AGENTS.md`).
- Do not commit `.codegraph/`, secrets, or ignored `docs/` planning notes.

Evidence: `package.json`, `scripts/README.md`, `.github/workflows/`.

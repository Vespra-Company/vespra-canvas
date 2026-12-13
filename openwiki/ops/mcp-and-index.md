---
type: guide
title: MCP and index (OpenWiki + CodeGraph)
description: Pinned CLI versions, telemetry off, local stdio bootstrap, and the later Cloudflare remote MCP target.
tags: [mcp, codegraph, openwiki, agents, ops]
---

Agent-facing pin for the knowledge stack on this repo. Retrieval order lives in root `AGENTS.md` (wiki → CodeGraph → Read).

## Versions

| Tool | Pin | Role |
|---|---|---|
| **openwiki** | `0.9.0` | Narrative wiki under `openwiki/`; MCP: `openwiki mcp --host cursor` |
| **codegraph** | `1.6.7` | Structural graph in gitignored `.codegraph/`; MCP: `codegraph serve --mcp --path <repo>` |

Install examples (pick one host layout):

```bash
npm install --global openwiki@0.9.0
# CodeGraph: follow upstream install for 1.6.7 (e.g. codegraph CLI that reports 1.6.7)
codegraph --version   # expect 1.6.7
```

## Telemetry

- Prefer `DO_NOT_TRACK=1` in agent / MCP environments.
- CodeGraph: `codegraph telemetry off` (or equivalent) so local indexing does not phone home by default.

## Local stdio (day-0 bootstrap)

Cursor / compatible hosts — example `mcp.json` entries (paths vary by machine):

```json
{
  "mcpServers": {
    "openwiki": {
      "command": "openwiki",
      "args": ["mcp", "--host", "cursor"]
    },
    "codegraph": {
      "type": "stdio",
      "command": "codegraph",
      "args": ["serve", "--mcp", "--path", "${workspaceFolder}"]
    }
  }
}
```

Index once per clone (or after large pulls):

```bash
cd /path/to/vespra-canvas
codegraph   # creates .codegraph/ (gitignored)
```

Optional human UIs (reuse upstream; not a Vespra product shell):

- OpenWiki visualize — typically `:4321`
- CodeGraph UI — typically `:4747` with `CODEGRAPH_UI=1`

`.codegraph/` must never be committed (~hundreds of MB SQLite). Root `.gitignore` already excludes it.

## Later: Cloudflare remote MCP (multi-repo)

Local stdio is bootstrap. The durable multi-repo path is: CI indexes OpenWiki + CodeGraph per repo → store artifact (e.g. R2 / GH artifact) → long-lived **Streamable HTTP MCP** query host on Cloudflare (Containers / Worker+R2). Optional CF MCP Portal can sit in front for Access.

**Out of scope for this stack:** Bifrost Virtual MCP wiring, Cloudflare AI Gateway (model routing), Temporal always-on regen, custom React knowledge admin UI.

## OpenWiki refresh

`.github/workflows/openwiki-update.yml` — `workflow_dispatch` and a daily cron; needs `OPENAI_API_KEY` (and related) secrets before scheduled runs succeed. Manual: `openwiki code --update` from a checkout with full Git history.

---
type: guide
title: MCP and index (OpenWiki + CodeGraph)
description: Pinned CLI versions, telemetry off, and the local stdio setup every Vespra repo shares.
tags: [mcp, codegraph, openwiki, agents, ops]
---

The knowledge stack for this repo. The retrieval order lives in root `AGENTS.md`: wiki, then CodeGraph, then source.

## Versions

| Tool | npm package | Pin | License | Role |
|---|---|---|---|---|
| OpenWiki | `openwiki` | `0.9.0` | MIT | Narrative wiki committed under `openwiki/` |
| CodeGraph | `@colbymchenry/codegraph` | `1.6.7` | MIT | Symbol and call graph in the gitignored `.codegraph/` |

```bash
npm install --global openwiki@0.9.0 @colbymchenry/codegraph@1.6.7
codegraph version   # 1.6.7
```

Both MCP servers speak stdio only. A remote host wraps them; see [Remote MCP](remote-mcp.md).

## Telemetry

- Set `DO_NOT_TRACK=1` in agent and MCP environments.
- Run `codegraph telemetry off` once per machine, or start the server with `--no-telemetry` (same as `CODEGRAPH_TELEMETRY=0`).

## Local stdio

`mcp.json` entries for Cursor and compatible hosts:

```json
{
  "mcpServers": {
    "openwiki": {
      "command": "openwiki",
      "args": ["mcp", "--host", "cursor"],
      "env": { "DO_NOT_TRACK": "1" }
    },
    "codegraph": {
      "type": "stdio",
      "command": "codegraph",
      "args": ["serve", "--mcp", "--no-telemetry", "--path", "${workspaceFolder}"]
    }
  }
}
```

Build the graph once per clone, and again after a large pull:

```bash
codegraph init    # creates .codegraph/
codegraph sync    # after pulls; the MCP server's watcher also syncs while it runs
```

`.codegraph/` is never committed: it is a SQLite database of a few hundred MB, and it is machine-specific. Root `.gitignore` excludes it.

Optional local viewers, upstream as shipped: OpenWiki's visualizer and the CodeGraph UI.

## Refreshing the wiki

`.github/workflows/openwiki-update.yml` runs `openwiki code --update` and opens a docs PR. It runs only when started by hand until the `OPENAI_API_KEY` repository secret exists. Locally, run `openwiki code --update` from a checkout with full Git history.

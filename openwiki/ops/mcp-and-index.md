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

`.github/workflows/openwiki-update.yml` runs `openwiki code --update` and opens a docs PR. It needs the `OPENAI_API_KEY` repository secret and the `OPENWIKI_MODEL_ID` repository variable (an OpenAI model id OpenWiki 0.9.0 accepts), and stops before generating anything without them. It runs only when started by hand.

- The generating job has read-only credentials; a second job opens the PR from the generated files, and stages only `openwiki/`, `AGENTS.md` and `CLAUDE.md`, never a workflow file.

Rule for every workflow here: a third-party CLI (`openwiki`, `codegraph` or any other) runs only in a job with `contents: read` and `persist-credentials: false`, so no write credential is in its workspace. Anything that writes to the repository runs in a separate job that never executes that CLI.
- A failed run opens no PR.
- `openwiki/.last-update.json` names the commit the committed pages describe; the next run documents only what changed since.

Locally, run `openwiki code --update` from a checkout with full Git history.

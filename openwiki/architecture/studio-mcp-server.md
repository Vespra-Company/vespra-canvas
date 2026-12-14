---
type: concept
title: Studio MCP server
description: The MCP server the desktop app runs so outside coding agents can work on its canvas and Projects.
tags: [mcp, agents, main]
---

While the app is open, main runs an MCP server on `127.0.0.1` (`apps/studio/src/main/mcp/server.ts`). A packaged build listens on port `47820` (`DEFAULT_MCP_PORT`); a development build or a second instance gets another port.

Outside agents use it to list and open Projects, read and write a Project's files, and add, move, read and capture Frames. It reads no file outside a Project.

## Access

- Clients that sign in to MCP servers use the plain `/mcp` address; the person approves or denies each one, and Settings › Agent apps removes them.
- Clients that can't sign in read the address and token from `mcp.json` in the app's data folder.
- Clients that only start local servers as a command use the generated `mcp-bridge.mjs`, a stdio bridge to the HTTP server.

## Where to change it

| Change | Start at |
|---|---|
| A tool's behavior | `mcp/tools.ts`, `mcp/run-tools.ts`, `mcp/cursor-tools.ts` |
| Sign-in and tokens | `mcp/local-auth.ts`, `mcp/clients.ts` |
| Connecting agent apps | `mcp/agent-apps.ts`, `mcp/agent-app-host.ts` |
| The stdio bridge | `mcp/bridge.mjs`, `mcp/stdio.ts` |

`apps/studio/src/main/mcp/README.md` is the full guide, including the steps for connecting a client by hand.

This server exposes the app to agents. It is separate from the OpenWiki and CodeGraph servers in [MCP and index](../ops/mcp-and-index.md), which expose this repository's knowledge.

---
type: guide
title: Remote MCP
description: One shared OpenWiki and CodeGraph MCP for every Vespra repo — CI artifact, Cloudflare query host, and how a repo opts in.
tags: [mcp, codegraph, openwiki, cloudflare, multi-repo, ops]
---

Local stdio ([MCP and index](mcp-and-index.md)) is the bootstrap. The shared target is one remote Streamable HTTP MCP that serves every Vespra repo's wiki and graph, so any agent client (Cursor, a Coolify agent, another harness) reads the same knowledge without indexing a clone first.

```mermaid
flowchart LR
  subgraph repo [Each repo]
    Wiki["openwiki/ committed"]
    IndexJob["codegraph-index.yml"]
  end
  subgraph store [Storage]
    Artifact["Actions artifact"]
    Bucket["R2: owner/repo/commit/"]
  end
  subgraph host [Cloudflare query host]
    Router["Worker: /mcp/repoId"]
    Box["Container: HTTP bridge + stdio servers"]
  end
  Clients["Agent clients"]
  IndexJob --> Artifact --> Bucket
  Wiki --> Bucket
  Bucket --> Box
  Router --> Box
  Clients --> Router
```

## Pieces

| Piece | What it is | State |
|---|---|---|
| Wiki | `openwiki/` at the repo's commit | Committed in every opted-in repo |
| Graph artifact | `codegraph.tar.gz` plus `manifest.json` (`schema`, `repo`, `commit`, `codegraph`) from `.github/workflows/codegraph-index.yml` | Workflow in this repo, started by hand |

An Actions artifact is readable by anyone who can read the repository's Actions. In a private repo the graph is a dense map of private code, so keep the artifact's retention short and move it to the authenticated R2 store once that exists.
| Store | R2, one prefix per `owner/repo/commit/`, with a `latest.json` per repo | Not built |
| Router | A Worker that maps `/mcp/<repoId>` to that repo's container | Not built |
| Query host | A Cloudflare Container running both stdio servers behind an HTTP bridge, loading the wiki and index for its repo from R2 at start | Not built |
| Access | A Cloudflare Access app on the host; agents send an Access service token. An MCP Portal can sit in front later | Not built |

## Why a container and not a plain Worker

The graph is a SQLite database of a few hundred MB, read by a Node CLI with native parsers. That needs a filesystem and more memory than a Worker isolate has, so the servers run in a Container. The Worker in front only routes and authenticates. Containers sleep when idle, so a repo nobody queries costs only storage.

## Hard parts

- **Both servers speak stdio only.** The host needs a bridge that accepts Streamable HTTP and talks stdio to `codegraph serve --mcp` and `openwiki mcp`. A stdio server serves one client, so the bridge either starts one server process per MCP session or queues requests to a shared one. Per-session processes are simpler and cost memory per agent. The repo already ships the reverse direction, stdio to HTTP, in `apps/studio/src/main/mcp/bridge.mjs`.
- **Freshness.** The remote copy is as new as its last artifact. Run the server with `--no-watch`, and treat source and tests as the truth when the graph disagrees (`AGENTS.md`). Indexing on every merge to `main` is a later trigger on the workflow, once its CI cost is acceptable.
- **One graph.** Agents connect to this remote graph or a local one, never both, so a stale and a fresh index never answer the same question.

## Opting a repo in

1. Commit an `openwiki/` folder, generated with `openwiki code` and kept by the update workflow.
2. Add `.codegraph/` to `.gitignore`.
3. Copy the "Knowledge retrieval" section of this repo's `AGENTS.md`, between the `OPENWIKI` markers.
4. Copy `.github/workflows/codegraph-index.yml`. Keep its `contents: read` and `persist-credentials: false`: a third-party CLI never runs with write credentials in its workspace.
5. Register the repo's id with the router.

Steps 1 to 4 make the repo work locally on day one; step 5 puts it on the shared host. The Coolify, Gitea and GitLab forks follow the same five steps; a repo whose workflows are locked (`gh actions-lock`) regenerates its lock after step 4.

## Out of scope

- Model gateways (Bifrost, Cloudflare AI Gateway): they route model calls and host no knowledge. A gateway can later list this MCP like any other client does.
- Committing `.codegraph/`, scheduled always-on regeneration, and a custom admin UI.

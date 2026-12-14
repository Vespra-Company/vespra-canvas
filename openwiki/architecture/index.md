# Files

- [Agent and workspace](agent-and-workspace.md) - AgentBackend unifies Claude/Codex harnesses; workspace worktrees keep agent edits off the user's connected checkout.
- [Agent-host backends](agent-host-backends.md) - AgentBackend unifies Claude Agent SDK and Codex appserver harnesses; sessions are per Project.
- [IPC bridge](ipc-bridge.md) - channels.ts is the single source of truth for invoke, send, and emit IPC; bridge.ts registers scoped handlers.
- [Architecture overview](overview.md) - Onlook is an Electron desktop app where designers edit their own codebase on a canvas with an AI agent.
- [Packages and apps](packages-and-apps.md) - Monorepo map — apps/studio Electron app and workspace packages under packages/.
- [Renderer and canvas](renderer-and-canvas.md) - React 19 + React Flow canvas, the design panels around it, and the two ways a Frame's guest page is mounted.
- [Studio MCP server](studio-mcp-server.md) - The MCP server the desktop app runs so outside coding agents can work on its canvas and Projects.
- [Tabs and views](tabs-and-views.md) - TabHost composes chrome, tab strip, view pool, and presentation so one BaseWindow hosts many WebContentsViews.

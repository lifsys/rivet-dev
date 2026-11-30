# Guides and examples

The Guides tab at `/guides/` is one namespace shared by every product. A guide is written in the repository whose code it teaches, so its `CodeSnippet` paths resolve against that repo's `examples/`. The website merges groups that share a title. It owns the `/guides/` index itself, and that index URL did not publish markdown on the retrieval date. The 58 guide pages did. They are in [site/guides](../site/guides).

Runnable example directories are indexed in [examples.md](examples.md). This chapter groups the guides and points at the example that implements each one when the tree has one.

## Concepts

| Guide | Snapshot | Related example or chapter |
| --- | --- | --- |
| A simpler architecture | [site/guides/a-radically-simpler-architecture.md](../site/guides/a-radically-simpler-architecture.md) | [Architecture](architecture.md) |
| Authentication | [site/guides/authentication.md](../site/guides/authentication.md) | [jwt-counter](../repos/rivet/examples/jwt-counter), [jwt-better-auth](../repos/rivet/examples/jwt-better-auth) |

## Realtime

| Guide | Snapshot | Example |
| --- | --- | --- |
| Chat room | [site/guides/chat-room.md](../site/guides/chat-room.md) | [chat-room](../repos/rivet/examples/chat-room), plus Effect and Rust |
| Collaborative editor | [site/guides/collaborative-text-editor.md](../site/guides/collaborative-text-editor.md) | [collaborative-document](../repos/rivet/examples/collaborative-document) |
| Collaborative editor, OT | [site/guides/collaborative-text-editor-ot.md](../site/guides/collaborative-text-editor-ot.md) | [collaborative-document-ot](../repos/rivet/examples/collaborative-document-ot) |
| Live cursors | [site/guides/live-cursors.md](../site/guides/live-cursors.md) | [cursors](../repos/rivet/examples/cursors), [cursors-raw-websocket](../repos/rivet/examples/cursors-raw-websocket) |

## Databases

| Guide | Snapshot | Example |
| --- | --- | --- |
| Per-tenant database | [site/guides/per-tenant-database.md](../site/guides/per-tenant-database.md) | [per-tenant-database](../repos/rivet/examples/per-tenant-database) |

Nearby examples that do not have a same-named guide: [sqlite-raw](../repos/rivet/examples/sqlite-raw), [sqlite-drizzle](../repos/rivet/examples/sqlite-drizzle), [state](../repos/rivet/examples/state), [turso](../repos/rivet/examples/turso), [geo-distributed-database](../repos/rivet/examples/geo-distributed-database).

## Workflows

| Guide | Snapshot |
| --- | --- |
| AI workflows | [site/guides/ai-workflows.md](../site/guides/ai-workflows.md) |
| Human in the loop | [site/guides/human-in-the-loop.md](../site/guides/human-in-the-loop.md) |
| Handle webhooks | [site/guides/handle-webhooks.md](../site/guides/handle-webhooks.md) |
| Cron jobs | [site/guides/cron-jobs.md](../site/guides/cron-jobs.md) |
| Webhook delivery | [site/guides/webhook-delivery.md](../site/guides/webhook-delivery.md) |

Snippet sources for these live in [repos/workflows/examples](../repos/workflows/examples). The actor example is [workflow-sdk](../repos/rivet/examples/workflow-sdk). The schedule example is [scheduling](../repos/rivet/examples/scheduling).

## Agents you write or run as Pi

| Guide | Snapshot |
| --- | --- |
| Personal agent | [site/guides/personal-agent.md](../site/guides/personal-agent.md) |
| Durable AI agents | [site/guides/durable-ai-agents.md](../site/guides/durable-ai-agents.md) |
| AI agent | [site/guides/ai-agent.md](../site/guides/ai-agent.md) |
| Multi-agent system | [site/guides/multi-agent-system.md](../site/guides/multi-agent-system.md) |
| Agent swarms | [site/guides/agent-swarms.md](../site/guides/agent-swarms.md) |
| Subagents | [site/guides/subagents.md](../site/guides/subagents.md) |
| Forking subagents | [site/guides/forking-subagents.md](../site/guides/forking-subagents.md) |
| Agent to agent | [site/guides/agent-to-agent.md](../site/guides/agent-to-agent.md) |
| Branch conversations | [site/guides/branch-conversations.md](../site/guides/branch-conversations.md) |
| Side questions | [site/guides/side-questions.md](../site/guides/side-questions.md) |
| Agent workflows | [site/guides/agent-workflows.md](../site/guides/agent-workflows.md) |
| Agent schedules | [site/guides/agent-schedules.md](../site/guides/agent-schedules.md) |
| Design patterns | [site/guides/agent-design-patterns.md](../site/guides/agent-design-patterns.md) |
| Observability | [site/guides/agent-observability.md](../site/guides/agent-observability.md) |

Hand-written agent examples: [ai-agent](../repos/rivet/examples/ai-agent), [ai-agent-effect](../repos/rivet/examples/ai-agent-effect), [ai-agent-rust](../repos/rivet/examples/ai-agent-rust).

Tools, prompts, and access:

| Guide | Snapshot |
| --- | --- |
| Custom tools | [site/guides/agent-custom-tools.md](../site/guides/agent-custom-tools.md) |
| Built-in tools | [site/guides/agent-built-in-tools.md](../site/guides/agent-built-in-tools.md) |
| Pi extensions | [site/guides/pi-extensions.md](../site/guides/pi-extensions.md) |
| System prompt | [site/guides/agent-system-prompt.md](../site/guides/agent-system-prompt.md) |
| Skills | [site/guides/agent-skills.md](../site/guides/agent-skills.md) |
| Human in the loop | [site/guides/agent-human-in-the-loop.md](../site/guides/agent-human-in-the-loop.md) |
| Scoped access | [site/guides/scoped-access.md](../site/guides/scoped-access.md) |
| Agent client SDK | [site/guides/agent-client-sdk.md](../site/guides/agent-client-sdk.md) |
| Agent React SDK | [site/guides/agent-react-sdk.md](../site/guides/agent-react-sdk.md) |
| User subscriptions | [site/guides/user-subscriptions.md](../site/guides/user-subscriptions.md) |
| Sign in with ChatGPT | [site/guides/sign-in-with-chatgpt.md](../site/guides/sign-in-with-chatgpt.md) |

Connectors:

| Guide | Snapshot |
| --- | --- |
| Slack | [site/guides/connect-slack.md](../site/guides/connect-slack.md) |
| Linear | [site/guides/connect-linear.md](../site/guides/connect-linear.md) |
| GitHub | [site/guides/connect-github.md](../site/guides/connect-github.md) |
| Discord | [site/guides/connect-discord.md](../site/guides/connect-discord.md) |

Snippet TypeScript for the Pi guides is under [repos/agents/examples/docs](../repos/agents/examples/docs).

## Coding agents and sandboxes

| Guide | Snapshot | Where the code lives |
| --- | --- | --- |
| Run Claude Code | [site/guides/run-claude-code.md](../site/guides/run-claude-code.md) | Sandbox Agent docs |
| Run Codex | [site/guides/run-codex.md](../site/guides/run-codex.md) | Sandbox Agent docs |
| Run OpenCode | [site/guides/run-opencode.md](../site/guides/run-opencode.md) | Sandbox Agent docs |
| Run Amp | [site/guides/run-amp.md](../site/guides/run-amp.md) | Sandbox Agent docs |
| Agent sandboxes | [site/guides/agent-sandboxes.md](../site/guides/agent-sandboxes.md) | [Sandboxes](sandboxes.md) |
| Sandbox adapter | [site/guides/sandbox-adapter.md](../site/guides/sandbox-adapter.md) | `@rivet-dev/sandbox-adapter` |
| Sandbox code mode | [site/guides/sandbox-code-mode.md](../site/guides/sandbox-code-mode.md) | agentOS code-mode example |

The actor-side coding agent is [sandbox-coding-agent](../repos/rivet/examples/sandbox-coding-agent). agentOS examples are listed in [examples.md](examples.md).

## Games

Each game guide is a pattern on the multiplayer examples [multiplayer-game](../repos/rivet/examples/multiplayer-game) and [multiplayer-game-patterns](../repos/rivet/examples/multiplayer-game-patterns).

| Guide | Snapshot |
| --- | --- |
| Battle royale | [site/guides/battle-royale.md](../site/guides/battle-royale.md) |
| IO game | [site/guides/io-game.md](../site/guides/io-game.md) |
| Arena | [site/guides/arena-game.md](../site/guides/arena-game.md) |
| Turn-based | [site/guides/turn-based-game.md](../site/guides/turn-based-game.md) |
| Open world | [site/guides/open-world-game.md](../site/guides/open-world-game.md) |
| Party | [site/guides/party-game.md](../site/guides/party-game.md) |
| Ranked | [site/guides/ranked-game.md](../site/guides/ranked-game.md) |
| Idle | [site/guides/idle-game.md](../site/guides/idle-game.md) |
| 2D physics | [site/guides/physics-2d-game.md](../site/guides/physics-2d-game.md) |
| 3D physics | [site/guides/physics-3d-game.md](../site/guides/physics-3d-game.md) |

## Examples that are reference material rather than a guide

These are in the rivet repo and are the right starting point when no guide matches.

| Example | Use it for |
| --- | --- |
| [hello-world](../repos/rivet/examples/hello-world) | The smallest counter, also in Effect, Rust, and Swift |
| [kitchen-sink](../repos/rivet/examples/kitchen-sink) | One registry that demonstrates many features |
| [actor-actions](../repos/rivet/examples/actor-actions) | Defining and calling actions |
| [cross-actor-actions](../repos/rivet/examples/cross-actor-actions) | Actor to actor |
| [inspector-tabs](../repos/rivet/examples/inspector-tabs) | Custom inspector tabs |
| [queue-sandbox](../repos/rivet/examples/queue-sandbox) | Queue demonstrations. Read the deprecation page first |
| [stream](../repos/rivet/examples/stream) | A top-K stream |
| [raw-websocket-handler](../repos/rivet/examples/raw-websocket-handler) and [native-websockets](../repos/rivet/examples/native-websockets) | WebSockets below the client helper |
| [react](../repos/rivet/examples/react) | The React client |
| [docs](../repos/rivet/examples) | Snippets embedded by the actor manual. Look for `examples/docs` inside the rivet examples tree |

Dynamic Apps, OpenOrange, and agentOS examples are product-specific. Their indexes are the per-repo sections of [examples.md](examples.md).

## How a guide is added

Put `content/guides/<slug>.mdx` in the product repo that owns the code. Add `/guides/<slug>` to that repo's `sidebar.json`. Slugs are global. A duplicate fails the website build. Do not add an overview page. The website owns `/guides/`. TypeScript goes in `examples/docs/` and is embedded with `CodeSnippet`. The full rules are [repos/agents/docs/CLAUDE.md](../repos/agents/docs/CLAUDE.md), and the same shape is used by the actors bundle in [repos/rivet/docs/actors](../repos/rivet/docs/actors).

# History

Rivet's public history has two eras. The archived repositories are a game-server platform. The current repositories are the actor orchestrator and the libraries on it. This chapter is a reading guide to the changelog extracts and to that split. The extracts are article text, not the original HTML. Each file records its source URL.

## Game-server era

These repositories are archived, or they say they moved, and they are not the actor SDK. They were not vendored. Counts of markdown files are from the 2026-11-29 GitHub inventory in [repository-map.md](repository-map.md).

| Repository | What the inventory says |
| --- | --- |
| `toolchain` | Archived. CLI, library, and FFI for Rivet projects. 437 markdown files. |
| `site` | Archived. 173 markdown files. The old marketing and docs site. |
| `modules-old` | Archived. "Moved to rivet-gg/modules". 217 markdown files. |
| `frontend` | Archived. |
| `sandbox` | Archived. Distinct from Sandbox Agent. |
| `rivet-node`, `rivet-go`, `rivet-java`, `rivet-sdk-js`, `rivet-openapi` | Archived language SDKs and the OpenAPI spec of that era. |
| `opengb` | Not archived in the inventory, and described as moved to `rivet-gg/toolchain`. |

Current authoring rules say `rivet.dev`, not `rivet.gg`. Do not treat `rivet-gg` as part of this library. A blog extract from that era compares Godot multiplayer with Unity: [site-html/blog/godot-multiplayer-compared-to-unity.md](../site-html/blog/godot-multiplayer-compared-to-unity.md). `godot-docker` is still a public MIT repository and is a container helper, not the actor runtime.

The proposal for a stateful serverless API is the public repo `proposal-stateful-serverless-api`, and the essay is [site-html/blog/2025-03-23-what-would-a-w3c-standard-look-like-for-stateful-serverless-.md](../site-html/blog/2025-03-23-what-would-a-w3c-standard-look-like-for-stateful-serverless-.md).

## Actors era, from the changelog extracts

The index page is [site-html/changelog.md](../site-html/changelog.md). Machine-readable entries are [site/changelog.json](../site/changelog.json). The feed is [site/rss/feed.xml](../site/rss/feed.xml). Dates below are the slug dates of the extracts that were saved. Read the extract before citing a detail in a design note.

2024:

- [2024-02-12 usage pricing](../site-html/changelog/2024-02-12-usage-pricing-update.md)
- [2024-12-21 Rivet Actors launch](../site-html/changelog/2024-12-21-rivet-actors-launch.md)

2025, through the v2 launch and Cloud:

- [2025-03-15 CLI installation fixes](../site-html/changelog/2025-03-15-cli-installation-fixes.md)
- [2025-07-01 RivetKit as backend libraries](../site-html/changelog/2025-07-01-introducing-rivetkit-backend-libraries-that-replace-saas.md)
- [2025-09-04 Rivet v2](../site-html/changelog/2025-09-04-rivet-v2-launch.md)
- [2025-09-12 performance and lifecycle](../site-html/changelog/2025-09-12-performance-lifecycle-updates.md)
- Weekly notes on 2025-09-14, 2025-09-21, 2025-09-28, 2025-10-05, 2025-10-19, 2025-10-20, 2025-10-24, 2025-11-02, 2025-11-09, and 2025-12-28, each as `weekly-updates.md` under `site-html/changelog/`
- [2025-10-01 Railway self-host](../site-html/changelog/2025-10-01-railway-selfhost.md)
- [2025-10-09 Rivet Cloud](../site-html/changelog/2025-10-09-rivet-cloud-launch.md)
- [2025-10-17 actors on Vercel](../site-html/changelog/2025-10-17-rivet-actors-vercel.md)
- [2025-11-24 live WebSocket migration and hibernation](../site-html/changelog/2025-11-24-introducing-live-websocket-migration-hibernation.md)
- [2025-12-03 AI-generated backends](../site-html/changelog/2025-12-03-ai-generated-backends.md)
- Inspector notes: [2025-1-12](../site-html/changelog/2025-1-12-rivet-inspector.md) and later [2026-01-13 inspector button](../site-html/changelog/2026-01-13-inspector-button.md)

2026, the library stack:

| Date | Extract | What it adds to the map |
| --- | --- | --- |
| 2026-01-25 | [Swift client](../site-html/changelog/2026-01-25-swift-client-sdk.md) | `rivetkit-swift` |
| 2026-01-28 | [Sandbox Agent SDK](../site-html/changelog/2026-01-28-sandbox-agent-sdk.md) | The daemon in `agents/sandbox-agent` |
| 2026-02-24 | [Workflows](../site-html/changelog/2026-02-24-introducing-rivet-workflows.md) | `@rivet-dev/workflows` |
| 2026-02-25 | [Queues](../site-html/changelog/2026-02-25-queues-for-rivet-actors.md) | Later marked deprecated in the actor manual |
| 2026-02-26 | [SQLite](../site-html/changelog/2026-02-26-sqlite-for-rivet-actors.md) | Per-actor SQLite |
| 2026-04-04 | [agentOS](../site-html/changelog/2026-04-04-introducing-agentos.md) | The VM |
| 2026-05-20 | [Dashboard redesign](../site-html/changelog/2026-05-20-dashboard-redesign.md) | |
| 2026-06-15 | [Rivet 2.3](../site-html/changelog/2026-06-15-introducing-rivet-2-3.md) | The line the v3 migrator requires at 2.3.33 or later |
| 2026-06-16 | [Effect SDK](../site-html/changelog/2026-06-16-introducing-the-effect-sdk.md) | `@rivetkit/effect` |
| 2026-06-17 | [Rust SDK introduction](../site-html/changelog/2026-06-17-introducing-the-rust-sdk.md) and [Compute](../site-html/changelog/2026-06-17-introducing-rivet-compute.md) | |
| 2026-06-19 | [secure-exec 0.3](../site-html/changelog/2026-06-19-secure-exec-v0-3.md) | |
| 2026-06-25 | [agentOS 0.2](../site-html/changelog/2026-06-25-introducing-agentos-v0-2.md) | |
| 2026-07-06 | [Package registry](../site-html/changelog/2026-07-06-introducing-the-agentos-package-registry.md) | `@agentos-software/*` |
| 2026-07-07 | [Package manager note](../site-html/changelog/2026-07-07-worlds-fastest-package-manager.md) | |
| 2026-07-20 | [Cron](../site-html/changelog/2026-07-20-introducing-cron-jobs-for-rivet-actors.md) | |
| 2026-07-22 | [Eve and agentOS](../site-html/changelog/2026-07-22-eve-now-supports-agentos-for-running-agents-without-a-sandbox.md) | |
| 2026-07-23 | [Flue and agentOS](../site-html/changelog/2026-07-23-flue-now-supports-agentos.md) | |
| 2026-07-28 | [JavaScript and Python execution API](../site-html/changelog/2026-07-28-introducing-agentos-execution-api-for-javascript-and-python.md) | |
| 2026-08-31 | [Dynamic Apps](../site-html/changelog/2026-08-31-introducing-dynamic-apps.md) | |
| 2026-09-03 | [Durable streams on actors](../site-html/changelog/2026-09-03-durable-streams-now-supports-rivet-actors.md) | |
| 2026-09-10 | [Rivet MCP](../site-html/changelog/2026-09-10-introducing-rivet-mcp.md) | `https://mcp.rivet.dev/mcp` |
| 2026-09-15 | [BYOC](../site-html/changelog/2026-09-15-introducing-rivet-byoc.md) | |
| 2026-09-23 | [OpenTelemetry](../site-html/changelog/2026-09-23-introducing-opentelemetry-for-rivet-actors-and-workflows.md) | |
| 2026-09-29 | [JWT](../site-html/changelog/2026-09-29-introducing-jwt-authentication-for-rivet-actors.md) | |
| 2026-10-01 | [Pi 1.0](../site-html/changelog/2026-10-01-introducing-pi-1-0-for-rivet.md) | |
| 2026-10-07 | [Pi Durable](../site-html/changelog/2026-10-07-introducing-pi-durable-for-rivet.md) | |
| 2026-10-12 | [agentOS 0.4 and hosted VMs](../site-html/changelog/2026-10-12-introducing-agentos-0-4-and-hosted-vms.md) | |
| 2026-10-26 | [Rivet 3.0 preview](../site-html/changelog/2026-10-26-introducing-rivet-3-0-preview.md) | |
| 2026-11-06 | [Rust SDK generally available](../site-html/changelog/2026-11-06-rust-sdk-for-rivet-actors-is-now-generally-available.md) | |
| 2026-11-11 | [Actor forking](../site-html/changelog/2026-11-11-introducing-actor-forking-for-sqlite.md) | |
| 2026-11-12 | [OpenOrange](../site-html/changelog/2026-11-12-introducing-openorange.md) | |
| 2026-11-24 | [Self-host with Alchemy](../site-html/changelog/2026-11-24-self-host-rivet-on-any-cloud-with-alchemy.md) | The public self-host pages 404. This extract is the announcement that remains. |

Weekly notes in January 2026 are 2026-01-16, 2026-01-23, and 2026-01-30.

The unreleased section of [repos/rivet/CHANGELOG.md](../repos/rivet/CHANGELOG.md) is newer than those posts. It requires explicit `auth.admin_token`, moves raw SQL to `ctx.db`, adds Effect connection scope, and raises the Rust action-set limit to 128. Treat it as the tree's pending notes, not as a published release.

## Essays that explain the design

These are HTML extracts under [site-html/blog](../site-html/blog). The index is [site-html/blog.md](../site-html/blog.md).

| Extract | Why it is in the design record |
| --- | --- |
| [SQLite on the server](../site-html/blog/2025-02-16-sqlite-on-the-server-is-misunderstood.md) | Why each actor has SQLite |
| [Writing docs for AI](../site-html/blog/2025-03-15-writing-docs-for-ai.md) | Why pages publish as markdown and why skills exist |
| [Stateful serverless](../site-html/blog/2025-03-23-what-would-a-w3c-standard-look-like-for-stateful-serverless-.md) | The API shape the actors resemble |
| [Linear agents walkthrough](../site-html/blog/2025-05-28-building-linear-agents-in-node-js-and-rivet-full-walkthrough-and-starter-kit.md) | An agent on actors |
| [Traefik gateway rewrite](../site-html/blog/2025-06-02-faster-route-propagation-by-rewriting-our-traefik-gateway-in-rust.md) | Gateway history |
| [Containers compared](../site-html/blog/2025-06-24-cloudflare-containers-vs-rivet-containers-vs-fly-machines.md) | Sandbox comparison from 2025 |
| [vbare](../site-html/blog/2025-09-24-vbare-simple-schema-evolution-with-maximum-performance.md) | The encoding agentOS packages use |
| [WebSockets on Vercel functions](../site-html/blog/2025-10-20-how-we-built-websocket-servers-for-vercel-functions.md) | |
| [Sandboxless coding agents](../site-html/blog/2026-06-29-sandboxless-coding-agents.md) | Harness outside the VM |
| [Sandboxes, WASM, Lambda, Workers](../site-html/blog/2026-07-26-sandboxes-vs-webassembly-lambda-vs-workers-round-two.md) | |
| [Run the harness outside the sandbox](../site-html/blog/2026-07-27-run-your-harness-outside-the-sandbox.md) | The split this library recommends |
| [SQLite storage engine](../site-html/blog/2026-07-31-how-we-built-the-first-zero-disk-s3-tiered-storage-engine-for-sqlite.md) | The tiered write path |
| [Replacing the broker with S3](../site-html/blog/2026-10-04-replacing-our-message-broker-with-s3.md) | |

## How to read a change across eras

A sentence in an archived `toolchain` document is about the game platform. A sentence in `site/actors` or in `repos/rivet/docs` is about actors. The word "sandbox" in the archived `sandbox` repo is not Sandbox Agent. The word "engine" in crate names is the control plane. When a changelog and the manual disagree, prefer the manual for current behavior and the changelog for when the behavior appeared. The queues pages are the worked example: the February 2026 post introduces them, and [site/actors/docs/deprecated/queues.md](../site/actors/docs/deprecated/queues.md) is the current instruction.

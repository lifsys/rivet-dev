# Landscape

Rivet is the core. The repository [rivet-dev/rivet](https://github.com/rivet-dev/rivet) holds the control plane, the actor runtime, and the client SDKs. The other first-party repositories are libraries, adapters, or tools that sit on that core. The inventory of those repositories, with license and archive state, is [repository-map.md](repository-map.md).

This chapter is the hierarchy. Use it to decide which tree to open before you change behavior.

## The core

| Piece | Where it lives | What it is |
| --- | --- | --- |
| Control plane | `rivet` repo, `engine/` | Schedules actors, routes HTTP and WebSocket traffic, persists actor data. The binary and crate family are still named engine. Docs call this the control plane. |
| Actor SDK | `rivetkit` on npm, `rivetkit` crate, Swift and Python clients | The API application code uses. `actor()`, `setup()`, `registry.start()`. |
| TypeScript workspace | `rivetkit-typescript/packages/` | `rivetkit`, the CLI, devtools, the engine CLI, the SQL loader, and the workflow engine notes. React and Effect clients are published as `@rivetkit/react` and `@rivetkit/effect` and documented under [site/actors/docs/clients](../site/actors/docs/clients.md). |
| Rust client and runtime crates | `rivetkit-rust/packages/` | `rivetkit`, `rivetkit-core`, `rivetkit-client`, protocol crates, actor persistence, and the engine process helper. Names are listed in [Contributing](contributing.md). |
| HTTP and event specs | `rivetkit-openapi`, `rivetkit-asyncapi`, `rivetkit-json-schema` in the same repo | The machine-readable form of the gateway and the WebSocket protocol. See [HTTP API](http-api.md). |
| Docs source | `docs/{actors,api,general,integrations,durable-streams}` | MDX authored in the product repo and published by the website. Local copy: [repos/rivet/docs](../repos/rivet/docs). |
| Examples | `examples/` | 38 example directories. Index: [examples.md](examples.md). |

The package workspace name is `@rivetkit/engine-workspace`. It uses pnpm 10.13.1 and Node.js 20 or newer. Root scripts are `start`, `build`, `test`, `lint`, `fmt`, `docs:gen-api`, and `docs:check-api`.

Local development does not need a separate control plane process. `registry.start()` starts one. The default listen port used across the docs is 6420.

## Libraries built on actors

These are the products a developer chooses among. Each one has its own repository, its own docs bundle, and a published section on rivet.dev.

| Product | Package | Repository in this library | Published docs |
| --- | --- | --- | --- |
| Actors | `rivetkit` | [repos/rivet](../repos/rivet) | [site/actors/docs](../site/actors/docs.md) |
| Workflows | `@rivet-dev/workflows` | [repos/workflows](../repos/workflows) | [site-html/workflows/docs.md](../site-html/workflows/docs.md) |
| Pi Durable | `@rivet-dev/pi` and `@earendil-works/pi-durable` | [repos/agents](../repos/agents) | [site-html/agents/docs.md](../site-html/agents/docs.md) |
| Sandbox adapter | `@rivet-dev/sandbox-adapter` | same `agents` repo, package only | Guides under [site/guides](../site/guides) |
| Sandbox Agent | server, CLI, TypeScript SDK | contributor contract in [repos/agents/sandbox-agent](../repos/agents/sandbox-agent) | [site/sandbox-agent/docs](../site/sandbox-agent/docs.md) and [site/sandbox-agent/openapi.json](../site/sandbox-agent/openapi.json) |
| agentOS | `@rivet-dev/agentos` | [repos/agentos](../repos/agentos) | [site/agentos/docs](../site/agentos/docs.md) |
| secure-exec | `secure-exec` | facade inside the agentOS repo (`secure-exec/`) | [site/secure-exec/docs](../site/secure-exec/docs.md) |
| Dynamic Apps | `@rivet-dev/dynamic-apps` | [repos/dynamic-apps](../repos/dynamic-apps) | [site/dynamic-apps/docs](../site/dynamic-apps/docs.md) |
| OpenOrange | `open-orange` CLI | [repos/open-orange](../repos/open-orange) | repo docs, and [openorange.dev/docs](https://openorange.dev/docs/) |
| Durable streams | protocol server in [repos/rivet-durable-streams](../repos/rivet-durable-streams) | same | [site/ecosystem/durable-streams.md](../site/ecosystem/durable-streams.md) |

Workflows re-export RivetKit. A workflow actor and an ordinary `actor()` can share one registry. RivetKit owns the SQLite schema those workflows store. Pi Durable also peers on `rivetkit`, because the agent actor runs in the user's registry. The sandbox adapter must not depend on RivetKit. `scripts/check-boundaries.mjs` in the agents repo enforces both rules. That split matters: the adapter is usable from code that never starts an actor.

## Execution layers, from lightest to heaviest

These four are easy to conflate. They are different products.

1. **secure-exec.** One function call. `evaluate` or `execute`. A fresh VM per call, disposed when the call returns. No runtime object. It is a thin facade over `@rivet-dev/agentos` and exposes `secure-exec/typescript`. Docs: [site/secure-exec/docs.md](../site/secure-exec/docs.md).
2. **agentOS.** A longer-lived Linux-in-WASM VM in your process. Filesystem, processes, a package projection, and host functions that keep credentials on the host. Library or hosted. Spell it `agentOS`. Docs: [site/agentos/docs.md](../site/agentos/docs.md).
3. **Sandbox adapter.** One API in front of agentOS, E2B, Daytona, Freestyle, and Docker. It does not start Rivet. Use it when the sandbox vendor can change and the caller should not care.
4. **Sandbox Agent.** A daemon that runs inside a full sandbox and drives existing coding-agent CLIs over HTTP and server-sent events. Its own pnpm workspace and Cargo workspace live under `agents/sandbox-agent/`. Commands for it run from that directory. Docs: [site/sandbox-agent/docs.md](../site/sandbox-agent/docs.md).

Dynamic Apps sits across actors and agentOS. It mounts a router in your Node server, builds a generated app, and serves it from an agentOS VM in the same process. Idle apps hold no memory. Serving apps are described as about 22 MB. Docs: [site/dynamic-apps/docs.md](../site/dynamic-apps/docs.md).

OpenOrange is adjacent rather than stacked. It runs an existing Cloudflare Worker and Durable Object program on AWS, GCP, Azure, or your own machines. The CLI is `orange`. `orange dev` replaces `wrangler dev`. Its storage story uses the same S3-backed actor system. Docs in this library: [repos/open-orange/docs](../repos/open-orange/docs).

## Small first-party tools

These are not the actor model. They show up when you deploy, encode, or migrate.

| Repository | Role |
| --- | --- |
| [rivetkit-swift](../repos/rivetkit-swift) | Swift client. Product name `RivetKitClient`. Branch `swift-sdk` at the time of the copy. |
| [rivet-effect-cluster](../repos/rivet-effect-cluster) | Experimental Effect Cluster backend for actors. |
| [rivet-tunnels](../repos/rivet-tunnels) | Experimental HTTP tunnels powered by actors. |
| [durable-object-migrator](../repos/durable-object-migrator) | Move Durable Object SQLite data to Postgres, a filesystem, or Rivet actors. The upstream description spells SQLite as "SLQite". |
| [vbare](../repos/vbare) | Versioned Binary Application Record Encoding. Used by agentOS package manifests. |
| [deploy-action](../repos/deploy-action), [deploy-to-bucket](../repos/deploy-to-bucket), [preview-namespace-action](../repos/preview-namespace-action) | CI helpers for static deploys and preview namespaces. |
| [vite-plugin-srvx](../repos/vite-plugin-srvx) | Vite plugin used by some examples. |
| [docs-theme](../repos/docs-theme) | Shared Starlight theme, MIT, consumed by git URL. |
| [mintlify-docs](../repos/mintlify-docs) | Older docs site. MIT. Has its own `CONTRIBUTING.md` and `development.mdx`. |
| [skills](../repos/skills) | Generated skill pack. `npx skills add rivet-dev/skills`. |
| Templates | `template-railway`, `template-vercel`, `template-freestyle`, `template-aws-ecs`, `template-railway-multiregion`. Not copied. They are starter apps, not the runtime. |

Benchmarks and one-off comparisons (`bench-rivet-actors-vs-durable-objects`, `code-mode-language-benchmark`, `latency-numbers-every-programmer-should-know`, `celld-vs-openorange-bench`) are public and are cited by the benchmarking page. They are not vendored here.

## What is not a Rivet product

The rivet-dev organization also contains forks of unrelated upstreams. They are omitted from this library so they are not mistaken for the actor platform. If a repository's description is "fork of" another project, treat it as that other project.

Archived repositories are the earlier game-server platform: `toolchain`, `rivet-node`, `rivet-go`, `rivet-java`, `rivet-sdk-js`, `rivet-openapi`, `site`, `frontend`, `sandbox`, `modules-old`. `modules-old` says it moved to `rivet-gg/modules`. `opengb` says it moved to `rivet-gg/toolchain`. Current authoring rules say to use `rivet.dev` and not `rivet.gg`. Do not vendor `rivet-gg` into this library. The historical split is written up in [history.md](history.md).

## How a feature crosses repositories

A typical agent feature touches more than one tree.

- The durable loop, memory, and WebSocket live in an actor in the user's registry (`rivet`).
- If the loop is a multi-step job with sleep and compensation, the definition uses `@rivet-dev/workflows`.
- If the loop is a coding agent with a standard harness, it uses `@rivet-dev/pi` from `agents`.
- If the agent must run code, the tool calls agentOS or `secure-exec` from `agentos`. Credentials stay in host functions.
- If the code needs a browser, a native compiler, or a long-lived dev server, the tool calls a full sandbox through `@rivet-dev/sandbox-adapter` or through Sandbox Agent.
- If the agent generates a whole backend for a user, that backend is a Dynamic App, which is itself actors plus an agentOS VM.
- Docs for the feature are written in the repo whose examples the snippets import. Guides from every product share one slug namespace and are merged onto `/guides/` at publish time.

The publish step is the one piece that is not in a public product repo. Each product's `AGENTS.md` points at `SYNCING_PRODUCT_DOCS.md` in `rivet-dev/website`. That repository was not readable on 2026-11-29. See [Contributing](contributing.md).

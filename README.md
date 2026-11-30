# rivet-dev

A monorepo for building advanced Rivet systems. Actors, workflows, agents, agentOS virtual machines, sandboxes, durable streams, and FoundationDB live here as one development kit. Use it as the template when a new AI operating system needs those pieces to interoperate, and when that system must run on a cloud you operate.

This is a Lifsys working tree. The imported directories in `components/` came from the separate `lifsys/*` repositories listed below. Their upstream product is [rivet.dev](https://rivet.dev) and [github.com/rivet-dev](https://github.com/rivet-dev).

## Start here

| If you are | Open |
| --- | --- |
| A coding agent about to change this repo | [AGENTS.md](AGENTS.md) |
| Developing actor features or using Jev primitives inside actors | [Actors: features and development](docs/architecture/actors.md) and [Jev actor feature SDK](apps/actor-features/README.md) |
| Choosing which product owns a feature | [docs/knowledge/library/when-to-use.md](docs/knowledge/library/when-to-use.md) |
| Looking at the runtime and the drawings | [docs/architecture/system.md](docs/architecture/system.md) and [docs/architecture/drawings.md](docs/architecture/drawings.md) |
| Wiring two systems together | [docs/integration/interoperability.md](docs/integration/interoperability.md) |
| Adding FoundationDB | [docs/integration/foundationdb.md](docs/integration/foundationdb.md) |
| Buckets and traces | [docs/integration/object-storage.md](docs/integration/object-storage.md) and [docs/integration/observability.md](docs/integration/observability.md) |
| Building a self-hosted cloud | [docs/integration/self-hosted-cloud.md](docs/integration/self-hosted-cloud.md) |
| Starting a new actor system or agent | [docs/templates/new-actor-system.md](docs/templates/new-actor-system.md) and [docs/templates/new-agent.md](docs/templates/new-agent.md) |
| Reading a small composition | [examples/composed-agent/README.md](examples/composed-agent/README.md) |

The long-form handbook, with the page catalog and the contribution map for upstream Rivet, is [docs/knowledge/README.md](docs/knowledge/README.md). Read [docs/knowledge/WHERE.md](docs/knowledge/WHERE.md) first. It explains which links point at `components/` and which snapshots stayed in the Nexsys vault.

## Layout

```text
components/     one former repository per directory, with its own build
docs/           architecture, integration specifications, stacks, templates
docs/knowledge/ handbook for the Rivet platform as published
examples/       compositions that cross component boundaries
```

Application code for a new system does not go inside `components/rivet`. That directory is the orchestrator. A new system is a package that depends on `rivetkit` and, only when needed, on `@rivet-dev/workflows`, `@rivet-dev/pi`, `@rivet-dev/agentos`, or `secure-exec`. Change a component only when you are changing that component.

## Components

| Directory | Former repository | Role |
| --- | --- | --- |
| [components/rivet](components/rivet) | lifsys/rivet | Control plane, actor runtime, clients, examples |
| [components/agentos](components/agentos) | lifsys/agentos | agentOS VMs and the secure-exec facade |
| [components/agents](components/agents) | lifsys/agents | Pi Durable, sandbox adapter, Sandbox Agent |
| [components/workflows](components/workflows) | lifsys/workflows | Replayable multi-step workflows on actors |
| [components/dynamic-apps](components/dynamic-apps) | lifsys/dynamic-apps | Generated apps served in-process |
| [components/rivet-durable-streams](components/rivet-durable-streams) | lifsys/rivet-durable-streams | Durable Streams protocol on actors |
| [components/skills](components/skills) | lifsys/skills | Generated skills. Edit the owning docs, not these files |
| [components/foundationdb](components/foundationdb) | lifsys/foundationdb | External transactional database |
| [components/open-orange](components/open-orange) | rivet-dev/open-orange | Existing Cloudflare Workers on your own machines |
| [components/rivetkit-swift](components/rivetkit-swift) | rivet-dev/rivetkit-swift | Swift client `RivetKitClient` |
| [components/deploy-action](components/deploy-action) | rivet-dev/deploy-action | GitHub Action for Rivet v3 cluster deploys |
| [components/preview-namespace-action](components/preview-namespace-action) | rivet-dev/preview-namespace-action | Vercel preview namespaces |
| [components/deploy-to-bucket](components/deploy-to-bucket) | rivet-dev/deploy-to-bucket | Static sites on a dedicated R2 bucket |

Each directory has `UPSTREAM.md` with the origin URL and the commit that was imported. Commit SHAs are recorded there after the import.

## How the pieces work together

An actor is the durable process. One key, one SQLite database, live connections, sleep when idle. A workflow is an actor whose steps replay. An agent is an actor whose actions call a model. The model loop stays in the actor. A virtual machine starts only for a tool that must run code.

| Need | Use | Do not use |
| --- | --- | --- |
| Memory, transcript, WebSocket, schedule | Actor in `rivetkit` | A sandbox that stays up while the model thinks |
| Multi-step work that must not restart | `@rivet-dev/workflows` | A chain of unprotected HTTP calls |
| A ready-made coding harness | `@rivet-dev/pi` | A from-scratch loop, unless you want to own it |
| One snippet of untrusted JavaScript | `secure-exec` | A long-lived VM |
| Files, processes, host functions | agentOS | A full Linux sandbox |
| Claude Code, Codex, or a real kernel | Sandbox Agent or the sandbox adapter | agentOS |
| An app generated per user | Dynamic Apps | A hand-built VM per user |
| One transactional keyspace across many actors | FoundationDB, from the host | Actor SQLite, which is private to one key |
| Ordered log as the interface | Durable streams | The actor gateway on port 6420 |

Drawings of those paths are in [docs/architecture/drawings.md](docs/architecture/drawings.md).

## Stacks

Local development uses the control plane embedded in `registry.start()`. No cloud token is required. Production is Rivet Cloud, Bring Your Own Cloud, or a self-hosted control plane plus your own worker pool. The self-host compose file referenced by the upstream justfile is not in the rivet tree. The build-out order that is supported by the published material is [docs/integration/self-hosted-cloud.md](docs/integration/self-hosted-cloud.md).

| Stack | Document |
| --- | --- |
| One machine | [docs/stacks/local.md](docs/stacks/local.md) |
| Cloud, BYOC, workers | [docs/stacks/production.md](docs/stacks/production.md) |

## Included additions

These sit next to the original eight components.

| Addition | Where | Why |
| --- | --- | --- |
| OpenOrange | [components/open-orange](components/open-orange) | Run an existing Cloudflare Worker on your own cloud. New programs should still be actors. |
| Swift client | [components/rivetkit-swift](components/rivetkit-swift) | Apple clients. The server stays in `components/rivet`. |
| Deploy helpers | [components/deploy-action](components/deploy-action), [components/preview-namespace-action](components/preview-namespace-action), [components/deploy-to-bucket](components/deploy-to-bucket) | Cluster deploys, preview namespaces, and static sites. They are not the runtime. |
| OpenTelemetry collector | [examples/otel-collector](examples/otel-collector) and [docs/integration/observability.md](docs/integration/observability.md) | Run a collector beside the worker pool. |
| A bucket per environment | [docs/integration/object-storage.md](docs/integration/object-storage.md) | Dev, preview, and prod each get their own `object_storage.primary` bucket. |

## License

Imported Rivet product trees are Apache-2.0 unless a component `LICENSE` says otherwise. FoundationDB is Apache-2.0. See [NOTICE.md](NOTICE.md). Do not copy snippets out of a component without keeping its license notice.

## What this repo is not

It is not a running cloud. Importing FoundationDB does not connect it to the Rivet control plane. Importing agentOS does not start a VM. The documents and the composed example show the seams. Each component still builds with its own toolchain.

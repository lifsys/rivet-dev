# AGENTS

Operating instructions for a coding agent working in this monorepo. The job is to design and implement Rivet actors, workflows, agents, and the virtual machines they call, and to keep those systems integrable with each other and with external databases.

Read this file before editing. Then read the document the task names. Do not load every component into context.

## Scope

You may:

- Add an application package at the repository root under `apps/` or extend `examples/` when the task is a new system.
- Change a component under `components/<name>/` only when the task is a change to that component.
- Add or revise architecture and integration documents under `docs/`.
- Wire a host process to FoundationDB, object storage, OpenTelemetry, or an identity provider at the boundary described in `docs/integration/`.

You may not:

- Nest another git repository under this one.
- Hand-edit `components/skills`. Those files are generated. Change the product doc that generates them.
- Put the control-plane admin token, a cloud secret, or a FoundationDB cluster file in a browser, a guest VM, or a committed file.
- Invent a self-host compose file, a pegboard internal API, or a Rivet config key for FoundationDB. The gaps are written down in `docs/integration/self-hosted-cloud.md`.
- Fork `components/rivet` to build a product feature that belongs in an application package.

## Read order

1. [README.md](README.md) for the map.
2. [docs/knowledge/library/when-to-use.md](docs/knowledge/library/when-to-use.md) before choosing a product.
3. The integration page for the boundary you are crossing.
4. The component `AGENTS.md` or `CLAUDE.md` if you are editing that component. The agentOS contract and the agents-repo contract are strict. Follow them inside that directory.
5. [docs/knowledge/library/contributing.md](docs/knowledge/library/contributing.md) before changing upstream-style docs or engine behavior.

## Component ownership

| Path | Owns | Build there, not at the root |
| --- | --- | --- |
| `components/rivet` | Control plane, `rivetkit`, clients, actor examples | pnpm 10.13.1, Node 20 or newer. `pnpm test`, `pnpm docs:check-api` |
| `components/agentos` | VM kernel, VFS, `@rivet-dev/agentos`, `secure-exec` | `just` recipes and the agentOS `AGENTS.md` |
| `components/agents` | `@rivet-dev/pi`, `@rivet-dev/sandbox-adapter`, `sandbox-agent/` | Root scripts for packages. Sandbox Agent commands run inside `sandbox-agent/` |
| `components/workflows` | `@rivet-dev/workflows` | Package scripts. Schema changes belong in RivetKit |
| `components/dynamic-apps` | Generated-app router | Its own package scripts |
| `components/rivet-durable-streams` | Stream protocol server on port 8787 | `just test` from that directory |
| `components/foundationdb` | The database | Its own C++ build. Not required to boot actors |
| `components/skills` | Generated skills | Do not build by hand |
| `components/open-orange` | Existing Cloudflare Workers. CLI `orange` | pnpm 10.34.9, Node 22. `pnpm test` in that directory |
| `components/rivetkit-swift` | Swift package `RivetKitClient` | `swift test` in that directory. The orchestrator copy is `components/rivet/rivetkit-swift` and is a different commit |
| `components/deploy-action` | Rivet v3 cluster deploy action | Composite action. Read its README before changing a workflow |
| `components/preview-namespace-action` | Vercel preview namespaces | Composite action. It does not create object-storage buckets |
| `components/deploy-to-bucket` | Static site publish to R2 | Composite action. `dist/` is the published script. That bucket is not `object_storage.primary` |

There is no root install that compiles all of the above. A root `justfile` only points at the documents and the per-component entry points.

## Integration rules

Keep one owner per fact.

- Transcript, presence, and per-entity rows belong in that actor's SQLite (`rivetkit/db`).
- A multi-key transaction across actors belongs in FoundationDB, called from the host process. The guest reaches it through a host function. See [docs/integration/foundationdb.md](docs/integration/foundationdb.md).
- Object storage is the control plane's durable tier. Application buckets are separate.
- Credentials stay on the host. agentOS host functions call back into the host. A full sandbox does not receive your admin token.
- Browsers use a scoped token on the gateway. They do not call `/actors` with the admin token.
- Workflows and ordinary actors share one registry. RivetKit owns the workflow SQLite schema.
- `@rivet-dev/sandbox-adapter` must not depend on `rivetkit`. Pi Durable must peer on `rivetkit`.
- Upgrade a self-hosted control plane before you upgrade RivetKit.
- Store actor keys. Keyed actor IDs change across a Rivet 2 to Rivet 3 migration.

## Terminology

Use the word the layer you are editing already uses, and do not rename crates to match prose.

- Control plane: the service that places actors, routes, and persists. Public pages also say engine. Crate names include `rivet-engine`.
- Worker: a process running user code with the SDK. Public platform pages say node. `RIVET_NODE_VERSION` is the env var either way.
- agentOS: that spelling. Call its guest a VM. Call a real Linux environment a sandbox.
- Rivet Actor: a proper noun when you mean the product. The word actor is fine for the generic concept.

## New system procedure

Follow [docs/templates/new-actor-system.md](docs/templates/new-actor-system.md) or [docs/templates/new-agent.md](docs/templates/new-agent.md). The smallest cross-component sketch is [examples/composed-agent](examples/composed-agent).

When you add a document, link it from `README.md` if a newcomer needs it. Prefer a short specification over a copy of an upstream manual. The upstream manuals are already under `docs/knowledge/` and inside each component's `docs/`.

## Safety

- Do not commit `.env`, cluster files, tokens, or `target/` directories.
- Do not vendor a second copy of a component.
- Preserve `LICENSE` and `UPSTREAM.md` in every component.
- A change to user-facing behavior in a component updates that component's docs in the same change.
- If a component `AGENTS.md` conflicts with this file on an in-component rule, the component file wins inside that directory. This file wins on cross-component boundaries.

## Completion

A task is done when the chosen documents match the code, the boundary in `docs/integration/` is still true, and you have said what you did not run. Building FoundationDB, the Rust engine, and agentOS in one step is not the default check. Run the test command of the component you touched.

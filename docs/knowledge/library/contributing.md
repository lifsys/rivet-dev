# Contributing and adapting the code

There is no root `CONTRIBUTING.md` in `rivet-dev/rivet`. The contributor contracts that do exist are the `AGENTS.md` and `docs/CLAUDE.md` files in each product repo, the `justfile`, and the package scripts. This chapter collects those contracts and the map of the tree, so a change lands in the repository that owns the behavior.

Read the owning contract before editing. The copies in this library are the text as of 2026-11-29.

| Contract | Local file |
| --- | --- |
| Agents repo layout, releases, package boundaries | [repos/agents/AGENTS.md](../repos/agents/AGENTS.md) |
| How agent docs are written and published | [repos/agents/docs/CLAUDE.md](../repos/agents/docs/CLAUDE.md) |
| Sandbox Agent naming, docs, and release channels | [repos/agents/sandbox-agent/CLAUDE.md](../repos/agents/sandbox-agent/CLAUDE.md) |
| agentOS boundaries, security, schema, publish | [repos/agentos/AGENTS.md](../repos/agentos/AGENTS.md) |
| Workflows publish pointer | [repos/workflows/AGENTS.md](../repos/workflows/AGENTS.md) |
| Durable streams run and test | [repos/rivet-durable-streams/CONTRIBUTING.md](../repos/rivet-durable-streams/CONTRIBUTING.md) |
| Legacy Mintlify site | [repos/mintlify-docs/CONTRIBUTING.md](../repos/mintlify-docs/CONTRIBUTING.md) |
| Skills are generated | [repos/skills/README.md](../repos/skills/README.md) |

## Where a change goes

| You want to change | Repository | Notes |
| --- | --- | --- |
| Actor runtime, control plane, placement, storage, TypeScript or Rust SDK | `rivet-dev/rivet` | Engine source was not vendored here. Clone the repo. |
| A page under `/actors/docs`, `/docs`, or an actor guide | `rivet` `docs/` | MDX in this library under [repos/rivet/docs](../repos/rivet/docs). |
| Workflow package behavior | `rivet-dev/workflows` | Host capabilities and the SQLite schema stay in RivetKit. |
| Pi Durable or the sandbox adapter | `rivet-dev/agents` `packages/` | Boundary script must keep passing. |
| Sandbox Agent server, CLI, or its OpenAPI | `rivet-dev/agents` `sandbox-agent/` | Run its commands from that directory. |
| agentOS kernel, VFS, packages, clients | `rivet-dev/agentos` | Three SQLite owners. Protocol has no compatibility promise. |
| secure-exec | `agentos` `secure-exec/` | Thin facade only. |
| Dynamic Apps | `rivet-dev/dynamic-apps` | |
| OpenOrange | `rivet-dev/open-orange` | Docs also publish to openorange.dev. |
| A generated skill | The product docs it was generated from | Do not hand-edit [repos/skills](../repos/skills) as the source. |
| Site chrome, the guides index, deploy guides, marketing | `rivet-dev/website` | Not public on the retrieval date. |

## Docs pipeline

Product docs are authored in the product repo and rendered by the website.

1. Add or edit MDX under that repo's `docs/content/`.
2. Frontmatter needs `title` and `description`.
3. Add the page to `sidebar.json`. Putting a file in `content/` does not add it to the nav.
4. Put TypeScript in `examples/docs/` and embed it with `CodeSnippet`. The path is relative to the product repo root. Inline fences are for shell, YAML, Docker, and terminal output.
5. Mark a region with `// docs:start name` and `// docs:end name` when the page should show part of a file.
6. Type-check. In the agents repo that is `pnpm check-types` after `pnpm build`. Snippets are excluded from Biome, so the layout you write is the layout that publishes.
7. On merge to `main`, `.github/workflows/docs-sync.yml` copies docs and examples into the website's `vendor/<product>/`. The agents contract says to follow `SYNCING_PRODUCT_DOCS.md` in a checkout of `rivet-dev/website`. The GitHub API returned 404 for that repository on 2026-11-29. A local preview, when you have a website checkout, is to clone it next to the product repo and run `pnpm dev`. The website detects the sibling checkout.

Rules that the agents contract states and that match the other bundles:

- Guides share one slug namespace. A duplicate slug fails the website build.
- Do not add a second page under Pi's `content/docs/`. That directory is exactly `index.mdx`.
- Deploy and self-hosting guides are website-owned. Do not copy them into a product bundle.
- Do not import website components by relative path.
- The service that routes, schedules, and persists is the control plane. The agents contract forbids "engine", "server", and "orchestrator" in those docs.
- A process running user code is a worker in that contract. It forbids "envoy", "runner", "node", "compute", and "data plane" in those docs. The public platform pages still say node. If you edit `docs/general`, you are in the vocabulary those pages already use. If you edit agents docs, follow the worker wording. Do not rename crates to match the prose.
- Spell `agentOS`. Capitalize Rivet Actor as a proper noun. Use `rivet.dev`.
- Write complete sentences. The agents contract forbids em dashes.
- Do not document a rename for its own sake. Write the current behavior.

The Rivet repo checks generated HTTP docs with `pnpm docs:gen-api` and `pnpm docs:check-api`.

Sandbox Agent docs are a different bundle. Regenerate them with `node scripts/generate-api-docs.mjs` when `docs/openapi.json` changes. HTTP and CLI pages must match `router.rs` and `cli.rs`. User-facing pages do not mention ACP except on the ACP pages.

## Rivet repository workflow

Workspace package name `@rivetkit/engine-workspace`. pnpm 10.13.1. Node.js 20 or newer. Scripts from `package.json` on `main`:

| Script | Command |
| --- | --- |
| `start` | `pnpm exec turbo watch build` |
| `build` | `pnpm exec turbo build build:embed --concurrency=1` |
| `test` | `pnpm exec turbo test` |
| `test:watch` | `pnpm exec turbo watch test` |
| `check-types` | `pnpm exec turbo check-types` |
| `lint` | `pnpm biome check .` |
| `fmt` | `pnpm biome format --write .` |
| `docs:gen-api` | `node ./scripts/docs/gen-api-reference.mjs` |
| `docs:check-api` | the same script with `--check` |

`justfile` recipes at [repos/rivet/justfile](../repos/rivet/justfile):

| Recipe | What it does |
| --- | --- |
| `release` | `pnpm --filter=publish release` |
| `preview-publish REF` | `gh workflow run .github/workflows/publish.yaml --ref REF` |
| `docker-build` | `docker build -f docker/engine/Dockerfile --target engine-full -t rivetdev/engine:local .` |
| `docker-run` / `docker-stop` | Compose file under `self-host/control-plane/`. That path is absent from commit `a9bcdb1`. |
| `object-store-regenerate` | `python3 vendor/object_store/regenerate.py` |
| `slatedb-regenerate` / `slatedb-check` | Regenerate or check the pinned SlateDB source. |
| `schemas-check-released` | Fail if a BARE schema version that an OSS release shipped has changed. |
| `schemas-pin-released` | Re-pin released schema versions. Needs the OSS tags fetched locally. |

Schema files for codegen are BARE. The one-line README is `engine/sdks/schemas/README.md` in the upstream tree. Released schemas are treated as frozen by `schemas-check-released`.

Actor tests in application code use Vitest and `setupTest` from `rivetkit/test`. See [site/actors/docs/testing.md](../site/actors/docs/testing.md).

## Engine crate map

These names are the `Cargo.toml` paths in the public tree on the retrieval date. They are a map for navigation. They are not a description of unpublished behavior. READMEs that were copied, and are safe to treat as design notes, are epoxy, depot-volume, telemetry, and api-peer, under [repos/rivet/engine/packages](../repos/rivet/engine/packages).

Consensus and storage:

- `epoxy` per-key Fast Paxos for actor key reservation
- `depot-client`, `depot-fs-core`, `depot-log`, `depot-types`, `depot-volume`, `depot-worker`
- `sqlite-embedded`, `sqlite-embedded-filesystem`, `sqlite-prefetch`, `rivet-sqlite-types`
- `object-store-util`
- `durable-reconciler`

Placement and gateway. Source not copied. Read the crate before changing it:

- `pegboard`, `pegboard-gateway`, `pegboard-envoy`, `pegboard-v2-migrator`

Control plane process and API:

- `engine`, `runtime`, `service-manager`, `cli`, `config`, `config-schema-gen`, `cluster-config`, `topology`
- `api-public`, `api-public-shim`, `api-builder`, `api-peer`, `api-types`
- `auth-jwt`, `auth-policy`, `guard`, `guard-core`, `outbound-guard`
- `singleton-coordinator`

State machines:

- `state-machine`, `state-machine-durable`, `state-machine-ephemeral`, `state-machine-util`

Telemetry and support:

- `telemetry`, `metrics`, `metrics-server`, `tracing-utils`, `universalpubsub`
- `error`, `error-macros`, `keys`, `keys-macros`, `util`, `util-id`, `util-serde`, `env`, `build-meta`, `alloc-count`, `engine-context`

Rust SDKs inside `engine/sdks/rust`: `data`, `depot-protocol`, `envoy-client`, `envoy-protocol`, `epoxy-protocol`, `migrate-from-v2-protocol`.

Application SDK crates:

- `rivetkit-rust/packages/rivetkit`
- `rivetkit-core`, `client`, `client-protocol`, `actor-persist`, `engine-process`, `inspector-protocol`, `shared-types`
- `rivetkit-typescript/packages/rivetkit-napi` and `rivetkit-wasm` (Cargo)
- `rivetkit-python/client` (Cargo)

TypeScript package directories whose READMEs were copied: `cli`, `devtools`, `engine-cli`, `rivetkit`, `sql-loader`, and `workflow-engine` (which has `architecture.md`). React and Effect are published packages documented on the site. Their package directories were not part of the documentation sparse copy.

Vendored trees regenerated by the just recipes: `vendor/object_store` and `vendor/slatedb`. Do not edit generated output by hand. Change the regenerate script or the patch series, then regenerate.

## How to change actor behavior safely

- A new user-facing capability needs a doc page or a guide in the same change, with a type-checked snippet.
- Durable state changes go through `onMigrate` or Drizzle, and they must tolerate old and new processes during a rolling deploy. See [site/docs/versions.md](../site/docs/versions.md).
- Do not reorder workflow steps that in-flight runs have recorded. Version-gate them. The workflows package preserves history encoding.
- Key reservation stays in Epoxy's per-key model. Do not add cross-key ordering there. The README says workloads that need it should look at EPaxos as a reference, not as the current protocol.
- Volume writes keep the `WriteToken` identity. A sequence number alone does not identify a write. The depot-volume README is the constraint.
- BARE schemas that have shipped stay frozen unless `schemas-pin-released` is the intentional follow-up of a release.
- Upgrade the control plane before the SDK when you change the protocol.

## agentOS changes

The long contract is [repos/agentos/AGENTS.md](../repos/agentos/AGENTS.md). The constraints that most often get violated:

- Committed versions stay at `0.0.1`. Release rewrites happen in `scripts/publish` and are not committed.
- New kernel dependencies are optional unless the executor-free kernel requires them. Check with `node scripts/check-embedded-vm-dependencies.mjs`.
- Guest-visible failures should match Linux errno when the guest is supposed to see a syscall failure.
- Fix a Linux deviation in the sysroot or the runtime, not with a WASM-specific branch in a packaged tool.
- "WASI does not have this syscall" is not a reason to stop. The sysroot is owned by agentOS.
- JavaScript networking moves to one process-wide Tokio runtime. Do not add a VM-owned runtime. Guest V8 execution is not a Tokio task.
- Native process transport uses three lanes: fd 0 for requests, stdout for events, inherited fd 3 for responses, heartbeats, and shutdown. Do not multiplex a response behind ordinary frames.
- Browser entrypoints stay disabled.
- CI for a normal PR should stay under 10 minutes and must stay under 15. Do not upload `target/` or `node_modules`.
- Commit titles are conventional commits without a coding-agent attribution line.

`just release-fast --patch` still rebuilds every artifact and publishes unoptimized binaries. Patch bumps only, until the contract changes.

## Agents repo changes

- One version line for Pi, the sandbox adapter, Sandbox Agent crates, binaries, Docker images, and npm packages. Tag `v<version>`. `just release` from the repository root.
- `pnpm check-boundaries` before you merge a dependency change.
- Sandbox Agent Dockerfiles use `sandbox-agent/` as the build context.
- GitHub workflows live at the repository root because GitHub only reads them there. Sandbox Agent jobs set `working-directory: sandbox-agent`.
- Formatting is split. Root files use the root `biome.json`. Sandbox Agent files use `sandbox-agent/biome.json`.

## Durable streams

[repos/rivet-durable-streams/CONTRIBUTING.md](../repos/rivet-durable-streams/CONTRIBUTING.md):

```sh
RIVETKIT_ENGINE_AUTO_DOWNLOAD=1 cargo run -- --host 0.0.0.0
just test
just test-conformance
```

`test-conformance` builds the pinned engine from source, starts it with the server, and runs the upstream Durable Streams conformance suite. To use an existing engine, set `RIVET_ENDPOINT`, `RIVET_NAMESPACE`, and `RIVET_TOKEN`.

## Skills

Edit the product doc, merge it, and let the generator replace the skill directory. Website-owned skills are refreshed by `rivet-dev/website` `.github/workflows/skills.yml`. The Sandbox Agent skill is refreshed by `rivet-dev/agents` `.github/workflows/skill-generator.yml`. Other publishers' directories are preserved.

## Legacy docs

[mintlify-docs](../repos/mintlify-docs) is the older docs site (MIT). It has `CONTRIBUTING.md` and `development.mdx`. Current product docs are the MDX bundles in each product repo, published to rivet.dev. Use Mintlify only when the change is specifically to that legacy site.

## What this library cannot do for you

It cannot apply a patch to the engine, because the engine source is upstream. It cannot run the website sync, because that repository was not readable. It cannot show the self-host compose file, because that path is not in the tree that was copied. Clone `rivet-dev/rivet` at or after `a9bcdb1`, read the crate you are changing, and keep the doc snippet in the same change.

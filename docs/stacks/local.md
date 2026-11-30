# Local stack

One machine can run actors without a Rivet Cloud account and without a cloud token. `registry.start()` from `rivetkit` embeds the control plane. Do not set `RIVET_ENDPOINT`, `RIVET_NAMESPACE`, or `RIVET_TOKEN` for that path. Production endpoints are [production.md](production.md).

Directories are monorepo checkouts under `components/`. The name matches the upstream repository. There is no single command that builds FoundationDB and Rivet together. FoundationDB, if you use it, is [foundationdb.md](../integration/foundationdb.md) and keeps its own build.

## Runtime

The `components/rivet` workspace is `@rivetkit/engine-workspace`. It needs Node.js 20 or newer and pnpm 10.13.1. Root scripts call Turbo. Bun can run an application quickstart. The workspace itself is pnpm.

`secure-exec` is stricter than that floor. Its quickstart requires Node.js 22 or newer on Linux with glibc, or on macOS. Use 22 or newer when you work in `components/agentos/secure-exec`. The Rivet workspace requirement stays Node.js 20.

Install actor skills for a coding agent with `npx skills add rivet-dev/skills`. `components/skills` is generated output. Do not treat an edit there as the source. The source is the product doc that generates the skill.

The actor CLI is `npx @rivetkit/cli`, from the Rivet TypeScript packages.

## Processes and ports

| Port | Process | Directory | Role |
| --- | --- | --- | --- |
| 6420 | `registry.start()` | `components/rivet` package `rivetkit` | Embedded control plane and actor gateway |
| 8642 | `npx @rivet-dev/services dev` | `components/rivet-durable-streams` README | Product streams URL `http://127.0.0.1:8642/durable-streams/v1/stream/{name}` |
| 8787 | `cargo run` from the streams CONTRIBUTING file | `components/rivet-durable-streams` | Contributor server `http://127.0.0.1:8787/v1/stream/{name}` |

If the TypeScript SDK is already running RivetKit 2.3.12 or later, the streams README says a second server is unnecessary. Ports 8642 and 8787 are not the actor gateway. Do not send `/gateway/{actor}/...` to them. Do not send a stream path to 6420.

Tests do not need a cloud token. Actor tests use Vitest and `setupTest` from `rivetkit/test`. The published testing page is the contract for that helper. `setupTest` starts its own embedded control plane. You do not point it at `api.rivet.dev`.

A browser on the same machine uses the local client. It does not need `RIVET_PUBLIC_ENDPOINT`. If you mint a token while developing against a real control plane, keep it scoped. Never put an admin token in the browser bundle.

## Command family

Run each command from the directory that owns the code. `pnpm test` in one tree does not build the others.

| Directory | Owns | Commands |
| --- | --- | --- |
| `components/rivet` | `rivetkit`, `@rivetkit/react`, `@rivetkit/effect`, control plane sources under `engine/`, Rust client under `rivetkit-rust/`, Python client under `rivetkit-python/client` | `pnpm test`, `pnpm build`, `pnpm lint`, `pnpm check-types`, `pnpm fmt`. API docs: `pnpm docs:gen-api` and `pnpm docs:check-api`. |
| `components/rivet` Rust crates | `rivetkit` crate and engine crates | `cargo test` in the crate you changed. This does not build FoundationDB. |
| `components/agents` | `@rivet-dev/pi`, `@rivet-dev/sandbox-adapter` | `pnpm build`, then `pnpm check-types`. Also `pnpm test`, `pnpm lint`, `pnpm check-boundaries`, `pnpm test:packed`. |
| `components/agents/sandbox-agent` | Sandbox Agent server, CLI, and its OpenAPI | Commands run in this directory, not at the agents root. Documented check: `cargo test -p sandbox-agent --test common_software`. |
| `components/agentos` | `@rivet-dev/agentos` | `pnpm install --frozen-lockfile`, then `just tools-rebuild` for the toolchain. Guard: `node scripts/check-embedded-vm-dependencies.mjs`. |
| `components/agentos/secure-exec` | Package `secure-exec` | Facade only. Behavior changes belong in agentOS. Quickstart needs Node.js 22 or newer. |
| `components/workflows` | `@rivet-dev/workflows` | The app installs it with `pnpm add @rivet-dev/workflows`. Schema and host capabilities are tested in `components/rivet`, not by a private migration here. |
| `components/dynamic-apps` | `@rivet-dev/dynamic-apps` | Library. Examples are under `examples/`. Your Node server mounts `appsRouter`. `registry.start()` alone does not serve a generated app. |
| `components/rivet-durable-streams` | Durable streams server | Product path: `npx @rivet-dev/services dev` on port 8642. Contributor path: `cargo run` with `RIVETKIT_ENGINE_AUTO_DOWNLOAD=1`, which the CONTRIBUTING file serves on port 8787. Tests: `just test` and `just test-conformance`. |

`pnpm check-boundaries` in `components/agents` must keep passing. `@rivet-dev/pi` peers on `rivetkit`. `@rivet-dev/sandbox-adapter` must not import `rivetkit`.

## What each tree does on this machine

The actor process is the one you write. `actor()`, `setup()`, and `registry.start()` live in `rivetkit`. `c.vars` is memory. `c.db` from `rivetkit/db` is a local SQLite database for that actor. `c.broadcast` and schedules stay inside that process and the embedded control plane. Another actor is reached with `createClient` and `getOrCreate(key)`, even locally.

Workflows share that registry. Import `workflow({ state, run, actions })` from `@rivet-dev/workflows` and use `ctx.step` for checkpoints. The example host is `components/rivet/examples/workflow-sdk`.

Pi Durable is `@rivet-dev/pi` registered in the same process. It is not a second control plane.

`evaluate` and `execute` from `secure-exec` open a fresh VM per call inside the worker. agentOS library mode keeps a VM in the same process when the tool needs more than one call. Host functions keep credentials on the host. Nothing in local development changes that rule. You still do not put API keys in the guest.

The sandbox adapter can target local Docker or in-process agentOS without a cloud token. Sandbox Agent, when you need it, runs inside that sandbox. Its HTTP API is not port 6420. Start it from `components/agents/sandbox-agent`.

Dynamic Apps is in-process. Mount `appsRouter` on the Node server you already run. The control plane path on that server is `/api/rivet/*`. Idle apps hold no VM. The published note for a serving app is about 22 MB.

Durable streams is optional. The product quickstart in that component's README uses port 8642 and the path `/durable-streams/v1/stream/{name}`. The contributing quickstart, which builds the server with Cargo, writes here:

```sh
curl -i -X PUT \
  -H 'content-type: application/json' \
  --data '[{"message":"hello"}]' \
  http://127.0.0.1:8787/v1/stream/demo
```

`just test-conformance` in `components/rivet-durable-streams` can build a pinned engine from source and run the upstream conformance suite. To use an engine you already started, set `RIVET_ENDPOINT`, `RIVET_NAMESPACE`, and `RIVET_TOKEN` for that server only. Leave those unset when `registry.start()` is the whole stack.

## Leave these off the laptop

Do not point Vitest at a production namespace. Do not reuse a Cloud `pk_` token as a local admin token. Do not combine `cargo test` in `components/rivet` with a FoundationDB build in one script. Do not hand-edit `components/skills`. Do not expect `components/rivet/justfile` recipes `docker-run` and `docker-stop` to work from a tree that lacks `self-host/control-plane/`. That compose path is absent at the commit the handbook recorded, so local development uses `registry.start()` instead of that recipe.

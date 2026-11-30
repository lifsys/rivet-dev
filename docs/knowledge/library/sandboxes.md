# Sandboxes

Rivet uses four different execution products, plus Dynamic Apps which hosts generated programs on two of them. The comparison that should be read first is [site/agentos/docs/versus-sandbox.md](../site/agentos/docs/versus-sandbox.md). The decision table is in [When to use each capability](when-to-use.md).

agentOS authoring rules call guest environments VMs. This chapter says VM for agentOS and sandbox for a real Linux environment, except when citing a package name that already says sandbox.

## secure-exec

`secure-exec` is one shot. `evaluate` and `execute` run guest code in a fresh VM and dispose it when the call finishes. There is no runtime object. Guest code is real Node on V8, with `node:fs`, `node:child_process`, sockets, and npm packages, and the default is deny. The introduction is [site/secure-exec/docs.md](../site/secure-exec/docs.md).

```ts
import { evaluate } from "secure-exec";

const sum = await evaluate<number>("1 + 2");
```

Start at [site/secure-exec/docs/quickstart.md](../site/secure-exec/docs/quickstart.md). An agent tool wiring is [site/secure-exec/docs/use-cases/agent-code-tool.md](../site/secure-exec/docs/use-cases/agent-code-tool.md). Permissions are [site/secure-exec/docs/permissions.md](../site/secure-exec/docs/permissions.md). The rest of the 27 pages are under [site/secure-exec/docs](../site/secure-exec/docs.md) and indexed in [page-catalog.md](page-catalog.md).

In the agentOS repository this package is a thin facade over `@rivet-dev/agentos`. It exposes `secure-exec/typescript`. `createVm()` returns the agentOS VM's own namespaces. Keep the facade thin. Runtime behavior (permissions, limits, filesystem, networking) stays documented on the agentOS pages, and the secure-exec pages link there. The rule is in [repos/agentos/AGENTS.md](../repos/agentos/AGENTS.md). The package directory is `secure-exec/` in that repo, not under `packages/`.

Use secure-exec for a tool call that is a snippet. Use agentOS when you need to keep the VM, mount files, or run a process across several calls.

## agentOS

agentOS is a Linux-compatible VM that runs in your process, or as a hosted VM. The published cold start on the comparison page is about 6 ms. Host functions call your backend directly and leave credentials on the host. The manual is [site/agentos/docs.md](../site/agentos/docs.md) (47 pages under `docs/`). Source MDX is [repos/agentos/docs](../repos/agentos/docs). Design notes that are not the published manual are [repos/agentos/docs/design](../repos/agentos/docs/design) and [repos/agentos/docs-internal](../repos/agentos/docs-internal).

Two ways to run it:

| Mode | Page | Example |
| --- | --- | --- |
| Library, in process | [site/ecosystem/agentos-library.md](../site/ecosystem/agentos-library.md) | [repos/agentos/examples/embedded](../repos/agentos/examples/embedded/README.md) |
| Hosted | [site/ecosystem/agentos-hosted.md](../site/ecosystem/agentos-hosted.md) | [repos/agentos/examples/hosted](../repos/agentos/examples/hosted/README.md) |

Quickstart examples copied with the repo: bash, cron, filesystem, git, hello-world, host functions, network, Node.js, processes, S3 filesystem, and a sandbox mount. They are listed in [examples.md](examples.md) under `agentos/quickstart`. Further examples without a top-level README cover child processes, module loading, networking, output capture, permissions, process isolation, resource limits, TypeScript, and the Python quickstart. Open those directories from the examples index.

### What the guest actually is

The authoring contract is explicit, and it contradicts stock WASI assumptions. The WASM guest is a POSIX superset of WASI. The kernel supplies a process table with `fork`, `exec`, `wait`, and signals, file-descriptor and socket tables, a shell, and a coreutils surface. A program written for Linux is expected to run, subject to the execution runtime (Node.js, WASM, or Python). Do not refuse a feature because raw WASI Preview 1 lacks a shell or subprocesses. The pages to read before changing the kernel are `docs/content/docs/architecture/processes.mdx` and `docs/content/docs/architecture/posix-syscalls.mdx` in the agentOS repo.

Packages are `.aospkg` files projected at `/opt/agentos/pkgs/<name>/<version>`, with commands linked under `/opt/agentos/bin/`. The vbare manifest is the only runtime manifest. `agentos-package.json` is toolchain input and is stripped at pack time. Software resolution is owned by the sidecar. Clients send a closed package source. They do not scan `node_modules`.

Rebuild the toolchain from a checkout with `pnpm install --frozen-lockfile` and `just tools-rebuild`. Command binaries are generated. Do not commit them.

### Trust

From the same `AGENTS.md`:

- The client is trusted, except for code it submits.
- The sidecar is the enforcement point. It owns the kernel, VFS, mounts, the socket table, permissions, and resource policy.
- The executor is untrusted. Treat guest JavaScript, Python, WASM, and third-party packages as hostile.
- A guest bypassing an applied policy is in scope. A client that configures a dangerous mount is not a runtime escape.
- The default posture matches a container with no host mounts and no published ports. External network needs an explicit grant. Loopback inside the VM stays allowed.
- Every limit fails with a typed error that names the limit. Do not swallow errors.

Three schema owners share one per-VM SQLite file and must not touch each other's tables: `agentos_fs_*`, `agentos_core_*`, and `agentos_actor_*`. Each has its own version table. Tables are `STRICT`. There is no compatibility ladder for the previous layout.

npm packages use `@rivet-dev/agentos-*`. Registry software uses `@agentos-software/*`. Do not create `@agentos/*`. Versions in committed files stay at `0.0.1`. `scripts/publish` rewrites versions at release time. The protocol has no backward-compatibility guarantee. Client, sidecar, and protocol crates ship in lockstep.

TypeScript and Rust clients must stay behaviorally identical. Policy lives in the sidecar. Clients are transport. `node scripts/check-embedded-vm-dependencies.mjs` guards the embedded VM dependency graph.

### Hosted and library parity

The root README's API overview is one methods column covering both library methods and hosted actions. When the names differ, the table lists the library name. Update that table in the same change that adds or renames a public method. The rule is in `AGENTS.md` under Docs.

## Sandbox adapter

`@rivet-dev/sandbox-adapter` is one API over agentOS, E2B, Daytona, Freestyle, and Docker. It lives in the agents repo next to Pi. It must not depend on RivetKit, so it can be used from a service that has no actors. The guide is [site/guides/sandbox-adapter.md](../site/guides/sandbox-adapter.md). The boundary check is `scripts/check-boundaries.mjs`.

Use the adapter when the call site should not name the vendor. Drop to the vendor SDK, or to Sandbox Agent, when you need a vendor feature the adapter does not pass through.

## Sandbox Agent

Sandbox Agent is a server that runs inside a sandbox and controls Claude Code, Codex, OpenCode, Cursor, Amp, or Pi over HTTP and server-sent events. It normalizes their events into one session schema. It can run embedded, as local subprocesses, or as a server inside E2B, Daytona, Modal, Cloudflare Containers, or Docker.

The product README copied into this library is [repos/agents/sandbox-agent/README.md](../repos/agents/sandbox-agent/README.md). The contributor contract is [repos/agents/sandbox-agent/CLAUDE.md](../repos/agents/sandbox-agent/CLAUDE.md). The published manual is about 214 markdown files under [site/sandbox-agent/docs](../site/sandbox-agent/docs.md), plus [site/sandbox-agent/openapi.json](../site/sandbox-agent/openapi.json). The catalog lists every page.

Install the skill with `npx skills add rivet-dev/skills -s sandbox-agent`. The generated skill is [repos/skills/rivet-sandbox-agent/SKILL.md](../repos/skills/rivet-sandbox-agent/SKILL.md).

Guides for specific agents:

- [site/guides/run-claude-code.md](../site/guides/run-claude-code.md)
- [site/guides/run-codex.md](../site/guides/run-codex.md)
- [site/guides/run-opencode.md](../site/guides/run-opencode.md)
- [site/guides/run-amp.md](../site/guides/run-amp.md)
- [site/guides/agent-sandboxes.md](../site/guides/agent-sandboxes.md)

Ownership rules that matter when changing it:

- The directory is `sandbox-agent/` inside `rivet-dev/agents`. It releases on the repository's single version line. `just release` at the agents root. `ReleaseOpts.sandboxAgentRoot` is `sandbox-agent/`.
- Gigacode is a separate UI. It is not the server product name. It talks to Sandbox Agent through the OpenCode-compatible surface when that layer is on.
- The extension namespace is `sandboxagent.dev` with no hyphen. Custom ACP methods use the prefix `_sandboxagent/`.
- User-facing docs do not mention ACP except on the ACP pages, and they do not print protocol method names.
- HTTP and CLI docs follow `server/packages/sandbox-agent/src/router.rs` and `cli.rs`. Regenerate docs with `node scripts/generate-api-docs.mjs` when `docs/openapi.json` changes.
- Install references use a pinned minor channel `0.N.x` for Sandbox Agent and `latest` for Gigacode. The CLAUDE file lists every file that must be updated together.
- Common software docs, the test Dockerfile, and `common_software.rs` stay in sync. Verify with `cargo test -p sandbox-agent --test common_software`.

The Cargo and pnpm workspace of Sandbox Agent was not copied. Change it in a checkout of `rivet-dev/agents`. The published docs and the two contributor files above are the local source of record for what the product is and how a change must be reflected.

## Dynamic Apps

`@rivet-dev/dynamic-apps` deploys an AI-generated app per user inside the Node server you already run. The published figure is about 22 MB while the app is serving and none while it is idle. The manual is [site/dynamic-apps/docs.md](../site/dynamic-apps/docs.md). Source is [repos/dynamic-apps](../repos/dynamic-apps). Package code copied with the repo is under `packages/dynamic-apps`, `packages/dynamic-apps-core`, and `packages/dynamic-apps-builder`.

Mount `appsRouter` on your Hono (or other) server. Requests hit your process first, so your auth and middleware run, and the router then hands the request to the agentOS VM for that app. The control plane reaches your backend at `/api/rivet/*`. The sample is the introduction page [site/dynamic-apps/docs.md](../site/dynamic-apps/docs.md). Architecture of apps, actors, and VMs is [site/dynamic-apps/docs/architecture.md](../site/dynamic-apps/docs/architecture.md). Deploy, rollback, and failed builds are [site/dynamic-apps/docs/deploy.md](../site/dynamic-apps/docs/deploy.md).

Examples:

| Example | Behavior |
| --- | --- |
| [apps-static-website](../repos/dynamic-apps/examples/apps-static-website/README.md) | A directory with `index.html` and no `package.json` is served as-is. A build that emits `dist/index.html` is a built static site. |
| [apps-sqlite](../repos/dynamic-apps/examples/apps-sqlite/README.md) | The deployed app's actor has SQLite. The client deploys, connects, and reads rows. |
| [apps-multiplayer](../repos/dynamic-apps/examples/apps-multiplayer/README.md) | One keyed room actor. Clients share positions. |
| [apps-workflows](../repos/dynamic-apps/examples/apps-workflows/README.md) | A keyed job actor whose workflow sleeps and then completes. |
| `apps-ai-builder`, `apps-hello-world`, `apps-core-quickstart` | Present as source without a top-level README. See [examples.md](examples.md). |

Dynamic Apps is a library. It is not a separate hosted platform. You keep routing, auth, and data.

## How a request should cross these layers

A durable agent turn starts in an actor. The model runs outside any VM. A tool that evaluates an expression calls `secure-exec`. A tool that needs a filesystem and several commands opens an agentOS VM, preferably through the adapter if the backend might change. A tool that needs Chromium or `gcc` starts a full sandbox, and Sandbox Agent is the right daemon if the thing inside that sandbox is an existing coding agent. A tool that emits a whole user-facing app deploys a Dynamic App, which then has its own actors.

Credentials for your own APIs stay in host functions. They are not written into the guest environment unless the guest is a full sandbox that has no host-function path.

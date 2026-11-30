# Interoperability

This page states which pieces call which, what identity crosses the call, and what stays behind the boundary. It does not add methods.

Clients talk to the control plane. The worker that holds an actor is not the address clients dial. Locally, `registry.start()` from `rivetkit` embeds that control plane and listens on port 6420. In production the endpoint is `https://namespace:token@host`, or the split variables `RIVET_ENDPOINT`, `RIVET_NAMESPACE`, and `RIVET_TOKEN`. `RIVET_POOL` defaults to `default`. `RIVET_NODE_VERSION` is a number. Browsers get `RIVET_PUBLIC_ENDPOINT` with a `pk_` token. Never put the admin token in a browser.

Directories below are the monorepo checkouts under `components/`. Each name matches the upstream repository.

## What may cross

| Call | Caller | Callee | What crosses | What must not cross |
| --- | --- | --- | --- | --- |
| Gateway | Browser or server client | `/gateway/{actor}/...` | Actor key, scoped token or `pk_` | Admin token, secret token, actor-private SQLite |
| Control plane | Server you control | `/actors`, `/auth/tokens` | Bearer token plus namespace | A browser, guest credentials, another actor's `c.db` |
| Worker registration | Process that ran `registry.start()` | Control plane, outbound | Endpoint token, pool, numeric node version | A copy of that token inside a browser bundle |
| Actor to actor | Actor code via the client | Other actor, by key | The key and the action arguments | The callee's SQLite handle |
| Tool VM | Actor action | `secure-exec` or agentOS | The tool arguments | API credentials, admin token, actor-private SQLite |
| Full sandbox | Actor or adapter | Sandbox Agent's own HTTP API | Session commands | Rivet admin token, actor-private SQLite |

Store keys. A keyed actor's id changes in a Rivet 2 to 3 migration. The note at the bottom is the rule.

## Clients and actors

`components/rivet` owns `rivetkit`, the control plane sources under `engine/`, the Rust crates under `rivetkit-rust/`, and the Python client under `rivetkit-python/client`. `components/rivetkit-swift` is the Swift Package Manager mirror and owns the package product `RivetKitClient`. `components/rivet/rivetkit-swift` is the copy that shipped inside the orchestrator. Those two trees are different commits. The note in `components/rivetkit-swift/UPSTREAM.md` says which one to edit.

Application code defines actors with `actor()` and `setup()`, then serves them with `registry.start()`. Callers use `createClient` from `rivetkit/client` and `getOrCreate(key)`. The key is a string or an array of strings. The same key is the address from `@rivetkit/react`, `@rivetkit/effect`, the Rust `rivetkit` crate, `RivetKitClient`, and the Python client. Those clients meet at the gateway. They do not share memory.

On the wire, `getOrCreate` is a gateway request with `rvt-method=getOrCreate` and `rvt-key` set to that key. A browser stops at the gateway. A server you control may hold the secret token and may call `POST /auth/tokens` to mint a scoped token.

Inside the actor, `c.vars` is ephemeral and dies on sleep. `c.db` from `rivetkit/db` is that actor's private SQLite database. `c.broadcast` reaches connections on that actor. Schedules wake that actor. None of those objects is a parameter you send to another process.

## Actor to actor

An actor calls another actor with the client, by key. The call goes through the control plane. The callee's SQLite stays in the callee.

During a Rivet 2 to 3 move, that client must point at Rivet 3. A client pointed at Rivet 2 can miss a moved actor or create a second actor for the same key.

Forking copies SQLite, schedules, and workflow progress inside the control plane and runs `onFork`. That copy is not an export of the database to the caller.

## Workflows and actors

`@rivet-dev/workflows` lives in `components/workflows`. A definition is `workflow({ state, run, actions })`. `ctx.step` is the checkpoint. The package re-exports RivetKit, and the sample takes `setup` from `@rivet-dev/workflows`, so a workflow and an ordinary `actor()` share one registry.

RivetKit owns the SQLite schema and its migrations. A new column belongs in `components/rivet`, not in a private migration in the workflows package. History encoding stays in RivetKit.

A step may call another actor by key or an external system. The workflow history does not move into that system. Do not run the workflow inside `secure-exec`. The workflow is the durable record. The VM is a tool a step may call.

## Pi Durable and the registry

`@rivet-dev/pi` lives in `components/agents/packages`. It peers on `rivetkit` and is registered in the application registry, one actor per agent key. The companion package name in the public materials is `@earendil-works/pi-durable`. Pi does not replace the gateway. Agent clients use the same actor endpoint.

`scripts/check-boundaries.mjs` in `components/agents` enforces the peer rule. Pi may list `rivetkit` as a peer. It does not embed a private control plane.

## secure-exec

The package `secure-exec` lives in `components/agentos/secure-exec`. It is a thin facade over `@rivet-dev/agentos` and exposes `secure-exec/typescript`. An actor action calls `evaluate` or `execute`. Each call builds a fresh VM and disposes it when the call returns.

The arguments cross. Credentials do not. Actor-private SQLite does not. The admin token does not. There is no runtime object to keep a secret in.

## agentOS

`@rivet-dev/agentos` lives in `components/agentos`. Library mode runs the VM in the worker process. Hosted mode is the same product reached as a service. Host functions run on the host and keep credentials there. The guest sees the result of the call, not the secret.

Each VM has one SQLite file with three owners, `agentos_fs_*`, `agentos_core_*`, and `agentos_actor_*`. Those owners must not write each other's tables. That file is not the actor's `c.db`. Do not copy one into the other.

## Sandbox adapter

`@rivet-dev/sandbox-adapter` lives in `components/agents/packages`, next to Pi. It must not import `rivetkit`. The same boundary script enforces that, so a service with no actors can call the adapter.

The adapter is one API over agentOS, E2B, Daytona, Freestyle, and Docker. Your code may remember which sandbox belongs to which actor key. The adapter does not do that by itself. Do not pass the Rivet admin token in as a sandbox variable. On the agentOS backend, credentials stay in host functions. A full sandbox has no host-function path, so a secret placed in that environment is visible to the guest. Prefer host functions when the backend has them.

## Sandbox Agent

Sandbox Agent lives in `components/agents/sandbox-agent`. It is a daemon inside a full sandbox. It drives Claude Code, Codex, OpenCode, Cursor, Amp, or Pi over its own HTTP API and server-sent events. That API is not `/gateway/{actor}/...`, and its OpenAPI document is not `rivetkit-openapi`.

The actor example `components/rivet/examples/sandbox-coding-agent` keeps the actor up and reaches a sandbox for the tool call. The transcript that must survive the sandbox stays in the actor. The daemon does not receive the Rivet admin token or `c.db`. Run this tree's commands inside `sandbox-agent/`, not at the agents repository root. The repository releases on one version line.

## Dynamic Apps

`@rivet-dev/dynamic-apps` lives in `components/dynamic-apps`, in `packages/dynamic-apps`, `packages/dynamic-apps-core`, and `packages/dynamic-apps-builder`. Your Node server mounts `appsRouter`. The HTTP request hits your process first, so your auth runs, and the router then hands the request to the agentOS VM for that app. The control plane reaches your backend at `/api/rivet/*`.

A generated app can define its own actors, SQLite, and workflows, as in `examples/apps-sqlite`, `examples/apps-multiplayer`, and `examples/apps-workflows`. Those actors follow the same registry rules. Their SQLite is per actor. It is not the host process's admin token and it is not some other actor's `c.db`.

## Durable streams

`components/rivet-durable-streams` owns the durable streams server. With RivetKit 2.3.12 or later the component README says streams are already available and a second server is unnecessary. A standalone product server from `npx @rivet-dev/services dev` uses `http://127.0.0.1:8642/durable-streams/v1/stream/{name}`. The Cargo contributing quickstart uses `http://127.0.0.1:8787/v1/stream/{name}`. Neither is the actor gateway on 6420. The example `components/rivet/examples/experimental-durable-streams-ai-agent` uses a stream as a transcript. The stream name crosses to that server. The actor's SQLite and the admin token do not.

If that server should use an engine you already started, the contributing guide sets `RIVET_ENDPOINT`, `RIVET_NAMESPACE`, and `RIVET_TOKEN` on the streams process. Those values stay on that process.

## Skills and the operator MCP

`components/skills` is generated. Install with `npx skills add rivet-dev/skills`. Editing a generated file does not change the runtime. Change the product doc that produces it. The Sandbox Agent skill is generated from `components/agents`. The other `rivet-*` skills are generated from the website workflow.

`https://mcp.rivet.dev/mcp` is the operator and authoring MCP. It is not the data plane your users call. Do not give it the admin token from a browser, and do not use it in place of the gateway.

## Compatibility

Upgrade a self-hosted control plane before you upgrade RivetKit. A newer SDK can depend on protocol changes an older control plane cannot read.

Keyed actor ids change in a Rivet 2 to 3 migration. An actor with no key keeps its id. An actor with a key gets a new id. Lookups by key still find it. A request that uses the old id returns `actor.not_found` after the move. Store the key. Upgrade Rivet 2 to 2.3.33 or later before the move. Rivet 3 fronts the namespace and forwards anything it does not yet hold. Actor-to-actor calls during the move use a client pointed at Rivet 3.

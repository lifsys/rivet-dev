# System

This note is the runtime model for a system built from the components in this monorepo. It names the process that runs your code, the service that routes it, and the store that owns each kind of state. It is not a benchmark. Upstream READMEs quote latencies and memory sizes. Those figures were not remeasured here, so this note does not repeat them.

## Three parts, and three names for the same roles

Rivet has three parts.

Object storage is S3, GCS, or Azure. It keeps the durable copy of actor data. It is off the acknowledgement path of a write.

The control plane schedules actors and routes HTTP and WebSocket traffic. Clients talk to the control plane. They do not open a connection to whichever process currently holds the actor. An actor keeps its address when it moves. In development, RivetKit starts a control plane inside `registry.start()`. In production the control plane is Rivet Cloud, Bring Your Own Cloud, or a control plane you run. The binary and the crates are still named engine. Docs call that service the control plane. Those are two names for one service, not two services.

A worker is the process that runs your code. You define actors and call `registry.start()`. The process connects outbound. Actor traffic does not need a public URL or an inbound port on that process. Public docs call this process a node. Agent authoring rules call it a worker. Both words mean this role. Engine crates still say engine, pegboard, and envoy. Pegboard is placement. This note does not describe pegboard or envoy internals.

## Actors on a worker

An actor is one instance of your module, addressed by a key. `getOrCreate` with the same key returns the same instance.

Actions are the methods clients call. Events go out to connected clients. `c.vars` is memory for the current wake. It is gone when the actor sleeps or the process stops, so rebuild it on wake. SQLite is the durable store for that actor. Schedules wake it later. One actor calls another by key through the client. A fork copies SQLite, schedules, and workflow progress, then runs `onFork`.

Sleep drops an idle actor from memory after its durable state is written. The next request wakes it on a connected process in its pool. SQLite is still there.

A namespace isolates actors and tokens. A pool is the set of connected processes in a namespace. New and waking actors go to the newest version that still has a connected process. Actors already running on an older version stay there until that process stops or a pool drain moves them. Upgrade a self-hosted control plane before you upgrade RivetKit. A newer SDK can depend on protocol changes an older control plane cannot read.

## Write path

Each actor has SQLite. A write goes to disk in three availability zones and is acknowledged when two of them have it. Batches move to object storage later. Object storage is not on that acknowledgement path.

Epoxy is per-key Fast Paxos. Rivet uses it for actor key reservation. It does not order unrelated keys. It is not a general database, and it is not actor SQLite.

Depot volume owns the quorum disk writes. A peer replies only after its shard has written the request to disk.

Pegboard places the actor on a connected process, keeps the address when the actor moves, and is part of how gateway traffic reaches that process. Do not invent pegboard internals from the crate names `pegboard`, `pegboard-gateway`, `pegboard-envoy`, or the migrator.

## Trust boundaries

A browser may hold a scoped gateway token. The control-plane token lists, creates, and destroys actors. Keep that token on a server and on the processes that register. Do not put it in a browser.

The actor's public address is the gateway. The worker is not that address. A browser calls `POST /gateway/{actor}/action/...` with the scoped token. The control plane forwards the call to the worker that holds the actor. Routes under `/actors` and `/auth/tokens` use a bearer token and a namespace. Those routes stay on a server.

Your worker is trusted to run your actor code. Guest code is not. For agentOS, the client is trusted except for code it submits. The sidecar is the enforcement point. It owns the kernel, the filesystem, mounts, the socket table, permissions, and resource policy. The executor is untrusted. Treat guest JavaScript, Python, WASM, and third-party packages as hostile. The default posture matches a container with no host mounts and no published ports. External network access needs an explicit grant.

`secure-exec` is that same runtime for one call. It does not add a second trust domain.

A full Linux sandbox is a different boundary. Sandbox Agent runs inside that sandbox. A secret you inject there is inside the guest. When the secret must stay on the host, use an agentOS host function instead.

Object storage credentials belong to the control plane. They do not belong in the browser, and they do not belong in guest code.

FoundationDB and any external OLTP database sit outside the actor. One actor can write keys or rows that other actors read. Authorize that shared keyspace on its own. It is not a way around the gateway token rules.

Files under `components/skills` are generated documentation. They are not a policy engine. Do not hand-edit them.

## Which component owns which state

Actor-private rows stay in that actor's SQLite. Workflow history stays in the same database, and RivetKit owns the schema. Use FoundationDB only when many actors must share one transactional keyspace. Use an external OLTP database when the data must be queried across keys from outside the actor, or when it must outlive the actor product. Do not add a second database for data that is naturally one actor's.

| Component | Role | State it owns |
| --- | --- | --- |
| `components/rivet` | Control plane plus RivetKit actors. `registry.start()` is how a worker connects. | Actor SQLite, including the workflow schema. Ephemeral `c.vars`, which is not durable. Actor key reservations in Epoxy. Quorum volume bytes through Depot. Routing and placement metadata in the control plane. Object storage is the control plane's durable tier, not a store an action writes on the request path. |
| `components/workflows` | `@rivet-dev/workflows`. The package re-exports RivetKit so a workflow and an ordinary `actor()` share one registry. | None of the schema. Step results and workflow progress live in actor SQLite. A new column there is a RivetKit change, not a private migration in this package. |
| `components/agents` | `@rivet-dev/pi` (Pi Durable), `@rivet-dev/sandbox-adapter`, and `sandbox-agent/`. | Pi peers on `rivetkit`. The agent actor, its transcript, and its memory live in the caller's registry, in actor SQLite. The adapter must not depend on RivetKit, and it owns no actor state. Sandbox Agent state lasts only as long as the sandbox unless the actor records the session. |
| `components/agentos` | agentOS virtual machines, and the `secure-exec` facade. | A kept VM has one SQLite file with three schema owners, `agentos_fs_*`, `agentos_core_*`, and `agentos_actor_*`. Those owners must not touch each other's tables. Guest files live in the VM. `secure-exec` is one-shot `evaluate` or `execute`. It builds a VM, runs, and disposes it, and it owns no durable state. |
| `components/dynamic-apps` | Serves a generated app in the Node process you already run. | Your process owns the router, authentication, and the public URL. `appsRouter` runs the request in an agentOS VM in that same process. App-defined actors use normal actor SQLite. A release is an immutable build. The default package stores releases in Rivet. |
| `components/rivet-durable-streams` | Rivet's server for the Durable Streams protocol, backed by actors. | The ordered log. Bytes follow actor SQLite and then the object-storage tier. The stream listener is not the actor gateway. When RivetKit is already running, you do not start a second server for streams. |
| `components/skills` | Generated skill pack for coding agents. | No runtime state. Change the owning product docs, then regenerate. Do not hand-edit this tree. |
| `components/foundationdb` | An external transactional key-value database. It is not Rivet's storage engine. | One shared transactional keyspace across actors. It is not Epoxy, and it is not actor SQLite. Actor-private state stays in actor SQLite. |

## Where a call should stop

Keep the harness in the actor. Call the model from the actor. Enter a virtual machine only for a tool that runs code.

Use `secure-exec` for one snippet. It is a thin facade over agentOS. Use agentOS when the tool needs a filesystem, a process, or several calls in one virtual machine. agentOS is a longer-lived Linux-in-WASM virtual machine, and the guest is a POSIX superset of WASI. It is not a Linux kernel. Use a full sandbox when the tool needs a browser, a native toolchain, or a long-lived development server. If the program in that sandbox is Claude Code, Codex, OpenCode, Cursor, Amp, or Pi, run the Sandbox Agent daemon there. Use `@rivet-dev/sandbox-adapter` when the same call should target agentOS now and E2B, Daytona, Freestyle, or Docker later. The adapter stays free of RivetKit so a service with no actors can use it.

Use a workflow when a crash must not repeat a step that already committed. The workflow is the durable record. The virtual machine is a tool. Do not run the workflow inside `secure-exec`.

Use Dynamic Apps when the product is an application for one user, not a tool result. The generated app is served in-process through agentOS and through actors.

Use a durable stream when clients must share an ordered log and resume from an offset. Use FoundationDB when actors must commit across one shared keyspace. Do not use either as a private notebook for a single actor.

## What is not in the tree

The compose path `self-host/control-plane/docker-compose.yml` is absent from rivet main. Do not invent that file. The self-hosted cloud target is [self-hosted cloud](../integration/self-hosted-cloud.md). The pictures are in [drawings](drawings.md).

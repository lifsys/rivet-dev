# Architecture

The published architecture page is [site/docs/architecture.md](../site/docs/architecture.md). The source MDX is [repos/rivet/docs/general/content/architecture.mdx](../repos/rivet/docs/general/content/architecture.mdx). This chapter restates that model and adds the storage and placement crates that the public page does not name, using only the READMEs copied from the tree.

## Three parts

1. **Your process.** You define actors and call `registry.start()`. The process opens an outbound connection to the control plane. Actor traffic does not require a public URL or an inbound port on that process. The public docs call this process a **node**. The Agents authoring contract calls it a **worker**. Both refer to the same role.
2. **The control plane.** It chooses a process for each actor, wakes a sleeping actor, forwards HTTP and WebSocket requests, and keeps the actor address stable when the actor moves. In development, RivetKit starts one locally. In production it is Rivet Cloud, BYOC, or a control plane you run.
3. **Object storage.** S3, GCS, or Azure. The published page says recent actor data lives on SSDs in the control plane and that all data is offloaded to object storage. Object storage is off the acknowledgement path of a write.

Clients talk to the control plane. They do not open a connection to the process that happens to hold the actor. An actor keeps its address when it moves.

## What an actor is

An actor is one instance of your module, addressed by a key. The key is a string or an array of strings. `getOrCreate` returns that instance. Two callers with the same key share the instance.

Inside the actor:

- **Actions** are the callable methods. The TypeScript client calls them as functions. Over HTTP they are gateway requests. A live connection uses `connect()`.
- **Events** are broadcasts to connected clients. `c.broadcast` pushes to every connection. Clients subscribe with `actor.on`.
- **`c.vars`** is ephemeral memory created by `createVars`. It dies when the actor sleeps or the process stops. Rebuild it on wake.
- **SQLite** is the durable store. Use `rivetkit/db` with raw SQL, or Drizzle through `rivetkit/db/drizzle`. The unreleased changelog says `ctx.sql` is gone and raw calls move to `ctx.db`.
- **Schedules** wake the actor at a time or on a cron. The actor can schedule itself.
- **Actor-to-actor calls** use the client from inside an actor and address the other actor by key.
- **Forks** copy the SQLite database, schedules, and workflow progress with copy-on-write, and run `onFork`. The published page is [site/actors/docs/forking.md](../site/actors/docs/forking.md). The 2026-11-11 changelog is the launch note.

The smallest shape, taken from the repository README, is `actor({...})`, then `setup({ use: { agent } })`, then `registry.start()` on the server and `createClient<typeof registry>()` on the caller. The full sample is [repos/rivet/README.md](../repos/rivet/README.md).

## Lifecycle

The published diagram is in [site/actors/docs/lifecycle.md](../site/actors/docs/lifecycle.md).

```text
Loading --Start--> Ready --spawn driver--> Started
                                            |
                     idle timer + can_sleep |
                                            v
                     SleepGrace --grace--> Destroying --> Terminated
                         |
                         v
                    SleepFinalize --stop--> Terminated
```

On create, once per actor: `onMigrate`, `onCreate`, `createVars`, `onWake`, then the `run` workflow in the background. On a later wake: `onMigrate`, `createVars`, then `onWake`. Destroy fires `c.abortSignal` and then `onDestroy`.

Sleep is the cost control. An idle actor that is allowed to sleep writes its durable state and leaves memory. The next request wakes it on a connected process in its pool. `c.vars` starts empty. SQLite is still there. Actors that never go idle stay in memory until the process stops or a version drain moves them.

Deprecated hooks are documented so existing code can be recognized: [site/actors/docs/deprecated](../site/actors/docs/deprecated/kv.md) covers the old key-value helper, `prevent-sleep`, queues, `run`, and the old state helper. New code uses SQLite, schedules, and the lifecycle above.

## Write path

The published storage claim, which this library did not remeasure, is in [site/docs/architecture.md](../site/docs/architecture.md) and [site/docs/benchmarking.md](../site/docs/benchmarking.md):

- Each actor has a SQLite database.
- A write is sent to disk in three availability zones and acknowledged when two of them have it.
- Batches are later offloaded to object storage.
- The README quotes 1.07 ms p99 durable writes and 1.36 ms p99 reads, and 4.99 ms p99 cold start, from the Rivet 3.0.3 benchmark against the published method.

Two engine READMEs describe the mechanisms under that claim.

**Epoxy** ([repos/rivet/engine/packages/epoxy/README.md](../repos/rivet/engine/packages/epoxy/README.md)) is a geo-distributed key-value store. Keys are immutable by default. Consensus is single-decree Fast Paxos per key (Lamport, 2006). A fresh key skips Prepare and commits in one round trip. A committed immutable value can be read from any replica that has it, with no read quorum. Rivet uses Epoxy for actor key reservation: `pegboard::workflows::actor::actor_keys::Propose` reserves a key with a set-if-absent write, and `pegboard::ops::get_reservation_for_key` reads it back. Epoxy does not order unrelated keys. Mutable keys exist and cost cache invalidation. Crash recovery is lazy and runs only when another proposer writes the same key.

**Depot volume** ([repos/rivet/engine/packages/depot-volume/README.md](../repos/rivet/engine/packages/depot-volume/README.md)) owns write ordering, quorum evidence, and admission bounds for volume writes. A peer replies only after its shard has written the request to disk. Each replica has its own bounded append window, so a slow replica does not hold up a quorum. Recovery picks a source by client epoch, then by sequence. A sequence number alone does not identify a write. Retries carry a `WriteToken`. Synchronous callers time out after three seconds while the entry keeps replicating. Thirty seconds without quorum progress fences the handle.

**Pegboard** is the placement family. The tree contains `pegboard`, `pegboard-gateway`, `pegboard-envoy`, and `pegboard-v2-migrator`. Their source was not copied. Do not invent their internals from the crate names. The public behavior they must implement is the behavior in the architecture, nodes, and versions pages: place an actor on a connected process, keep its address when it moves, and forward gateway traffic to the process that holds it.

**Telemetry** has a README at [repos/rivet/engine/packages/telemetry/README.md](../repos/rivet/engine/packages/telemetry/README.md). Application-level tracing is the OpenTelemetry page [site/docs/tracing.md](../site/docs/tracing.md).

Other engine crates are named in [Contributing](contributing.md). Read the crate before describing it.

## Placement, pools, and versions

A namespace isolates actors and tokens. A pool is a set of connected processes inside a namespace. `RIVET_POOL` defaults to `default`. The pool must exist before a process connects. Pages: [site/docs/namespaces.md](../site/docs/namespaces.md), [site/docs/pool-configuration.md](../site/docs/pool-configuration.md), [site/docs/nodes.md](../site/docs/nodes.md), [site/docs/regions.md](../site/docs/regions.md).

`RIVET_NODE_VERSION` is a number that increases on each deploy. Inside a pool, new and waking actors are placed only on the newest version that still has a connected process. Actors already running on the old version stay there until that process stops. A version whose processes have all disconnected is ignored, so a failed deploy does not block placement. Without the variable, every process reports version 1 and placement spreads across the pool.

`drain_on_version_upgrade` on the pool also stops actors that never sleep, after `actor_eviction_delay`, paced by `actor_eviction_period` and `actor_eviction_rate`. Rivet does not exit your process. Your orchestrator does. If every process of the new version disconnects, the drain stops and the older processes serve again. Page: [site/docs/versions.md](../site/docs/versions.md).

Upgrade a self-hosted control plane before you upgrade RivetKit. A newer SDK can depend on protocol changes an older control plane cannot read. The versions page links a control-plane upgrades guide that returned 404 on the retrieval date. See [Deploy](deploy.md).

## Identity of an actor across Rivet 2 and Rivet 3

The migration page is [site/docs/migrating-from-v2.md](../site/docs/migrating-from-v2.md).

- An actor with no key keeps its ID.
- An actor with a key gets a new ID in Rivet 3. Lookups by key still find it. A request by the old ID returns `actor.not_found` after the move.
- Rivet 3 fronts the namespace and forwards anything it does not yet hold. The migrator copies only sleeping actors. A copy abandoned because the actor woke is retried later.
- Upgrade Rivet 2 to 2.3.33 or later before migrating. The migrator calls `/migration/v1/`.
- During the move, actor-to-actor calls must go through a client pointed at Rivet 3. A client pointed at Rivet 2 can miss a moved actor or create a second actor for the same key.

## Request path

Browsers and other clients should use the gateway with a scoped token. The control-plane token lists, creates, and destroys actors and must stay on a server.

```text
client
  -> gateway /gateway/{actor}/...     scoped token, safe for browsers
  -> control plane /actors, /auth/tokens     Bearer token plus namespace, server only
control plane
  -> the process that currently holds the actor
process
  -> your action, SQLite, and broadcasts
```

The mapping from client methods to HTTP is [site/docs/api.md](../site/docs/api.md) and [HTTP API](http-api.md).

## Density claim

The README compares an actor with a sandbox. Published figures, again not remeasured here: about 72 KB of RAM per actor because actors share a process, against a default sandbox allocation on the order of hundreds of megabytes. The actor sleeps when idle. A sandbox billed per second of uptime does not. The recommended split for agents is to keep the harness, the transcript, and the memory in the actor, and to enter a VM only for the tool call that runs code. That argument is the README section "Why run agents on Rivet Actors" and the blog extract [site-html/blog/2026-07-27-run-your-harness-outside-the-sandbox.md](../site-html/blog/2026-07-27-run-your-harness-outside-the-sandbox.md).

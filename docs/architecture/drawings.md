# Drawings

These pictures match [the system note](system.md). A box marked target is a role in the self-hosted shape, not a file in this repository. The compose path `self-host/control-plane/docker-compose.yml` is absent from rivet main. Do not draw it as a file that exists. The write-up of that target is [self-hosted cloud](../integration/self-hosted-cloud.md).

Public docs say node for the process you start with `registry.start()`. Agent authoring rules say worker. Engine crates still say engine, pegboard, and envoy. The diagrams use worker for that process and control plane for the router. They do not rename the crates.

## 1. Request path

A browser sends an actor action to the gateway with a scoped token. The control plane resolves the name and key, then forwards the call on the outbound session the worker already opened. The worker runs the action. Listing, creating, and destroying actors is a different surface, and that token stays off the browser.

```mermaid
sequenceDiagram
  participant Browser
  participant Gateway
  participant ControlPlane as Control plane
  participant Worker as Worker process
  participant Action as Actor action
  Browser->>Gateway: Action request with a scoped token
  Gateway->>ControlPlane: Resolve the actor name and key
  ControlPlane->>Worker: Forward on the outbound session
  Note over Worker: Public docs call this process a node
  Worker->>Action: Invoke the action
  Action->>Action: Read and write this actor SQLite
  Action-->>Browser: Result, or an event on the live connection
```

Pegboard is what places the actor on that worker. The diagram stops at the public behavior. It does not open the pegboard crates.

## 2. Agent turn

The harness stays in the actor. A workflow, when you need one, is still that actor. RivetKit owns the workflow SQLite schema because `@rivet-dev/workflows` re-exports RivetKit. A tool call is the only reason to leave the actor, and it leaves into exactly one of the three execution shapes.

```mermaid
flowchart TD
  Client[Client] --> Harness[Actor harness on the worker]
  Harness --> Sql[Transcript and memory in actor SQLite]
  Harness --> Choice{Steps that must not run twice}
  Choice -->|Yes| Wf[Workflow step on the same actor]
  Choice -->|No| Model[Model call from the actor]
  Wf --> Model
  Model --> Tool{Tool needs to run code}
  Tool -->|One snippet| Sec[secure-exec evaluate or execute]
  Tool -->|Keep a VM| Aos[agentOS VM in this process]
  Tool -->|Kernel, browser, or coding CLI| Box[Full Linux sandbox]
  Box --> Daemon[Sandbox Agent daemon]
  Sec --> Harness
  Aos --> Harness
  Daemon --> Harness
```

`secure-exec` is one shot. It is a thin facade over agentOS. It builds a virtual machine, runs `evaluate` or `execute`, and disposes the machine. agentOS is the longer-lived Linux-in-WASM virtual machine. Its guest is a POSIX superset of WASI. Sandbox Agent is a daemon inside a full Linux sandbox. It drives Claude Code, Codex, OpenCode, Cursor, Amp, or Pi. `@rivet-dev/sandbox-adapter` can sit in front of agentOS or a full sandbox, and it must not depend on RivetKit. Pi Durable is the harness in the first box. It peers on `rivetkit` and is not the daemon in the sandbox.

Credentials for your own APIs stay in agentOS host functions. Do not copy them into the guest unless the guest is a full sandbox with no host-function path.

## 3. Data placement

Actor-private state has one home. Shared state is a separate decision, and it is never Epoxy.

```mermaid
flowchart TB
  Action[Actor action] --> Sql[Actor SQLite, including workflow rows]
  Sql --> Depot[Depot volume quorum disk writes]
  Depot --> Zones[Three availability zones, acknowledge on two]
  Zones --> Obj[Object storage S3, GCS, or Azure]
  Reserve[Reserve an actor key] --> Epoxy[Epoxy per-key Fast Paxos]
  Epoxy -.->|reservation only, not row data| Sql
  Action -->|many actors, one transaction| Fdb[FoundationDB]
  Action -->|SQL across keys from outside| Oltp[External OLTP database]
```

Object storage is off the acknowledgement path. The ack is the two-of-three disk write that Depot volume owns.

Epoxy reserves the key. It does not hold the actor's rows, and it does not order unrelated keys.

FoundationDB is the external transactional key-value store in `components/foundationdb`. It is not Rivet's storage engine. Use it when many actors must share one transactional keyspace. It is not a second copy of actor SQLite.

An external OLTP database is for queries that span keys from outside the actor, or for data that must outlive the actor product. If the rows belong to one key, leave them in that actor's SQLite.

Durable stream bytes follow the actor path above, because `components/rivet-durable-streams` stores the log in actors. Dynamic Apps does not add a fourth database. A generated app's actors use the same SQLite, and the serving virtual machine is agentOS in your process.

## 4. Self-hosted cloud target

This is the target shape, not a file tree. You bring object storage. You run worker processes yourself. The control-plane packaging and the observability wiring are not published as files in rivet main, so those boxes say target.

```mermaid
flowchart LR
  Clients[Clients with a scoped token] -->|gateway| Cp
  subgraph targetShape ["Self-hosted cloud target"]
    Obj[Object storage]
    Cp[Control plane target]
    Pool[Worker pool]
    Obs[Observability target]
  end
  Pool -->|outbound registry.start| Cp
  Cp -->|durable copy, off the ack path| Obj
  Cp --> Obs
  Pool --> Obs
```

Object storage is a bucket you configure. It is not a compose service checked into this repo.

The control plane target is the engine role from `components/rivet`. There is no `self-host/control-plane/docker-compose.yml` on rivet main. Do not add one to fill the gap. How you place that process is [self-hosted cloud](../integration/self-hosted-cloud.md).

The worker pool is real processes. Each one calls `registry.start()` and needs outbound access only. Public docs call each process a node. Add processes to add capacity. When one stops, its actors sleep and wake on another process in the pool.

The observability target is where you send traces and metrics. The collector config is [examples/otel-collector](../examples/otel-collector/config.yaml). Workers and the control plane export to it as [observability](../integration/observability.md) describes. A dashboard behind that collector is still yours. Object storage in this drawing is one bucket per environment, specified in [object storage](../integration/object-storage.md).

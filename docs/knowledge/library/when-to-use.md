# When to use each capability

Pick the smallest surface that keeps the durability and the trust boundary you need. Actors are the default. The other products exist because an actor does not, by itself, replay a multi-step job, run untrusted code, or speak the protocol of a third-party coding agent.

## A short decision

| Situation | Choose | Why |
| --- | --- | --- |
| Chat room, presence, document, game room, per-tenant database, support agent with tools | An actor | One key, one SQLite database, live connections, sleep when idle. |
| The work is a sequence of steps that must survive a crash mid-step | A workflow | Steps replay. Sleep and timers are durable. Compensation is a workflow concern. |
| You want a coding agent with memory and you do not want to write the harness | Pi Durable | One actor per agent key, with the Pi harness already wired. |
| The agent only calls tools, MCP, and HTTP APIs | An actor, and no VM | Most support and personal agents never need to execute generated code. |
| The agent must run JavaScript or Python it just wrote, inside your process | agentOS | Millisecond start, host functions, credentials stay on the host. |
| That execution is a single expression or script and you do not want a VM object | `secure-exec` | `evaluate` / `execute`. Fresh VM, then dispose. |
| The same call must run on agentOS today and E2B or Daytona later | `@rivet-dev/sandbox-adapter` | One API. It does not depend on RivetKit. |
| You must drive Claude Code, Codex, OpenCode, Cursor, Amp, or Pi inside a real Linux sandbox | Sandbox Agent | The daemon lives in the sandbox and normalizes agent events. |
| You need a browser, a native toolchain, or a dev server | A full sandbox, optionally mounted into agentOS | agentOS is not a Linux kernel. The comparison page says so. |
| Each user gets an app your model just generated | Dynamic Apps | Actors plus an in-process agentOS VM, mounted on your existing server. |
| You already have Workers and Durable Objects and you want them on your cloud | OpenOrange | No rewrite of the Worker. Different product from writing new actors. |
| Several independent clients must share an ordered, replayable log | Durable streams | A protocol, with a Rivet implementation. Use it when the log is the interface. |
| You are in Go, Ruby, PHP, or a shell script | The HTTP API | Any language that can send HTTP can call an actor. |

## Actors, and when they are enough

Use an actor when the unit of isolation is obvious: one user, one agent, one document, one tenant, one match, one room. The key is that unit. SQLite is its database. Connections are its subscribers. Schedules are its clocks.

Use a plain actor, not a workflow, when each request finishes on its own and a crash simply retries the request. A chat message, a counter increment, a cursor move, and a SQL query are actor actions. A five-minute report that must not restart from the beginning is a workflow.

Use actor-to-actor calls when one key needs another key: a match actor reading a player actor, a tenant actor calling a billing actor. Keep the call on the Rivet 3 endpoint during a v2 migration. See [Architecture](architecture.md).

Do not put a second database beside the actor for data that is naturally the actor's. The per-tenant example is one actor and one SQLite database per company ([repos/rivet/examples/per-tenant-database](../repos/rivet/examples/per-tenant-database)). Reach for Turso, or another external database, when the data must outlive the actor product or be queried across keys with ordinary SQL from outside the actor. That example is [repos/rivet/examples/turso](../repos/rivet/examples/turso).

## Workflows

Use `@rivet-dev/workflows` when the operation has steps that are expensive or externally visible, and a retry must skip steps that already committed. Queues, human approval, sleep, `join`, `race`, and rollback are the features that justify the package. A single action that writes a row does not.

Workflows are still actors. They share the registry with ordinary actors. RivetKit owns their SQLite schema, so a workflow migration is a RivetKit change, not a private table you invent in the workflows package. Detail: [Workflows](workflows.md).

## Agents

Use Pi Durable when you want the agent product: a system prompt, tools, skills, schedules, and a client, with the actor lifecycle already handled. The package is beta in the public materials. The site serves it as one document, [site-html/agents/docs.md](../site-html/agents/docs.md).

Write your own actor, as in [repos/rivet/examples/ai-agent](../repos/rivet/examples/ai-agent), when the loop is small and you want to own every line. Use the Effect variant when the rest of the service is Effect. Use the Rust variant when the process is the Rust SDK.

Add a VM only at the tool boundary. The README's three patterns:

- Tools only. No sandbox.
- agentOS for JavaScript, Python, files, and commands.
- A full sandbox, reattached across sleeps, when the tool needs a real machine. The example is [repos/rivet/examples/sandbox-coding-agent](../repos/rivet/examples/sandbox-coding-agent).

## The four execution choices

Read [site/agentos/docs/versus-sandbox.md](../site/agentos/docs/versus-sandbox.md) before choosing.

| | secure-exec | agentOS | sandbox adapter | Sandbox Agent or a full sandbox |
| --- | --- | --- | --- | --- |
| Lifetime | One call | A VM you keep | Whatever the selected backend keeps | The sandbox lifetime |
| Where it runs | In your process | In your process, or hosted | agentOS, E2B, Daytona, Freestyle, or Docker | Inside the sandbox |
| Credentials | Host, if you use host functions through agentOS | Host functions | Depends on the backend | Injected into the sandbox |
| Fits | A calculator tool, a snippet eval | Code mode, file work, scripts, API calls | Swappable backends | Browsers, native builds, coding-agent CLIs |

Compose them. An actor holds the conversation. A tool calls `secure-exec` for a snippet. A heavier tool calls agentOS. agentOS can mount a full sandbox for the rare command that needs a kernel. The adapter keeps that choice out of the actor code.

Dynamic Apps is the choice when the output is an application, not a tool result. The generated app has its own actors, SQLite, and workflows, served by your process. It is the wrong tool for a single function call.

## OpenOrange

Use OpenOrange when the program is already a Cloudflare Worker or Durable Object and the goal is to run it unchanged on your cloud. Use Rivet actors when you are writing the program now. Migrating Durable Object SQLite bytes into actors, Postgres, or files is `durable-object-migrator`, which is a data move, not a runtime.

## Clients

Use the client in the language of the caller.

- TypeScript on the server or the edge of your own API: `rivetkit/client`.
- React: `@rivetkit/react`.
- Effect services: `@rivetkit/effect`.
- Rust processes: the `rivetkit` crate.
- Apple apps: `RivetKitClient` from `rivetkit-swift`.
- Python: `rivetkit-python`.
- Anything else: HTTP. Do not wrap the control-plane token in a browser.

Detail: [Clients](clients.md).

## Deploy

| Situation | Choose |
| --- | --- |
| Developing | The local control plane inside `registry.start()`. No endpoint required. |
| You want Rivet to run the control plane | Rivet Cloud. [site/docs/deploy/cloud.md](../site/docs/deploy/cloud.md). |
| The control plane must sit in your VPC and Rivet may operate it | BYOC. [site/docs/deploy/byoc.md](../site/docs/deploy/byoc.md). |
| You operate everything | Self-host. The public self-host pages linked from the README returned 404 on the retrieval date. The 2026-11-24 changelog describes Alchemy-based self-hosting. Read [Deploy](deploy.md) before promising a compose file. |

Your actor process is always yours to run, including on Cloud. It only needs outbound access to the control plane.

## What not to stack

- Do not put a workflow inside `secure-exec`. The workflow is the durable record. The VM is a tool.
- Do not depend on RivetKit from the sandbox adapter. The agents repo forbids it.
- Do not give a browser the control-plane token so it can list actors. Issue a scoped token or use the gateway.
- Do not store keyed-actor IDs as if they were stable across a v2 to v3 migration. Store the key.
- Do not treat Epoxy as a general database. The README limits it to per-key reservation for actor keys.

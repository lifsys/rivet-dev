# Start a new agent

An agent in this monorepo is an actor. The actor holds the key, the transcript, and the live connections. A VM is a tool. It is not the agent.

Build the actor with `docs/templates/new-actor-system.md`. The composition sketch is `examples/composed-agent/server.ts`. It stores a user row and stops. The comment inside `sendMessage` is the tool boundary. That file does not import a model, a sandbox, or a secret.

## 1. Default to tools only, with no VM

Most agents only call tools, MCP, and HTTP. Customer support and personal agents are the usual case. Implement those calls in the action, on the host. Do not start a VM, a container, or a sandbox until a later step says the tool needs one.

Own the loop when it is small. You choose the model, the transcript table, and the tools. The runnable loop, once you are ready to call a model, is `components/rivet/examples/ai-agent`. Do not put an API key in the sketch or in the guest.

## 2. Add secure-exec for a snippet

Add `secure-exec` when one tool must run a snippet the model just wrote, and you do not need the VM afterward. `evaluate` and `execute` run guest code in a fresh VM and dispose it when the call returns. There is no runtime object to keep.

The default is deny. Grant only what that snippet needs. Do not put a workflow inside the snippet. The workflow is the durable record. The call is a tool.

`secure-exec` is a thin facade over agentOS. Do not add the dependency until this step is the one you mean. The sketch only names the call in a comment so the package is not implied to be installed.

## 3. Add agentOS for files and processes

Add agentOS when the tool needs a filesystem, a process, or several commands that share one guest. Use it for code mode, file work, and scripts. You can keep the VM across those calls. You can also use the hosted actor when the VM should not live inside your process.

The published comparison is the page to read before you treat agentOS as a Linux kernel. It is a Linux-compatible guest. It is not a full machine for a browser or a native toolchain.

Open `components/agentos/examples/quickstart/host-functions/README.md` for the host function shape, and `components/agentos/README.md` for the library versus the hosted actor.

## 4. Add a full sandbox only when the guest must be a machine

Add `@rivet-dev/sandbox-adapter` when the same call must run on agentOS now and on E2B, Daytona, Freestyle, or Docker later. The adapter is one API. It must not depend on RivetKit, so a service without actors can use it. Drop to the vendor SDK when you need a feature the adapter does not pass through.

Add Sandbox Agent only when you need a full Linux sandbox, or when you must drive an existing coding-agent CLI inside one. That list is Claude Code, Codex, OpenCode, Cursor, Amp, and Pi. The daemon lives in the sandbox and normalizes events. The actor still holds the durable session, because a transcript that exists only in the sandbox dies with it.

Do not take this step for a calculator, a file read, or an HTTP tool. Those stay on the host, or on secure-exec, or on agentOS.

The package lives in `components/agents`. The boundary is described in `components/agents/README.md` and in `components/agents/sandbox-agent/README.md`.

## 5. Use Pi Durable when you do not want to own the harness

Use `@rivet-dev/pi` when you want the coding-agent loop already built. System prompt, tools, skills, schedules, and the client are the product. You register the actor in your registry. The package peers on `rivetkit`. You do not vendor a second harness.

Write your own actor instead when you want to own every line. Pi Durable is the packaged actor. It is not a second kind of client for a counter you defined.

Docs and snippets live under `components/agents/docs` and `components/agents/examples/docs/pi`.

## 6. Keep credentials in host functions

A host function runs on the host. The guest calls it as a typed command. The secret stays in the host handler. Do not copy tokens, database URLs, or model keys into the guest environment.

The exception is a full sandbox that has no host-function path. That guest receives only the credentials that sandbox must hold, and the actor still does not log them into SQLite.

The sketch has no secrets. Do not add one to make the comment look finished.

## 7. Keep memory in the actor SQLite

Write the transcript, the pending turn, and any session record in the actor database. `onMigrate` creates those tables. `c.vars` may hold the current run, and it is empty after sleep.

The VM can die, the process can stop, and the actor can sleep. The next wake reads SQLite and continues. Do not keep the only copy of memory inside the guest filesystem.

If you use Sandbox Agent, keep the durable session in the actor or in your own store for the same reason.

## What not to stack

Do not put the harness inside the VM. Model latency is not a reason to keep a machine running.

Do not give the browser the control plane token so it can list agents. Issue a scoped token, as in the actor procedure.

Do not depend on RivetKit from the sandbox adapter. The agents repository forbids that edge.

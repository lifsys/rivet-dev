# Composed agent

This directory is a composition sketch. Copy it into an application package. It is not a running product and it does not start a server when the module loads.

## How to read server.ts

Read the file from top to bottom.

The only imports are `actor` and `setup` from `rivetkit`, and `db` from `rivetkit/db`. Nothing else is a dependency.

`assistant` is one actor. Its isolation key is a string array, for example `["tenant", "user"]`. Callers pass that array to `getOrCreate`. The actor refuses an empty key.

`onMigrate` creates a `messages` table with `role` and `content`. RivetKit runs that hook inside a savepoint before the actor serves an action.

`sendMessage` inserts one row with role `user` and returns the number of rows in the table. The comment after the insert is the only tool boundary. A later change would call `evaluate` from `secure-exec`, or an agentOS host function, at that comment. This file does not import either package.

`registry` is the only setup. The application that boots the process calls `registry.start()` once. Do not call it from this module if a test or another entry already owns the process.

The comment under `registry` is how a workflow joins the same process. Import `setup` from `@rivet-dev/workflows` when you add one, and pass `assistant` and the workflow in a single `use` map. Do not start a second registry.

## What this sketch does not do

It does not call a model and it does not embed an API key.

It does not open FoundationDB. Actor rows stay in the actor SQLite database. Rivet 3 does not need FoundationDB for a new system.

It does not start a sandbox, agentOS, secure-exec, or Sandbox Agent. The tool comment marks the place. The packages stay uninstalled until a procedure says to add one.

It does not issue tokens, set `RIVET_NODE_VERSION`, or choose a namespace. Those steps are in `docs/templates/new-actor-system.md`. The agent choices are in `docs/templates/new-agent.md`.

## Next file in each component

Open these after the sketch. Paths are from the monorepo root. If a component is not checked out yet, use `docs/knowledge/library/` for the same map and return to the component when it is present.

| Component | Open next |
| --- | --- |
| `components/rivet` | `components/rivet/examples/hello-world/src/index.ts` for the smallest real actor. Open `components/rivet/examples/ai-agent/src/index.ts` when you add a model loop. |
| `components/workflows` | `components/workflows/README.md` for the workflow that shares one registry. |
| `components/agents` | `components/agents/README.md` for Pi Durable (`@rivet-dev/pi`) and Sandbox Agent. |
| `components/agentos` | `components/agentos/examples/quickstart/host-functions/README.md` for host functions. Credentials stay on the host. |

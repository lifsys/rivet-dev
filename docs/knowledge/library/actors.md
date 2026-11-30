# Actors

For the current monorepo source map, developing actor features, applying the Jev primitives SDK, and composing judgment and canonical indexes inside actors, start with [Actors: features and development](../../architecture/actors.md). That page also covers workflows, RLM, and RSI. The chapter below remains the imported manual index; [WHERE.md](../WHERE.md) explains its snapshot paths.

Actors are the product. The published manual is [site/actors/docs.md](../site/actors/docs.md) and the 54 pages under [site/actors/docs](../site/actors/docs). The source MDX is [repos/rivet/docs/actors](../repos/rivet/docs/actors). This chapter is the map of that manual and of the examples that implement it. Open the linked page for the full API.

Install with `rivetkit`. The CLI is `npx @rivetkit/cli`. A coding agent can be pointed at the skills pack with `npx skills add rivet-dev/skills`. The skill page is [site/docs/skill.md](../site/docs/skill.md).

## Define and run

```ts
import { actor, setup } from "rivetkit";

export const counter = actor({
  createVars: () => ({ value: 0 }),
  actions: {
    increment: (c) => {
      c.vars.value += 1;
      c.broadcast("value", c.vars.value);
      return c.vars.value;
    },
  },
});

export const registry = setup({ use: { counter } });
```

`registry.start()` serves the process. The default port in the docs is 6420. Callers use `createClient<typeof registry>()` and then `client.counter.getOrCreate(["room-1"])`.

Quickstarts:

| Runtime | Page | Example |
| --- | --- | --- |
| Node.js or Bun | [site/actors/docs/quickstart/backend.md](../site/actors/docs/quickstart/backend.md) | [repos/rivet/examples/hello-world](../repos/rivet/examples/hello-world) |
| React | [site/actors/docs/quickstart/react.md](../site/actors/docs/quickstart/react.md) | [repos/rivet/examples/react](../repos/rivet/examples/react) |
| Effect | [site/actors/docs/quickstart/effect.md](../site/actors/docs/quickstart/effect.md) | [repos/rivet/examples/hello-world-effect](../repos/rivet/examples/hello-world-effect) |
| Rust | [site/actors/docs/quickstart/rust.md](../site/actors/docs/quickstart/rust.md) | [repos/rivet/examples/hello-world-rust](../repos/rivet/examples/hello-world-rust) |

A crash course sits beside the quickstarts: [site/actors/docs/crash-course.md](../site/actors/docs/crash-course.md). Configuration of the actor module is [site/actors/docs/actor-configuration.md](../site/actors/docs/actor-configuration.md). Configuration of the registry is [site/actors/docs/registry-configuration.md](../site/actors/docs/registry-configuration.md). Environment variables for the process are [site/actors/docs/environment-variables.md](../site/actors/docs/environment-variables.md) and the platform list is [site/docs/environment-variables.md](../site/docs/environment-variables.md).

## Keys, actions, and connections

Keys decide identity. One actor per key. The page is [site/actors/docs/keys.md](../site/actors/docs/keys.md). Use a string array when the key has parts, such as tenant and document. Keyed actors are the ones whose IDs change in a v2 to v3 migration. Store the key.

Actions are [site/actors/docs/actions.md](../site/actors/docs/actions.md). The example is [repos/rivet/examples/actor-actions](../repos/rivet/examples/actor-actions). Actors calling actors is [site/actors/docs/communicating-between-actors.md](../site/actors/docs/communicating-between-actors.md) and [repos/rivet/examples/cross-actor-actions](../repos/rivet/examples/cross-actor-actions).

Connections and events:

| Topic | Page | Example |
| --- | --- | --- |
| Connections | [site/actors/docs/connections.md](../site/actors/docs/connections.md) | [repos/rivet/examples/chat-room](../repos/rivet/examples/chat-room) |
| Events | [site/actors/docs/events.md](../site/actors/docs/events.md) | the same chat room, and [repos/rivet/examples/cursors](../repos/rivet/examples/cursors) |
| Low-level WebSocket handler | [site/actors/docs/websocket-handler.md](../site/actors/docs/websocket-handler.md) | [repos/rivet/examples/raw-websocket-handler](../repos/rivet/examples/raw-websocket-handler), [repos/rivet/examples/cursors-raw-websocket](../repos/rivet/examples/cursors-raw-websocket), [repos/rivet/examples/native-websockets](../repos/rivet/examples/native-websockets) |
| HTTP into the actor | [site/actors/docs/http-server.md](../site/actors/docs/http-server.md) and [site/actors/docs/request-handler.md](../site/actors/docs/request-handler.md) | kitchen sink and the HTTP pages |
| CORS | [site/actors/docs/cors.md](../site/actors/docs/cors.md) | |

Input and types: [site/actors/docs/input.md](../site/actors/docs/input.md), [site/actors/docs/types.md](../site/actors/docs/types.md). Errors: [site/actors/docs/errors.md](../site/actors/docs/errors.md).

## State

Ephemeral state is `c.vars`. Durable state is SQLite. The overview is [site/actors/docs/state.md](../site/actors/docs/state.md). The example that stores messages in SQL is [repos/rivet/examples/state](../repos/rivet/examples/state).

| Store | Page | Example |
| --- | --- | --- |
| Raw SQL via `rivetkit/db` | [site/actors/docs/sqlite.md](../site/actors/docs/sqlite.md) | [repos/rivet/examples/sqlite-raw](../repos/rivet/examples/sqlite-raw) |
| Drizzle | [site/actors/docs/sqlite-drizzle.md](../site/actors/docs/sqlite-drizzle.md) | [repos/rivet/examples/sqlite-drizzle](../repos/rivet/examples/sqlite-drizzle) |
| Profiling | [site/actors/docs/sqlite-profiling.md](../site/actors/docs/sqlite-profiling.md) | |
| Schema changes on deploy | [site/docs/versions.md](../site/docs/versions.md) | `onMigrate` and `rivetkit/unstable/migrations` |

Give each schema its own migration table. RivetKit runs `onMigrate` inside a savepoint. Drizzle's generated SQL files are the recommended ladder when the schema changes often. The unreleased changelog in [repos/rivet/CHANGELOG.md](../repos/rivet/CHANGELOG.md) moves raw calls from `ctx.sql` to `ctx.db`.

The old key-value helper and the old state helper are deprecated: [site/actors/docs/deprecated/kv.md](../site/actors/docs/deprecated/kv.md), [site/actors/docs/deprecated/state.md](../site/actors/docs/deprecated/state.md).

External databases remain available when the data is not the actor's private store. [repos/rivet/examples/turso](../repos/rivet/examples/turso) creates a Turso database when the actor is created and deletes it when the actor is destroyed. [repos/rivet/examples/per-tenant-database](../repos/rivet/examples/per-tenant-database) keeps isolation inside actor SQLite instead. [repos/rivet/examples/geo-distributed-database](../repos/rivet/examples/geo-distributed-database) places session actors near the user.

## Time, sleep, and fan-out

Schedules and cron: [site/actors/docs/schedule.md](../site/actors/docs/schedule.md), example [repos/rivet/examples/scheduling](../repos/rivet/examples/scheduling). The guide is [site/guides/cron-jobs.md](../site/guides/cron-jobs.md).

Lifecycle and sleep: [site/actors/docs/lifecycle.md](../site/actors/docs/lifecycle.md). `prevent-sleep` is deprecated: [site/actors/docs/deprecated/prevent-sleep.md](../site/actors/docs/deprecated/prevent-sleep.md). Destroy: [site/actors/docs/destroy.md](../site/actors/docs/destroy.md).

Queues as a first-class actor feature have a deprecated page, [site/actors/docs/deprecated/queues.md](../site/actors/docs/deprecated/queues.md), and a still-runnable demo, [repos/rivet/examples/queue-sandbox](../repos/rivet/examples/queue-sandbox). New multi-step and queue-shaped work belongs in [Workflows](workflows.md). The 2026-02-25 changelog introduced queues and the manual now marks that page deprecated, so check the deprecation page before copying the example into new code.

Forking: [site/actors/docs/forking.md](../site/actors/docs/forking.md). A fork copies SQLite, schedules, and workflow progress and runs `onFork`. The guide for forking subagents is [site/guides/forking-subagents.md](../site/guides/forking-subagents.md).

Metadata, limits, permissions, logging, and appearance:

- [site/actors/docs/metadata.md](../site/actors/docs/metadata.md)
- [site/actors/docs/limits.md](../site/actors/docs/limits.md)
- [site/actors/docs/permissions.md](../site/actors/docs/permissions.md)
- [site/actors/docs/logging.md](../site/actors/docs/logging.md)
- [site/actors/docs/appearance.md](../site/actors/docs/appearance.md)
- [site/actors/docs/performance-monitoring.md](../site/actors/docs/performance-monitoring.md)

## Auth

Actor auth is [site/actors/docs/authentication.md](../site/actors/docs/authentication.md). Platform auth, tokens, and JWT are [site/docs/authentication.md](../site/docs/authentication.md) and [site/docs/jwt.md](../site/docs/jwt.md).

Two examples cover the usual split:

- [repos/rivet/examples/jwt-counter](../repos/rivet/examples/jwt-counter) issues a token scoped to one counter. No signup.
- [repos/rivet/examples/jwt-better-auth](../repos/rivet/examples/jwt-better-auth) lets Better Auth own the login session. RivetKit's `getToken` turns that session into a short-lived actor token. Each user gets a `user` actor.

The guide is [site/guides/authentication.md](../site/guides/authentication.md).

## Testing, debugging, and production

Tests use `setupTest` from `rivetkit/test` with Vitest. Page: [site/actors/docs/testing.md](../site/actors/docs/testing.md).

Debugging and the inspector: [site/actors/docs/debugging.md](../site/actors/docs/debugging.md), platform [site/docs/debugging.md](../site/docs/debugging.md), troubleshooting [site/actors/docs/troubleshooting.md](../site/actors/docs/troubleshooting.md) and [site/docs/troubleshooting.md](../site/docs/troubleshooting.md). Custom inspector tabs are [repos/rivet/examples/inspector-tabs](../repos/rivet/examples/inspector-tabs).

Before production, walk [site/actors/docs/production-checklist.md](../site/actors/docs/production-checklist.md). Design patterns are [site/actors/docs/design-patterns.md](../site/actors/docs/design-patterns.md). The kitchen sink groups the interactive demos in one registry: [repos/rivet/examples/kitchen-sink](../repos/rivet/examples/kitchen-sink).

Native and WASM builds of the SDK are compared in [site/actors/docs/wasm-vs-native-sdk.md](../site/actors/docs/wasm-vs-native-sdk.md). Secure code execution from an actor points at the VM products: [site/actors/docs/secure-code-execution.md](../site/actors/docs/secure-code-execution.md) and [Sandboxes](sandboxes.md).

## Collaboration and games

These examples are the patterns the guides teach. The guide index is [guides.md](guides.md).

| Pattern | Example |
| --- | --- |
| Chat | [repos/rivet/examples/chat-room](../repos/rivet/examples/chat-room), Effect and Rust variants beside it |
| Shared document with Yjs | [repos/rivet/examples/collaborative-document](../repos/rivet/examples/collaborative-document) |
| Shared document with operational transformation | [repos/rivet/examples/collaborative-document-ot](../repos/rivet/examples/collaborative-document-ot) |
| Live cursors | [repos/rivet/examples/cursors](../repos/rivet/examples/cursors) |
| Multiplayer game | [repos/rivet/examples/multiplayer-game](../repos/rivet/examples/multiplayer-game) (no top-level README) |
| Game scaffolds | [repos/rivet/examples/multiplayer-game-patterns](../repos/rivet/examples/multiplayer-game-patterns) |
| Stream top-K | [repos/rivet/examples/stream](../repos/rivet/examples/stream) |
| AI agent on an actor | [repos/rivet/examples/ai-agent](../repos/rivet/examples/ai-agent), plus Effect and Rust |
| AI agent over durable streams | [repos/rivet/examples/experimental-durable-streams-ai-agent](../repos/rivet/examples/experimental-durable-streams-ai-agent) |
| Workflow SDK on actors | [repos/rivet/examples/workflow-sdk](../repos/rivet/examples/workflow-sdk) |

## Integrations authored next to actors

The integrations bundle is [repos/rivet/docs/integrations](../repos/rivet/docs/integrations). Pages cover Daytona, Docker, E2B, Flue, Freestyle, SQLite, Turso, Vercel Eve, and the Workflow SDK. Flue's runtime notes are [repos/rivet/integrations/flue-runtime/README.md](../repos/rivet/integrations/flue-runtime/README.md). The workflow-world integration README is [repos/rivet/integrations/workflow-world/README.md](../repos/rivet/integrations/workflow-world/README.md).

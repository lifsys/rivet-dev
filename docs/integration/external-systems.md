# External systems

Credentials stay in the host process. An actor action, a workflow step, a connector, or a host function may call out. The guest VM, the browser, and the third-party product do not receive the Rivet admin token, the worker's `RIVET_TOKEN`, or the actor's private SQLite database.

Actor-private state is `c.db` from `rivetkit/db`, owned by the actor in `components/rivet`. Everything in this page is for data and traffic that is not that database. How the pieces call each other is [interoperability.md](interoperability.md).

## HTTP

Two Rivet HTTP surfaces exist. Do not mix them.

| Surface | Path | Who may call | Credential |
| --- | --- | --- | --- |
| Gateway | `/gateway/{actor}/...` | Browser or server | Scoped token, `x-rivet-token`, `{actor_id}@{token}`, or `rvt-token` |
| Control plane | `/actors`, `/auth/tokens`, and the other management routes | Server only | `Authorization: Bearer` plus a `namespace` query parameter |

The usual server endpoint is `https://namespace:token@host`, or `RIVET_ENDPOINT` with `RIVET_NAMESPACE` and `RIVET_TOKEN`. Browsers use `RIVET_PUBLIC_ENDPOINT` and a `pk_` token. Self-hosted installs use the same shape. For the default namespace that is `https://default:<admin-token>@your-host`. Never put the admin token in a browser.

A language without an SDK uses those routes. Prefer a client when one exists, because the client handles resolution, retries, token refresh, and the realtime socket. Clients are `rivetkit/client`, `@rivetkit/react`, `@rivetkit/effect`, the Rust `rivetkit` crate, Swift `RivetKitClient`, and the Python client under `components/rivet/rivetkit-python/client`. Specs live in `components/rivet` as `rivetkit-openapi`, `engine/artifacts/openapi.json`, and `rivetkit-asyncapi`. Regenerate the markdown reference with `pnpm docs:gen-api` from that repository.

These HTTP servers are not the gateway:

- Sandbox Agent, in `components/agents/sandbox-agent`, has its own HTTP API and server-sent events. Follow `server/packages/sandbox-agent/src/router.rs` and the published OpenAPI document. Do not prefix those routes with `/gateway`.
- Durable streams, in `components/rivet-durable-streams`, uses `http://127.0.0.1:8642/durable-streams/v1/stream/{name}` when started with `npx @rivet-dev/services dev`. The Cargo contributing server uses `http://127.0.0.1:8787/v1/stream/{name}`. Neither path is the actor gateway.
- Dynamic Apps mounts `appsRouter` on your Node server. Your middleware runs first. The control plane calls your backend at `/api/rivet/*`. Package code is `components/dynamic-apps/packages/dynamic-apps`.

`https://mcp.rivet.dev/mcp` is the operator MCP. It is not the HTTP API your users' data uses.

## JWT and Better Auth

Platform auth and actor auth are different. The published pages are the authentication guide, the JWT page, and the actor authentication page. This file does not add claim names.

`components/rivet/examples/jwt-counter` issues a token scoped to one counter. There is no signup. The browser receives that scoped token and calls the gateway.

`components/rivet/examples/jwt-better-auth` lets Better Auth own the login session. RivetKit's `getToken` turns that session into a short-lived actor token. Each user gets a `user` actor. The Better Auth session stays in your auth system. Only the actor token crosses to the browser. Minting is `POST /auth/tokens` or the SDK helper on the server. The browser never calls `/actors` with the admin token.

The same split applies to any other login system. Your host verifies the user. Rivet receives a scoped token, not the upstream session secret.

## OpenTelemetry

The upstream OpenTelemetry page is the application contract. It instruments actor actions, HTTP handlers, actor-to-actor calls, SQLite operations, and scheduled actions. Workflows use that same tracing surface. The Pi Durable observability guide points at it. Sandbox Agent has a separate observability page for session traffic.

Control plane telemetry sources are `components/rivet/engine/packages/telemetry`. That crate is not the application exporter configuration. Do not put tokens or actor rows into span attributes.

Run the collector in `examples/otel-collector` beside the workers. The wiring is [observability.md](observability.md). `clickhouse-promql-otel-adapter` is a separate repository. It is a PromQL adapter over an OpenTelemetry Collector ClickHouse schema. Actors do not require it. BYOC metric shipping is the upstream page `docs/deploy/byoc/shipping-metrics`, not a second SDK.

## Object storage

The control plane offloads actor data to S3, GCS, or Azure. Recent actor data is on control plane SSDs. Object storage is off the acknowledgement path of a write. Application code does not open that bucket to read or write `c.db`.

An agentOS guest may mount an S3-compatible bucket as a filesystem. The example is `components/agentos/examples/quickstart/s3-filesystem`. The host holds the bucket credentials. The guest sees the mount. Do not store the Rivet admin token or the worker token in that bucket.

OpenOrange uses the same S3-backed actor system for existing Workers. It is a different product from an application bucket. Its tree is `components/open-orange`. Dev, preview, and prod each get their own control-plane bucket. The rule is [object-storage.md](object-storage.md).

## Postgres or Turso

Use Postgres or Turso when the data is not actor-private. That means the rows must outlive the actor, or a caller outside the actor must query across keys with ordinary SQL.

`components/rivet/examples/turso` creates a Turso database when the actor is created and deletes it when the actor is destroyed. The Turso credential stays in the host process. The actor calls Turso. Turso does not receive `c.db` or the Rivet admin token.

`components/rivet/examples/per-tenant-database` keeps the tenant's rows in actor SQLite instead. Prefer that when the company is the actor key and no outside SQL client needs the rows.

`components/durable-object-migrator` moves Durable Object SQLite bytes to Postgres, a filesystem, or Rivet actors. That is a data move, not a runtime. Do not point `c.db` at Postgres. `c.db` remains `rivetkit/db`.

## FoundationDB

FoundationDB is specified in [foundationdb.md](foundationdb.md). This page does not define a FoundationDB API, a key format, or a cluster address. Actor-private state stays in `c.db`. Host credentials stay in the host process. They are not rows this page writes into FoundationDB.

There is no command that builds FoundationDB and `components/rivet` together. See [local.md](../stacks/local.md).

## Webhooks

Incoming webhooks hit your HTTP server, not the actor gateway. The upstream guide is `https://rivet.dev/guides/handle-webhooks`. In that guide, Stripe, GitHub, or Shopify posts to the `/webhooks` route of your server. Your server checks the provider signature, then calls an actor with `getOrCreate(key)` or starts a workflow. The provider never receives a Rivet token. The signing secret stays in the host process.

Outgoing delivery is `https://rivet.dev/guides/webhook-delivery`. The guide uses a workflow so a step that already committed is not repeated on replay. Customer endpoint URLs are data in that workflow. The signing secret for your own callbacks stays in the host process.

Snippet sources for the workflow guides are `components/workflows/examples`. The actor-side host is `components/rivet/examples/workflow-sdk`.

## Slack, Linear, GitHub, and Discord

These are connector guides for Pi Durable, authored in `components/agents` and published upstream.

| Connector | Guide |
| --- | --- |
| Slack | `https://rivet.dev/guides/connect-slack` |
| Linear | `https://rivet.dev/guides/connect-linear` |
| GitHub | `https://rivet.dev/guides/connect-github` |
| Discord | `https://rivet.dev/guides/connect-discord` |

Snippet TypeScript is under `components/agents/examples/docs`. `@rivet-dev/pi` is the actor. It peers on `rivetkit`. The connector token stays in the host process. The chat product does not receive `c.db` or the Rivet admin token. A GitHub webhook is still the incoming-webhook path above. The GitHub connector guide is not a substitute for verifying that signature.

Sandbox Agent can drive a coding agent that itself talks to GitHub inside a full sandbox. That path is `components/agents/sandbox-agent`. Prefer agentOS host functions when the tool only needs an API call. Inject a credential into a full sandbox only when that backend has no host-function path, and do not reuse the Rivet admin token as that credential.

## Trust rule

Credentials stay in the host process. Host functions on `@rivet-dev/agentos` are the supported way to call your own APIs. `secure-exec` does not keep a VM where a secret could hide. Browsers receive a scoped token or a `pk_` token on `RIVET_PUBLIC_ENDPOINT`. Workers and server-side `createClient` hold the private token. The operator MCP, object storage, Postgres, Turso, FoundationDB, webhooks, and chat connectors are outside the actor database, and none of them is a place to put the admin token.

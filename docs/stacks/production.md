# Production stack

Production uses the same actors, workflows, and clients as local development. The control plane is no longer the one embedded by `registry.start()`. You choose who runs that control plane. The worker process is still yours. It only needs outbound access to the control plane. It does not need a public inbound port for actor traffic.

Local development without a token is [local.md](local.md). External databases, object storage, and connectors are [external-systems.md](../integration/external-systems.md). Pair-by-pair rules are [interoperability.md](../integration/interoperability.md).

## Worker configuration

Servers and actor processes use a private endpoint. Either form is valid.

```text
RIVET_ENDPOINT=https://<namespace>:<token>@api.rivet.dev
RIVET_POOL=default
RIVET_NODE_VERSION=<integer that increases each deploy>
```

The split form is `RIVET_ENDPOINT` plus `RIVET_NAMESPACE` and `RIVET_TOKEN`. `RIVET_POOL` defaults to `default`. The pool must already exist in the namespace. `RIVET_NODE_VERSION` is a number. Without it, every process reports version 1 and placement spreads across the pool.

Browsers do not receive that block. They receive `RIVET_PUBLIC_ENDPOINT` with a `pk_` token. The secret token, including an `sk_` token and any admin token, stays on the worker and on other servers you control. Never put the admin token in a browser.

Self-hosted installs use the same URL shape with your host. For the default namespace that is `https://default:<admin-token>@your-host`.

Add capacity by running more workers in the same namespace and pool. When a worker stops, its actors sleep and wake on another connected worker. Keep spare capacity so wakes succeed during a restart. The platform pages call this process a node. The agents authoring contract calls it a worker. The code is the same `registry.start()` from `rivetkit` in `components/rivet`.

The worker still runs the in-process products. `@rivet-dev/workflows` shares the registry. `@rivet-dev/pi` peers on `rivetkit` and is registered there. `@rivet-dev/agentos` and `secure-exec` run VMs inside the worker, with credentials in host functions. `@rivet-dev/dynamic-apps` mounts `appsRouter` on your Node server, and the control plane calls `/api/rivet/*` on that server. `@rivet-dev/sandbox-adapter` must not import `rivetkit`. It can run in the worker or in a service that has no actors. Sandbox Agent runs inside the sandbox, in `components/agents/sandbox-agent`, and its HTTP API is not the actor gateway.

Durable streams are not the actor gateway. On RivetKit 2.3.12 or later the component README says the TypeScript runtime already serves them. A standalone server uses port 8642 for `npx @rivet-dev/services dev`, or port 8787 for the Cargo contributing server. Do not publish either of those local ports as the actor endpoint.

## Versions and drain

Inside a pool, new and waking actors are placed only on the newest `RIVET_NODE_VERSION` that still has a connected process. Actors already running on the old version stay there until that process stops. A version whose processes have all disconnected is ignored, so a failed deploy does not block placement.

`drain_on_version_upgrade` is a pool setting, not an environment variable. It also stops actors that never sleep, after `actor_eviction_delay`, paced by `actor_eviction_period` and `actor_eviction_rate`. Rivet does not exit your process. Your orchestrator does. If every process of the new version disconnects, the drain stops and the older processes serve again.

Schema changes go through `onMigrate` or Drizzle and must tolerate mixed versions during the rollout. Give each schema its own migration table. Workflow history stays compatible. Do not reorder or rename a `ctx.step` that in-flight runs have recorded unless a version gate sends those runs down a different function. RivetKit owns that schema. The change belongs in `components/rivet`, then `@rivet-dev/workflows` may call it.

Upgrade a self-hosted control plane before you upgrade RivetKit. A newer SDK can depend on protocol changes an older control plane cannot read.

Store keys. Keyed actor ids change in a Rivet 2 to 3 migration. Lookups by key still work. A saved id returns `actor.not_found` after the move. An actor with no key keeps its id. Upgrade Rivet 2 to 2.3.33 or later before that migration, and point actor-to-actor clients at Rivet 3 during the move.

## Public and private tokens

| Token | Where it lives | What it may call |
| --- | --- | --- |
| Private endpoint token, or self-hosted admin token | Worker process and server-side `createClient` | Registration, `/actors`, `/auth/tokens` |
| `pk_` on `RIVET_PUBLIC_ENDPOINT` | Browser | Gateway `/gateway/{actor}/...` only |
| Scoped token from `POST /auth/tokens` or `getToken` | Browser, after your auth | The actors that token lists |

Better Auth, or any other login system, stays in the host. `getToken` exchanges a verified session for a short-lived actor token. The example is `components/rivet/examples/jwt-better-auth`. The session secret never becomes `RIVET_TOKEN`.

An unreleased control plane changelog requires explicit auth configuration before an upgrade:

```yaml
auth:
  admin_token: "${RIVET_ADMIN_TOKEN}"
```

JWT verification is on by default. The issuer comes from the leader datacenter `public_url`. `accepted_issuers` covers an overlap. `issuer_generation` advances when that URL changes. `auth.insecure_allow_unauthenticated` restores unauthenticated actor management, and the admin token is still required. Do not ship that token to a browser to get around the flag.

## Rivet Cloud

Rivet Cloud is the managed control plane, described as dedicated clusters on AWS or GCP. The usual host in `RIVET_ENDPOINT` is `api.rivet.dev`. The dashboard is `https://dashboard.rivet.dev`.

You can run actor workers on Cloud compute or on your own machines. Cloud compute runs your image as actor nodes on your cluster. Those workers still connect outbound. They still use `RIVET_NODE_VERSION` and a private token. Browsers still use a separate public token.

Published pages are `https://rivet.dev/docs/deploy/cloud` and `https://rivet.dev/docs/deploy/cloud/compute`.

Preview deployments on Vercel can take a namespace per preview from `components/preview-namespace-action`. That action creates a namespace. It does not replace the public and private token split, and it does not create a bucket. Dev, preview, and prod still use separate buckets, as [object-storage.md](../integration/object-storage.md) specifies. Worker traces go to the collector in [examples/otel-collector](../../examples/otel-collector).

## Bring your own cloud

BYOC runs the control plane in your VPC. Rivet operates it. The operator connects outbound to Rivet Cloud, so there is no inbound management connection. Access to the data path can be public HTTPS or private. The dashboard is included.

Actor workers can run on Kubernetes, ECS, Cloud Run, and similar. They need outbound access to the control plane in the VPC. They do not need to accept actor traffic from the internet. Clients still enter through the control plane.

Published pages:

- `https://rivet.dev/docs/deploy/byoc`
- `https://rivet.dev/docs/deploy/byoc/quickstart`
- `https://rivet.dev/docs/deploy/byoc/architecture`
- `https://rivet.dev/docs/deploy/byoc/configuration`
- `https://rivet.dev/docs/deploy/byoc/credentials`
- `https://rivet.dev/docs/deploy/byoc/shipping-metrics`

Read the credentials page before inventing a second secret store. Host application credentials stay in the worker. They are not the Rivet admin token. BYOC metric shipping is that last page. It is not the application OpenTelemetry page, which remains `https://rivet.dev/docs/tracing`.

Object storage for the control plane is S3, GCS, or Azure inside the account BYOC is configured to use. Workers do not serve that bucket.

## Self-host

The README and the architecture page link to `https://www.rivet.dev/docs/deploy/self-host/control-plane/` and to per-platform node guides. On 2026-11-29 those URLs returned 404. Do not invent a compose file from the link titles.

What is public instead:

- The workflows manual lists the same platform choices. It is a map, not a compose file.
- The 2026-11-24 changelog is the self-host announcement, titled as self-hosting on any cloud with Alchemy. Read it before writing a deployment. The handbook copy of the deploy notes is `docs/knowledge/library/deploy.md`.
- `components/rivet` has `just docker-build`, which builds `docker/engine/Dockerfile` target `engine-full` and tags `rivetdev/engine:local`.
- `just docker-run` and `just docker-stop` point at `self-host/control-plane/docker-compose/docker-compose.yml`. That path is not in the `main` tree at commit `a9bcdb1`. Treat those two recipes as stale.
- `template-railway`, `template-vercel`, `template-freestyle`, `template-aws-ecs`, and `template-railway-multiregion` are starter applications. They are not the control plane.

Until that manual is published again, the operable public paths are Rivet Cloud, BYOC, and the Alchemy changelog. Local `registry.start()` is for development, not a production control plane.

A self-hosted control plane is still upgraded before RivetKit. Workers in that deployment still need only outbound access. Public and private tokens stay separate.

## Deploy check

Confirm these before traffic moves.

- The pool exists in the namespace.
- `RIVET_NODE_VERSION` increases with the deploy.
- `drain_on_version_upgrade` is set only if actors that never sleep must move, and the orchestrator actually stops the old processes.
- Browser configuration is `RIVET_PUBLIC_ENDPOINT` with a `pk_` or scoped token. The admin token is absent from that bundle.
- Workers have outbound access and no dependency on an inbound actor port.
- Schema changes tolerate mixed versions.
- Stored actor identity for keyed actors is the key, not a Rivet 2 id.
- A self-hosted control plane is already on the version the SDK expects.
- Connector and database credentials are in the host process, not in the guest and not in the browser.

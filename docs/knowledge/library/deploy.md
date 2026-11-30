# Deploy, identity, and operations

Every deployment runs the same control plane. What changes is who operates it, and where the processes that run your actors live. The README table in [repos/rivet/README.md](../repos/rivet/README.md) is the publisher's split: local and self-host, Rivet Cloud, and BYOC.

## Local

No endpoint. `registry.start()` starts a control plane on the machine. Use this for development and for `rivetkit/test`. The endpoints page says so: [site/docs/endpoints.md](../site/docs/endpoints.md).

The CLI page is [site/docs/cli.md](../site/docs/cli.md). The usual invocation is `npx @rivetkit/cli`.

## Production endpoint

```text
RIVET_ENDPOINT=https://<namespace>:<token>@api.rivet.dev
RIVET_POOL=default
RIVET_NODE_VERSION=<integer that increases each deploy>
```

Browsers receive `RIVET_PUBLIC_ENDPOINT` with a `pk_` token. Servers and actor processes use the secret token. The full variable list is [site/docs/environment-variables.md](../site/docs/environment-variables.md). Actor-scoped variables are [site/actors/docs/environment-variables.md](../site/actors/docs/environment-variables.md).

The process needs outbound access to the control plane. It does not need an inbound port for actor traffic. Add capacity by running more copies in the same namespace and pool. When a process stops, its actors sleep and wake elsewhere. Keep spare capacity so wakes succeed during a restart. Page: [site/docs/nodes.md](../site/docs/nodes.md). The authoring contract calls these processes workers. The page calls them nodes.

## Namespaces, pools, regions, status

| Topic | Page |
| --- | --- |
| Namespaces | [site/docs/namespaces.md](../site/docs/namespaces.md) |
| Pools | [site/docs/pool-configuration.md](../site/docs/pool-configuration.md) |
| Nodes or workers | [site/docs/nodes.md](../site/docs/nodes.md) and [site/docs/workers.md](../site/docs/workers.md) |
| Regions | [site/docs/regions.md](../site/docs/regions.md) |
| Statuses | [site/docs/statuses.md](../site/docs/statuses.md) |
| Versions and drains | [site/docs/versions.md](../site/docs/versions.md) |
| Connect | [site/docs/connect.md](../site/docs/connect.md) |
| Tracing | [site/docs/tracing.md](../site/docs/tracing.md) |
| Troubleshooting | [site/docs/troubleshooting.md](../site/docs/troubleshooting.md) |
| Benchmark method | [site/docs/benchmarking.md](../site/docs/benchmarking.md) |

`RIVET_NODE_VERSION` is how a rolling deploy stops placing new actors on the old processes. `drain_on_version_upgrade` also moves actors that never sleep, paced by the pool's eviction settings. Details and the SQLite migration ladder are in [Architecture](architecture.md) and [site/docs/versions.md](../site/docs/versions.md).

Preview deployments on Vercel can get a namespace per preview from [preview-namespace-action](../repos/preview-namespace-action/README.md).

## Rivet Cloud

Cloud is the managed control plane, described as dedicated clusters on AWS or GCP. You can run actor processes on Cloud compute or bring your own. Pages:

- [site/docs/deploy/cloud.md](../site/docs/deploy/cloud.md)
- [site/docs/deploy/cloud/compute.md](../site/docs/deploy/cloud/compute.md)

The dashboard is `https://dashboard.rivet.dev`. The launch note is [site-html/changelog/2025-10-09-rivet-cloud-launch.md](../site-html/changelog/2025-10-09-rivet-cloud-launch.md). Compute as a named offering is [site-html/changelog/2026-06-17-introducing-rivet-compute.md](../site-html/changelog/2026-06-17-introducing-rivet-compute.md).

## Bring Your Own Cloud

BYOC runs Rivet Enterprise Edition inside your VPC. Rivet operates it. The operator connects outbound to Rivet Cloud, so there is no inbound management connection. Access can be public HTTPS or private. The dashboard is included. Actor processes can run on Kubernetes, ECS, Cloud Run, and similar.

Pages copied as markdown:

- [site/docs/deploy/byoc.md](../site/docs/deploy/byoc.md)
- [site/docs/deploy/byoc/quickstart.md](../site/docs/deploy/byoc/quickstart.md)
- [site/docs/deploy/byoc/architecture.md](../site/docs/deploy/byoc/architecture.md)
- [site/docs/deploy/byoc/configuration.md](../site/docs/deploy/byoc/configuration.md)
- [site/docs/deploy/byoc/credentials.md](../site/docs/deploy/byoc/credentials.md)
- [site/docs/deploy/byoc/shipping-metrics.md](../site/docs/deploy/byoc/shipping-metrics.md)

The launch note is [site-html/changelog/2026-09-15-introducing-rivet-byoc.md](../site-html/changelog/2026-09-15-introducing-rivet-byoc.md).

## Self-host

The README and the architecture page link to `https://www.rivet.dev/docs/deploy/self-host/control-plane/` and to per-platform node guides (Docker Compose, Kubernetes, a VM, Hetzner, AWS ECS, Railway, Render). On 2026-11-29 those URLs returned 404. The fetches are recorded in `manifest.json`. Do not invent the missing pages from the link titles.

What is public instead:

- The workflows manual's deploy section, inside [site-html/workflows/docs.md](../site-html/workflows/docs.md), names the same platforms: fully managed, bring your own compute, full self-hosting, Docker Compose, Kubernetes, a virtual machine, Hetzner, AWS ECS, Railway, and Render. That section is a map of choices, not a compose file.
- The 2026-11-24 changelog, [site-html/changelog/2026-11-24-self-host-rivet-on-any-cloud-with-alchemy.md](../site-html/changelog/2026-11-24-self-host-rivet-on-any-cloud-with-alchemy.md), is the publisher's current self-host announcement. Read that extract before writing a deployment.
- An earlier Railway note is [site-html/changelog/2025-10-01-railway-selfhost.md](../site-html/changelog/2025-10-01-railway-selfhost.md).
- The repo `justfile` has `docker-build`, which builds `docker/engine/Dockerfile` target `engine-full` and tags `rivetdev/engine:local`. It also has `docker-run` and `docker-stop`, which point at `self-host/control-plane/docker-compose/docker-compose.yml`. That path is not in the `main` tree at commit `a9bcdb1`. A sparse checkout of `self-host` failed because git does not know the path. Treat the recipe as stale relative to that commit.
- Templates exist for Railway, Vercel, Freestyle, AWS ECS, and multi-region Railway. They were not copied. They are starter applications.

Until the self-host manual is published again, the operable public paths are local development, Rivet Cloud, and BYOC, plus the Alchemy changelog for a self-managed cluster.

The unreleased changelog also requires explicit auth configuration before an upgrade:

```yaml
auth:
  admin_token: "${RIVET_ADMIN_TOKEN}"
```

JWT verification is on by default. The issuer comes from the leader datacenter `public_url`. `accepted_issuers` covers an overlap, and `issuer_generation` advances when the leader URL changes. `auth.insecure_allow_unauthenticated` restores unauthenticated actor management. The admin token is still required. The text is [repos/rivet/CHANGELOG.md](../repos/rivet/CHANGELOG.md).

## Upgrades

Upgrade a self-hosted control plane before RivetKit. The versions page says a new RivetKit release may depend on protocol changes an older control plane cannot read. The linked upgrades manual 404s with the rest of `docs/deploy/self-host/`.

Rivet 2 to Rivet 3 is a live migration, not a flag day. The procedure, ratios, and the keyed-actor ID change are [site/docs/migrating-from-v2.md](../site/docs/migrating-from-v2.md) and [Architecture](architecture.md). Upgrade Rivet 2 to 2.3.33 or later first. The 2.3 introduction note is [site-html/changelog/2026-06-15-introducing-rivet-2-3.md](../site-html/changelog/2026-06-15-introducing-rivet-2-3.md). The Rivet 3 preview note is [site-html/changelog/2026-10-26-introducing-rivet-3-0-preview.md](../site-html/changelog/2026-10-26-introducing-rivet-3-0-preview.md).

## Identity

| Topic | Page |
| --- | --- |
| Authentication | [site/docs/authentication.md](../site/docs/authentication.md) |
| JWT | [site/docs/jwt.md](../site/docs/jwt.md) |
| Actor authentication | [site/actors/docs/authentication.md](../site/actors/docs/authentication.md) |
| Token create and inspect | [site/docs/api/tokens/create.md](../site/docs/api/tokens/create.md), [site/docs/api/tokens/inspect.md](../site/docs/api/tokens/inspect.md) |
| Guide | [site/guides/authentication.md](../site/guides/authentication.md) |

Issue scoped tokens to browsers. Keep the admin token on the control plane and on the processes that register as nodes.

## Observability

OpenTelemetry for actors and workflows is [site/docs/tracing.md](../site/docs/tracing.md). The launch note is [site-html/changelog/2026-09-23-introducing-opentelemetry-for-rivet-actors-and-workflows.md](../site-html/changelog/2026-09-23-introducing-opentelemetry-for-rivet-actors-and-workflows.md). Actor logging, including Pino, is [site/actors/docs/logging.md](../site/actors/docs/logging.md). SQLite profiling is [site/actors/docs/sqlite-profiling.md](../site/actors/docs/sqlite-profiling.md). The inspector example is [repos/rivet/examples/inspector-tabs](../repos/rivet/examples/inspector-tabs).

BYOC metric shipping has its own page: [site/docs/deploy/byoc/shipping-metrics.md](../site/docs/deploy/byoc/shipping-metrics.md). A related public tool, not vendored, is `clickhouse-promql-otel-adapter`.

## Production checklist

Walk [site/actors/docs/production-checklist.md](../site/actors/docs/production-checklist.md) before a deploy. Then confirm:

- The pool exists in the namespace.
- `RIVET_NODE_VERSION` increases with the deploy.
- Schema changes go through `onMigrate` or Drizzle and tolerate mixed versions during the rollout.
- Clients that store actor IDs store keys for keyed actors.
- Browser tokens are scoped.
- A self-hosted control plane is upgraded before the SDK.

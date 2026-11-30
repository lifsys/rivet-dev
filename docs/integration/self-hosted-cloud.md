# Running Rivet on your own cloud

This page is a target architecture for running Rivet on infrastructure you operate. It is not a Compose file, and it is not a Kubernetes manifest. Those artifacts are not in the Rivet tree at the studied commit. Public self-host manuals were not available on the day this page was written.

The same control plane model is used everywhere. What changes is who runs it, and where the processes that execute your actors live.

## Three units you deploy

You deploy three units.

Object storage is S3, GCS, or Azure. The control plane offloads actor data there. Published architecture keeps recent actor data on SSDs in the control plane. Object storage is off the acknowledgement path of a write. Create the bucket and its credentials before you start the control plane that will use them.

The control plane places each actor, wakes a sleeping actor, and routes HTTP and WebSocket traffic. Clients talk to the control plane. They do not open a connection to the process that currently holds the actor. An actor keeps its address when it moves.

A pool of worker processes runs your program. Each worker calls `registry.start()`. Workers need no inbound actor port. They need outbound access to the control plane. Add capacity by running more workers in the same namespace and pool. When a worker stops, its actors sleep and can wake on another connected worker. Platform pages call this process a node. The authoring contract calls it a worker. Both names are the same role.

## What is already published

Four public paths exist today. Only the last one is an announcement rather than a manual.

Local development starts an embedded control plane inside `registry.start()`. No endpoint is required. Tests use the same local plane through `rivetkit/test`.

Rivet Cloud is the managed control plane. You can run actor processes on Cloud compute or on machines you already operate. The workers still only need outbound access to that control plane.

Bring Your Own Cloud is Rivet Enterprise Edition in your VPC. Rivet operates it. The operator reaches Rivet Cloud over an outbound connection, so there is no inbound management connection. Access to your actors can be public HTTPS or private. The dashboard is included. Actor processes can run on Kubernetes, ECS, Cloud Run, and similar hosts. The handbook chapter [Deploy, identity, and operations](../knowledge/library/deploy.md) points at the published BYOC pages.

The Alchemy announcement is dated 2026-11-24. The changelog title is Alchemy support for self-hosting Rivet on your own cloud. The catalog summary says it deploys the control plane and your actors to your own AWS, GCP, Kubernetes, Fly, or Hetzner account, declared in TypeScript next to the app. That post is the public announcement. The program itself is not in this tree. Do not treat the announcement as a Compose file.

The endpoint shape for a worker, and for a server-side client that must administer a namespace, is `https://namespace:token@host`. On a self-hosted plane the token in that URL is the admin token. For the default namespace the documented form is `https://default:<admin-token>@your-host`. Browsers do not use that URL. They receive a scoped public token.

An admin token is required. The unreleased changelog in the Rivet tree, which is newer than the 2026-11-24 post, requires explicit auth configuration before an upgrade:

```yaml
auth:
  admin_token: "${RIVET_ADMIN_TOKEN}"
```

That unreleased note turns JWT verification on by default. The issuer comes from the leader datacenter `public_url`. `accepted_issuers` covers an overlap while you change that URL, and `issuer_generation` advances when the leader URL changes. `auth.insecure_allow_unauthenticated` restores unauthenticated actor management. The admin token is still required. Treat that text as pending notes in `CHANGELOG.md` at the studied commit, not as a published release.

## What is not in the tree

At commit `a9bcdb1`, `self-host/control-plane/docker-compose/docker-compose.yml` is not in the Rivet tree. The justfile recipes `docker-run` and `docker-stop` name that missing path. A sparse checkout of `self-host` failed because git does not know the path. Treat those two recipes as stale relative to that commit.

Public URLs under `https://www.rivet.dev/docs/deploy/self-host/` returned 404 on 2026-11-29. That includes the control-plane page and the per-platform node guides linked from the product README. The linked upgrades manual returned 404 with them.

This page does not fabricate a Compose file or Kubernetes manifests to fill that gap.

The justfile recipe `docker-build` is present. It builds `docker/engine/Dockerfile` with target `engine-full` and tags the image `rivetdev/engine:local`. The command recorded from that recipe is `docker build -f docker/engine/Dockerfile --target engine-full -t rivetdev/engine:local .`. That is a build. This page does not invent runtime flags for the image.

Until a self-host manual is published again, the operable public paths are local development, Rivet Cloud, and BYOC, plus the Alchemy changelog if you are following that announcement on its own terms.

## Build-out order

Bring the pieces up in this order.

1. Create the object bucket and the credentials the control plane will use to reach it.
2. Start the control plane with an explicit admin token. The unreleased changelog still requires that token when `auth.insecure_allow_unauthenticated` is set.
3. Create one namespace on that control plane.
4. Create one pool named `default` in that namespace. `RIVET_POOL` defaults to `default`. The pool must exist before a worker connects.
5. Deploy workers with `RIVET_ENDPOINT` set to `https://namespace:token@host`. Set `RIVET_NODE_VERSION` to an integer and increase it on each worker deploy. New and waking actors are placed on the newest version that still has a connected worker. Raising the integer does not upgrade the control plane, and it does not upgrade any database outside Rivet.
6. Point clients at the control plane with scoped tokens. Keep the admin token on the control plane and on the workers that register. Do not give that token to a browser.
7. Observe the system with OpenTelemetry. Rivet instruments actor actions, HTTP handlers, actor-to-actor calls, SQLite operations, and scheduled actions. Run the collector in [examples/otel-collector](../../examples/otel-collector) beside the workers. The wiring is [observability.md](observability.md).

Upgrade a self-hosted control plane before you upgrade RivetKit. A newer SDK can depend on protocol changes an older control plane cannot read.

## OpenOrange, when the program is already a Worker

OpenOrange is imported at [components/open-orange](../../components/open-orange). It runs an existing Cloudflare Workers program, including Durable Objects, unchanged on AWS, GCP, Azure, or your own servers. The landscape note in the handbook says its storage story uses the same S3-backed actor system. Its bucket is still `object_storage` for that product. It is not the per-environment application bucket in [object-storage.md](object-storage.md).

Recommend OpenOrange when the program is already a Cloudflare Worker and the goal is to run that program on your cloud without a rewrite. New programs should be actors. Write them against [components/rivet](../../components/rivet) and run them as workers that call `registry.start()`. Do not start a new program as a Worker so that OpenOrange can host it.

## Target diagram

Solid boxes in the first group are the units you deploy, plus the clients that call the control plane. Dashed boxes are not published in this tree. Nothing in the dashed group is a file you can apply from commit `a9bcdb1`.

```mermaid
flowchart TB
  subgraph target ["Target you deploy"]
    clients["Clients with scoped tokens"]
    workers["Worker pool running registry.start"]
    plane["Control plane with an explicit admin token"]
    objects["Object storage: one bucket per environment"]
    orange["OpenOrange for an existing Worker"]
    clients --> plane
    workers -->|"outbound only, no inbound actor port"| plane
    plane -->|"offloaded actor data"| objects
  end
  subgraph missing ["Not published in this tree"]
    compose["self-host Compose file and Kubernetes manifests"]
    alchemy["Alchemy program from the 2026-11-24 changelog"]
  end
  compose -.-> plane
  alchemy -.-> plane
```

The dashed edges are not a wiring diagram. They mark which unpublished box is about which published role. The Compose path and the Kubernetes guides would have described how to run the control plane, and they are absent. The Alchemy box is the 2026-11-24 announcement, not a program checked into this monorepo. OpenOrange is [components/open-orange](../../components/open-orange). Use it for an existing Cloudflare Workers program. `docker-build` can produce `rivetdev/engine:local`. It is a build recipe, not a runtime manifest, so it is not drawn as a fourth unit.

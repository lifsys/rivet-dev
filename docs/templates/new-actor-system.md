# Start a new actor system

Use this procedure to add a system to this monorepo. The sketch to copy is `examples/composed-agent`. The manual map, while you still need prose, is `docs/knowledge/library/actors.md` and `docs/knowledge/library/deploy.md`.

Do not fork `components/rivet` unless you are changing the control plane. Application actors belong in an application package. The engine, placement, and storage crates are not that package.

## 1. Choose the isolation key

Decide the unit that gets its own actor before you write code. One actor exists per key. Use a string array. Typical parts are tenant, user, document, or agent, from broader scope to narrower scope.

Store the key. Do not store a keyed actor id as if it were stable. A keyed actor receives a new id in a Rivet 2 to Rivet 3 move, and lookup by key still finds it.

Do not build the key by interpolating user data into one string. A delimiter inside user data breaks the address. Pass the same string array from every client language to `getOrCreate`.

## 2. Decide where each piece of state lives

Use three places, and do not mix their jobs.

Actor SQLite is the default for state that belongs to one key. Messages, transcripts, tenant rows, and the records a schedule must read live here. Each actor has its own database. It moves with the actor. Create tables in `onMigrate`. RivetKit runs that hook inside a savepoint. Prefer raw SQL for a small table and Drizzle when the schema will change often. Give each schema its own migration table.

Object storage holds large files and blobs that you do not query as SQL, and it is the control plane's durable copy of actor data. Your application objects are artifacts you address yourself, such as a generated file that should not be a SQL row. The control plane bucket is not your schema. Rivet 3 needs an object store for that bucket (S3, GCS, Azure Blob, or an S3-compatible store such as MinIO or R2). A filesystem backend exists for one machine. You do not write the control plane's object layout from an application actor.

FoundationDB is not an application database in a new system. Rivet 3 does not require FoundationDB, Postgres, or NATS. An object storage bucket is the control plane dependency. FoundationDB appears in older Rivet 2 deployments and in engine notes about a hot tier. Do not run a cluster for tenant rows. If a deployment still selects that tier, the change belongs in `components/rivet`, and only because you are changing the control plane.

Ephemeral data that can be rebuilt on wake stays in `c.vars`. It dies when the actor sleeps.

## 3. Add the actor in an application package

Copy `examples/composed-agent` into the package that owns the product, or write the actor beside that package's server entry. Do not put the new actor under `components/rivet`.

Define it with `actor` from `rivetkit` and `db` from `rivetkit/db`. Export one registry from `setup({ use: { ... } })`. Call `registry.start()` once, from the process entry, not from a module that tests also import.

A workflow from `@rivet-dev/workflows` is still an actor. That package re-exports RivetKit. Import its `setup` when you add a workflow, and pass the plain actor and the workflow in the same `use` map. Do not start a second runtime. RivetKit owns the workflow history schema. Do not invent a private migration for it in the workflows package.

## 4. Connect with createClient

Import `createClient` from `rivetkit/client`. Pass `typeof registry` so action names stay typed.

```ts
import { createClient } from "rivetkit/client";
import type { registry } from "./server";

const client = createClient<typeof registry>();
const assistant = client.assistant.getOrCreate(["tenant", "user"]);
const count = await assistant.sendMessage("hello");
```

Locally, no endpoint is required. `registry.start()` runs a control plane on the machine.

In production, the actor process and any server-side client use `RIVET_ENDPOINT`, `RIVET_NAMESPACE`, and `RIVET_TOKEN`, or one URL of the form `https://<namespace>:<token>@api.rivet.dev`. `RIVET_POOL` defaults to `default` and is a property of the process that runs actors. The pool must exist before that process connects. Do not put the secret token in a browser.

Other languages use their own client against the same key. React uses `@rivetkit/react`. A caller with no SDK uses the gateway HTTP API. Keep the key encoding identical.

## 5. Add tests with rivetkit/test

Use Vitest. Import `setupTest` from `rivetkit/test`. Pass the Vitest context and your registry. The helper starts the registry and disposes the client when the test finishes.

```ts
import { expect, test } from "vitest";
import { setupTest } from "rivetkit/test";
import { registry } from "./server";

test("sendMessage stores a row", async (testCtx) => {
  const { client } = await setupTest(testCtx, registry);
  const assistant = client.assistant.getOrCreate(["tenant", "user"]);
  const count = await assistant.sendMessage("hello");
  expect(count).toBe(1);
});
```

Give each test its own key when tests must not share rows. SQLite writes persist for the life of that test. Vitest fake timers do not advance Rivet schedules. Poll a short schedule instead of sleeping for an exact delay.

## 6. Set RIVET_NODE_VERSION before the first production deploy

Set `RIVET_NODE_VERSION` to an integer on every actor process before the first production deploy. Increase it on every deploy.

Inside a pool, new and waking actors are placed only on the newest version that still has a connected process. Actors already running on the old version stay there until that process stops. A version whose processes have all disconnected is ignored, so a failed deploy does not block placement.

Without the variable, every process reports version 1 and placement spreads across the pool. Rivet does not exit your process. Your orchestrator does. `drain_on_version_upgrade` on the pool also moves actors that never sleep, after the pool eviction delay.

If you self-host the control plane, upgrade it before you upgrade RivetKit. A newer SDK can depend on protocol changes an older control plane cannot read. Schema changes still go through `onMigrate` or Drizzle and must tolerate mixed versions during the rollout.

## 7. Issue scoped tokens for browsers

Browsers and other untrusted clients use the gateway with a scoped token. The control plane admin token lists, creates, and destroys actors and stays on the server and on the processes that register as nodes.

Issue the scoped token on your backend with the admin credential. The HTTP form is `POST /auth/tokens`. Return only that token to the browser. Scope a per-user actor to the actor that user may touch, not to every actor in the namespace. Duration is seconds.

A public endpoint for a page that does not need a per-user grant uses `RIVET_PUBLIC_ENDPOINT` with a `pk_` token. Never ship an `sk_` token or the admin token. The browser does not call `/actors` with the admin credential.

Two upstream examples show the split once `components/rivet` is present. `components/rivet/examples/jwt-counter` scopes a token to one actor. `components/rivet/examples/jwt-better-auth` lets the login session stay outside Rivet and turns it into a short-lived actor token.

## Examples to open

Real actors live in `components/rivet/examples`. Open these before you invent a shape.

| Example | What it is for |
| --- | --- |
| `components/rivet/examples/hello-world` | The smallest actor, registry, and client. |
| `components/rivet/examples/per-tenant-database` | One actor and one SQLite database per tenant. |
| `components/rivet/examples/ai-agent` | A message loop that calls a model. Copy this only when you are ready to own that loop. |
| `components/rivet/examples/scheduling` | Wake an actor at a time or on a cron. |
| `components/rivet/examples/sqlite-drizzle` | Typed SQLite when `onMigrate` with raw SQL is no longer enough. |

For an agent on top of this system, follow `docs/templates/new-agent.md`.

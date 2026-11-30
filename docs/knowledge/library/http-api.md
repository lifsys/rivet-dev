# HTTP API

Everything the RivetKit client does is HTTP. The reference exists so a language without an SDK, a curl script, or a platform integration can call the same actors. The overview is [site/docs/api.md](../site/docs/api.md). Source MDX is [repos/rivet/docs/api](../repos/rivet/docs/api). Regenerate it from the repo with `pnpm docs:gen-api` (`scripts/docs/gen-api-reference.mjs`). `pnpm docs:check-api` fails if the generated pages drift.

Self-hosted callers use the host from `RIVET_ENDPOINT`. Rivet Cloud callers use the host in that same variable, commonly `api.rivet.dev`.

## Two surfaces

| | Gateway | Control plane |
| --- | --- | --- |
| Prefix | `/gateway/{actor}/...` | `/actors`, `/auth/tokens`, and the management routes |
| Purpose | Call a running actor | List, create, destroy, sleep, reschedule, issue tokens |
| Authentication | `x-rivet-token`, `{actor_id}@{token}` in the path, or `rvt-token` | `Authorization: Bearer` plus a `namespace` query parameter |
| From a browser | Yes, with a scoped token | No |

Most applications only need the gateway. The client resolves name and key on each gateway request, so you rarely create actors through the control plane first.

## Client method to HTTP

| Client | HTTP |
| --- | --- |
| `client.counter.getOrCreate(["my-counter"]).increment(1)` | `POST /gateway/counter/action/increment` with `rvt-method=getOrCreate` and `rvt-key=my-counter` |
| `handle.fetch("/path", init)` | `ANY /gateway/{actor}/request/path` |
| `handle.connect()` | WebSocket `GET /gateway/{actor}/connect` |
| Action on that socket | `ActionRequest` |
| `conn.on("countChanged", cb)` | `SubscriptionRequest` |
| `handle.webSocket("/path")` | WebSocket `GET /gateway/{actor}/websocket/path` |
| `handle.resolve()` | `PUT /actors` |
| `client.counter.create(["key"])` | `POST /actors` |
| `handle.issueToken()` | `POST /auth/tokens` |

Each row has a page. The pages below are the local snapshots.

### Gateway

- [site/docs/api/gateway/call-action.md](../site/docs/api/gateway/call-action.md)
- [site/docs/api/gateway/connect.md](../site/docs/api/gateway/connect.md)
- [site/docs/api/gateway/health.md](../site/docs/api/gateway/health.md)
- [site/docs/api/gateway/metadata.md](../site/docs/api/gateway/metadata.md)
- [site/docs/api/websockets.md](../site/docs/api/websockets.md)
- [site/docs/api/actor-routing.md](../site/docs/api/actor-routing.md)
- [site/docs/api/actor-keys.md](../site/docs/api/actor-keys.md)

The overview links a `gateway/request` page for raw `handle.fetch`. That URL returned 404 as a separate markdown page on the retrieval date. The overview still describes the route as `ANY /gateway/{actor}/request/path`. Confirm the route in [site/docs/api.md](../site/docs/api.md) and in `rivetkit-openapi` on GitHub before depending on a path this mirror does not contain as its own file.

### Actors

- [site/docs/api/actors/create.md](../site/docs/api/actors/create.md)
- [site/docs/api/actors/get-or-create.md](../site/docs/api/actors/get-or-create.md)
- [site/docs/api/actors/list.md](../site/docs/api/actors/list.md)
- [site/docs/api/actors/list-names.md](../site/docs/api/actors/list-names.md)
- [site/docs/api/actors/sleep.md](../site/docs/api/actors/sleep.md)
- [site/docs/api/actors/destroy.md](../site/docs/api/actors/destroy.md)
- [site/docs/api/actors/reschedule.md](../site/docs/api/actors/reschedule.md)
- [site/docs/api/actors/fork.md](../site/docs/api/actors/fork.md)

### Tokens, namespaces, pools, control plane

- [site/docs/api/authentication.md](../site/docs/api/authentication.md)
- [site/docs/api/tokens/create.md](../site/docs/api/tokens/create.md)
- [site/docs/api/tokens/inspect.md](../site/docs/api/tokens/inspect.md)
- [site/docs/api/namespaces/create.md](../site/docs/api/namespaces/create.md)
- [site/docs/api/namespaces/list.md](../site/docs/api/namespaces/list.md)
- [site/docs/api/namespaces/archive.md](../site/docs/api/namespaces/archive.md)
- [site/docs/api/pools/list.md](../site/docs/api/pools/list.md)
- [site/docs/api/pools/get.md](../site/docs/api/pools/get.md)
- [site/docs/api/pools/upsert.md](../site/docs/api/pools/upsert.md)
- [site/docs/api/pools/delete.md](../site/docs/api/pools/delete.md)
- [site/docs/api/pools/list-nodes.md](../site/docs/api/pools/list-nodes.md)
- [site/docs/api/control-plane/datacenters.md](../site/docs/api/control-plane/datacenters.md)
- [site/docs/api/control-plane/metadata.md](../site/docs/api/control-plane/metadata.md)
- [site/docs/api/worker-connect.md](../site/docs/api/worker-connect.md)
- [site/docs/api/errors.md](../site/docs/api/errors.md)
- [site/docs/api/error-codes.md](../site/docs/api/error-codes.md)

Worker connect is the outbound connection a process opens so the control plane can place actors on it. That is the HTTP shape behind `registry.start()`.

## Specifications

The overview points at three trees inside `rivet-dev/rivet`. They were not copied as spec files beyond the generated markdown.

| Spec | Upstream |
| --- | --- |
| OpenAPI for the gateway | `https://github.com/rivet-dev/rivet/tree/main/rivetkit-openapi` |
| OpenAPI for the control plane | `https://github.com/rivet-dev/rivet/blob/main/engine/artifacts/openapi.json` |
| AsyncAPI for the WebSocket protocol | `https://github.com/rivet-dev/rivet/tree/main/rivetkit-asyncapi` |

The API bundle also has `endpoints.json` and `error-registry.json` next to the MDX: [repos/rivet/docs/api](../repos/rivet/docs/api).

Sandbox Agent has its own HTTP API. It is not the actor gateway. Its OpenAPI document is [site/sandbox-agent/openapi.json](../site/sandbox-agent/openapi.json), and the reference pages are under [site/sandbox-agent/docs](../site/sandbox-agent/docs.md).

## Durable streams

Durable streams are a separate protocol for an ordered, replayable log. The Rivet implementation is [repos/rivet-durable-streams](../repos/rivet-durable-streams). The ecosystem page is [site/ecosystem/durable-streams.md](../site/ecosystem/durable-streams.md). A one-page product doc is [repos/rivet/docs/durable-streams](../repos/rivet/docs/durable-streams).

The contributing quickstart runs a local engine and then:

```sh
curl -i -X PUT \
  -H 'content-type: application/json' \
  --data '[{"message":"hello"}]' \
  http://127.0.0.1:8787/v1/stream/demo
```

That port and path are the durable-streams server, not the actor gateway on 6420. The example that uses streams from an agent is [repos/rivet/examples/experimental-durable-streams-ai-agent](../repos/rivet/examples/experimental-durable-streams-ai-agent).

## Errors you will meet

`actor.not_found` after a keyed actor moves from Rivet 2 to Rivet 3 means the old ID was stored. Resolve by key. `pool.not_found` means the process is registering into a pool the namespace does not have. The unreleased changelog says that case stops the process instead of reconnecting forever. Transient connection failures still retry. The code lists are [site/docs/api/error-codes.md](../site/docs/api/error-codes.md) and [site/actors/docs/errors.md](../site/actors/docs/errors.md).

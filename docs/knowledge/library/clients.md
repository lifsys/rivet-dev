# Clients

The client is how another process reaches an actor. It is generated from your registry, so action names and inputs stay typed in the languages that have a first-party SDK. The overview page is [site/actors/docs/clients.md](../site/actors/docs/clients.md). If the caller has no SDK, use the [HTTP API](http-api.md). The HTTP page says to prefer a client for TypeScript, Rust, Python, and Swift because the client handles resolution, retries, token refresh, and realtime sockets.

## Endpoint the client uses

Locally, no endpoint is required. RivetKit runs a control plane on the machine.

In production the server-side client and the actor process use a private endpoint. The usual form is one URL:

```text
https://<namespace>:<token>@api.rivet.dev
```

The split form is `RIVET_ENDPOINT`, `RIVET_NAMESPACE`, and `RIVET_TOKEN`. Browsers get `RIVET_PUBLIC_ENDPOINT` with a public token (`pk_`), never the secret (`sk_`). Self-hosted installs use the same shape with the namespace slug and an admin token. For the default namespace that is `https://default:<admin-token>@your-host`. The page is [site/docs/endpoints.md](../site/docs/endpoints.md).

`RIVET_POOL` selects the pool and defaults to `default`. It is a property of the process that runs actors, not of the browser client.

## TypeScript

Import `createClient` from `rivetkit/client`. Pass `typeof registry` so the client knows the actor names and actions. `getOrCreate(key)` resolves the actor. Calling an action on the handle sends an HTTP request. `.connect()` opens the WebSocket and is how you subscribe to events.

The page is [site/actors/docs/clients/javascript.md](../site/actors/docs/clients/javascript.md). The quickstart is [site/actors/docs/quickstart/backend.md](../site/actors/docs/quickstart/backend.md).

Use this client from Node, Bun, and from any other server process you control. It may hold the secret token. Do not ship that token to a browser. Hand the browser a public endpoint or a token from `getToken`.

## React

`@rivetkit/react` is the frontend package. It subscribes to actor state and events from components. The page is [site/actors/docs/clients/react.md](../site/actors/docs/clients/react.md). The example is [repos/rivet/examples/react](../repos/rivet/examples/react). The quickstart is [site/actors/docs/quickstart/react.md](../site/actors/docs/quickstart/react.md).

The agent-specific React guide is [site/guides/agent-react-sdk.md](../site/guides/agent-react-sdk.md). User subscriptions are [site/guides/user-subscriptions.md](../site/guides/user-subscriptions.md).

## Effect

`@rivetkit/effect` fits actors into Effect services. The page is [site/actors/docs/clients/effect.md](../site/actors/docs/clients/effect.md). Examples: [repos/rivet/examples/hello-world-effect](../repos/rivet/examples/hello-world-effect), [repos/rivet/examples/chat-room-effect](../repos/rivet/examples/chat-room-effect), [repos/rivet/examples/ai-agent-effect](../repos/rivet/examples/ai-agent-effect).

The unreleased changelog adds `connection` on Effect action requests. It holds the caller connection `id` and a `scope` that closes when the connection ends, and it is `None` for scheduled actions. See [repos/rivet/CHANGELOG.md](../repos/rivet/CHANGELOG.md).

An experimental Effect Cluster backend lives in its own repository: [repos/rivet-effect-cluster](../repos/rivet-effect-cluster). Treat it as experimental. The supported Effect path is `@rivetkit/effect`.

## Rust

The Rust SDK is generally available as of the 2026-11-06 changelog. The page is [site/actors/docs/clients/rust.md](../site/actors/docs/clients/rust.md). The quickstart is [site/actors/docs/quickstart/rust.md](../site/actors/docs/quickstart/rust.md). Examples: [repos/rivet/examples/hello-world-rust](../repos/rivet/examples/hello-world-rust), [repos/rivet/examples/chat-room-rust](../repos/rivet/examples/chat-room-rust), [repos/rivet/examples/ai-agent-rust](../repos/rivet/examples/ai-agent-rust).

The client README copied from the repo is [repos/rivet/rivetkit-rust/packages/client/README.md](../repos/rivet/rivetkit-rust/packages/client/README.md). The crate `rivetkit` is the application API. `rivetkit-core`, `client-protocol`, `actor-persist`, `engine-process`, `inspector-protocol`, and `shared-types` are the supporting crates in the same workspace. The unreleased changelog raises the Rust action-set limit from 16 to 128 action types. TypeScript definitions stay unrestricted.

## Swift

The Swift client is the `rivetkit-swift` repository, product `RivetKitClient`, developed on the `swift-sdk` branch. Docs: [site/actors/docs/clients/swift.md](../site/actors/docs/clients/swift.md) and [site/actors/docs/clients/swiftui.md](../site/actors/docs/clients/swiftui.md).

Local examples:

- [repos/rivetkit-swift/examples/hello-world-cli](../repos/rivetkit-swift/examples/hello-world-cli/README.md) for async actions and event subscriptions without UI.
- [repos/rivetkit-swift/examples/hello-world-swiftui](../repos/rivetkit-swift/examples/hello-world-swiftui/README.md) for a SwiftUI counter that stays in sync across app instances.

The README is [repos/rivetkit-swift/README.md](../repos/rivetkit-swift/README.md). The 2026-01-25 changelog is the launch note: [site-html/changelog/2026-01-25-swift-client-sdk.md](../site-html/changelog/2026-01-25-swift-client-sdk.md).

## Python

The Python client README is [repos/rivet/rivetkit-python/client/README.md](../repos/rivet/rivetkit-python/client/README.md). Use it from Python services that call actors. There is no separate Python actor runtime in the copied tree. Actors in the examples run on TypeScript or Rust. Python is a caller, and agentOS can also execute Python inside a VM, which is a different role. See [Sandboxes](sandboxes.md).

## Agent clients

Pi Durable has its own client guide and React guide, because the actor is the agent product rather than a counter you defined:

- [site/guides/agent-client-sdk.md](../site/guides/agent-client-sdk.md)
- [site/guides/agent-react-sdk.md](../site/guides/agent-react-sdk.md)

Those guides assume `@rivet-dev/pi`. They are not a second general-purpose client.

## Tokens from the client

A server that already authenticated the user calls the token API, or uses the SDK helper, and returns a token scoped to the actors that user may touch. The HTTP form is `POST /auth/tokens`. Pages: [site/docs/api/tokens/create.md](../site/docs/api/tokens/create.md), [site/docs/api/tokens/inspect.md](../site/docs/api/tokens/inspect.md), [site/docs/jwt.md](../site/docs/jwt.md).

Browsers then call the gateway with that token. They do not call `/actors` with the admin token.

## Choosing among clients in one system

One registry can be called from all of these at once. The TypeScript server creates the actor. A React page and a Swift app can subscribe to the same key. A Rust worker can call the same actor by key. They meet at the gateway, not in a shared memory space. Keep the key format identical across languages. A string array key must be sent the same way the HTTP API encodes `rvt-key`.

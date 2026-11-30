# Examples

Runnable examples copied from first-party repositories on 2026-11-29. Each row points at the local README or directory. The published guide that embeds an example is listed in the [page catalog](page-catalog.md) and in [Guides](guides.md).

## Examples with a README

### agentos

- [embedded](../repos/agentos/examples/embedded/README.md).  title: "Embedded VMs" description: "Embedded agentOS runtime API." category: "Reference" order: 1 
- [hosted](../repos/agentos/examples/hosted/README.md). Run the native hosted worker with the `hosted` Cargo feature enabled and connect it to your local Rivet control plane. Set `RIVET_ENDPOINT`, `RIVET_NAMESPACE`, `RIVET_POOL`, and `RIVET_TOKEN`, then run `pnpm --dir examples/hosted start`.
- [js-ai-agent-code-exec](../repos/agentos/examples/js-ai-agent-code-exec/README.md).  title: "AI Agent Code Exec" description: "Execute generated code inside an isolated agentOS VM." 
- [js-code-mode](../repos/agentos/examples/js-code-mode/README.md).  title: "Code Mode" description: "Let generated code orchestrate narrow host functions in one VM process." 
- [js-dev-servers](../repos/agentos/examples/js-dev-servers/README.md).  title: "Dev Servers" description: "Run a long-lived guest server and request it through agentOS." 
- [js-plugin-systems](../repos/agentos/examples/js-plugin-systems/README.md).  title: "Plugin Systems" description: "Evaluate untrusted JavaScript plugins with a narrow agentOS policy." 
- [quickstart/bash](../repos/agentos/examples/quickstart/bash/README.md).  title: "Bash" description: "Run shell commands, pipes, and file manipulation inside the VM with vm.process.exec()." category: "Quickstart" order: 2 
- [quickstart/cron](../repos/agentos/examples/quickstart/cron/README.md).  title: "Cron" description: "Schedule, list, and cancel recurring cron commands inside the VM." category: "Quickstart" order: 7 
- [quickstart/filesystem](../repos/agentos/examples/quickstart/filesystem/README.md).  title: "Filesystem" description: "Filesystem operations: write, read, mkdir, readdir, stat, move, and delete." category: "Quickstart" order: 4 
- [quickstart/git](../repos/agentos/examples/quickstart/git/README.md).  title: "Git" description: "Clone a local git repository into the VM from its feature-branch HEAD." category: "Quickstart" order: 8 
- [quickstart/hello-world](../repos/agentos/examples/quickstart/hello-world/README.md).  title: "Hello World" description: "Minimal example: create a VM, write a file, and read it back." category: "Quickstart" order: 1 
- [quickstart/host-functions](../repos/agentos/examples/quickstart/host-functions/README.md).  title: "Host Functions" description: "Expose host functions to a VM as typed CLI commands." 
- [quickstart/network](../repos/agentos/examples/quickstart/network/README.md).  title: "Network" description: "Start an HTTP server inside the VM and call it with vm.network.httpRequest()." category: "Quickstart" order: 6 
- [quickstart/nodejs](../repos/agentos/examples/quickstart/nodejs/README.md).  title: "Node.js" description: "Run a Node.js script inside the VM that performs filesystem operations." category: "Quickstart" order: 3 
- [quickstart/processes](../repos/agentos/examples/quickstart/processes/README.md).  title: "Processes" description: "Execute commands and manage spawned processes inside the VM." category: "Quickstart" order: 5 
- [quickstart/s3-filesystem](../repos/agentos/examples/quickstart/s3-filesystem/README.md).  title: "S3 Filesystem" description: "Mount an S3-compatible bucket via createS3Backend and use it as a local filesystem." category: "Quickstart" order: 10 
- [quickstart/sandbox](../repos/agentos/examples/quickstart/sandbox/README.md).  title: "Sandbox" description: "Mount a Docker sandbox filesystem and run commands through sandbox host functions." category: "Quickstart" order: 11 
### dynamic-apps

- [apps-multiplayer](../repos/dynamic-apps/examples/apps-multiplayer/README.md). The deployed app defines one keyed room actor. Clients share player positions and receive realtime events whenever a player joins or moves.
- [apps-sqlite](../repos/dynamic-apps/examples/apps-sqlite/README.md). The deployed app defines a RivetKit actor backed by SQLite. The client deploys the app, connects to its namespace, and writes and reads real database rows.
- [apps-static-website](../repos/dynamic-apps/examples/apps-static-website/README.md). A directory with `index.html` and no `package.json` is served directly. CSS, JavaScript, SVG, and other assets are included in the immutable release. A package with a build script is treated as a built static site when it emits `dist/index.html`.
- [apps-workflows](../repos/dynamic-apps/examples/apps-workflows/README.md). The deployed app defines a keyed job actor whose durable workflow starts when the actor is created, sleeps, and resumes before marking the job complete.
### rivet

- [actor-actions](../repos/rivet/examples/actor-actions/README.md). Demonstrates how to define and call actions on Rivet Actors for RPC-style communication between actors and clients.
- [ai-agent](../repos/rivet/examples/ai-agent/README.md). Example project demonstrating Rivet Actor AI agents that answer each message in order and stream Vercel AI SDK responses.
- [ai-agent-effect](../repos/rivet/examples/ai-agent-effect/README.md). A stateful AI agent actor built with the [Effect](https://effect.website) SDK for Rivet Actors and [Effect AI](https://effect.website/docs/ai/introduction/). The agent stores its conversation history in the actor's SQLite database, so it remembers every turn across calls and rest
- [ai-agent-rust](../repos/rivet/examples/ai-agent-rust/README.md). A minimal AI agent built with RivetKit in Rust. Each conversation is its own Rivet Actor that stores its history in SQLite and sends the full history to the model on every message, so the agent remembers every turn across sleep and restarts.
- [chat-room](../repos/rivet/examples/chat-room/README.md). Example project demonstrating real-time messaging and actor state management.
- [chat-room-effect](../repos/rivet/examples/chat-room-effect/README.md). Example project demonstrating a real-time chat room built with the [Effect](https://effect.website) SDK for Rivet Actors.
- [chat-room-rust](../repos/rivet/examples/chat-room-rust/README.md). Example project demonstrating real-time messaging and SQLite-backed actor data in Rust. This is the Rust translation of the [`chat-room`](../chat-room) example.
- [collaborative-document](../repos/rivet/examples/collaborative-document/README.md). A shared text editor that uses Rivet Actors with Yjs for real-time CRDT sync and presence.
- [collaborative-document-ot](../repos/rivet/examples/collaborative-document-ot/README.md). A shared plain text editor that uses one Rivet Actor per document to order edits with operational transformation.
- [cross-actor-actions](../repos/rivet/examples/cross-actor-actions/README.md). Demonstrates how actors can call actions on other actors for inter-actor communication and coordination.
- [cursors](../repos/rivet/examples/cursors/README.md). Example project demonstrating real-time cursor tracking and collaborative canvas.
- [cursors-raw-websocket](../repos/rivet/examples/cursors-raw-websocket/README.md). Demonstrates real-time cursor tracking and collaborative canvas using raw WebSocket handlers instead of RivetKit's higher-level WebSocket abstraction.
- [experimental-durable-streams-ai-agent](../repos/rivet/examples/experimental-durable-streams-ai-agent/README.md). Example project demonstrating how to build an AI agent that communicates through durable streams for reliable message delivery and persistence.
- [geo-distributed-database](../repos/rivet/examples/geo-distributed-database/README.md). Store user session data in edge-local Rivet Actors so preferences and activity stay close to users.
- [hello-world](../repos/rivet/examples/hello-world/README.md). A minimal example demonstrating RivetKit with a real-time counter shared across multiple clients.
- [hello-world-effect](../repos/rivet/examples/hello-world-effect/README.md). Minimal counter actor built with the [Effect](https://effect.website) SDK for Rivet Actors.
- [hello-world-rust](../repos/rivet/examples/hello-world-rust/README.md). A minimal example demonstrating RivetKit in Rust with a real-time counter shared across multiple clients. This is the Rust translation of the [`hello-world`](../hello-world) example.
- [inspector-tabs](../repos/rivet/examples/inspector-tabs/README.md). A working example of custom inspector tabs shipped alongside a Rivet Actor. A counter actor declares two author-defined tabs (`Counter`, `Info`) and hides the built-in `Queue` tab from the dashboard inspector strip.
- [jwt-better-auth](../repos/rivet/examples/jwt-better-auth/README.md). A small React page demonstrates signup and login with Better Auth. Each user gets a separate `user` actor containing a counter, accessed through the normal RivetKit SDK. Better Auth owns the login session; RivetKit's `getToken` callback obtains short-lived actor tokens using that
- [jwt-counter](../repos/rivet/examples/jwt-counter/README.md). The smallest JWT flow: a server issues a token scoped to one counter actor, and a React page uses the normal RivetKit SDK to connect and increment it. There is no signup or login. For signup and login, see [jwt-better-auth](../jwt-better-auth).
- [kitchen-sink](../repos/rivet/examples/kitchen-sink/README.md). Unified kitchen-sink showcasing Rivet Actor features with a single registry, grouped navigation, and interactive demos.
- [multiplayer-game-patterns](../repos/rivet/examples/multiplayer-game-patterns/README.md). Example project demonstrating multiplayer game Rivet Actor scaffolds:
- [native-websockets](../repos/rivet/examples/native-websockets/README.md). Demonstrates native WebSocket integration with Rivet Actors for real-time bidirectional communication.
- [per-tenant-database](../repos/rivet/examples/per-tenant-database/README.md). Example project demonstrating per-company database isolation with one Rivet Actor and one SQLite database per tenant.
- [queue-sandbox](../repos/rivet/examples/queue-sandbox/README.md). Interactive demo showcasing all the ways to use queues in RivetKit. Each tab demonstrates a different queue pattern with real-time feedback.
- [raw-websocket-handler](../repos/rivet/examples/raw-websocket-handler/README.md). Demonstrates raw WebSocket handling with direct actor connections and real-time chat functionality.
- [react](../repos/rivet/examples/react/README.md). Demonstrates React frontend integration with Rivet Actors.
- [sandbox-coding-agent](../repos/rivet/examples/sandbox-coding-agent/README.md). Example project demonstrating a queue-free Rivet Actor chat UI backed by the new `rivetkit/sandbox` actor.
- [scheduling](../repos/rivet/examples/scheduling/README.md). Demonstrates how to schedule tasks and execute code at specific times or intervals using Rivet Actors.
- [sqlite-drizzle](../repos/rivet/examples/sqlite-drizzle/README.md). Demonstrates Drizzle ORM integration with Rivet Actors for type-safe database operations.
- [sqlite-raw](../repos/rivet/examples/sqlite-raw/README.md). This example demonstrates using the raw SQLite driver with RivetKit actors.
- [state](../repos/rivet/examples/state/README.md). Demonstrates durable data in Rivet Actors: messages are stored in the actor's embedded SQLite database and read back with SQL.
- [stream](../repos/rivet/examples/stream/README.md). Example project demonstrating real-time top-K stream processing.
- [turso](../repos/rivet/examples/turso/README.md). Example project demonstrating a Turso Cloud database per Rivet Actor, created when the actor is created and deleted when it is destroyed.
- [workflow-sdk](../repos/rivet/examples/workflow-sdk/README.md). A minimal Workflow SDK app backed by Rivet Actors.
### rivetkit-swift

- [hello-world-cli](../repos/rivetkit-swift/examples/hello-world-cli/README.md). A minimal CLI Swift example that connects to the same counter actor used by the SwiftUI example. It demonstrates async actions and event subscriptions without any UI.
- [hello-world-swiftui](../repos/rivetkit-swift/examples/hello-world-swiftui/README.md). A minimal RivetKit example that pairs a simple server with a SwiftUI app. The counter broadcasts updates in real time, so multiple app instances stay in sync.

## Example directories without a top-level README

These still contain source. Open the directory.

- `agentos/embedded-vm` (.rs). [Directory](../repos/agentos/examples/embedded-vm).
- `agentos/js-child-processes` (.ts). [Directory](../repos/agentos/examples/js-child-processes).
- `agentos/js-filesystem` (.ts). [Directory](../repos/agentos/examples/js-filesystem).
- `agentos/js-module-loading` (.ts). [Directory](../repos/agentos/examples/js-module-loading).
- `agentos/js-networking` (.ts). [Directory](../repos/agentos/examples/js-networking).
- `agentos/js-networking-wasm` (.ts). [Directory](../repos/agentos/examples/js-networking-wasm).
- `agentos/js-output-capture` (.ts). [Directory](../repos/agentos/examples/js-output-capture).
- `agentos/js-permissions` (.ts). [Directory](../repos/agentos/examples/js-permissions).
- `agentos/js-process-isolation` (.ts). [Directory](../repos/agentos/examples/js-process-isolation).
- `agentos/js-quickstart` (.ts). [Directory](../repos/agentos/examples/js-quickstart).
- `agentos/js-resource-limits` (.ts). [Directory](../repos/agentos/examples/js-resource-limits).
- `agentos/js-runtime-platform` (.ts). [Directory](../repos/agentos/examples/js-runtime-platform).
- `agentos/js-sdk-overview` (.ts). [Directory](../repos/agentos/examples/js-sdk-overview).
- `agentos/js-typescript` (.ts). [Directory](../repos/agentos/examples/js-typescript).
- `agentos/js-virtual-filesystem` (.ts). [Directory](../repos/agentos/examples/js-virtual-filesystem).
- `agentos/python-quickstart` (.ts). [Directory](../repos/agentos/examples/python-quickstart).
- `agentos/python-sdk-overview` (.ts). [Directory](../repos/agentos/examples/python-sdk-overview).
- `dynamic-apps/apps-ai-builder` (.ts). [Directory](../repos/dynamic-apps/examples/apps-ai-builder).
- `dynamic-apps/apps-core-quickstart` (.ts). [Directory](../repos/dynamic-apps/examples/apps-core-quickstart).
- `dynamic-apps/apps-hello-world` (.ts). [Directory](../repos/dynamic-apps/examples/apps-hello-world).
- `rivet/multiplayer-game` (.ts, .tsx). [Directory](../repos/rivet/examples/multiplayer-game).
- `rivet/sandbox` (files). [Directory](../repos/rivet/examples/sandbox).


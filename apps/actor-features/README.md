# Actor features

`@lifsys/actor-features` provides reusable Jev capabilities that an application composes into Rivet Actors. It exposes TypeSafe's standard **Choice, Noul, Score, and Box** primitives, preserves the official SDK's typed results, and includes a pinned copy of the TypeSafe authoring skill.

The application supplies its own questions, evidence, canonical catalog, thresholds, and decisions. This package does not install a fixed judgment engine. Read the [Actors guide](../../docs/architecture/actors.md) for the source map, feature architecture, judgment composition, canonical indexing, workflows, and proposed RLM/RSI extensions.

## Build and use

This is a private, independently built package in the repository. It is not published to npm. The SDK runtime requires Node.js 22 or later; use Node.js 24 for development and verification, whose example fixtures use `node:sqlite`.

```sh
cd apps/actor-features
npm ci
npm run check
```

`check` type-checks the SDK, compile-time assertions, and actor examples, then builds the package and runs its tests. Consumers can add a local `file:` dependency pointing to this directory, or install a tarball produced by `npm pack`. Build before consuming or packing it. The runtime dependency is the official `@typesafe-ai/sdk@0.7.0`; RivetKit is a development dependency used to verify the actor examples.

The exported SDK is intended for a server-side actor host. Configure `TYPESAFE_API_KEY` in that host, or pass official client options. Choose the Jev model explicitly. Imports and client construction do not perform inference.

```ts
import { actor, setup } from "rivetkit";
import { createJevFeature, noul } from "@lifsys/actor-features";

export function createRegistry(model: string) {
  const evidence = actor({
    createVars: () => ({ jev: createJevFeature({ model }) }),
    actions: {
      supports: async (c, claim: string, passage: string) => {
        const result = await c.vars.jev.ask({
          state: { claim, passage },
          questions: {
            supported: noul("Does `passage` explicitly support `claim`?"),
          },
        }, { signal: c.abortSignal });
        return result.answers.supported.noul;
      },
    },
  });
  return setup({ use: { evidence } });
}
```

`c.vars.jev` is an ordinary application variable created through Rivet's supported `createVars` hook. Recreate it when the actor wakes. Durable observations belong in SQLite. There is no new framework configuration property or core context method.

## API

| Export | Contract |
| --- | --- |
| `choice`, `noul`, `score`, `box` | The official question builders, with their inferred answer types. |
| All remaining `@typesafe-ai/sdk` exports | The official client, assets, request options, result types, and errors remain available. |
| `createJevFeature(options)` | Create an actor-side client with an explicit model and optional observer. |
| `jev.ask(request, options?)` | Call `systemOne`, supplying the configured model when the request does not specify one, and return the original typed result. |
| `JevObservationError` | Recording failed after inference; includes the inference receipt and recording cause. |
| `getTypeSafeSkill()` | Read the bundled authoring guidance and provenance after checking its SHA-256 digest. |

### Configuration and transport

```ts
const jev = createJevFeature({
  model,
  clientOptions: { apiKey },
  observer: async (receipt) => {
    await recordObservation(receipt); // Supplied by the application.
  },
});
```

`clientOptions` accepts the official `TypeSafeClientConfig`, except `defaultModel`, which is controlled by the required feature `model`. Alternatively, supply an injected `client` implementing `JevClient.systemOne`. The two connection options are mutually exclusive.

The optional second argument to `ask` is the official `RequestOptions`: cancellation, timeouts, retry settings, and headers pass through. A request-level `model` overrides the configured model. The official SDK owns request validation, HTTP transport, retry behavior, asset preparation, and image handling; this wrapper adds no inference retries or alternative wire format. Model-specific capabilities, including preview image/Box support, remain subject to the provider's documented contract.

### Results and observations

The result is the official `SystemOneResult<Q>`, without flattening its answers, distributions, response identity, usage, or other provider fields. For example, a Noul observation remains a probability; the application defines whether it means yes, no, or uncertain. Choice confidence is not an independently measured probability that the selected option is correct.

These TypeScript result types are not runtime validation of arbitrary HTTP or injected-client output. The official SDK version used here parses response JSON without enforcing all answer schemas. Validate the fields required by an application before committing a consequential projection; the canonical example demonstrates that boundary.

An optional observer runs after a completed or failed client call and is awaited before `ask` settles:

```ts
type ReceiptShape = {
  request: /* official request with the selected model */ unknown;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  outcome:
    | { status: "succeeded"; result: unknown }
    | { status: "failed"; error: { name: string; message: string } };
};
```

Use the exported `JevReceipt` type for the actual typed contract. Request options and client credentials are absent from a receipt. Request state and results are application data and may be sensitive. Image assets remain official SDK objects; applications that record image evidence must preserve the referenced bytes and provenance using their own asset storage rather than assuming a plain `JSON.stringify` is sufficient.

The receipt contains borrowed application objects, not an immutable copy of the serialized HTTP request. Do not mutate nested state, questions, or assets while `ask` is pending, and treat observer inputs/results as read-only. An observer retaining evidence must serialize or safely copy the relevant content while handling it. The wrapper intentionally preserves official asset objects and result identity; it does not deep-clone them. Applications requiring the exact HTTP payload must capture it at their transport boundary.

If inference fails and recording succeeds, `ask` rethrows the original error. If recording fails, `ask` throws `JevObservationError`:

- `receipt` retains the inference outcome, including a successful result.
- `cause` is the recording failure.
- `inferenceError` retains the original inference error when both operations failed.

Do not blindly repeat inference after an observation error: a successful paid response may already be present in `error.receipt`. This hook does not provide atomicity between an external model request and a local database transaction. The [canonical actor example](examples/canonical-index-actor.ts) illustrates committing an observation and its derived index together after the call.

That example also has its own `CanonicalIndexRecordingError`, preserving the intended receipt if storage cannot confirm the commit. Reconcile by its observation ID before repeating work. These are application errors: handling or returning recovery information across an actor RPC boundary requires explicit code; a custom Error's properties are not automatically a public response contract.

## Build judgment inside an actor

The examples are application code to adapt, not additional policies imposed by the SDK:

| Example | What it demonstrates |
| --- | --- |
| [canonical-classification.ts](examples/canonical-classification.ts) | Caller-defined catalog and questions; Choice plus an independent applicability Noul; explicit yes/no/uncertain decisions; source revisions and spans. |
| [canonical-index-actor.ts](examples/canonical-index-actor.ts) | `createVars` integration, actor actions, SQLite observations, a canonical projection, exact catalog binding, and realtime notification after persistence. |
| [authoring-actor.ts](examples/authoring-actor.ts) | Passing TypeSafe's guidance to an injected code-generating agent and retaining skill provenance. |
| [composition.ts](examples/composition.ts) | Registering the example features alongside ordinary actors in one registry. |

Read the [examples guide](examples/README.md) for configuration and behavior. The canonical example uses the supplied concept IDs as Choice keys, retains full question/catalog definitions and model results, and records the source revision, digest, and selected span. Errors stay errors; an empty catalog is represented without inference. The decision thresholds remain visible in the application's configuration.

The design draws on [lifsys/judgement-engine](https://github.com/lifsys/judgement-engine/tree/ee61ef002f18fa95d86f5e0e2209f92459164fc2): versioned questions, exact evidence references, preserved probabilities, stable canonical IDs, and separate evaluation. It does not depend on or start that service.

## Built-in TypeSafe authoring guidance

```ts
import { getTypeSafeSkill } from "@lifsys/actor-features/skill";

const { content, provenance } = await getTypeSafeSkill();
// Pass content to the application's coding-agent instructions.
// Retain provenance with the generated integration artifact.
```

The skill helps an authoring agent choose primitives, write atomic questions, supply useful state, interpret uncertainty, and evaluate a decision model integration. Loading it does not create an agent, grant tools, execute generated code, or send a model request. Do not copy the whole authoring skill into every runtime Jev request; those requests need the relevant state and typed questions.

The package bundles the exact official skill at revision `302eea662c54bca6730873fe245bec1d69ebc23d`, its MIT license, and its source manifest. See [resources](resources/README.md). Updates are deliberate source changes; there is no automatic download or modification of the generated `components/skills` tree.

## Verification and limits

`npm run check` covers strict TypeScript typing, official-SDK transport behavior using a local HTTP fixture, all four primitive result shapes, multipart images, per-call options, errors, observer failures, and skill integrity. Deterministic canonical classification tests exercise caller-owned decision boundaries and provenance validation. All fixture model outputs are synthetic.

Verification for this addition, on 2026-11-30 with Node.js `24.22.3`:

| Check | Result |
| --- | --- |
| `npm run check` | Passed: typecheck, build, and 41 tests (14 SDK/resource tests and 27 example fixtures). |
| SQLite example fixtures | Passed: malformed outputs cannot enter the index; index-insert failure rolls back and retains the inference receipt; captured evidence IDs survive caller mutation. |
| Documentation code snippets | The minimal actor patterns and judgment-composition snippet type-check against the pinned SDKs. |
| `npm pack --dry-run` | Built JavaScript, declarations, skill resource, provenance, and license are included. |

The actor examples type-check against `rivetkit@3.1.2-rc.9`. The package does not depend on `@rivet-dev/workflows`: the Actors page's workflow snippet is aligned with the checked-in workflow source and is not included in this package's compiled examples.

These checks do not run paid Jev inference, establish task accuracy/calibration, start a deployed Rivet actor, verify restart recovery against the live control plane, or establish native Rust/WASM parity. The canonical example is a composition example, not a qualified production index or a complete evidence-ingestion service. The Actors page describes the corresponding application acceptance work.

## Ownership and references

Lifsys application source remains private under the repository's ownership rules. `UNLICENSED` indicates that this package provides no public license grant. The official SDK and vendored TypeSafe skill retain their own licenses.

Primary contracts: [TypeSafe JavaScript SDK](https://docs.typesafe.ai/sdk/javascript), [primitives](https://docs.typesafe.ai/primitives), [agent skill](https://docs.typesafe.ai/agent-skill), [Rivet actor source](../../components/rivet/rivetkit-typescript/packages/rivetkit/src/actor), and [repository integration rules](../../docs/integration/interoperability.md).

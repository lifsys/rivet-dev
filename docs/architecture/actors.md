---
ID: LIFSYS-ACTORS-001
Revision: 0.1
Status: Implemented Jev SDK with development guidance for additional features
Effective: 2026-11-30
Owner: Lifsys LLC
Authority: Repository AGENTS.md
Classification: Internal
Next Review: 2026-12-30
Supersedes: None
---

# Actors

Rivet Actors provide the identity, private SQLite database, callable actions, live connections, scheduling, and lifecycle on which reusable capabilities can be built. This page explains where that implementation lives, how a feature becomes available inside an actor, and how to develop additional features in this repository.

The central addition is the [Jev actor feature SDK](../../apps/actor-features/README.md). It exposes TypeSafe's standard **Choice, Noul, Score, and Box primitives**, the official client, and TypeSafe's authoring skill. An actor uses those ingredients to construct its own judgment logic, evidence assessment, canonical classification, retrieval scoring, or other decisions. Questions, source selection, taxonomy, thresholds, and the final action remain application code.

The SDK is an opt-in application package. It does not add an undocumented `features` property to Rivet's actor configuration or install a universal judgment engine. Workflows already have a supported actor definition. RLM and RSI are development patterns described later on this page.

## Contents

1. [What is available](#what-is-available)
2. [Where the actor code lives](#where-the-actor-code-lives)
3. [How an actor receives a feature](#how-an-actor-receives-a-feature)
4. [Apply the Jev feature](#apply-the-jev-feature)
5. [Compose judgment from the primitives](#compose-judgment-from-the-primitives)
6. [Build canonical indexes with the primitives](#build-canonical-indexes-with-the-primitives)
7. [Make the TypeSafe skill available to an actor](#make-the-typesafe-skill-available-to-an-actor)
8. [Use the judgement-engine reference](#use-the-judgement-engine-reference)
9. [Workflows directly as an actor feature](#workflows-directly-as-an-actor-feature)
10. [Develop another actor feature](#develop-another-actor-feature)
11. [RLM as an actor feature](#rlm-as-an-actor-feature)
12. [RSI as an actor feature](#rsi-as-an-actor-feature)
13. [Rust integration](#rust-integration)
14. [State, recovery, and versioning](#state-recovery-and-versioning)
15. [Verification and acceptance](#verification-and-acceptance)
16. [Source revisions and references](#source-revisions-and-references)

## What is available

| Capability | Status in this repository | Application responsibility |
| --- | --- | --- |
| State, actions, realtime, schedules, SQLite, and forks | Implemented in the imported Rivet component. | Define the actor's behavior, durable schema, and identity. |
| Workflows on TypeScript actors | Implemented by `@rivet-dev/workflows`; `workflow({...})` returns an actor definition. | Define durable steps and application effects. |
| Jev primitives and client feature | Added in `apps/actor-features`, using `@typesafe-ai/sdk` rather than a new provider protocol. | Supply questions, relevant state, explicit model configuration, and decision rules. |
| TypeSafe authoring guidance | Pinned, licensed skill resource exposed by the feature package. | Give the guidance to the actor's code-generating agent or harness. |
| Judgment and canonical-index examples | Application examples showing primitive composition, observation storage, and a canonical projection. | Supply the catalog, question/rule versions, source references, and applicable thresholds. |
| Native Rust Jev feature bindings | Not added by this package. | Use a Rust HTTP client or develop a typed Rust feature against the same provider contract. |
| Native Rust workflow DSL | Not exposed by the inspected public Rust SDK. | Implement and qualify the required Rust workflow execution semantics before claiming parity. |
| Dedicated RLM and RSI features | Development designs on this page. | Implement the corresponding recursive execution or improvement process and qualify it. |

Availability is distinct from validation. Local software tests establish client and composition behavior; they do not establish Jev's accuracy on a business task. See [verification](#verification-and-acceptance).

## Where the actor code lives

This repository packages upstream projects under `components/`. Paths from the upstream `rivet-dev/rivet` repository therefore need a `components/rivet/` prefix here.

| Layer | Source | Responsibility |
| --- | --- | --- |
| Shared Rust runtime | [rivetkit-core/src/actor](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor) | Context, lifecycle, persistence, tracked work, connections, schedules, SQLite, and fork startup. |
| Rust SDK | [rivetkit/src](../../components/rivet/rivetkit-rust/packages/rivetkit/src) | Typed `Actor`, `Action`, `Handler`, `Ctx`, and `Registry`. |
| TypeScript actor definitions | [actor/definition.ts](../../components/rivet/rivetkit-typescript/packages/rivetkit/src/actor/definition.ts) and [actor/config.ts](../../components/rivet/rivetkit-typescript/packages/rivetkit/src/actor/config.ts) | Public configuration, validation, typed actions, and definition construction. |
| TypeScript context | [registry/native.ts](../../components/rivet/rivetkit-typescript/packages/rivetkit/src/registry/native.ts) | Connects TypeScript handlers and context objects to the shared core. |
| Native and WASM bindings | [rivetkit-napi](../../components/rivet/rivetkit-typescript/packages/rivetkit-napi) and [rivetkit-wasm](../../components/rivet/rivetkit-typescript/packages/rivetkit-wasm) | Expose the Rust runtime to the TypeScript SDK. |
| Control plane | [engine/packages](../../components/rivet/engine/packages) | Placement, routing, alarms, durable volumes, and storage forks. |
| Workflow feature | [workflows/src/rivetkit](../../components/workflows/packages/workflows/src/rivetkit) | Actor workflow constructor, context, storage driver, and inspection. |
| Jev feature | [apps/actor-features](../../apps/actor-features) | Standard typed questions, a configurable actor-side client, and authoring guidance. |

The principal feature implementations are:

| Feature | Implementation |
| --- | --- |
| Framework persistence | [state.rs](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor/state.rs), [persist.rs](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor/persist.rs), and [internal_storage](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor/internal_storage). Durable application data uses SQLite. |
| Action dispatch | [registry/dispatch.rs](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/registry/dispatch.rs); typed Rust execution in [start.rs](../../components/rivet/rivetkit-rust/packages/rivetkit/src/start.rs). |
| Realtime | [connection.rs](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor/connection.rs) and the context's broadcast implementation. |
| Schedule and cron | [schedule.rs](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor/schedule.rs), backed by stored schedule records and control-plane alarms. |
| SQLite | [sqlite/mod.rs](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor/sqlite/mod.rs), with local-native and remote-Envoy backends. |
| Forking | [actor/fork.rs](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor/fork.rs) for startup and lineage; [Depot forks](../../components/rivet/engine/packages/depot-fs-core/src/forks.rs) for copy-on-write storage. |
| Secure execution | The separate [agentOS component](../../components/agentos) and the [actor integration example](../../components/rivet/examples/docs/actors-secure-code-execution/actor.ts). |

### How the existing features enter an actor

| Feature | Application surface | How it is attached and executed |
| --- | --- | --- |
| State | `c.vars` for live objects; `c.db` for durable records. | `createVars` reconstructs live dependencies on startup. The shared core restores persisted actor data. The TypeScript compatibility surface still has `state`, `createState`, and `c.state`, but marks actor state deprecated in 3.0 and directs new durable data to SQLite. |
| Actions | The definition's `actions` map, or typed Rust handlers. | The registered actor definition supplies callbacks. Registry dispatch resolves an incoming action and invokes it with the live actor context; an application feature can add ordinary actions through its own constructor. |
| Realtime | `c.broadcast`, `c.conns`, and a connection's `send`. | Context methods delegate to the runtime's connection layer, which sends named events to connected clients. Persist an event's underlying fact separately when it must survive a disconnected client. |
| Schedule and cron | `c.schedule.after/at`, `c.cron.set/every`, and their management methods. | The core stores scheduled action names, arguments, times, and recurrence. Its alarm coordination arranges wakeup and dispatches due actions; a JavaScript timer does not own their durability. |
| SQLite | `db({ onMigrate })` in the definition and `c.db` in handlers. | The database provider exposes the actor's SQLite connection through the context. Core adapters implement backend access and transactions. Application tables and framework internal tables have separate owners. |
| Forking | The actor client's `fork`, `onFork`, and `c.forkChain`. | The control plane forks durable storage; the runtime loads that data and invokes the actor-fork hook before normal wake behavior. The hook reconciles inherited schedules and external-resource references. |
| Secure execution | An agentOS VM in `c.vars` and an action calling the VM. | The integration example creates the VM in `createVars`, evaluates code through `vm.javascript.evaluate`, and disposes it in `onSleep` and `onDestroy`. This is explicit library composition with the VM's host-function boundary. |

These surfaces are defined in [actor/config.ts](../../components/rivet/rivetkit-typescript/packages/rivetkit/src/actor/config.ts) and connected in [registry/native.ts](../../components/rivet/rivetkit-typescript/packages/rivetkit/src/registry/native.ts); the secure-execution example is linked above. The public state APIs distinguish live memory from durable data. TypeScript `c.vars` and Rust struct fields disappear with the live actor instance. TypeScript `c.db` and Rust `ctx.sql()` access durable actor data. A runtime object, including a Jev client or a VM, belongs in live memory and is reconstructed on wake.

Actor forks and namespace forks have different hooks: `onFork` runs for an individual actor fork, not a namespace fork. Its documented transaction behavior also differs between native and remote SQLite. Follow the [hook contract](../../components/rivet/rivetkit-typescript/packages/rivetkit/src/actor/config.ts) and make external effects idempotent; a storage fork does not duplicate an active process or create a new compiled actor implementation.

## How an actor receives a feature

A Rust actor implements `Actor` and `Handler<M>`, then registers through `Registry::register_actor`. The runtime constructs the instance and supplies `Ctx<A>`. That context delegates to the shared `ActorContext`.

A TypeScript actor is defined with `actor({...})` and registered through `setup({ use: {...} })`. Actions receive `c`, which provides the actor database, variables, connections, scheduling, and other host facilities.

Two extension mechanisms serve different needs:

| Mechanism | Use it when | Example |
| --- | --- | --- |
| Reusable library composed into an actor | The capability can use existing actions, SQLite, context, lifecycle, and workflows. | Jev questions, retrieval, RLM coordination, and RSI orchestration. |
| Shared runtime or SDK extension | The feature needs a new lifecycle, host operation, cross-language contract, or persistence primitive. | A native Rust workflow executor or a new runtime control. |

The Jev feature uses the first mechanism. `createVars` attaches the client as `c.vars.jev`; this is an ordinary supported actor configuration. Dependencies can also be supplied through a constructor closure. A reusable constructor must consume its feature-specific options before passing the remaining supported configuration to Rivet's strict actor schema.

There is no current `actor({ features: [...] })`, `c.jev`, `c.rlm`, or `c.rsi` API in the inspected Rivet component. Adding such public syntax would require implementation in the relevant configuration, context, and binding layers.

## Apply the Jev feature

### Package and API

The package is [@lifsys/actor-features](../../apps/actor-features/README.md), developed and built independently from the imported components. It uses the official `@typesafe-ai/sdk` and keeps the provider's typed questions and responses intact.

| Export | Purpose |
| --- | --- |
| `choice`, `noul`, `score`, `box` | Standard TypeSafe question builders, re-exported from the official SDK. |
| `image`, `withAssets`, `TypeSafeClient`, and SDK types | Standard asset construction, client configuration, and typed request/response access. |
| `createJevFeature` | Configure an actor-side client with an explicit model and optional injected client or official client options. |
| `jev.ask(request, options)` | Submit named questions over shared state and preserve inferred answer types. |
| `getTypeSafeSkill` | Load the pinned TypeSafe authoring text with its source provenance and integrity check. |

Host code chooses the model and supplies `TYPESAFE_API_KEY` or official client configuration. Credentials are not actor input or SQLite state. Constructing an actor definition or importing the package does not make an inference call.

The minimal application pattern is:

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

This returns a primitive observation. The caller has not yet defined the decision that consumes it. For a complete actor example with persistence and caller-defined question sets, see [the examples](../../apps/actor-features/examples/README.md).

The wrapper forwards the official request options, including cancellation and request headers. Errors remain errors. It does not substitute fixture answers, a probability of zero, or a different model when a request fails. The client and its retry configuration remain visible to the host; the feature adds no second retry loop.

### The four primitives

| Primitive | Question design | Returned data | What actor code supplies |
| --- | --- | --- | --- |
| **Noul** | One observable yes/no judgment. | `noul`, the probability of yes/true. | Interpretation, polarity, thresholds, and an explicit uncertain outcome when required. |
| **Choice** | One selection from named, supplied candidates. | `choice`, all `probabilities`, and `confidence`. | Candidate discovery, stable names, whether any candidate applies, and what to do with the selected option. |
| **Score** | One rating against ordered descriptions. | `score`, `legend`, all `probabilities`, and `confidence`. | The rubric, weights, and how to handle a split distribution. |
| **Box** | Locate a described item in an image. | `box: {top, bottom, left, right}` in normalized coordinates; `confidence` may be null. | Image preparation, an applicability check, and conversion to the application's coordinates. |

See the [official primitives](https://docs.typesafe.ai/primitives), [JavaScript SDK](https://docs.typesafe.ai/sdk/javascript), and [OpenAPI](https://api.typesafe.ai/openapi.json). Images and Box currently require the provider's image opt-in header; model support is selected explicitly. A Box locates an item, and does not itself perform OCR or establish that the item is present. The package forwards those standard capabilities without inventing another image protocol.

## Compose judgment from the primitives

An actor builds a judgment by selecting evidence, defining atomic questions, calling Jev, and applying explicit code to the returned values. The SDK does not choose the actor's domain, criteria, or outcome.

### Build a question set

Keep questions and their versions together. For example, a caller-defined assessment might contain:

```ts
const questions = {
  applicable: noul("Does `source` discuss the subject of `claim`?"),
  supported: noul("Does `source` explicitly support `claim`?"),
  contradicted: noul("Does `source` explicitly contradict `claim`?"),
  completeness: score("How completely does `source` address `claim`?", [
    "The source does not address the claim.",
    "The source addresses only part of the claim.",
    "The source addresses every material part of the claim.",
  ]),
};
```

These are example questions, not SDK policy. A different actor can construct entirely different questions at runtime. Each question must contain its own meaning; a question ID is an answer lookup key, and does not supply missing instructions to the model.

Bundle independent questions that share the same state. A question cannot consume another answer from the same batch. If the next question needs the first result to choose candidates or obtain evidence, make a second request with the newly constructed state.

### Put the decision in code

For a Noul, the application can provide `noThreshold` and `yesThreshold`, validate `0 <= noThreshold < yesThreshold <= 1`, and map the probability to `no`, `uncertain`, or `yes`. Neither threshold belongs in the generic client. If the question asks whether a violation exists, a high value means the violation is likely present; it must not be silently reinterpreted as a successful check.

A complete truth table accounts for conflicting observations, insufficient evidence, and the uncertain band. Missing evidence and a provider timeout are different conditions. The actor should retain that difference instead of converting either into a negative semantic judgment.

For the question set above, an application could put the following decision code inside an actor action after `jev.ask`. The thresholds are supplied by that application; this code is an example of a judgment built from primitives, not an SDK export:

```ts
function interpret(
  probability: number,
  thresholds: { no: number; yes: number },
): "yes" | "no" | "uncertain" {
  const { no, yes } = thresholds;
  if (!Number.isFinite(no) || !Number.isFinite(yes)
    || no < 0 || yes > 1 || no >= yes) {
    throw new TypeError("Expected 0 <= no < yes <= 1");
  }
  if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
    throw new TypeError("Expected a probability between 0 and 1");
  }
  return probability <= no ? "no" : probability >= yes ? "yes" : "uncertain";
}

// In the action: claim, source, and thresholds are application inputs/configuration.
const result = await c.vars.jev.ask({
  state: { claim, source },
  questions,
}, { signal: c.abortSignal });

const applies = interpret(result.answers.applicable.noul, thresholds);
const supports = interpret(result.answers.supported.noul, thresholds);
const contradicts = interpret(result.answers.contradicted.noul, thresholds);

const decision = applies === "no" ? "out_of_scope"
  : applies === "uncertain" ? "uncertain"
  : supports === "yes" && contradicts === "yes" ? "conflicting_evidence"
  : supports === "uncertain" || contradicts === "uncertain" ? "uncertain"
  : supports === "yes" ? "supported"
  : contradicts === "yes" ? "contradicted"
  : "insufficient_evidence";

return { decision, observation: result };
```

Here the Score remains an observation available to the application; the example's discrete rule does not silently convert its mean into a pass/fail gate. Another actor can define different questions and a different rule while using the same SDK. The [canonical classification source](../../apps/actor-features/examples/canonical-classification.ts) provides a compiled example of a separate caller-configured decision table.

Do not multiply unrelated Noul values and call the product a calibrated joint probability. Code can calculate a weighted score or ranking, but that is an application metric with its own validation. Choice confidence is not an independent second vote, and Score's mean can conceal probability concentrated at both ends of the rubric.

### Preserve the observation

An actor can append a receipt to its SQLite database containing:

- Its operation ID and the source revision, digest, and exact span or JSON pointer used.
- Question-set identity/version and the criteria as sent.
- Model requested, model returned, typed answers, full distributions, and usage.
- Rule or threshold version used to derive the application result.
- The result, error, or uncertainty, without replacing the original observation.

The SDK's optional observer is a hook for application-owned recording. It is not a database or a durable journal. If recording fails after inference succeeds, the caller must handle the recording error and the completed inference outcome explicitly rather than blindly repeating the paid call.

Observer receipts contain borrowed SDK request/result objects, not immutable wire snapshots. Keep inputs unchanged until the call settles, treat the observer's arguments as read-only, and serialize or safely copy evidence when recording it. Images require an explicit asset-storage contract. The canonical example prepares its own request objects from pinned definitions and records the excerpt and source references alongside the result.

TypeScript answer types also do not validate arbitrary provider output at runtime. Before writing a canonical projection, validate the expected primitive types, candidate IDs, finite probability values, and distribution structure. Keep a malformed response as a failure rather than allowing it to become a semantic classification.

Persist the receipt and any derived local projection in one actor database transaction when they must agree. Broadcast completion after the commit. A live event is a notification; it is not the durable evidence record.

## Build canonical indexes with the primitives

A canonical index maps source material to stable, versioned concepts. Jev can judge the semantic relationship; deterministic code owns the catalog, identifiers, validation, and index writes.

### Recommended composition

1. **Load an explicit catalog revision.** Each entry has a stable concept ID, preferred label, definition, and any aliases. Retain the catalog ID, version, and content digest.
2. **Resolve exact identities first.** A supplied canonical ID or an unambiguous exact alias can be handled by code without inference. Return ambiguous or unknown when deterministic resolution cannot choose.
3. **Construct semantic candidates.** Retrieval supplies a relevant shortlist. A Choice asks which supplied concept fits; a companion Noul asks whether any supplied concept applies. Separate Nouls can assign independent labels when several labels may be true.
4. **Validate and record.** Map the returned option to an entry from that exact catalog revision. Retain the probabilities and source references. A missing candidate is a retrieval problem; the model must not manufacture a canonical ID.
5. **Write a projection.** The actor stores the concept binding and observation reference in indexed SQLite rows. Reindexing under a new catalog version creates a new interpretation while preserving the historical one.

A suitable binding is `{catalogId, catalogVersion, catalogDigest, conceptId}`. An index row additionally identifies the source revision, source digest, evidence pointer, question version, and observation, directly or through its observation reference. The [canonical example](../../apps/actor-features/examples/README.md) implements semantic classification and a SQLite projection for a caller-supplied catalog. Exact alias resolution, candidate retrieval, and migration are application extensions described here; they are not supplied by that example.

For deep hierarchies, code can present the children of the current candidate nodes and retain several branches for the next request. Those stages must keep their catalog revision fixed. The [TypeSafe hierarchical classification cookbook](https://docs.typesafe.ai/cookbooks/hierarchical_classification) demonstrates this pattern. Candidate retrieval may later use Seax/SeaxR, BM25, or another backend; none is required by the primitive client or claimed to be connected here.

Canonicalization does not make a source true. A semantic label is an interpretation with provenance. Exact arithmetic, date comparison, schema validation, duplicate-ID detection, and catalog migrations remain deterministic code.

## Make the TypeSafe skill available to an actor

The package includes the upstream TypeSafe skill as a licensed, revision-pinned resource. `getTypeSafeSkill()` verifies its SHA-256 and returns `{content, provenance}`. The source revision and license are in [resources](../../apps/actor-features/resources/README.md).

A builder actor can load the skill and provide `content` to its coding or reasoning harness when generating another actor's question set, state schema, or decision function. The generated implementation imports the actual primitive builders and client from this SDK. Preserve `provenance.revision` in the generated artifact's manifest so its authoring guidance is reproducible.

The skill contributes practical guidance on:

| Authoring task | Skill guidance applied by the builder |
| --- | --- |
| Define a judgment | Break the decision into observable atomic questions and a complete code-owned truth table. |
| Prepare state | Supply relevant named evidence and enough context for a person to make the judgment. |
| Select candidates | Use meaningful options; pair forced selection with an applicability Noul where needed. |
| Compose requests | Batch independent questions with shared state; stage requests when one answer changes the next input. |
| Interpret answers | Preserve distributions, handle uncertainty, and keep thresholds in application code. |
| Construct retrieval/indexing | Select candidate values, assess relevance, classify passages, and verify cited evidence. |
| Improve an integration | Test representative, difficult, and negative cases plus held-out cases; inspect actual payloads and errors. |

Skill text is guidance for the authoring agent. Loading it does not execute a workflow, install tools, or validate a generated program. Do not put the entire authoring manual into the state of every Jev question. Give Jev the task's evidence and focused questions; give the authoring harness the skill.

`components/skills` is generated and remains untouched. The bundled resource is updated deliberately from its upstream revision, with its license and digest, rather than refreshed silently during an actor run.

## Use the judgement-engine reference

[lifsys/judgement-engine](https://github.com/lifsys/judgement-engine) is a reference for building applications above these primitives. The inspected revision is `ee61ef002f18fa95d86f5e0e2209f92459164fc2`.

| Reference source | Principle used here | Ownership in a new actor application |
| --- | --- | --- |
| [providers.rs](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/providers.rs) | Preserve raw Noul probability, explicit polarity, uncertainty, and provider errors. | The primitive client returns observations; the actor interprets them. |
| [providers/typed.rs](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/providers/typed.rs) | Retain Choice/Score distributions, applicability, response identity, and usage. | Use standard primitive outputs and application receipts. |
| [evidence.rs](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/evidence.rs) | Bind observations to exact immutable source revisions and pointers; preserve conflicts and packing gaps. | An evidence compiler or actor ingestion feature selects and validates evidence. |
| [ontology.rs](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/ontology.rs) | Stable concept IDs, explicit revisions, deterministic ambiguity, and preserved migration history. | The application owns its catalog and canonical index. |
| [indexed_evidence.rs](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/store/indexed_evidence.rs) | Exact indexed lookup by source and scope. | A queryable projection in actor SQLite or an explicit external index service. |
| [evaluation.rs](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/evaluation.rs) | Separate observed model outputs, labeled evaluation, calibration, and operational qualification. | The application defines and runs its evaluation program. |

The reference service also contains policies, authorization, effect execution, and promotion machinery. Those are application choices. They are not prerequisites imposed by the Jev feature. Its full service is not started, copied, or called by this package.

## Workflows directly as an actor feature

This is already supported for TypeScript through `@rivet-dev/workflows`:

```ts
import { workflow } from "@rivet-dev/workflows";
import { createJevFeature, noul } from "@lifsys/actor-features";

export function createAssessment(model: string) {
  return workflow({
    createVars: () => ({ jev: createJevFeature({ model }) }),
    run: async (w) => {
      await w.step("observe-evidence-v1", async (step) => {
        return step.vars.jev.ask({
          state: { claim: "The report was delivered.", source: "Delivery failed." },
          questions: {
            supported: noul("Does `source` support `claim`?"),
          },
        });
      });
    },
  });
}

// Register the returned definition in the application's existing setup/use map.
```

The snippet illustrates the checked-in workflow source API. See the package README for which dependency versions and examples were actually type-checked. This document does not assume every imported component version is published to npm.

The [workflow factory](../../components/workflows/packages/workflows/src/rivetkit/mod.ts) returns `actor({ ...actorInput, run: createWorkflowRunHandler(run, options) })`. It preserves ordinary actor configuration and actions. The earlier `actor({ run: workflow(fn) })` overload is deprecated in that component.

### One owner for progress

| Concern | Owner |
| --- | --- |
| Identity, lifecycle, placement, wakeup, and database | Rivet/RivetKit. |
| Step ordering, replay, retries, joins, races, and compensation | The workflow feature. |
| Framework workflow tables and migrations | RivetKit core's [internal schema](../../components/rivet/rivetkit-rust/packages/rivetkit-core/src/actor/internal_storage/schema.rs). |
| Question definitions and interpretation | The application actor. |
| Provider request | Jev feature plus the official TypeSafe client. |
| Observations and canonical projections | Application-owned SQLite tables. |

The [workflow driver](../../components/workflows/packages/workflows/src/rivetkit/driver.ts) stores history in actor SQLite and uses actor queues and the actor run alarm. No additional control plane or scheduler service is needed.

Put nondeterministic model calls inside durable steps so completed results can be reused on replay. A process can still die after the provider performed a request but before the step result was recorded. The workflow does not establish exactly-once billing or external effects. Preserve provider identifiers where available, use stable application operation IDs, and reconcile ambiguous outcomes where the external service supports it.

The current integration installs one root run handler and one workflow history namespace per actor. Use a root workflow with loops, queues, joins, and races for coordinated work. Use separately keyed workflow actors for independently controlled jobs. Running multiple independent replay engines over the same actor context would contend over history and wakeup ownership.

RLM, RSI, and a Pi harness must therefore have explicit ownership of the operation they resume. A workflow can invoke a primitive or a tool; the tool should not independently resume the same workflow.

## Develop another actor feature

### Define the contract first

Every reusable feature should state its inputs, outputs, dependencies, durable records, lifecycle, controls, and error behavior. Features that perform pure synchronous computation can remain stateless. Long-running work needs identity and recoverable progress.

| Contract | Required definition |
| --- | --- |
| Identity | Feature name/version and operation ID; actor key and parent operation when relevant. |
| Inputs | Typed data, applicable revisions, and explicit configuration. |
| Outputs | Result, uncertainty or typed error; source and artifact references where applicable. |
| Dependencies | Injected clients, model provider, context source, executor, evaluator, and publisher as required. |
| Persistence | Which records survive sleep; which live objects are rebuilt. |
| Controls | Inspect, cancel, and resume only where actually supported; define the effect of each. |
| Resources | Configurable limits on concurrent work, time, requests, and cost where relevant. |
| Compatibility | Versioned schema, implementation selection, migration, and replay contract. |
| Observability | Structured operation state and durable events; live notifications derived from committed progress. |

Expose these through ordinary actor actions and events first. A feature's status must reflect execution: queued means admitted but not yet executing; running means active work; waiting means a durable dependency or timer; complete means the stated result exists and the required checks finished.

### Choose the correct code location

For reusable application capabilities, extend an application package such as `apps/actor-features` and provide an actor example. Keep dependencies optional by composition. All actors should not import a model client merely because one actor uses judgment.

When the feature changes the framework, update the actual owning layers:

1. Public API and configuration validation in the TypeScript or Rust SDK.
2. Shared lifecycle, tracked-work, cancellation, or persistence behavior in `rivetkit-core` when required.
3. Native and WASM binding contracts for any new core operation.
4. Public Rust surface if Rust support is claimed.
5. Framework-owned migrations and compatibility fixtures for durable format changes.
6. The corresponding docs, examples, and behavior tests.

The current public workflow host hooks include `defineRunHandler`, `ActorRun.setWakeAt`, and `RunControl.withInactive`; the source marks them experimental. Review their exact version before building another run feature. Avoid reaching through private context symbols when a public host operation exists.

## RLM as an actor feature

**Status: proposed development pattern.** Here RLM means Recursive Language Models: a model examines large context held in an execution environment, selects parts programmatically, and invokes subordinate model calls over those parts. Recursive subordinate execution can apply the same interface again. This definition follows the [RLM paper](https://arxiv.org/abs/2512.24601) and [authors' implementation](https://github.com/alexzhang13/rlm).

An RLM feature needs a context reader, a generative model, a code executor, and durable coordination. A Jev feature can assess passage relevance, candidate applicability, or evidence support within that process. Jev's typed questions do not replace the code-generating model or the recursive execution loop.

An implementation should:

1. Persist a run manifest with context revision, model/configuration, and implementation version.
2. Expose bounded context-reading operations and subordinate-call functions to the execution environment.
3. Record stable parent/child call identities and the context ranges selected.
4. Execute model calls in durable steps or separately keyed child actors, according to their lifetime.
5. Reuse recorded results, aggregate them, and retain source references in the final answer.
6. Propagate cancellation and share one run-wide resource ledger across all children.

Not every recursive function call needs its own actor. Use a child actor when its independent identity, durability, concurrency, or controls justify it. A live VM object belongs in variables; recoverable context, code artifacts, child references, and completed results belong in durable storage. A restart must not assume the discarded VM stack still exists.

Acceptance includes a context larger than one model request, observed programmatic selection, a real subordinate call, recursive reuse where claimed, restart recovery, cancellation, and evaluation against a pinned baseline at comparable cost and latency.

## RSI as an actor feature

**Status: proposed development pattern.** Here RSI means recursive self-improvement of the agent's software or configuration: a process proposes changes, builds candidates, evaluates them against a fixed baseline, and publishes qualified versions. A subsequent improvement cycle can use the improved implementation. This does not imply model-weight training or inevitable improvement. The [Darwin Godel Machine paper](https://arxiv.org/abs/2505.22954) is a research example of empirical agent-code improvement.

Use the workflow feature for the improvement process:

| Phase | Durable result |
| --- | --- |
| Establish baseline | Source/build digest, evaluation specification, dataset revisions, and measured baseline. |
| Propose | Candidate patch or configuration artifact with ancestry. |
| Build | Reproducible build artifact, toolchain identity, and actual compiler/test receipts. |
| Evaluate | Candidate and baseline results under the same frozen criteria. |
| Select | Explicit selection result with evidence and rejected alternatives retained. |
| Publish | Receipt from the configured deployment or artifact publisher. |
| Verify active | A live probe identifies the published implementation and expected behavior. |
| Observe or revert | Outcome evidence or restoration of the prior version with a new receipt. |

Jev can supply atomic semantic observations to the evaluator, such as whether a candidate description addresses a requirement or whether a cited test supports a claim. Actual compilation, test execution, latency measurements, and artifact identity come from tools and code. A model score does not manufacture those receipts.

The evaluator and dataset used to claim improvement stay fixed during the comparison. A candidate may propose improvements to evaluation, but those require a separate comparison; weakening the evaluator is not evidence that the implementation improved.

### An actor that builds actors

A factory actor can use the TypeSafe skill to author a feature, Jev primitives to inspect evidence, and workflows to coordinate building and testing. It publishes a new actor implementation through an injected build/deployment service, then creates instances of that registered implementation.

Creating an actor instance, forking an actor's saved data, and publishing a new actor type are separate operations. A Rust actor implementation requires a real Rust build and a deployment path. A storage fork does not compile code, replace the registry, or transfer arbitrary active stacks into a new implementation.

## Rust integration

Rust actors already receive SQL, schedules, cron, and events through `Ctx<A>`. The imported crate's default SQLite feature uses the remote backend; local-native SQLite is a separate feature in [Cargo.toml](../../components/rivet/rivetkit-rust/packages/rivetkit/Cargo.toml).

The new Jev package is TypeScript/JavaScript. Rust applications can call the documented TypeSafe HTTP API using typed requests, and the judgement-engine reference illustrates a Rust Noul/Choice/Score transport. That reference does not establish support for every current image/Box SDK behavior. A native Rust Jev SDK should define all four standard primitives, preserve response types, support cancellation/errors, and verify the same wire contract before parity is claimed.

A native Rust workflow feature requires replay execution semantics as well as a context method. Rust ownership of the shared actor core does not imply that the TypeScript workflow DSL is already a Rust API. Reuse actor lifecycle, schema ownership, queues, alarms, and inspection; either demonstrate compatible history behavior or provide an explicit versioned migration. Calling a separately registered TypeScript workflow actor is a possible integration, but is not native Rust workflow execution.

## State, recovery, and versioning

Keep one owner for each durable fact. Workflow history records continuation; an application evidence log records observations and decisions; canonical tables are query projections. The mutable workflow history store is not an append-only audit log.

Each long-running operation should identify its implementation, model configuration, question/rule versions, source revisions, and catalog revision. `RIVET_NODE_VERSION` controls placement of new or waking actors; it does not itself pin a run to an immutable implementation. Retain the implementation needed to resume historical work or record an explicit compatible migration.

Use short database transactions. Do not hold a SQLite transaction while awaiting model inference or a remote build. Record pending work, perform the call, then commit its receipt and projection. If repeated delivery is possible, use stable operation IDs and define how a completed or ambiguous operation is recognized.

A fork inherits saved actor data. A feature must define whether its pending application work should resume, be cancelled, or enter a new branch in the fork hook. External effect IDs need branch semantics so a copied pending record cannot accidentally repeat a source actor's business action. Unsaved variables, live model requests, and VM stacks are not the fork's durable state.

Model and execution budgets are application configuration. Child tasks reserve from the parent run's ledger rather than receiving a fresh unlimited allowance. A cancellation request is persisted control state; reaching a provider's abort signal is a separate best-effort operation, and an already completed external effect remains completed.

## Verification and acceptance

### Companion SDK

Run the package's documented commands from `apps/actor-features`. Its tests use explicitly synthetic local transport responses and do not call the paid TypeSafe service. Type-checking verifies that question names and primitive-specific response types remain connected through the feature and actor examples.

| Check | Required result |
| --- | --- |
| Standard primitive construction | The official builders are used; no private alternative wire schema. |
| Mixed question batch | Noul, Choice, Score, and Box responses retain their own typed shapes and complete returned data. |
| Explicit model and options | Configured model, per-call options, cancellation, and headers reach the official client as documented. |
| Failure behavior | Provider and cancellation failures are not converted into judgments. |
| Observation hook | Recording succeeds or its failure remains visible with the inference outcome. |
| Skill resource | Exact pinned text, license, provenance, and matching digest. |
| Import behavior | No provider request, actor startup, or schema mutation occurs merely on import. |
| Actor examples | Actual Rivet APIs type-check; caller-defined questions, catalogs, and decision code remain application-owned. |

The [package README](../../apps/actor-features/README.md) records the checks actually run and their limits. Live Jev inference, empirical decision quality, and production deployment are separate validation activities. No result from a synthetic transport fixture establishes those outcomes.

### Application acceptance before claiming a completed feature

| Area | Acceptance evidence |
| --- | --- |
| Judgment composition | Representative positive, negative, uncertain, conflicting, and missing-evidence cases; held-out cases not used for tuning. |
| Canonical indexing | Unknown/ambiguous catalog terms, stable IDs, explicit revisions, duplicate-ID rejection, and preserved source/observation references. |
| Persistence | Reopen or wake recovers committed records and reconstructs live clients; projection and receipt agree. |
| Workflow recovery | Completed steps replay from recorded outputs; ambiguous external effects are visible and reconciled. |
| Concurrency | Repeated operation IDs and concurrent updates do not silently create conflicting records. |
| Cancellation | New work stops being admitted; active work receives cancellation where supported; final status is accurate. |
| Version changes | Historical runs keep their question/catalog/implementation meaning; migrations are explicit. |
| RLM | Recursive execution is observed; context selection, resource accounting, recovery, and final evidence are measured. |
| RSI | A known regression is rejected; a qualified artifact is actually published and probed; a later cycle uses the prior improvement. |
| Rust or WASM parity | Tests run on the claimed runtime surface; TypeScript success alone is not a parity result. |

Use the existing [workflow compatibility tests](../../components/workflows/packages/workflows/tests/compat/upgrade.test.ts) and [actor-system test guidance](../templates/new-actor-system.md) when extending their respective surfaces. Do not broaden an SDK change into a full control-plane rebuild unless the change reaches that layer.

## Source revisions and references

The source review used:

- `lifsys/rivet-dev` baseline `c15a36bbad841f5477667f837cc9ce08fbe079ea`.
- Imported Rivet commit `a9bcdb11a1a326d5158d8aa2f626a95b1a746846`, recorded in [UPSTREAM.md](../../components/rivet/UPSTREAM.md).
- `lifsys/judgement-engine` reference `ee61ef002f18fa95d86f5e0e2209f92459164fc2`.
- Official TypeSafe JavaScript SDK `0.7.0`, pinned in the companion package.
- TypeSafe skill revision `302eea662c54bca6730873fe245bec1d69ebc23d`, with its MIT license retained.

Primary references: [TypeSafe documentation index](https://docs.typesafe.ai/llms.txt), [System One API](https://docs.typesafe.ai/api/system-one), [TypeSafe SDK](https://docs.typesafe.ai/sdk/javascript), [authoring skill](https://docs.typesafe.ai/agent-skill), [Rivet Rust quickstart](https://rivet.dev/actors/docs/quickstart/rust/), [Rivet workflow source](../../components/workflows/packages/workflows/src/rivetkit/mod.ts), and [repository integration rules](../integration/interoperability.md).

# Applying Jev to Actors

These examples compose the opt-in feature with existing RivetKit APIs. The SDK supplies typed inference and the official TypeSafe primitives. The application supplies the vocabulary, questions, evidence contract and decision rules.

| File | Purpose |
| --- | --- |
| [canonical-classification.ts](./canonical-classification.ts) | Pure request preparation, source validation and an explicit decision table. |
| [canonical-index-actor.ts](./canonical-index-actor.ts) | `createVars`, actor actions, SQLite receipts and exact canonical-ID lookup. |
| [authoring-actor.ts](./authoring-actor.ts) | Load the bundled skill for a host-supplied code-generating model. |
| [composition.ts](./composition.ts) | Register both actor definitions in one existing Rivet registry. |

Imports start no actors and perform no inference. The host calls `createExampleRegistry({ canonicalIndex, author })`, then serves the returned registry through its normal Rivet deployment. Alternatively, register either factory's actor alongside the application's existing actors. These files are application examples; the package's public SDK does not export this classification policy.

## Caller-owned configuration

`canonicalIndex` is a `CanonicalIndexActorOptions` value:

```ts
{
  jev: {
    model: configuredModel,
    clientOptions: { apiKey: serverApiKey },
  },
  catalog: applicationCatalog,
  questionSet: applicationQuestionSet,
}
```

The host provides a model deliberately and keeps its credentials on the server. A `JevClient` can instead be injected through `jev.client`; this is also the fixture-test boundary.

`CanonicalCatalog` contains an ID, a version, and concepts with explicit `id`, `label` and `definition` fields. These IDs become the Choice criteria keys. Reordering a catalog does not change what an ID means, and the code never maps a result through an array position. Duplicate IDs are rejected. The host is responsible for stable meanings and authorizing access to the catalog.

`ClassificationContract` contains its own ID/version, the Choice question, the applicability Noul question, true/false criteria, and `{ no, yes }` thresholds. Wording must ask which catalog concept best describes the supplied text and whether any listed concept applies. Both questions carry the complete catalog because the questions are independent. No question, catalog, threshold or domain ontology is built into the SDK.

The example's decision table is explicit:

| Condition | Decision | Canonical index entry |
| --- | --- | --- |
| Empty catalog | `no_candidates`; skip inference | None |
| Applicability probability `<= no` | `no_match` | None |
| Probability `> no` and `< yes` | `uncertain` | None |
| Probability `>= yes` | `matched`, using the validated Choice ID | Append |
| Invalid input, invalid result or provider failure | Throw an error | None |

Thresholds must satisfy `0 <= no < yes <= 1`. Their suitability is an application evaluation question. Choice confidence describes the returned distribution's concentration; it does not establish correctness. An applicable catalog also does not prove that the selected concept or the source's claims are correct.

The canonical boundary performs runtime validation; SDK TypeScript response types alone do not validate HTTP JSON. The guards require Choice/Noul discriminators, finite confidence and probabilities in `[0, 1]`, exactly the catalog's probability keys, and a selected ID with the highest probability (ties allowed). Choice probabilities must sum to one within an absolute `1e-6` tolerance, with machine-precision slack at that boundary. This tolerance handles serialization roundoff; it never clamps or renormalizes a result and is separate from the caller's decision thresholds. Malformed output throws before an index entry is created.

## Actor actions and durable evidence

`createCanonicalIndexActor(options)` keeps its Jev client in `c.vars.jev`; Rivet recreates that ephemeral client when the actor activates. Its actor-local SQLite database holds the durable records.

- `classify(revision, span?)` validates a `TextRevision`, asks the caller's questions and records the result. The optional span uses JavaScript UTF-16 offsets, with an exclusive end. The default is the entire text.
- `observation(id)` returns the retained receipt or `null`.
- `lookup(conceptId)` returns up to 100 historical matches for the actor definition's exact catalog ID, version and digest. It does not silently select the latest source revision.

Each successful classification retains the source/revision IDs, full-text digest, exact span and excerpt digest; the actual excerpt sent to the model; full catalog/question definitions and versions; their digests; the requested model; the complete official result, including returned model, probabilities and usage; and the explicit decision. The host retains the full immutable source revision in its source store. A verified text digest binds the supplied bytes; it does not authenticate the source or its claims.

The catalog and question digests bind this example's exact `JSON.stringify` encoding. They do not claim conformance to an external JSON canonicalization standard. Changing wording, thresholds or concept meaning requires an intentional version change. A historical observation remains tied to its original definitions.

The receipt and any derived canonical entry are inserted in one SQLite transaction after inference completes. The fixture verifies that an index-insert failure rolls back the receipt insert too. The transaction holds no model request. Index source/revision IDs come from evidence captured before inference, so later mutation of the input object cannot change those references. `classificationRecorded` is broadcast after the commit; the durable receipt is the recovery record if delivery is interrupted.

Input validation fails before inference and is not recorded as a model observation. Inference/result-validation failures are recorded as failures and rethrown. If an optional Jev observer fails after successful inference, the failure record preserves that successful result without creating a canonical entry. Failure records deliberately omit arbitrary exception messages and credentials. If recording also fails, the action throws both errors in an `AggregateError`.

If the post-inference SQLite transaction cannot confirm its recording, the action throws `CanonicalIndexRecordingError`. Its `receipt: CanonicalIndexReceipt` preserves the result, definitions and decision, and `cause` preserves the storage error. The action does not call the provider again. A storage failure can be ambiguous after a commit: reconcile `receipt.id` against the actor database before retrying persistence or inference. The error does not prove the receipt is absent.

These custom errors are in-process objects. Do not assume Rivet RPC transmits their class, `receipt`, `cause`, or other custom properties. Handle them server-side or catch them before the RPC serialization boundary and explicitly return the application's allowed recovery fields, such as an error code and observation ID. An authorized recovery path can retain or return the result according to the application's data contract; a generic remote error is not that contract.

This example appends records through its provided actions; it does not install database triggers to restrict other trusted application code. It also does not implement request deduplication or exactly-once external inference: a process failure after a provider response but before persistence can require reconciliation, and a repeated call creates a new observation. Applications needing restart-safe orchestration should add stable request IDs and their existing workflow's durable steps, and inspect an observer error's receipt before retrying a paid call. Authentication, tenant/actor key selection, source access and retention belong to the host application.

The canonical projection is exact SQL lookup by a versioned concept ID. It is not BM25, vector search, a graph index, or an implementation of Seax/SeaxR. Those retrieval systems can compose with this actor by retaining the same versioned IDs and observation references.

## Skill access for code-generating actors

`createIntegrationAuthorActor(author)` exposes `draftIntegration(task)`. It loads `getTypeSafeSkill()`, supplies the verified skill text as instructions to the injected `author.generate` function, and returns the generated source with the skill's provenance. The host supplies the real code-generation integration. This action does not execute or deploy the generated code.

The skill teaches the authoring model how to use Jev. Runtime Jev calls receive the concrete text, catalog criteria and typed questions prepared by the application; the full authoring skill is not included as Jev state.

## Reference and verification scope

The evidence and catalog composition follows reusable patterns visible in [`lifsys/judgement-engine` at `ee61ef0`](https://github.com/lifsys/judgement-engine/tree/ee61ef002f18fa95d86f5e0e2209f92459164fc2): [`src/ontology.rs`](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/ontology.rs), [`src/evidence.rs`](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/evidence.rs), and [`src/providers/typed.rs`](https://github.com/lifsys/judgement-engine/blob/ee61ef002f18fa95d86f5e0e2209f92459164fc2/src/providers/typed.rs). This example does not port that application's authority rules, domain decisions or execution engine.

Run `npm run check` from the package directory. Typechecking uses the package's pinned `rivetkit@3.1.2-rc.9` and `@typesafe-ai/sdk@0.7.0`. Fixture tests verify request construction, canonical IDs, malformed-response rejection, decision boundaries, captured evidence references and local SQL atomicity/recovery receipts. Fixture responses do not measure model accuracy. No live Jev call or deployed Rivet Engine lifecycle test is included in this verification.

# Workflows

`@rivet-dev/workflows` is the durable, replayable multi-step layer on Rivet actors. The package README is [repos/workflows/README.md](../repos/workflows/README.md). The published manual is one HTML document. Its extracted text is [site-html/workflows/docs.md](../site-html/workflows/docs.md) (about 61,000 characters, 56 headings). Subroutes such as `/workflows/docs/steps` are the same document. The source bundle in the workflows repo is thin on purpose: one docs page plus four guides. The website owns the long manual.

```sh
pnpm add @rivet-dev/workflows
```

```ts
import { setup, workflow } from "@rivet-dev/workflows";

export const report = workflow({
  state: { status: "pending" as "pending" | "complete" },
  run: async (ctx) => {
    await ctx.step("generate", async (step) => {
      step.log.info("generating report");
      step.state.status = "complete";
    });
  },
  actions: {
    status: (ctx) => ctx.state,
  },
});

export const registry = setup({ use: { report } });
```

The package preserves the existing workflow history encoding and uses RivetKit's public workflow-host capabilities. It re-exports RivetKit, so a workflow and an ordinary `actor()` share a registry without a second direct dependency. RivetKit owns the internal SQLite schema and its migrations. If you need a new column in that schema, the change belongs in RivetKit, not in a private migration inside the workflows package.

## When a step is the right unit

A step is a checkpoint. On replay, a finished step returns its recorded result and does not run again. Put externally visible work inside a step: a charge, an email, a write to another system, a model call you cannot afford twice. Keep pure computation outside steps when re-running it is cheap and safe.

The extracted manual groups the API as follows. Open the extract for the prose under each anchor.

| Section | What it covers |
| --- | --- |
| Quickstart | A simple workflow, loops, setup and teardown |
| Steps | Step-only access to actor APIs, terminal failures as data, checkpoint-friendly loops |
| Queues and messaging | Queues, request-response, workers, batch drains, bounded concurrency, signal loops, human approval |
| Timers and concurrency | Timers, timeouts, `join`, `race`, fan-out and fan-in, scatter-gather across actors, poll and backoff, child workers |
| Failure and recovery | Error hooks, rollback, cross-actor sagas |
| Versioning | Versioned evolution, `getVersion` gates, migrations |
| Patterns | Progress in state plus broadcast, cron plus queue, setup around a loop |
| Reference | Debugging and recommendations |
| Deploy | The same Cloud, BYOC, and self-host choices as actors |

Human approval is a queue pattern: the workflow waits on a queue, a person or another service enqueues the decision, and the step completes. The guide is [site/guides/human-in-the-loop.md](../site/guides/human-in-the-loop.md). The agent-specific version is [site/guides/agent-human-in-the-loop.md](../site/guides/agent-human-in-the-loop.md).

## Guides and examples

Authored guides, published at `/guides/` and mirrored here:

| Guide | Snapshot |
| --- | --- |
| AI workflows | [site/guides/ai-workflows.md](../site/guides/ai-workflows.md) |
| Human in the loop | [site/guides/human-in-the-loop.md](../site/guides/human-in-the-loop.md) |
| Webhooks | [site/guides/handle-webhooks.md](../site/guides/handle-webhooks.md) |
| Cron | [site/guides/cron-jobs.md](../site/guides/cron-jobs.md) |
| Webhook delivery | [site/guides/webhook-delivery.md](../site/guides/webhook-delivery.md) |
| Agent workflows | [site/guides/agent-workflows.md](../site/guides/agent-workflows.md) |

Source MDX for the workflows bundle is [repos/workflows/docs](../repos/workflows/docs). Snippet examples that those pages embed live in [repos/workflows/examples](../repos/workflows/examples). The actor-repo example that hosts the Workflow SDK is [repos/rivet/examples/workflow-sdk](../repos/rivet/examples/workflow-sdk). Dynamic Apps has a generated app whose job actor runs a workflow: [repos/dynamic-apps/examples/apps-workflows](../repos/dynamic-apps/examples/apps-workflows).

The ecosystem page is [site/ecosystem/rivet-workflows.md](../site/ecosystem/rivet-workflows.md). The launch note is [site-html/changelog/2026-02-24-introducing-rivet-workflows.md](../site-html/changelog/2026-02-24-introducing-rivet-workflows.md).

## Versioning a running workflow

The manual's versioning section is the contract. A deploy can leave in-flight workflows on the old code until they sleep, then wake them on the new code. Gates with `getVersion` let a run stay on the path it started. Migrations change state between versions. Do not reorder or rename a step that in-flight runs have already recorded, unless the version gate sends those runs down a different function. The actor version rules in [site/docs/versions.md](../site/docs/versions.md) still apply to the process that hosts the workflow.

## Failure

Treat a terminal failure as data when the caller must see it. Use the error hook and rollback when a later step must undo an earlier one. A saga across actors is compensating actions on the other actors, not a distributed transaction. The extract's headings for this are `error-hooks`, `rollback`, and `cross-actor-saga-compensating-actions`.

Timeouts and `race` cover the case where a step must lose to a deadline. `join` waits for a set of child work. Child workers and scatter-gather are how a coordinator actor fans out to other actor keys.

## Relationship to queues on the actor

The actor manual's queues page is deprecated. The workflows manual still teaches queues as the way a workflow receives work and waits for a human. Prefer the workflows queue when you are already inside `workflow()`. Prefer an ordinary action when the caller is online and the work finishes in that request. The queue sandbox example in the rivet repo is a demonstration of the older actor queues. Read [site/actors/docs/deprecated/queues.md](../site/actors/docs/deprecated/queues.md) before building on it.

## Changing the package

The workflows contributor note is one paragraph: after merging docs or examples, publish them by following `SYNCING_PRODUCT_DOCS.md` in a checkout of `rivet-dev/website`. See [repos/workflows/AGENTS.md](../repos/workflows/AGENTS.md). There is no longer local contributing guide in the copied tree. Behavior changes that need a new host capability have to land in RivetKit first, then the package may call them. History encoding is explicitly preserved, so a change to how history is stored is a compatibility change.

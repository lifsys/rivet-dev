import assert from "node:assert/strict";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { test } from "node:test";
import type { RawAccess } from "rivetkit/db";
import {
  createJevFeature,
  type JevClient,
  type Questions,
  type SystemOneRequest,
  type SystemOneResult,
} from "../src/index.js";
import {
  decideClassification,
  prepareClassification,
  sha256Text,
  type CanonicalCatalog,
  type ClassificationContract,
} from "./canonical-classification.js";
import { CanonicalIndexRecordingError, createCanonicalIndexActor } from "./canonical-index-actor.js";

// Synthetic fixtures exercise contracts and storage. They make no accuracy claim.
const catalog: CanonicalCatalog = {
  id: "fixture:purpose", version: "1",
  concepts: [
    { id: "purpose:request", label: "Request", definition: "The writer asks someone to do something." },
    { id: "purpose:report", label: "Report", definition: "The writer reports something that happened." },
  ],
};
const contract: ClassificationContract = {
  id: "fixture:classification", version: "1",
  choiceQuestion: "Which purpose best describes the text?",
  applicabilityQuestion: "Does any listed purpose describe the text?",
  applies: "At least one listed purpose describes the text.",
  doesNotApply: "None of the listed purposes describes the text.",
  thresholds: { no: 0.2, yes: 0.8 },
};
const text = "Please send the estimate.";
const revision = { sourceId: "fixture:source", revisionId: "revision:1", text, sha256: sha256Text(text) };

function answers(probability: number, selected = "purpose:request") {
  return {
    category: {
      type: "choice" as const, choice: selected, confidence: 0.99,
      probabilities: { "purpose:request": 0.99, "purpose:report": 0.01 },
    },
    applicable: { type: "noul" as const, noul: probability },
  };
}

test("canonical IDs and source spans survive request construction", () => {
  const prepared = prepareClassification(catalog, contract, revision, { start: 0, end: 6 });
  assert.deepEqual(Object.keys(prepared.request!.questions.category.criteria),
    ["purpose:request", "purpose:report"]);
  assert.deepEqual(prepared.request!.state, { text: "Please" });
  assert.deepEqual(prepared.evidence.span, { start: 0, end: 6, unit: "utf16" });
  assert.equal(prepared.evidence.sha256, revision.sha256);
  assert.equal(prepared.evidence.excerptSha256, sha256Text("Please"));
  assert.deepEqual(prepared.request!.questions.applicable.instructions, {
    question: contract.applicabilityQuestion,
    concepts: prepared.request!.questions.category.criteria,
  });
  const reversed = { ...catalog, concepts: [...catalog.concepts].reverse() };
  assert.equal(decideClassification(reversed, contract, answers(0.9)).conceptId, "purpose:request");
});

test("invalid evidence, duplicate IDs and invalid thresholds throw", () => {
  assert.throws(() => prepareClassification(catalog, contract, { ...revision, text: "Changed" }), /SHA-256/);
  assert.throws(() => prepareClassification(catalog, contract, revision, { start: 0, end: 999 }), /span/);
  assert.throws(() => prepareClassification({ ...catalog, concepts: [catalog.concepts[0]!, catalog.concepts[0]!] },
    contract, revision), /Duplicate/);
  assert.throws(() => prepareClassification(catalog,
    { ...contract, thresholds: { no: 0.8, yes: 0.2 } }, revision), /Thresholds/);
});

test("caller boundaries govern the decision; concentration cannot override them", () => {
  assert.equal(decideClassification(catalog, contract, answers(0.2)).status, "no_match");
  assert.equal(decideClassification(catalog, contract, answers(0.5)).status, "uncertain");
  assert.equal(decideClassification(catalog, contract, answers(0.8)).status, "matched");
  assert.throws(() => decideClassification(catalog, contract, answers(NaN)), /probability/);
  assert.throws(() => decideClassification(catalog, contract, answers(0.9, "unknown:id")), /outside/);
});

test("an empty catalog produces no forced Choice request", () => {
  assert.equal(prepareClassification({ ...catalog, concepts: [] }, contract, revision).request, null);
});

function changedCategory(fields: Record<string, unknown>) {
  const valid = answers(0.9);
  return { ...valid, category: { ...valid.category, ...fields } };
}

const malformedAnswers: Array<[string, unknown]> = [
  ["null answers", null],
  ["missing category", { applicable: { type: "noul", noul: 0.9 } }],
  ["wrong Choice discriminator", changedCategory({ type: "score" })],
  ["wrong Noul discriminator", { ...answers(0.9), applicable: { type: "choice", noul: 0.9 } }],
  ["non-finite confidence", changedCategory({ confidence: Infinity })],
  ["confidence outside [0,1]", changedCategory({ confidence: -0.1 })],
  ["Noul outside [0,1]", answers(1.1)],
  ["string probability", changedCategory({ probabilities: { "purpose:request": "0.99", "purpose:report": 0.01 } })],
  ["non-finite probability", changedCategory({ probabilities: { "purpose:request": Infinity, "purpose:report": 0.01 } })],
  ["probability outside [0,1]", changedCategory({ probabilities: { "purpose:request": 1.1, "purpose:report": -0.1 } })],
  ["missing catalog probability", changedCategory({ probabilities: { "purpose:request": 1 } })],
  ["extra probability key", changedCategory({ probabilities: { "purpose:request": 0.99, "purpose:report": 0.01, unknown: 0 } })],
  ["unnormalized probabilities", changedCategory({ probabilities: { "purpose:request": 0.7, "purpose:report": 0.1 } })],
  ["selected ID below maximum", changedCategory({ choice: "purpose:report" })],
  ["reviewer's malformed response", changedCategory({ type: "score", confidence: Infinity, probabilities: { badKey: 99 } })],
];

for (const [name, malformed] of malformedAnswers) {
  test(`canonical decision rejects ${name}`, () => {
    assert.throws(() => decideClassification(catalog, contract, malformed), TypeError);
  });
}

test("normalization allows rounding within 1e-6 and selected maxima may tie", () => {
  const rounded = changedCategory({
    confidence: 0.5, probabilities: { "purpose:request": 0.5, "purpose:report": 0.4999995 },
  });
  assert.equal(decideClassification(catalog, contract, rounded).status, "matched");
  const tied = changedCategory({
    choice: "purpose:report", confidence: 0.5,
    probabilities: { "purpose:request": 0.5, "purpose:report": 0.5 },
  });
  assert.equal(decideClassification(catalog, contract, tied).conceptId, "purpose:report");
});

function sqliteFixture(failIndex = false) {
  const sqlite = new DatabaseSync(":memory:");
  const sql: RawAccess = {
    execute: async <T extends Record<string, unknown>>(query: string, ...args: unknown[]): Promise<T[]> => {
      if (failIndex && query.startsWith("INSERT INTO example_canonical_entries")) {
        throw new Error("fixture index write failed");
      }
      return sqlite.prepare(query).all(...args as SQLInputValue[]) as T[];
    },
    transaction: async (callback) => {
      sqlite.exec("BEGIN");
      try {
        const result = await callback(sql);
        sqlite.exec("COMMIT");
        return result;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    close: async () => sqlite.close(),
  };
  return sql;
}

async function actorFixture(options: {
  failIndex?: boolean;
  empty?: boolean;
  providerError?: Error;
  result?: unknown;
  beforeResult?: () => void | Promise<void>;
} = {}) {
  let calls = 0;
  const result = "result" in options ? options.result
    : { model: "fixture:resolved-model", answers: answers(0.9), usage: { input_tokens: 10, output_tokens: 2 } };
  const client: JevClient = {
    async systemOne<Q extends Questions>(_request: SystemOneRequest<Q>): Promise<SystemOneResult<Q>> {
      calls++;
      if (options.providerError) throw options.providerError;
      await options.beforeResult?.();
      return result as unknown as SystemOneResult<Q>;
    },
  };
  const jev = { model: "fixture:requested-model", client };
  const definition = createCanonicalIndexActor({
    jev, catalog: options.empty ? { ...catalog, concepts: [] } : catalog, questionSet: contract,
  });
  const sql = sqliteFixture(options.failIndex);
  const config = definition.config;
  assert.ok("db" in config && config.db);
  await config.db.onMigrate(sql);
  const events: unknown[] = [];
  const actions = config.actions;
  assert.ok(actions);
  // Direct action fixture: SQLite is real, actor context/provider outputs are injected.
  // This does not start a Rivet Engine or claim a lifecycle integration test.
  const context = {
    db: sql, vars: { jev: createJevFeature(jev) }, abortSignal: new AbortController().signal,
    broadcast: (...args: unknown[]) => { events.push(args); },
  } as unknown as Parameters<typeof actions.classify>[0];
  return { actions, context, sql, result, events, calls: () => calls };
}

test("SQLite commits the exact result, provenance and canonical entry together", async () => {
  const f = await actorFixture();
  try {
    const classification = await f.actions.classify(f.context, revision);
    const receipt = await f.actions.observation(f.context, classification.observationId);
    assert.deepEqual(receipt.result, f.result);
    assert.equal(receipt.requestedModel, "fixture:requested-model");
    assert.equal(receipt.provenance.evidence.revisionId, revision.revisionId);
    assert.equal(receipt.provenance.definitions.questionSet.version, contract.version);
    const rows = await f.actions.lookup(f.context, "purpose:request");
    assert.equal(rows.length, 1);
    assert.equal(rows[0]!.observation_id, classification.observationId);
    assert.equal(rows[0]!.concept_id, "purpose:request");
    assert.equal(f.calls(), 1);
    assert.equal(f.events.length, 1);
  } finally { await f.sql.close(); }
});

test("a failed index insert preserves the paid receipt, rolls back and emits no event", async () => {
  const f = await actorFixture({ failIndex: true });
  try {
    await assert.rejects(f.actions.classify(f.context, revision), (error) => {
      assert.ok(error instanceof CanonicalIndexRecordingError);
      assert.deepEqual(error.receipt.result, f.result);
      assert.equal(error.receipt.decision.status, "matched");
      assert.equal(error.receipt.provenance.evidence.revisionId, revision.revisionId);
      assert.ok(error.cause instanceof Error);
      assert.match(error.cause.message, /index write failed/);
      return true;
    });
    assert.deepEqual(await f.sql.execute("SELECT * FROM example_jev_observations"), []);
    assert.deepEqual(await f.sql.execute("SELECT * FROM example_canonical_entries"), []);
    assert.equal(f.calls(), 1);
    assert.equal(f.events.length, 0);
  } finally { await f.sql.close(); }
});

test("an empty catalog records no_candidates without calling the provider", async () => {
  const f = await actorFixture({ empty: true });
  try {
    const classification = await f.actions.classify(f.context, revision);
    assert.equal(classification.decision.status, "no_candidates");
    const receipt = await f.actions.observation(f.context, classification.observationId);
    assert.equal(receipt.status, "not_called");
    assert.equal(receipt.result, null);
    assert.equal(f.calls(), 0);
    assert.deepEqual(await f.sql.execute("SELECT * FROM example_canonical_entries"), []);
  } finally { await f.sql.close(); }
});

test("provider errors remain errors and cannot create a canonical entry", async () => {
  const providerError = new Error("fixture provider error");
  const f = await actorFixture({ providerError });
  try {
    await assert.rejects(f.actions.classify(f.context, revision), (error) => error === providerError);
    const rows = await f.sql.execute<{ receipt_json: string }>("SELECT * FROM example_jev_observations");
    assert.equal(rows.length, 1);
    assert.equal(JSON.parse(rows[0]!.receipt_json).status, "failed");
    assert.deepEqual(await f.sql.execute("SELECT * FROM example_canonical_entries"), []);
    assert.equal(f.events.length, 0);
  } finally { await f.sql.close(); }
});

test("a malformed provider answer is recorded as a failure and cannot enter the index", async () => {
  const f = await actorFixture({ result: {
    model: "fixture:model", answers: changedCategory({ type: "score" }),
    usage: { input_tokens: 10, output_tokens: 2 },
  } });
  try {
    await assert.rejects(f.actions.classify(f.context, revision), /category.type must be choice/);
    const rows = await f.sql.execute<{ receipt_json: string }>("SELECT * FROM example_jev_observations");
    assert.equal(rows.length, 1);
    assert.equal(JSON.parse(rows[0]!.receipt_json).status, "failed");
    assert.deepEqual(await f.sql.execute("SELECT * FROM example_canonical_entries"), []);
    assert.equal(f.calls(), 1);
    assert.equal(f.events.length, 0);
  } finally { await f.sql.close(); }
});

test("a null provider result is an error, never an empty-catalog decision", async () => {
  const f = await actorFixture({ result: null });
  try {
    await assert.rejects(f.actions.classify(f.context, revision), TypeError);
    const rows = await f.sql.execute<{ receipt_json: string }>("SELECT * FROM example_jev_observations");
    assert.equal(JSON.parse(rows[0]!.receipt_json).status, "failed");
    assert.deepEqual(await f.sql.execute("SELECT * FROM example_canonical_entries"), []);
    assert.equal(f.events.length, 0);
  } finally { await f.sql.close(); }
});

test("index references use the evidence captured before awaiting inference", async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const f = await actorFixture({ beforeResult: () => gate });
  try {
    const mutableRevision = { ...revision };
    const pending = f.actions.classify(f.context, mutableRevision);
    mutableRevision.sourceId = "fixture:mutated-source";
    mutableRevision.revisionId = "revision:mutated";
    release();
    const classification = await pending;
    const receipt = await f.actions.observation(f.context, classification.observationId);
    const rows = await f.actions.lookup(f.context, "purpose:request");
    assert.equal(receipt.provenance.evidence.sourceId, revision.sourceId);
    assert.equal(receipt.provenance.evidence.revisionId, revision.revisionId);
    assert.equal(rows[0]!.source_id, revision.sourceId);
    assert.equal(rows[0]!.revision_id, revision.revisionId);
    assert.equal(f.calls(), 1);
  } finally { release(); await f.sql.close(); }
});

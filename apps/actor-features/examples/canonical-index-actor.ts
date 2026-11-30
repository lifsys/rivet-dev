import { randomUUID } from "node:crypto";
import { actor } from "rivetkit";
import { db } from "rivetkit/db";
import {
  createJevFeature,
  JevObservationError,
  type JevFeatureOptions,
  type SystemOneResult,
} from "../src/index.js";
import {
  decideClassification,
  prepareClassification,
  sha256Text,
  validateClassificationConfig,
  type CanonicalCatalog,
  type ClassificationContract,
  type ClassificationDecision,
  type TextRevision,
  type TextSpan,
} from "./canonical-classification.js";

export interface CanonicalIndexActorOptions {
  jev: JevFeatureOptions;
  catalog: CanonicalCatalog;
  questionSet: ClassificationContract;
}

type PreparedClassification = ReturnType<typeof prepareClassification>;
type ClassificationResult = SystemOneResult<NonNullable<PreparedClassification["request"]>["questions"]>;

/** The intended SQLite receipt; reconcile its id when recording cannot be confirmed. */
export interface CanonicalIndexReceipt {
  readonly id: string;
  readonly startedAt: string;
  readonly recordedAt: string;
  readonly provenance: PreparedClassification & {
    definitions: { catalog: CanonicalCatalog; questionSet: ClassificationContract };
    catalogSha256: string;
    questionSetSha256: string;
  };
  readonly requestedModel: string;
  readonly status: "not_called" | "observed";
  readonly result: ClassificationResult | null;
  readonly decision: ClassificationDecision;
}

/** Inspect/reconcile this paid result before retrying. RPC transport needs explicit handling. */
export class CanonicalIndexRecordingError extends Error {
  readonly receipt: CanonicalIndexReceipt;

  constructor(receipt: CanonicalIndexReceipt, cause: unknown) {
    super("Canonical classification completed, but its SQLite recording could not be confirmed", { cause });
    this.name = "CanonicalIndexRecordingError";
    this.receipt = receipt;
  }
}

/**
 * An application example, not a new Rivet config property or a judgment engine.
 * Importing this module starts no actor, opens no database and calls no model.
 */
export function createCanonicalIndexActor(options: CanonicalIndexActorOptions) {
  // Pin the caller's definitions for this actor definition; retain exact copies in receipts.
  const catalog = structuredClone(options.catalog);
  const questionSet = structuredClone(options.questionSet);
  validateClassificationConfig(catalog, questionSet);

  return actor({
    db: db({
      onMigrate: async (sql) => {
        await sql.execute(`CREATE TABLE IF NOT EXISTS example_jev_observations (
          id TEXT PRIMARY KEY, recorded_at TEXT NOT NULL, receipt_json TEXT NOT NULL
        )`);
        await sql.execute(`CREATE TABLE IF NOT EXISTS example_canonical_entries (
          observation_id TEXT PRIMARY KEY, source_id TEXT NOT NULL, revision_id TEXT NOT NULL,
          catalog_id TEXT NOT NULL, catalog_version TEXT NOT NULL, catalog_sha256 TEXT NOT NULL,
          concept_id TEXT NOT NULL,
          FOREIGN KEY(observation_id) REFERENCES example_jev_observations(id)
        )`);
        await sql.execute(`CREATE INDEX IF NOT EXISTS example_canonical_lookup
          ON example_canonical_entries(catalog_id, catalog_version, catalog_sha256, concept_id)`);
      },
    }),
    createVars: () => ({ jev: createJevFeature(options.jev) }),
    actions: {
      classify: async (c, revision: TextRevision, span?: TextSpan) => {
        const prepared = prepareClassification(catalog, questionSet, revision, span);
        const id = randomUUID();
        const startedAt = new Date().toISOString();
        const definitions = { catalog, questionSet };
        // The full definitions are also retained. These hashes bind this exact encoding;
        // they are not a claim of compatibility with an external JSON canonicalization spec.
        const catalogSha256 = sha256Text(JSON.stringify(catalog));
        const questionSetSha256 = sha256Text(JSON.stringify(questionSet));
        const provenance = { ...prepared, definitions, catalogSha256, questionSetSha256 };
        let decision: ClassificationDecision;
        let result: ClassificationResult | null = null;
        try {
          if (prepared.request === null) {
            decision = { status: "no_candidates", conceptId: null, applicability: null };
          } else {
            result = await c.vars.jev.ask(prepared.request, { signal: c.abortSignal });
            decision = decideClassification(catalog, questionSet, result.answers);
          }
        } catch (error) {
          // An inference/validation/observer failure is an error, never "no match".
          // Keep a paid result when inference succeeded but its observer failed.
          const observedResult = result ?? (
            error instanceof JevObservationError && error.receipt.outcome.status === "succeeded"
              ? error.receipt.outcome.result
              : null
          );
          try {
            await c.db.execute(
              "INSERT INTO example_jev_observations VALUES (?, ?, ?)",
              id, new Date().toISOString(), JSON.stringify({
                id, startedAt, provenance, requestedModel: c.vars.jev.model,
                status: "failed", observedResult,
                error: { name: error instanceof Error ? error.name : "UnknownError" },
              }),
            );
          } catch (recordingError) {
            throw new AggregateError([error, recordingError], "Classification and failure recording failed");
          }
          throw error;
        }

        const recordedAt = new Date().toISOString();
        const receipt: CanonicalIndexReceipt = {
          id, startedAt, recordedAt, provenance, requestedModel: c.vars.jev.model,
          status: result === null ? "not_called" : "observed", result, decision,
        };
        // Model results (including probabilities/usage) and the derived index commit together.
        // No network/model call is held inside this transaction.
        try {
          await c.db.transaction(async (tx) => {
            await tx.execute("INSERT INTO example_jev_observations VALUES (?, ?, ?)",
              id, recordedAt, JSON.stringify(receipt));
            if (decision.status === "matched") {
              await tx.execute("INSERT INTO example_canonical_entries VALUES (?, ?, ?, ?, ?, ?, ?)",
                id, prepared.evidence.sourceId, prepared.evidence.revisionId, catalog.id, catalog.version,
                catalogSha256, decision.conceptId);
            }
          });
        } catch (cause) {
          // The caller can inspect the result without issuing another model request.
          throw new CanonicalIndexRecordingError(receipt, cause);
        }
        c.broadcast("classificationRecorded", { observationId: id, decision });
        return { observationId: id, decision };
      },
      observation: async (c, id: string) => {
        const rows = await c.db.execute<{ receipt_json: string }>(
          "SELECT receipt_json FROM example_jev_observations WHERE id = ?", id,
        );
        return rows[0] ? JSON.parse(rows[0].receipt_json) : null;
      },
      lookup: async (c, conceptId: string) => {
        if (!catalog.concepts.some((concept) => concept.id === conceptId)) {
          throw new TypeError("Unknown canonical ID for this catalog revision");
        }
        // Historical matches, each tied to an immutable observation; not an implicit "latest".
        return c.db.execute(`SELECT e.*, o.recorded_at FROM example_canonical_entries e
          JOIN example_jev_observations o ON o.id = e.observation_id
          WHERE e.catalog_id = ? AND e.catalog_version = ? AND e.catalog_sha256 = ?
            AND e.concept_id = ? ORDER BY o.recorded_at DESC, e.observation_id LIMIT 100`,
        catalog.id, catalog.version, sha256Text(JSON.stringify(catalog)), conceptId);
      },
    },
  });
}

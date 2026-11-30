import { createHash } from "node:crypto";
import {
  choice,
  noul,
  type ChoiceResponse,
  type NoulResponse,
  type SystemOneRequest,
} from "../src/index.js";

/** Application-owned vocabulary. The SDK does not supply a domain taxonomy. */
export interface CanonicalCatalog {
  id: string;
  version: string;
  concepts: Array<{ id: string; label: string; definition: string }>;
}

/** All wording and decision thresholds are supplied by the application. */
export interface ClassificationContract {
  id: string;
  version: string;
  choiceQuestion: string;
  applicabilityQuestion: string;
  applies: string;
  doesNotApply: string;
  thresholds: { no: number; yes: number };
}

export interface TextRevision {
  sourceId: string;
  revisionId: string;
  text: string;
  /** SHA-256 of the complete revision's UTF-8 text, verified before inference. */
  sha256: string;
}

export interface TextSpan {
  /** JavaScript UTF-16 string offsets; end is exclusive. */
  start: number;
  end: number;
}

export type ClassificationDecision =
  | { status: "matched"; conceptId: string; applicability: number }
  | { status: "no_match" | "uncertain"; conceptId: null; applicability: number }
  | { status: "no_candidates"; conceptId: null; applicability: null };

export function sha256Text(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function requireText(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${field} must be a non-empty string`);
  }
}

function requireId(value: unknown, field: string): asserts value is string {
  requireText(value, field);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,255}$/.test(value)) {
    throw new TypeError(`${field} must be an ASCII identifier of 1 to 256 characters`);
  }
}

function requireRecord(value: unknown, field: string): asserts value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError(`${field} must be an object`);
  }
}

function requireProbability(value: unknown, field: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new TypeError(`${field} must be a finite probability in [0, 1]`);
  }
}

// Absolute rounding tolerance for the sum only; values are never clamped or renormalized.
const NORMALIZATION_TOLERANCE = 1e-6;

function validateAnswers(
  catalog: CanonicalCatalog,
  answers: unknown,
): asserts answers is { category: ChoiceResponse; applicable: NoulResponse } {
  requireRecord(answers, "answers");
  const { category, applicable } = answers;
  requireRecord(category, "category");
  requireRecord(applicable, "applicable");
  if (category.type !== "choice") throw new TypeError("category.type must be choice");
  if (applicable.type !== "noul") throw new TypeError("applicable.type must be noul");
  requireProbability(applicable.noul, "applicable.noul");
  requireProbability(category.confidence, "category.confidence");

  const ids = new Set(catalog.concepts.map((concept) => concept.id));
  if (typeof category.choice !== "string" || !ids.has(category.choice)) {
    throw new TypeError("Provider selected an ID outside this catalog revision");
  }
  const probabilities = category.probabilities;
  requireRecord(probabilities, "category.probabilities");
  const keys = Object.keys(probabilities);
  if (keys.length !== ids.size || keys.some((key) => !ids.has(key))) {
    throw new TypeError("Probability keys must exactly match this catalog revision");
  }

  let total = 0;
  let maximum = 0;
  for (const id of ids) {
    const probability = probabilities[id];
    requireProbability(probability, `category.probabilities[${id}]`);
    total += probability;
    maximum = Math.max(maximum, probability);
  }
  // Machine-precision slack avoids rejecting a sum exactly on the documented boundary.
  if (Math.abs(total - 1) > NORMALIZATION_TOLERANCE + Number.EPSILON * ids.size) {
    throw new TypeError("Choice probabilities must sum to 1 within 1e-6");
  }
  const selectedProbability = probabilities[category.choice];
  requireProbability(selectedProbability, "selected probability");
  if (selectedProbability < maximum) {
    throw new TypeError("The selected canonical ID must have the highest probability; ties are allowed");
  }
}

export function validateClassificationConfig(
  catalog: CanonicalCatalog,
  contract: ClassificationContract,
): void {
  requireId(catalog.id, "catalog.id");
  requireId(catalog.version, "catalog.version");
  requireId(contract.id, "questionSet.id");
  requireId(contract.version, "questionSet.version");
  for (const field of ["choiceQuestion", "applicabilityQuestion", "applies", "doesNotApply"] as const) {
    requireText(contract[field], `questionSet.${field}`);
  }
  const { no, yes } = contract.thresholds;
  if (!Number.isFinite(no) || !Number.isFinite(yes) || no < 0 || yes > 1 || no >= yes) {
    throw new TypeError("Thresholds must satisfy 0 <= no < yes <= 1");
  }
  if (!Array.isArray(catalog.concepts)) throw new TypeError("concepts must be an array");
  const ids = new Set<string>();
  for (const concept of catalog.concepts) {
    requireId(concept.id, "concept.id");
    requireText(concept.label, "concept.label");
    requireText(concept.definition, "concept.definition");
    if (ids.has(concept.id)) throw new TypeError(`Duplicate canonical ID: ${concept.id}`);
    ids.add(concept.id);
  }
}

/** Pure preparation: errors and an empty catalog never become a false model answer. */
export function prepareClassification(
  catalog: CanonicalCatalog,
  contract: ClassificationContract,
  revision: TextRevision,
  selectedSpan?: TextSpan,
) {
  validateClassificationConfig(catalog, contract);
  requireId(revision.sourceId, "sourceId");
  requireId(revision.revisionId, "revisionId");
  requireText(revision.text, "text");
  const span = selectedSpan ?? { start: 0, end: revision.text.length };
  if (revision.sha256 !== sha256Text(revision.text)) {
    throw new TypeError("Revision SHA-256 does not match its full text");
  }
  if (!Number.isInteger(span.start) || !Number.isInteger(span.end)
    || span.start < 0 || span.end > revision.text.length || span.start >= span.end) {
    throw new TypeError("Invalid non-empty UTF-16 source span");
  }
  const text = revision.text.slice(span.start, span.end);
  requireText(text, "selected text");
  const criteria = Object.fromEntries(catalog.concepts.map((concept) => [
    concept.id, { label: concept.label, definition: concept.definition },
  ]));
  const questions = {
    category: choice(contract.choiceQuestion, criteria),
    // Questions are independent: this Noul carries the same complete catalog.
    applicable: noul(
      { question: contract.applicabilityQuestion, concepts: criteria },
      { true: contract.applies, false: contract.doesNotApply },
    ),
  };
  const request: SystemOneRequest<typeof questions> = { state: { text }, questions };
  return {
    // Do not dispatch a forced Choice with no candidates.
    request: catalog.concepts.length === 0 ? null : request,
    evidence: {
      sourceId: revision.sourceId,
      revisionId: revision.revisionId,
      sha256: revision.sha256,
      span: { start: span.start, end: span.end, unit: "utf16" as const },
      excerptSha256: sha256Text(text),
    },
    catalog: { id: catalog.id, version: catalog.version },
    questionSet: { id: contract.id, version: contract.version },
  };
}

/** Explicit application decision table. Confidence is not used as correctness. */
export function decideClassification(
  catalog: CanonicalCatalog,
  contract: ClassificationContract,
  answers: unknown,
): ClassificationDecision {
  validateClassificationConfig(catalog, contract);
  if (catalog.concepts.length === 0) {
    return { status: "no_candidates", conceptId: null, applicability: null };
  }
  // SDK TypeScript response types do not replace runtime validation at this boundary.
  validateAnswers(catalog, answers);
  const probability = answers.applicable.noul;
  if (probability <= contract.thresholds.no) {
    return { status: "no_match", conceptId: null, applicability: probability };
  }
  if (probability < contract.thresholds.yes) {
    return { status: "uncertain", conceptId: null, applicability: probability };
  }
  return { status: "matched", conceptId: answers.category.choice, applicability: probability };
}

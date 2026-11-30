import {
  TypeSafeClient,
  type Questions,
  type RequestOptions,
  type SystemOneRequest,
  type SystemOneResult,
  type TypeSafeClientConfig,
} from "@typesafe-ai/sdk";

/** The official SDK boundary, also usable for an injected host implementation. */
export interface JevClient {
  systemOne<Q extends Questions>(
    request: SystemOneRequest<Q>,
    options?: RequestOptions,
  ): PromiseLike<SystemOneResult<Q>>;
}

export type JevOutcome<Q extends Questions = Questions> =
  | { readonly status: "succeeded"; readonly result: SystemOneResult<Q> }
  | {
      readonly status: "failed";
      readonly error: { readonly name: string; readonly message: string };
    };

/**
 * Application evidence. Request options, headers, and client credentials are
 * deliberately absent. State and results are still application data: choose
 * where to record them. Images remain official SDK assets, not JSON blobs.
 * Nested request values and the result are borrowed references, not an immutable
 * snapshot of the SDK's wire payload. Keep inputs unchanged until `ask` settles;
 * observers must read without mutation and copy or serialize data they retain.
 */
export interface JevReceipt<Q extends Questions = Questions> {
  readonly request: SystemOneRequest<Q> & { model: string };
  readonly startedAt: string;
  readonly completedAt: string;
  readonly durationMs: number;
  readonly outcome: JevOutcome<Q>;
}

export type JevObserver = (receipt: JevReceipt) => void | Promise<void>;

type JevConnection =
  | {
      client: JevClient;
      clientOptions?: never;
    }
  | {
      client?: never;
      clientOptions?: Omit<TypeSafeClientConfig, "defaultModel">;
    };

export type JevFeatureOptions = JevConnection & {
  /** Choose a model deliberately. Per-request model overrides remain available. */
  model: string;
  /** Awaited after inference. A recording failure rejects with its outcome. */
  observer?: JevObserver;
};

export interface JevFeature {
  readonly model: string;
  ask<const Q extends Questions>(
    request: SystemOneRequest<Q>,
    options?: RequestOptions,
  ): Promise<SystemOneResult<Q>>;
}

/**
 * Inference finished, but the evidence observer failed. Inspect `receipt`
 * before retrying: a successful paid inference must not be blindly repeated.
 * If inference also failed, `inferenceError` preserves that original error.
 */
export class JevObservationError<Q extends Questions = Questions> extends Error {
  readonly receipt: JevReceipt<Q>;
  readonly inferenceError: unknown;

  constructor(receipt: JevReceipt<Q>, cause: unknown, inferenceError?: unknown) {
    super(
      `Jev inference ${receipt.outcome.status}, but its observer failed`,
      { cause },
    );
    this.name = "JevObservationError";
    this.receipt = receipt;
    this.inferenceError = inferenceError;
  }
}

function requireModel(model: unknown): asserts model is string {
  if (typeof model !== "string" || model.trim().length === 0) {
    throw new TypeError("A non-empty Jev model is required");
  }
}

function describeError(error: unknown): { name: string; message: string } {
  if (error instanceof Error) {
    return { name: error.name, message: error.message };
  }
  return { name: "UnknownError", message: String(error) };
}

/**
 * Compose Jev into any actor's vars or host closure. This adapter makes no
 * decisions, rewrites no primitives, and adds no retry or persistence engine.
 * Request validation, serialization, HTTP, and retry policy belong to the SDK.
 */
export function createJevFeature(options: JevFeatureOptions): JevFeature {
  requireModel(options.model);
  if (options.client !== undefined && options.clientOptions !== undefined) {
    throw new TypeError("Provide either client or clientOptions, not both");
  }

  const model = options.model;
  const observer = options.observer;
  const client: JevClient =
    options.client ?? new TypeSafeClient({ ...options.clientOptions, defaultModel: model });

  async function observe<Q extends Questions>(
    receipt: JevReceipt<Q>,
    inferenceError?: unknown,
  ): Promise<void> {
    if (observer === undefined) return;
    try {
      await observer(receipt);
    } catch (cause) {
      throw new JevObservationError(receipt, cause, inferenceError);
    }
  }

  return Object.freeze({
    model,
    async ask<Q extends Questions>(
      request: SystemOneRequest<Q>,
      requestOptions?: RequestOptions,
    ): Promise<SystemOneResult<Q>> {
      const selectedModel = request.model ?? model;
      requireModel(selectedModel);
      // Preserve the caller's questions, assets, and forward-compatible fields.
      const resolvedRequest = { ...request, model: selectedModel };
      const startedAt = new Date().toISOString();
      const started = performance.now();
      const receipt = (outcome: JevOutcome<Q>): JevReceipt<Q> => ({
        request: resolvedRequest,
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: performance.now() - started,
        outcome,
      });

      let result: SystemOneResult<Q>;
      try {
        result = await client.systemOne(resolvedRequest, requestOptions);
      } catch (error) {
        await observe(receipt({ status: "failed", error: describeError(error) }), error);
        throw error;
      }
      await observe(receipt({ status: "succeeded", result }));
      return result;
    },
  });
}

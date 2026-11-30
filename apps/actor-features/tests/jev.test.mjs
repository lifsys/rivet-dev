import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import * as official from "@typesafe-ai/sdk";
import {
  APIUserAbortError,
  APITimeoutError,
  AuthenticationError,
  TypeSafeError,
  JevObservationError,
  TypeSafeClient,
  box,
  choice,
  createJevFeature,
  image,
  noul,
  score,
  withAssets,
} from "../dist/index.js";

// These are synthetic transport fixtures, not live Jev accuracy evidence.
const syntheticResult = {
  model: "synthetic-contract-fixture",
  answers: { present: { type: "noul", noul: 0.81 } },
  usage: { input_tokens: 10, output_tokens: 2 },
};
const request = () => ({
  state: { message: "The delivery is here." },
  questions: { present: noul("Does the message say the delivery arrived?") },
});

async function fixtureServer(t, handler) {
  const failures = [];
  const server = createServer((req, res) => {
    Promise.resolve(handler(req, res)).catch((error) => {
      failures.push(error);
      res.writeHead(500).end();
    });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    assert.deepEqual(failures, [], "local HTTP fixture failed");
  });
  const address = server.address();
  assert.equal(typeof address, "object");
  return `http://127.0.0.1:${address.port}`;
}

function json(res, body, status = 200) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

function atFixture(baseURL, overrides = {}) {
  return createJevFeature({
    model: "synthetic-contract-fixture",
    clientOptions: {
      apiKey: "fixture-only-not-a-key",
      baseURL,
      compression: false,
      retry: { maxRetries: 0 },
      logLevel: "off",
    },
    ...overrides,
  });
}

test("exports the actual official primitives, assets, and client", () => {
  for (const [name, implementation] of Object.entries({ box, choice, noul, score, image, withAssets, TypeSafeClient })) {
    assert.equal(implementation, official[name], name);
  }
});

test("requires an explicit model and an unambiguous client configuration", () => {
  for (const model of [undefined, null, "", "   "]) {
    assert.throws(() => createJevFeature({ model }), /non-empty Jev model/);
  }
  assert.throws(() => createJevFeature({
    model: "fixture",
    client: {},
    clientOptions: {},
  }), /either client or clientOptions/);
});

test("forwards request fields and options unchanged and returns the original result", async () => {
  const input = { ...request(), future_option: null };
  const options = {
    headers: { "x-correlation-id": "job-123" },
    timeout: 1234,
    retry: { maxRetries: 0 },
    signal: new AbortController().signal,
  };
  const calls = [];
  const jev = createJevFeature({
    model: "selected-model",
    client: { systemOne(body, passedOptions) { calls.push([body, passedOptions]); return Promise.resolve(syntheticResult); } },
  });
  const result = await jev.ask(input, options);
  assert.equal(result, syntheticResult);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0][0], { ...input, model: "selected-model" });
  assert.equal(calls[0][0].questions, input.questions);
  assert.equal(calls[0][1], options);
  assert.equal("model" in input, false, "the input is not mutated");
  await jev.ask({ ...input, model: "per-call-model" });
  assert.equal(calls[1][0].model, "per-call-model");
});

test("the real SDK sends all four primitives and an image through local HTTP", async (t) => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5S0AAAAASUVORK5CYII=", "base64");
  let wire;
  const fixtureResult = {
    model: "synthetic-contract-fixture",
    answers: {
      present: { type: "noul", noul: 0.9 },
      kind: { type: "choice", choice: "label", confidence: 0.8, probabilities: { label: 0.9, receipt: 0.1 } },
      clarity: { type: "score", score: 1.7, confidence: 0.75, legend: { 0: "unreadable", 1: "partly readable", 2: "readable" }, probabilities: { 0: 0.1, 1: 0.1, 2: 0.8 } },
      bounds: { type: "box", box: { top: 0.1, bottom: 0.9, left: 0.2, right: 0.8 }, confidence: null },
    },
    usage: { input_tokens: 20, output_tokens: 8 },
  };
  const baseURL = await fixtureServer(t, async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const multipart = await new Request(`http://127.0.0.1${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: Buffer.concat(chunks),
    }).formData();
    wire = { path: req.url, headers: req.headers, multipart, payload: JSON.parse(multipart.get("request")) };
    json(res, fixtureResult);
  });
  const photo = image(png);
  const result = await atFixture(baseURL).ask({
    state: { label: withAssets`Read ${photo}` },
    questions: {
      present: noul("Is there text in the image?"),
      kind: choice("What is the document?", { label: null, receipt: null }),
      clarity: score("How legible is the text?", ["unreadable", "partly readable", "readable"]),
      bounds: box("The text in the image"),
    },
    model: "jev-preview",
  }, {
    headers: { "TypeSafe-Danger-Zone-Images": "true", "x-correlation-id": "image-fixture" },
    retry: { maxRetries: 0 },
  });
  assert.deepEqual(result, fixtureResult);
  assert.equal(wire.path, "/v1/systemone");
  assert.equal(wire.headers.authorization, "Bearer fixture-only-not-a-key");
  assert.equal(wire.headers["typesafe-danger-zone-images"], "true");
  assert.equal(wire.headers["x-correlation-id"], "image-fixture");
  assert.equal(wire.payload.model, "jev-preview");
  assert.deepEqual(Object.values(wire.payload.questions).map((q) => q.type), ["noul", "choice", "score", "box"]);
  const files = [...wire.multipart.values()].filter((value) => typeof value !== "string");
  assert.equal(files.length, 1);
  assert.deepEqual(Buffer.from(await files[0].arrayBuffer()), png);
});

test("SDK request-validation failures never reach transport", async () => {
  let sent = 0;
  const jev = createJevFeature({ model: "fixture", clientOptions: {
    apiKey: "fixture-only-not-a-key", logLevel: "off",
    fetch: async () => { sent++; return Response.json(syntheticResult); },
  } });
  await assert.rejects(jev.ask({ state: "text", questions: {} }), TypeSafeError);
  assert.equal(sent, 0);
});

test("provider errors propagate and disabled retries stay disabled", async (t) => {
  let attempts = 0;
  const baseURL = await fixtureServer(t, (_req, res) => {
    attempts++;
    json(res, { error: "fixture authentication failure" }, 401);
  });
  await assert.rejects(atFixture(baseURL).ask(request()), AuthenticationError);
  assert.equal(attempts, 1);
});

test("only the requested SDK retry policy performs retries", async (t) => {
  let attempts = 0;
  const baseURL = await fixtureServer(t, (_req, res) => {
    attempts++;
    json(res, attempts === 1 ? { error: "fixture unavailable" } : syntheticResult, attempts === 1 ? 503 : 200);
  });
  const result = await atFixture(baseURL).ask(request(), {
    retry: { maxRetries: 1, backoffInitialMs: 1, backoffMaxMs: 1, backoffJitter: 0 },
  });
  assert.deepEqual(result, syntheticResult);
  assert.equal(attempts, 2);
});

test("caller cancellation reaches the real SDK HTTP attempt", async (t) => {
  let entered;
  const received = new Promise((resolve) => { entered = resolve; });
  const baseURL = await fixtureServer(t, () => entered());
  const controller = new AbortController();
  const result = atFixture(baseURL).ask(request(), { signal: controller.signal });
  const rejected = assert.rejects(result, APIUserAbortError);
  await received;
  controller.abort("actor stopped");
  await rejected;
});

test("per-call timeout reaches the real SDK without adapter retry", async (t) => {
  let attempts = 0;
  const baseURL = await fixtureServer(t, () => { attempts++; });
  await assert.rejects(atFixture(baseURL).ask(request(), { timeout: 30 }), APITimeoutError);
  assert.equal(attempts, 1);
});

test("observer records the resolved request and result without transport credentials", async () => {
  const receipts = [];
  const jev = createJevFeature({
    model: "selected-model",
    clientOptions: {
      apiKey: "secret-fixture-only",
      defaultHeaders: { "x-private": "private-header-fixture" },
      logLevel: "off",
      fetch: async () => Response.json(syntheticResult),
    },
    observer: async (receipt) => { receipts.push(receipt); },
  });
  const result = await jev.ask(request(), { headers: { "x-other-private": "request-header-fixture" } });
  assert.equal(receipts.length, 1);
  const receipt = receipts[0];
  assert.equal(receipt.request.model, "selected-model");
  assert.equal(receipt.outcome.status, "succeeded");
  assert.equal(receipt.outcome.result, result);
  assert.ok(receipt.durationMs >= 0);
  assert.ok(Date.parse(receipt.completedAt) >= Date.parse(receipt.startedAt));
  const serialized = JSON.stringify(receipt);
  for (const secret of ["secret-fixture-only", "private-header-fixture", "request-header-fixture"]) {
    assert.equal(serialized.includes(secret), false);
  }
});

test("observer failure preserves successful inference and does not retry it", async () => {
  let calls = 0;
  const observationError = new Error("fixture evidence store unavailable");
  const jev = createJevFeature({
    model: "fixture",
    client: { async systemOne() { calls++; return syntheticResult; } },
    observer: () => { throw observationError; },
  });
  await assert.rejects(jev.ask(request()), (error) => {
    assert.ok(error instanceof JevObservationError);
    assert.equal(error.cause, observationError);
    assert.equal(error.receipt.outcome.status, "succeeded");
    assert.equal(error.receipt.outcome.result, syntheticResult);
    assert.equal(error.inferenceError, undefined);
    return true;
  });
  assert.equal(calls, 1);
});

test("failure observation preserves the original inference error", async () => {
  const inferenceError = new Error("fixture transport failed");
  const receipts = [];
  const client = { async systemOne() { throw inferenceError; } };
  const jev = createJevFeature({ model: "fixture", client, observer: (receipt) => { receipts.push(receipt); } });
  await assert.rejects(jev.ask(request()), (error) => error === inferenceError);
  assert.deepEqual(receipts[0].outcome, { status: "failed", error: { name: "Error", message: "fixture transport failed" } });
  const brokenObserver = createJevFeature({ model: "fixture", client, observer: () => { throw new Error("recording failed"); } });
  await assert.rejects(brokenObserver.ask(request()), (error) => {
    assert.ok(error instanceof JevObservationError);
    assert.equal(error.inferenceError, inferenceError);
    assert.equal(error.receipt.outcome.status, "failed");
    return true;
  });
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { PROBE_HEADER, VERSION_HEADER } from "../setup.js";

// Injects R2 failures, which Miniflare cannot simulate, into the built Worker.

interface Stored {
	body: ArrayBuffer;
	headers: [string, string][];
}

class EdgeCache {
	entries = new Map<string, Stored>();
	async match(request: Request) {
		const entry = this.entries.get(request.url);
		return entry && new Response(entry.body, { headers: entry.headers });
	}
	async put(request: Request, response: Response) {
		this.entries.set(request.url, {
			body: await response.arrayBuffer(),
			headers: [...response.headers],
		});
	}
	async delete(request: Request) {
		return this.entries.delete(request.url);
	}
}

const R2_ERROR = "get: We encountered an internal error. Please try again. (10001)";

function bucket(objects: Record<string, string>, sizes: Record<string, number> = {}) {
	const state = { failures: 0, calls: [] as string[] };
	return {
		state,
		get: async (key: string) => {
			state.calls.push(key);
			if (state.failures > 0) {
				state.failures--;
				throw new Error(R2_ERROR);
			}
			const value = objects[key];
			if (value === undefined) return null;
			return {
				body: new Response(value).body,
				size: sizes[key] ?? value.length,
				httpEtag: `"${key.length}"`,
				writeHttpMetadata: (headers: Headers) =>
					headers.set("Content-Type", "text/html"),
				json: async () => JSON.parse(value),
			};
		},
	};
}

let isolate = 0;
// A fresh module import stands in for a fresh isolate with empty memory.
const load = async () =>
	(await import(new URL(`../dist/worker.js?isolate=${++isolate}`, import.meta.url).href))
		.default as { fetch: (r: Request, env: unknown, ctx: unknown) => Promise<Response> };

function harness(t: { after: (fn: () => void) => void }) {
	const cache = new EdgeCache();
	const logs: unknown[][] = [];
	const globals = globalThis as unknown as Record<string, unknown>;
	const saved = { caches: globals.caches, warn: console.warn, error: console.error };
	globals.caches = { default: cache };
	console.warn = (...args: unknown[]) => logs.push(args);
	console.error = (...args: unknown[]) => logs.push(args);
	t.after(() => {
		globals.caches = saved.caches;
		console.warn = saved.warn;
		console.error = saved.error;
	});
	const pending: Promise<unknown>[] = [];
	const ctx = { waitUntil: (p: Promise<unknown>) => pending.push(p), passThroughOnException() {} };
	const settle = async () => {
		while (pending.length) await pending.shift();
	};
	return { cache, logs, ctx, settle };
}

const host = "site.gameinc.io";
const prefix = "sites/production/releases/9-1/";
const site = (extra: object = {}) => ({
	[`hosts/${host}.json`]: JSON.stringify({ target: "production", prefix, config: {}, ...extra }),
	[prefix + "index.html"]: "home",
	[prefix + "404.html"]: "missing",
});
const request = (path = "/") => new Request(`https://${host}${path}`, { redirect: "manual" });

test("transient R2 errors are retried and logged with the key", async (t) => {
	const { logs, ctx } = harness(t);
	const worker = await load();
	const r2 = bucket(site());
	r2.state.failures = 2;
	const res = await worker.fetch(request(), { BUCKET: r2 }, ctx);
	assert.equal(res.status, 200);
	assert.equal(await res.text(), "home");
	assert.deepEqual(r2.state.calls.slice(0, 3), Array(3).fill(`hosts/${host}.json`));
	assert.equal(logs.length, 2);
	assert.deepEqual(logs[0][1], { key: `hosts/${host}.json`, attempt: 1, error: `Error: ${R2_ERROR}` });
});

test("persistent R2 errors return a retryable 503 instead of throwing", async (t) => {
	const { logs, ctx } = harness(t);
	const worker = await load();
	const r2 = bucket(site());
	r2.state.failures = Infinity;
	const res = await worker.fetch(request(), { BUCKET: r2 }, ctx);
	assert.equal(res.status, 503);
	assert.equal(res.headers.get("Retry-After"), "5");
	assert.equal(res.headers.get("Cache-Control"), "no-store");
	assert.equal(r2.state.calls.length, 3);
	assert.equal(logs.at(-1)?.[0], "Request failed");
});

test("the last good manifest and cached release files survive an R2 outage", async (t) => {
	const { ctx, settle } = harness(t);
	const env = (r2: ReturnType<typeof bucket>) => ({ BUCKET: r2, MANIFEST_CACHE_SECONDS: "0" });
	const r2 = bucket(site());
	const warm = await load();
	assert.equal(await (await warm.fetch(request(), env(r2), ctx)).text(), "home");
	await settle();
	r2.state.failures = Infinity;
	// Same isolate: the in-memory copy answers.
	let res = await warm.fetch(request(), env(r2), ctx);
	assert.equal(res.status, 200);
	assert.equal(await res.text(), "home");
	// Fresh isolate: the edge copy answers.
	res = await (await load()).fetch(request(), env(r2), ctx);
	assert.equal(res.status, 200);
	assert.equal(await res.text(), "home");
});

test("a deleted manifest is never served stale", async (t) => {
	const { ctx, settle } = harness(t);
	const objects: Record<string, string> = site();
	const r2 = bucket(objects);
	const env = { BUCKET: r2, MANIFEST_CACHE_SECONDS: "0" };
	const worker = await load();
	assert.equal((await worker.fetch(request(), env, ctx)).status, 200);
	await settle();
	delete objects[`hosts/${host}.json`];
	assert.equal((await worker.fetch(request(), env, ctx)).status, 404);
	await settle();
	r2.state.failures = Infinity;
	assert.equal((await worker.fetch(request(), env, ctx)).status, 503);
	assert.equal((await (await load()).fetch(request(), env, ctx)).status, 503);
});

test("warm requests skip R2, including for missing files", async (t) => {
	const { ctx, settle } = harness(t);
	const r2 = bucket(site());
	const worker = await load();
	for (const path of ["/missing", "/missing"]) {
		assert.equal((await worker.fetch(request(path), { BUCKET: r2 }, ctx)).status, 404);
		await settle();
	}
	assert.deepEqual(r2.state.calls, [
		`hosts/${host}.json`,
		prefix + "missing",
		prefix + "missing/index.html",
		prefix + "404.html",
	]);
});

test("single-page routes never look up unlisted files", async (t) => {
	const { ctx, settle } = harness(t);
	const r2 = bucket(site({ config: { spa: true }, files: ["index.html"] }));
	const worker = await load();
	for (const path of ["/orgs/a", "/orgs/b/clusters/c"]) {
		const res = await worker.fetch(request(path), { BUCKET: r2 }, ctx);
		assert.equal(await res.text(), "home");
		await settle();
	}
	assert.deepEqual(r2.state.calls, [`hosts/${host}.json`, prefix + "index.html"]);
});

test("previews and manifests older than an hour are never served stale", async (t) => {
	const { ctx, settle } = harness(t);
	const realNow = Date.now;
	t.after(() => (Date.now = realNow));
	for (const [extra, skew] of [[{ preview: true }, 0], [{}, 3601_000]] as const) {
		const r2 = bucket(site(extra));
		const env = { BUCKET: r2, MANIFEST_CACHE_SECONDS: "0" };
		const worker = await load();
		Date.now = realNow;
		assert.equal((await worker.fetch(request(), env, ctx)).status, 200);
		await settle();
		const start = realNow();
		Date.now = () => start + skew;
		r2.state.failures = Infinity;
		assert.equal((await worker.fetch(request(), env, ctx)).status, 503, JSON.stringify(extra));
	}
});

test("overlong keys are missing without an R2 call; large files bypass the edge cache", async (t) => {
	const { cache, ctx, settle } = harness(t);
	const objects: Record<string, string> = { ...site(), [prefix + "big.bin"]: "big" };
	const r2 = bucket(objects, { [prefix + "big.bin"]: 26 * 1024 ** 2 });
	const worker = await load();
	const res = await worker.fetch(request("/" + "a".repeat(1100)), { BUCKET: r2 }, ctx);
	assert.equal(res.status, 404);
	assert.equal(await res.text(), "missing");
	assert.deepEqual(r2.state.calls, [`hosts/${host}.json`, prefix + "404.html"]);
	for (let i = 0; i < 2; i++) {
		assert.equal(await (await worker.fetch(request("/big.bin"), { BUCKET: r2 }, ctx)).text(), "big");
		await settle();
	}
	assert.equal(r2.state.calls.filter((key) => key === prefix + "big.bin").length, 2);
	assert.equal((await worker.fetch(request("/gone"), { BUCKET: r2 }, ctx)).status, 404);
	await settle();
	const miss = [...cache.entries].find(([url]) => url.endsWith(encodeURIComponent(prefix + "gone")));
	assert.ok(miss);
	assert.ok(miss[1].headers.some(([k, v]) => k === "cache-control" && v === "max-age=600"));
});

test("setup's probe requests learn which router version answered", async (t) => {
	const { ctx } = harness(t);
	const worker = await load();
	const env = { BUCKET: bucket(site()), CF_VERSION_METADATA: { id: "version-1" } };
	const probe = new Request(`https://${host}/`, { headers: { [PROBE_HEADER]: "1" } });
	assert.equal((await worker.fetch(probe, env, ctx)).headers.get(VERSION_HEADER), "version-1");
	assert.equal((await worker.fetch(request(), env, ctx)).headers.has(VERSION_HEADER), false);
	assert.equal((await worker.fetch(probe, { BUCKET: env.BUCKET }, ctx)).headers.has(VERSION_HEADER), false);
});

import type { Manifest } from "./types.js";

// Each hostname resolves to one manifest; no build is visible before publication.
//
// R2 is the only origin, so a brief R2 failure must not fail page loads:
// - every R2 read retries transient errors;
// - release objects never change once a manifest references them, so the edge
//   cache keeps them, and keeps their absence unless the manifest lists its
//   files, instead of asking R2 again;
// - manifests are reused for a few seconds; a production manifest is served
//   stale, for a bounded time, when R2 fails;
// - single-page app manifests list their files, so client-side routes skip
//   lookups for files that cannot exist.

type RouterEnv = Env & { MANIFEST_CACHE_SECONDS?: string };
// `deploy-to-bucket setup` sends this header to learn which version answered,
// so its upgrade checks never mistake the old router for the new one.
const PROBE_HEADER = "X-Deploy-To-Bucket-Probe";
const VERSION_HEADER = "X-Deploy-To-Bucket-Version";

interface Found {
	body: ReadableStream | null;
	meta: Headers;
	etag: string;
}

interface Site {
	manifest: Manifest;
	files?: Set<string>;
	at: number;
}

const ATTEMPTS = 3;
const MANIFEST_TTL_SECONDS = 10;
// Production manifests are replaced, never deleted; previews can be deleted.
const STALE_SECONDS = 3600;
const HIT_TTL_SECONDS = 86400;
// Bounds how long a hand-restored release file stays hidden.
const MISS_TTL_SECONDS = 600;
const MAX_CACHED_BYTES = 25 * 1024 ** 2;
const MAX_KEY_BYTES = 1024;
// Bump to discard every cached entry after a change in cache semantics.
const CACHE_VERSION = "v1";
const MAX_MANIFESTS = 100;
const META = "X-Bucket-Meta";
const ETAG = "X-Bucket-ETag";
const MISSING = "X-Bucket-Missing";
const FETCHED = "X-Bucket-Fetched";
const RELEASE = /^sites\/[^/]+\/releases\/[^/]+\/$/;

const sites = new Map<string, Site>();

async function retry<T>(key: string, read: () => Promise<T>): Promise<T> {
	for (let attempt = 1; ; attempt++) {
		try {
			return await read();
		} catch (error) {
			console.warn("R2 read failed", { key, attempt, error: String(error) });
			if (attempt >= ATTEMPTS) throw error;
			const delay = 50 * 3 ** (attempt - 1) * (0.5 + Math.random());
			await new Promise((done) => setTimeout(done, delay));
		}
	}
}

// Cache entries are scoped to the request origin: one hostname maps to one bucket.
const cacheKey = (origin: string, key: string) =>
	new Request(
		`${origin}/.deploy-to-bucket/${CACHE_VERSION}/${encodeURIComponent(key)}`,
	);

const background = (ctx: ExecutionContext, work: Promise<unknown>) =>
	ctx.waitUntil(work.catch(() => {}));

async function cached(id: Request) {
	try {
		return await caches.default.match(id);
	} catch {
		return undefined;
	}
}

const toSite = (manifest: Manifest, at: number): Site => ({
	manifest,
	files: manifest.files ? new Set(manifest.files) : undefined,
	at,
});

function remember(host: string, site: Site): Site {
	sites.delete(host);
	sites.set(host, site);
	if (sites.size > MAX_MANIFESTS) sites.delete(sites.keys().next().value!);
	return site;
}

async function loadSite(
	env: RouterEnv,
	ctx: ExecutionContext,
	origin: string,
	host: string,
): Promise<Site | null> {
	const configured = Number(env.MANIFEST_CACHE_SECONDS);
	const ttl =
		1000 *
		(env.MANIFEST_CACHE_SECONDS && Number.isFinite(configured)
			? configured
			: MANIFEST_TTL_SECONDS);
	const now = Date.now();
	const memo = sites.get(host);
	if (memo && now - memo.at < ttl) return memo;
	const key = `hosts/${host}.json`;
	const id = cacheKey(origin, key);
	const edge = await cached(id);
	const edgeAt = Number(edge?.headers.get(FETCHED));
	if (edge && now - edgeAt < ttl) {
		try {
			return remember(host, toSite(await edge.json<Manifest>(), edgeAt));
		} catch {}
	}
	let manifest: Manifest | null;
	try {
		manifest = await retry(key, async () => {
			const object = await env.BUCKET.get(key);
			return object ? await object.json<Manifest>() : null;
		});
	} catch (error) {
		// The newest known production manifest: stale beats an outage.
		let stale = memo;
		if (
			edge &&
			!edge.bodyUsed &&
			Number.isFinite(edgeAt) &&
			!(stale && stale.at >= edgeAt)
		)
			try {
				stale = toSite(await edge.json<Manifest>(), edgeAt);
			} catch {}
		if (
			stale &&
			!stale.manifest.preview &&
			now - stale.at < STALE_SECONDS * 1000
		) {
			console.warn("Serving stale manifest", { host, ageMs: now - stale.at });
			return remember(host, stale);
		}
		throw error;
	}
	if (edge && !edge.bodyUsed) background(ctx, edge.body!.cancel());
	if (!manifest) {
		sites.delete(host);
		background(ctx, caches.default.delete(id));
		return null;
	}
	background(
		ctx,
		caches.default.put(
			id,
			new Response(JSON.stringify(manifest), {
				headers: {
					"Content-Type": "application/json",
					"Cache-Control": `max-age=${STALE_SECONDS}`,
					[FETCHED]: String(now),
				},
			}),
		),
	);
	return remember(host, toSite(manifest, now));
}

// Reads one object; `cache` keeps hits at the edge, `negative` keeps misses too.
async function lookup(
	env: RouterEnv,
	ctx: ExecutionContext,
	origin: string,
	key: string,
	cache: boolean,
	negative: boolean,
): Promise<Found | null> {
	// R2 rejects longer keys; such a file cannot exist.
	if (new TextEncoder().encode(key).byteLength > MAX_KEY_BYTES) return null;
	const id = cacheKey(origin, key);
	if (cache) {
		const hit = await cached(id);
		const etag = hit?.headers.get(ETAG);
		if (hit && hit.headers.has(MISSING)) return null;
		if (hit && etag)
			return {
				body: hit.body,
				meta: new Headers(JSON.parse(hit.headers.get(META) ?? "[]")),
				etag,
			};
	}
	const object = await retry(key, () => env.BUCKET.get(key));
	if (!object) {
		if (negative)
			background(
				ctx,
				caches.default.put(
					id,
					new Response(null, {
						headers: {
							"Cache-Control": `max-age=${MISS_TTL_SECONDS}`,
							[MISSING]: "1",
						},
					}),
				),
			);
		return null;
	}
	const meta = new Headers();
	object.writeHttpMetadata(meta);
	// Large files stream straight from R2 rather than through a tee buffer.
	if (!cache || object.size > MAX_CACHED_BYTES)
		return { body: object.body, meta, etag: object.httpEtag };
	const [body, copy] = object.body.tee();
	background(
		ctx,
		caches.default.put(
			id,
			new Response(copy, {
				headers: {
					"Cache-Control": `public, max-age=${HIT_TTL_SECONDS}`,
					[META]: JSON.stringify([...meta]),
					[ETAG]: object.httpEtag,
				},
			}),
		),
	);
	return { body, meta, etag: object.httpEtag };
}

async function route(
	request: Request,
	env: RouterEnv,
	ctx: ExecutionContext,
): Promise<Response> {
	const url = new URL(request.url);
	const loaded = await loadSite(env, ctx, url.origin, url.hostname);
	if (!loaded)
		return new Response("Not found", {
			status: 404,
			headers: { "Cache-Control": "no-store" },
		});
	const site = loaded.manifest;
	const config = site.config ?? {};
	const headers = new Headers({
		"X-Content-Type-Options": "nosniff",
		"X-Frame-Options": "SAMEORIGIN",
		"Cache-Control": "no-cache",
	});
	if (site.preview) headers.set("X-Robots-Tag", "noindex, nofollow");
	const reply = (
		body: BodyInit | null,
		status = 200,
		extra: Record<string, string> = {},
	) => {
		const h = new Headers(headers);
		for (const [k, v] of Object.entries(extra)) h.set(k, v);
		if (status >= 400) h.set("Cache-Control", "no-store");
		return new Response(request.method === "HEAD" ? null : body, {
			status,
			headers: h,
		});
	};
	const redirect = (target: string, status = 301) => {
		const dest = new URL(target, url);
		if (!dest.search) dest.search = url.search;
		return reply(null, status, { Location: dest.href });
	};
	const proxy = config.proxies?.find((p) => p.host === url.hostname);
	if (proxy) {
		if (
			proxy.paths.some(
				(p) => url.pathname === p || url.pathname.startsWith(`${p}/`),
			)
		) {
			const upstream = new URL(proxy.origin);
			upstream.pathname = url.pathname;
			upstream.search = url.search;
			return fetch(new Request(upstream, request), {
				redirect: "manual",
			});
		}
		return redirect(
			url.pathname === "/"
				? proxy.root
				: `${config.canonicalOrigin}${url.pathname}`,
		);
	}
	if (config.aliases?.includes(url.hostname))
		return redirect(`${config.canonicalOrigin}${url.pathname}`);
	const cors = config.cors?.find((r) => r.path === url.pathname);
	const origin = request.headers.get("Origin");
	if (
		cors &&
		origin &&
		/^https:\/\/[^/:]+$/.test(origin) &&
		new URL(origin).hostname.endsWith(`.${cors.domain}`)
	) {
		headers.set("Access-Control-Allow-Origin", origin);
		headers.set("Vary", "Origin");
		if (request.method === "OPTIONS")
			return reply(null, 204, {
				"Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
				"Access-Control-Allow-Headers": "Content-Type",
			});
	}
	if (!["GET", "HEAD"].includes(request.method))
		return reply("Method not allowed", 405, { Allow: "GET, HEAD" });
	let path;
	try {
		path = decodeURIComponent(url.pathname);
	} catch {
		return reply("Bad path", 400);
	}
	if (
		path.includes("\\") ||
		path.includes("\0") ||
		path.split("/").some((p) => p === "." || p === "..")
	)
		return reply("Bad path", 400);
	if (path === "/health") return reply("healthy");
	const bare = path === "/" ? "/" : path.replace(/\/$/, "");
	const exact = config.redirects?.[bare];
	if (exact) return redirect(exact);
	for (const rule of config.wildcards ?? []) {
		if (!path.startsWith(`${rule.from}/`)) continue;
		return redirect(
			rule.keepSuffix
				? `${rule.to.replace(/\/$/, "")}${path.slice(rule.from.length).replace(/\/$/, "")}/`
				: rule.to,
		);
	}
	for (const rule of config.headers ?? []) {
		if (
			path === rule.path ||
			(rule.path.endsWith("*") && path.startsWith(rule.path.slice(0, -1)))
		) {
			for (const [k, v] of Object.entries(rule.values)) headers.set(k, v);
		}
	}
	const key = path.slice(1);
	const immutable = (config.immutablePrefixes ?? ["_astro/"]).some((p) =>
		key.startsWith(p),
	);
	// Only per-run release prefixes are immutable; shared assets can gain keys later.
	const release = RELEASE.test(site.prefix);
	// Listed files must exist, so only unlisted lookups cache their absence.
	const releaseFile = (name: string) =>
		loaded.files && !loaded.files.has(name)
			? null
			: lookup(
					env,
					ctx,
					url.origin,
					site.prefix + name,
					release,
					release && !loaded.files,
				);
	let object =
		key && !key.endsWith("/")
			? immutable
				? await lookup(
						env,
						ctx,
						url.origin,
						`sites/${site.target}/assets/${key}`,
						true,
						false,
					)
				: await releaseFile(key)
			: null;
	if (!object) {
		object = await releaseFile(
			(key ? key.replace(/\/$/, "") + "/" : "") + "index.html",
		);
		if (object && !path.endsWith("/")) {
			background(ctx, object.body?.cancel() ?? Promise.resolve());
			return redirect(`${url.pathname}/`);
		}
	}
	let status = 200;
	if (!object && config.spa && !key.split("/").pop()?.includes("."))
		object = await releaseFile("index.html");
	if (!object) {
		status = 404;
		object = await releaseFile("404.html");
	}
	if (!object) return reply("Not found", 404);
	for (const [k, v] of object.meta) headers.set(k, v);
	const etag = object.etag;
	headers.set("ETag", etag);
	headers.set(
		"Cache-Control",
		status === 404
			? "no-store"
			: immutable
				? "public, max-age=31536000, immutable"
				: "no-cache",
	);
	const notModified =
		status === 200 &&
		!!request.headers
			.get("If-None-Match")
			?.split(/,\s*/)
			.some((tag) => tag === "*" || tag.replace(/^W\//, "") === etag);
	const unused = notModified || request.method === "HEAD";
	if (unused && object.body) background(ctx, object.body.cancel());
	if (notModified) return reply(null, 304);
	return reply(unused ? null : object.body, status);
}

export default {
	async fetch(request, env, ctx) {
		const response = await serve(request, env, ctx);
		const version = env.CF_VERSION_METADATA?.id;
		if (!version || !request.headers.has(PROBE_HEADER)) return response;
		const probed = new Response(response.body, response);
		probed.headers.set(VERSION_HEADER, version);
		return probed;
	},
} satisfies ExportedHandler<RouterEnv>;

async function serve(request: Request, env: RouterEnv, ctx: ExecutionContext) {
	try {
		return await route(request, env, ctx);
	} catch (error) {
		console.error("Request failed", {
			url: request.url,
			error: String(error),
		});
		return new Response(
			request.method === "HEAD" ? null : "Temporarily unavailable",
			{
				status: 503,
				headers: {
					"Cache-Control": "no-store",
					"Retry-After": "5",
					"X-Content-Type-Options": "nosniff",
				},
			},
		);
	}
}

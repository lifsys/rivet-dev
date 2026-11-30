import { test } from "node:test";
import assert from "node:assert/strict";
import {
	covers,
	parse,
	routeFor,
	routerTag,
	setup,
	COMPATIBILITY_DATE,
	PROBE_HEADER,
	VERSION_HEADER,
	type Options,
} from "../setup.js";

const ACCOUNT = "a".repeat(32);
const CODE = "export default { fetch: () => new Response('router') };";

interface Version {
	tag?: string;
	healthy: boolean;
	reportsVersion: boolean;
}
interface Script {
	bindings: { type: string; name: string; bucket_name?: string }[];
	compatibility_flags: string[];
	versions: Map<string, Version>;
	deployments: { created_on: string; versions: { version_id: string; percentage: number }[] }[];
	subdomain: boolean;
	metadata?: Record<string, unknown>;
}

/** An in-memory Cloudflare account plus the websites its Workers serve. */
function cloudflare() {
	const state = {
		buckets: new Set<string>(),
		scripts: new Map<string, Script>(),
		domains: [] as { hostname: string; service: string }[],
		zones: [{ id: "zone-1", name: "example.com" }],
		routes: [] as { id: string; pattern: string; script?: string }[],
		vars: new Map<string, string>(),
		secrets: new Map<string, string>(),
		dns: [] as string[],
		unreachable: new Set<string>(),
		writes: [] as string[],
		healthyUploads: true,
		// Requests that still reach the old version after a deployment.
		lag: 0,
		failingDeployments: 0,
	};
	let ids = 0;
	const ok = (result: unknown) => Response.json({ success: true, result });
	const fail = (code: number, status = 404) =>
		Response.json({ success: false, errors: [{ code, message: `error ${code}` }] }, { status });
	const site = (url: URL, headers: Headers) => {
		const host = url.hostname;
		const owner =
			state.domains.find((d) => d.hostname === host)?.service ?? routeFor(state.routes, host)?.script;
		const script = owner && !state.unreachable.has(host) && state.scripts.get(owner);
		if (!script) throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } });
		const [latest, previous] = [...script.deployments].reverse();
		const active = state.lag > 0 && previous ? (state.lag--, previous) : latest;
		const override = headers.get("Cloudflare-Workers-Version-Overrides")?.match(/="(.+)"$/)?.[1];
		const id = active.versions.some((v) => v.version_id === override)
			? override!
			: active.versions.find((v) => v.percentage === 100)!.version_id;
		const version = script.versions.get(id)!;
		if (!version.healthy) return new Response("Worker threw exception", { status: 500 });
		const res = new Response("Not found", { status: url.pathname === "/" && host.startsWith("www.") ? 200 : 404 });
		if (version.reportsVersion && headers.has(PROBE_HEADER)) res.headers.set(VERSION_HEADER, id);
		return res;
	};
	const fetch = async (input: string | URL | Request, init: RequestInit = {}) => {
		const url = new URL(String(input));
		if (url.hostname !== "api.cloudflare.com") return site(url, new Headers(init.headers));
		const method = init.method ?? "GET";
		const path = url.pathname.replace("/client/v4", "");
		if (method !== "GET") state.writes.push(`${method} ${path}`);
		const json = () => JSON.parse(String(init.body));
		const account = `/accounts/${ACCOUNT}`;
		let m: RegExpMatchArray | null;
		if ((m = path.match(/^\/accounts\/\w+\/r2\/buckets\/(.+)$/))) return state.buckets.has(m[1]) ? ok({ name: m[1] }) : fail(10006);
		if (path === `${account}/r2/buckets` && method === "POST") return state.buckets.add(json().name), ok({});
		if (path === `${account}/workers/domains`) {
			if (method === "PUT") {
				const body = json();
				state.domains.push({ hostname: body.hostname, service: body.service });
				return ok(body);
			}
			const host = url.searchParams.get("hostname");
			const service = url.searchParams.get("service");
			return ok(state.domains.filter((d) => (!host || d.hostname === host) && (!service || d.service === service)));
		}
		if (path === "/zones") return ok(state.zones.filter((z) => z.name === url.searchParams.get("name")));
		if (path === "/zones/zone-1/workers/routes") {
			if (method === "GET") return ok(state.routes);
			const route = { id: `route-${++ids}`, ...json() };
			state.routes.push(route);
			return ok(route);
		}
		if (!(m = path.match(/^\/accounts\/\w+\/workers\/scripts\/([\w-]+)(\/.*)?$/))) throw new Error(`Unexpected ${method} ${path}`);
		const [name, rest = ""] = [m[1], m[2]];
		let script = state.scripts.get(name);
		const upload = () => {
			const metadata = JSON.parse(String((init.body as FormData).get("metadata")));
			const id = `version-${++ids}`;
			script!.versions.set(id, {
				tag: metadata.annotations["workers/tag"],
				healthy: state.healthyUploads,
				reportsVersion: metadata.bindings.some((b: { type: string }) => b.type === "version_metadata"),
			});
			script!.bindings = metadata.bindings;
			script!.metadata = metadata;
			return id;
		};
		const deploy = (versions: Script["deployments"][0]["versions"]) =>
			script!.deployments.push({ created_on: new Date(Date.UTC(2026, 0, 1, 0, ++ids)).toISOString(), versions });
		if (!rest && method === "PUT") {
			script = { bindings: [], compatibility_flags: [], versions: new Map(), deployments: [], subdomain: true };
			state.scripts.set(name, script);
			deploy([{ version_id: upload(), percentage: 100 }]);
			return ok({});
		}
		if (!script) return fail(10007);
		if (rest === "/settings") return ok({ bindings: script.bindings, compatibility_flags: script.compatibility_flags, placement: {} });
		if (rest === "/subdomain") {
			if (method === "POST") script.subdomain = json().enabled;
			return ok({ enabled: script.subdomain });
		}
		if (rest === "/deployments") {
			if (method === "POST") {
				if (state.failingDeployments && json().versions.length === 1 && state.failingDeployments--) return fail(10013, 500);
				deploy(json().versions);
			}
			// Unordered, as nothing guarantees an order.
			return ok({ deployments: [...script.deployments].sort(() => 0.5 - Math.random()) });
		}
		if (rest === "/versions" && method === "POST") return ok({ id: upload() });
		if ((m = rest.match(/^\/versions\/(.+)$/))) {
			const tag = script.versions.get(m[1])?.tag;
			return ok({ annotations: tag ? { "workers/tag": tag } : {} });
		}
		throw new Error(`Unexpected ${method} ${path}`);
	};
	const run = (command: string, args: string[], input?: string) => {
		if (command === "npx") return JSON.stringify({ type: "oauth", token: "synthetic-token" });
		const [kind, action, name] = args;
		const store = kind === "variable" ? state.vars : state.secrets;
		if (action === "list") return JSON.stringify([...store].map(([name, value]) => ({ name, value })));
		state.writes.push(`gh ${kind} set ${name}`);
		store.set(name, kind === "variable" ? args[args.indexOf("--body") + 1] : input!);
		return "";
	};
	return { state, fetch: fetch as typeof globalThis.fetch, run };
}

function harness(env: NodeJS.ProcessEnv = {}) {
	const cf = cloudflare();
	const logs: string[] = [];
	const go = (options: Partial<Options> = {}) =>
		setup(
			{
				account: ACCOUNT,
				bucket: "example-site",
				worker: "example-site-router",
				domains: ["www.example.com"],
				previewDomain: "preview.example.com",
				dryRun: false,
				...options,
			},
			{
				fetch: cf.fetch,
				run: cf.run,
				resolve: async (host) => {
					if (!cf.state.dns.some((suffix) => host.endsWith(`.${suffix}`))) throw new Error("ENOTFOUND");
					return ["104.16.0.1"];
				},
				sleep: async () => {},
				log: (line) => logs.push(line),
				env,
				code: CODE,
				wrangler: "4.159.0",
			},
		);
	const reset = () => (cf.state.writes.length = 0);
	return { cf, logs, go, reset };
}

/** A site set up by a router older than this one. */
async function existing() {
	const h = harness();
	h.cf.state.dns.push("preview.example.com");
	await h.go();
	const script = h.cf.state.scripts.get("example-site-router")!;
	const original = [...script.versions.keys()][0];
	script.versions.get(original)!.tag = "dtb-older";
	h.reset();
	return { ...h, script, original };
}

test("first run creates what is missing and lists the rest; re-runs change nothing", async () => {
	const env: NodeJS.ProcessEnv = {};
	const { cf, go, reset } = harness(env);
	assert.ok((await go({ dryRun: true, repo: "example/site" })).length);
	assert.deepEqual(cf.state.writes, [], "a dry run changes nothing");

	let todo = await go({ repo: "example/site" });
	assert.deepEqual(cf.state.writes, [
		`POST /accounts/${ACCOUNT}/r2/buckets`,
		`PUT /accounts/${ACCOUNT}/workers/scripts/example-site-router`,
		`POST /accounts/${ACCOUNT}/workers/scripts/example-site-router/subdomain`,
		`PUT /accounts/${ACCOUNT}/workers/domains`,
		"POST /zones/zone-1/workers/routes",
		"gh variable set R2_ACCOUNT_ID",
		"gh variable set R2_BUCKET",
		"gh variable set WEBSITE_DOMAIN",
		"gh variable set WEBSITE_PREVIEW_DOMAIN",
	]);
	const script = cf.state.scripts.get("example-site-router")!;
	assert.deepEqual(script.bindings, [
		{ type: "r2_bucket", name: "BUCKET", bucket_name: "example-site" },
		{ type: "version_metadata", name: "CF_VERSION_METADATA" },
	]);
	assert.equal(script.metadata!.compatibility_date, COMPATIBILITY_DATE);
	assert.equal(script.subdomain, false);
	assert.deepEqual(cf.state.routes.map((r) => [r.pattern, r.script]), [["*.preview.example.com/*", "example-site-router"]]);
	assert.equal(todo.length, 3);
	assert.match(todo[0], /zone example\.com: type A, name \*\.preview, IPv4 192\.0\.2\.1, proxied/);
	assert.match(todo[1], /Re-run in a few minutes to check https:\/\/www\.example\.com\//);
	assert.match(todo[2], /Object Read & Write access to only example-site/);

	reset();
	cf.state.dns.push("preview.example.com");
	cf.state.secrets.set("R2_ACCESS_KEY_ID", "stale-id");
	Object.assign(env, { R2_ACCESS_KEY_ID: "synthetic-id", R2_SECRET_ACCESS_KEY: "synthetic-secret" });
	todo = await go({ repo: "example/site" });
	assert.deepEqual(todo, []);
	assert.deepEqual(cf.state.writes, ["gh secret set R2_ACCESS_KEY_ID", "gh secret set R2_SECRET_ACCESS_KEY"], "both secrets are set together");
	assert.equal(cf.state.secrets.get("R2_ACCESS_KEY_ID"), "synthetic-id");

	reset();
	assert.deepEqual(await go({ repo: "example/site" }), []);
	assert.deepEqual(cf.state.writes, [], "an up-to-date site needs no changes");
});

test("upgrades only after the new router itself answers like the old one, and rolls back otherwise", async () => {
	const { cf, go, logs, reset, script, original } = await existing();

	cf.state.healthyUploads = false;
	await assert.rejects(go(), /returned no answer,no answer on www\.example\.com in the canary, expected 200,404\. The new version never answered.*; rolled back to dtb-older/);
	assert.deepEqual(script.deployments.at(-1)!.versions, [{ version_id: original, percentage: 100 }]);
	assert.equal(script.deployments.at(-2)!.versions[1].percentage, 0, "the broken router never took traffic");

	// The edge keeps serving the old version for a while; checks wait for the new one.
	cf.state.healthyUploads = true;
	cf.state.lag = 6;
	reset();
	assert.deepEqual(await go(), []);
	const upgraded = script.deployments.at(-1)!.versions;
	assert.equal(upgraded.length, 1);
	assert.equal(script.versions.get(upgraded[0].version_id)!.tag, routerTag(CODE));
	assert.ok(logs.includes(`+ upgrade router dtb-older → ${routerTag(CODE)}, checked on www.example.com`));
	assert.deepEqual(script.metadata!.keep_bindings, ["plain_text", "json", "secret_text", "secret_key"]);

	reset();
	await go();
	assert.deepEqual(cf.state.writes, []);
});

test("a failed rollback names the command that finishes it", async () => {
	const { cf, go, original } = await existing();
	cf.state.healthyUploads = false;
	cf.state.failingDeployments = 3;
	await assert.rejects(
		go(),
		new RegExp(`Rolling back failed .*CLOUDFLARE_ACCOUNT_ID=${ACCOUNT} npx wrangler versions deploy ${original}@100% --name example-site-router --yes`),
	);
});

test("upgrades refuse settings they would drop, and need a hostname the router serves", async () => {
	const { cf, go, script } = await existing();
	cf.state.domains.length = 0;
	cf.state.routes.push({ id: "r", pattern: "www.example.com/*", script: "example-site-router" });
	await assert.rejects(go({ domains: [] }), /pass --domain with a hostname example-site-router already serves/);
	assert.deepEqual(await go(), [], "a hostname routed to the router is checked and left alone");
	assert.ok(!cf.state.writes.includes(`PUT /accounts/${ACCOUNT}/workers/domains`));

	script.versions.get([...script.versions.keys()].at(-1)!)!.tag = "dtb-older";
	script.bindings.push({ type: "kv_namespace", name: "CACHE" });
	await assert.rejects(go(), /has kv_namespace binding CACHE, which setup would drop/);
	script.bindings.pop();
	script.compatibility_flags.push("nodejs_compat");
	await assert.rejects(go(), /has compatibility flag nodejs_compat/);
	script.compatibility_flags.pop();

	// An unreachable hostname cannot check an upgrade, so nothing is uploaded.
	cf.state.writes.length = 0;
	cf.state.domains.push({ hostname: "gone.example.com", service: "example-site-router" });
	cf.state.unreachable.add("gone.example.com");
	await assert.rejects(go({ domains: [] }), /Cannot reach https:\/\/gone\.example\.com\/ from here \(ENOTFOUND,ENOTFOUND\)/);
	assert.deepEqual(cf.state.writes, []);
	cf.state.domains.pop();

	// A custom domain attached in this run has no certificate yet, so it cannot check an upgrade.
	cf.state.routes.length = 0;
	await assert.rejects(go({ domains: ["new.example.com"] }), /pass --domain with a hostname example-site-router already serves/);
});

test("never takes hostnames, buckets or previews from something else", async () => {
	const { cf, go, reset } = harness();
	cf.state.dns.push("preview.example.com");
	cf.state.domains.push({ hostname: "app.example.com", service: "other-worker" });
	await assert.rejects(go({ domains: ["app.example.com"] }), /app\.example\.com is served by Worker other-worker/);
	cf.state.routes.push({ id: "r", pattern: "*.example.com/*", script: "other-worker" });
	await assert.rejects(go({ domains: [] }), /Route \*\.example\.com\/\* sends previews to other-worker/);
	cf.state.routes.length = 0;
	await go();
	await assert.rejects(go({ bucket: "other-bucket" }), /serves bucket example-site, not other-bucket/);

	// A zone-wide preview route would catch every other hostname, so it is left to the user.
	reset();
	const todo = await go({ domains: [], previewDomain: "example.com" });
	assert.ok(!cf.state.writes.some((w) => w.includes("routes")));
	assert.match(todo[0], /Add route \*\.example\.com\/\* for Worker example-site-router yourself/);
});

test("route matching", () => {
	assert.equal(covers("*.preview.example.com/*", "pr-1.preview.example.com"), true);
	assert.equal(covers("*.preview.example.com/*", "preview.example.com"), false);
	assert.equal(covers("example.com/tunnel", "example.com"), false);
	assert.equal(covers("https://example.com/*", "example.com"), true);
	const routes = [
		{ id: "1", pattern: "*.example.com/*", script: "wide" },
		{ id: "2", pattern: "app.example.com/*", script: "exact" },
		{ id: "3", pattern: "*.preview.example.com/*", script: "previews" },
	];
	assert.equal(routeFor(routes, "app.example.com")?.script, "exact");
	assert.equal(routeFor(routes, "pr-1.preview.example.com")?.script, "previews");
	assert.equal(routeFor(routes, "www.example.com")?.script, "wide");
});

test("command line", () => {
	const args = ["setup", "--account", ACCOUNT, "--bucket", "example-site"];
	assert.deepEqual(parse([...args, "--domain", "WWW.example.com", "--dry-run"], {}), {
		account: ACCOUNT,
		bucket: "example-site",
		worker: "example-site-router",
		domains: ["www.example.com"],
		previewDomain: undefined,
		repo: undefined,
		dryRun: true,
	});
	assert.throws(() => parse(args.slice(1), {}), /Usage/);
	assert.throws(() => parse([...args, "--domain", "https://example.com"], {}), /without a scheme/);
	assert.throws(
		() => parse([...args, "--domain", "a.preview.example.com", "--preview-domain", "preview.example.com"], {}),
		/inside the preview suffix/,
	);
	assert.throws(() => parse(["setup", "--account", ACCOUNT, "--bucket", "1site"], {}), /--worker must start with a letter/);
	assert.equal(parse(["setup", "--bucket", "example-site"], { CLOUDFLARE_ACCOUNT_ID: ACCOUNT }).account, ACCOUNT);
});

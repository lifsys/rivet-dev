#!/usr/bin/env node
// Sets up or upgrades a website's Cloudflare hosting. Re-running it is safe:
// it creates only what is missing, never removes or replaces routes, domains
// or DNS records, and uploads the router only when its code changed. Steps it
// cannot do (DNS, certificates, credentials) are printed for the user.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { lookup } from "node:dns/promises";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
export const COMPATIBILITY_DATE = "2026-11-09";
// Match worker.ts: on probe requests the router names the version answering.
export const PROBE_HEADER = "X-Deploy-To-Bucket-Probe";
export const VERSION_HEADER = "X-Deploy-To-Bucket-Version";
const API = "https://api.cloudflare.com/client/v4";
const PLACEHOLDER_IP = "192.0.2.1";
// A new version normally answers within seconds; allow it a minute.
const ATTEMPTS = 12;
const RETRY_MS = 5000;
// Binding types an upload keeps from the previous version.
const KEPT_BINDINGS = ["plain_text", "json", "secret_text", "secret_key"];
const VERSION_BINDING = { type: "version_metadata", name: "CF_VERSION_METADATA" };
class CloudflareError extends Error {
    codes;
    constructor(message, codes) {
        super(message);
        this.codes = codes;
    }
}
const HOSTNAME = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;
const routeHost = (pattern) => pattern.replace(/^https?:\/\//, "").split("/")[0];
/** The deployed router's identity: its code and runtime date. */
export const routerTag = (code) => `dtb-${createHash("sha256").update(`${COMPATIBILITY_DATE}\n${code}`).digest("hex").slice(0, 12)}`;
/** Whether a Workers route serves every path of `hostname`. */
export function covers(pattern, hostname) {
    const [host, ...path] = pattern.replace(/^https?:\/\//, "").split("/");
    if (path.join("/") !== "*")
        return false;
    return host === hostname || (host.startsWith("*") && hostname.endsWith(host.slice(1)));
}
/** The route Cloudflare applies to `hostname`: exact hosts before wildcards, then the longest. */
export function routeFor(routes, hostname) {
    const rank = (r) => (routeHost(r.pattern).startsWith("*") ? 0 : 1000) + routeHost(r.pattern).length;
    return routes.filter((r) => covers(r.pattern, hostname)).sort((a, b) => rank(b) - rank(a))[0];
}
function wranglerToken(deps) {
    let auth = {};
    try {
        auth = JSON.parse(deps.run("npx", ["--yes", "--loglevel=error", `wrangler@${deps.wrangler}`, "auth", "token", "--json"]));
    }
    catch { }
    if (!auth.token || auth.type === "api_key")
        throw new Error("Sign in with `npx wrangler login`, or set CLOUDFLARE_API_TOKEN");
    return auth.token;
}
export async function setup(o, deps) {
    const { log } = deps;
    const todo = [];
    const token = deps.env.CLOUDFLARE_API_TOKEN || wranglerToken(deps);
    const api = async (path, init = {}) => {
        const headers = new Headers(init.headers);
        headers.set("Authorization", `Bearer ${token}`);
        if (typeof init.body === "string")
            headers.set("Content-Type", "application/json");
        const res = await deps.fetch(API + path, { ...init, headers });
        const body = (await res.json().catch(() => ({})));
        if (!res.ok || body.success === false) {
            const errors = body.errors ?? [];
            throw new CloudflareError(`${init.method ?? "GET"} ${path.split("?")[0]} failed (${res.status}): ${errors.map((e) => e.message).join("; ")}`, errors.map((e) => e.code));
        }
        return body.result;
    };
    const unlessMissing = (request, code) => request.catch((error) => {
        if (error instanceof CloudflareError && error.codes.includes(code))
            return null;
        throw error;
    });
    const change = async (description, apply) => {
        if (o.dryRun)
            return log(`~ would ${description}`);
        await apply();
        log(`+ ${description}`);
    };
    const zones = new Map();
    const zoneOf = async (hostname) => {
        const labels = hostname.split(".");
        for (let i = 0; i < labels.length - 1; i++) {
            const name = labels.slice(i).join(".");
            const zone = zones.get(name) ?? (await api(`/zones?name=${name}&account.id=${o.account}`))[0];
            if (zone)
                return zones.set(name, zone), zone;
        }
        throw new Error(`${hostname} is not in a Cloudflare zone on account ${o.account}`);
    };
    const routes = (zone) => api(`/zones/${zone.id}/workers/routes`);
    const domains = async (filter) => (await api(`/accounts/${o.account}/workers/domains?${filter}`)) ?? [];
    const probe = async (url, headers = {}) => {
        try {
            return await deps.fetch(url, { headers, redirect: "manual" });
        }
        catch (error) {
            const cause = error.cause;
            return new Error(cause?.code ?? cause?.message ?? String(error));
        }
    };
    const check = `deploy-to-bucket-check-${randomBytes(4).toString("hex")}`;
    // 1. Bucket
    if (await unlessMissing(api(`/accounts/${o.account}/r2/buckets/${o.bucket}`), 10006))
        log(`✓ bucket ${o.bucket}`);
    else
        await change(`create private bucket ${o.bucket}`, () => api(`/accounts/${o.account}/r2/buckets`, { method: "POST", body: JSON.stringify({ name: o.bucket }) }));
    // 2. Router Worker
    const script = `/accounts/${o.account}/workers/scripts/${o.worker}`;
    const tag = routerTag(deps.code);
    let bucketBinding = { type: "r2_bucket", name: "BUCKET", bucket_name: o.bucket };
    const upload = (path, extra = {}) => {
        const form = new FormData();
        const metadata = {
            main_module: "worker.js",
            compatibility_date: COMPATIBILITY_DATE,
            bindings: [bucketBinding, VERSION_BINDING],
            keep_bindings: KEPT_BINDINGS,
            annotations: { "workers/message": `deploy-to-bucket ${tag}`, "workers/tag": tag },
            ...extra,
        };
        form.set("metadata", JSON.stringify(metadata));
        form.set("worker.js", new File([deps.code], "worker.js", { type: "application/javascript+module" }));
        return api(path, { method: path === script ? "PUT" : "POST", body: form });
    };
    const subdomain = (body) => api(`${script}/subdomain`, {
        ...(body && { method: "POST", body: JSON.stringify(body) }),
        headers: { "Cloudflare-Workers-Script-Api-Date": "2025-08-01" },
    });
    const settings = await unlessMissing(api(`${script}/settings`), 10007);
    if (!settings)
        await change(`create Worker ${o.worker} (router ${tag})`, async () => {
            await upload(script, { observability: { enabled: true } });
            await subdomain({ enabled: false, previews_enabled: false });
        });
    else {
        const bound = settings.bindings.find((b) => b.name === "BUCKET");
        if (bound?.type !== "r2_bucket" || bound.bucket_name !== o.bucket)
            throw new Error(`Worker ${o.worker} serves bucket ${bound?.bucket_name ?? "(none)"}, not ${o.bucket}; pass --worker`);
        // An upload replaces versioned settings, so refuse to drop any it does not manage.
        const unmanaged = [
            ...settings.bindings
                .filter((b) => b !== bound && !KEPT_BINDINGS.includes(b.type))
                .filter((b) => !(b.type === VERSION_BINDING.type && b.name === VERSION_BINDING.name))
                .map((b) => `${b.type} binding ${b.name}`),
            ...(settings.compatibility_flags ?? []).map((flag) => `compatibility flag ${flag}`),
            ...(Object.keys(settings.placement ?? {}).length ? ["placement"] : []),
            ...(Object.keys(settings.limits ?? {}).length ? ["limits"] : []),
            ...(settings.tail_consumers ?? []).map((t) => `tail consumer ${t.service}`),
        ];
        if (unmanaged.length)
            throw new Error(`Worker ${o.worker} has ${unmanaged.join(", ")}, which setup would drop; upgrade it with Wrangler instead`);
        bucketBinding = bound;
        if ((await subdomain()).enabled)
            log(`! ${o.worker} is also served on workers.dev`);
    }
    // Hostnames the Worker served before this run; only these can check an upgrade.
    const served = settings ? (await domains(`service=${o.worker}`)).filter((d) => d.service === o.worker).map((d) => d.hostname) : [];
    // 3. Hostnames. Existing routes and custom domains are kept as they are.
    const checkable = [];
    const attached = [];
    for (const host of o.domains) {
        const zone = await zoneOf(host);
        const domain = (await domains(`hostname=${host}`)).find((d) => d.hostname === host);
        const route = domain ? undefined : routeFor(await routes(zone), host);
        if (route && !route.script)
            throw new Error(`Route ${route.pattern} keeps ${host} away from Workers; remove it first`);
        const owner = domain?.service ?? route?.script;
        if (owner && owner !== o.worker)
            throw new Error(`${host} is served by Worker ${owner}, not ${o.worker}`);
        if (owner) {
            checkable.push(host);
            log(`✓ ${host} (${domain ? "custom domain" : `route ${route.pattern}`})`);
        }
        else
            await change(`attach ${host} as a custom domain`, async () => {
                await api(`/accounts/${o.account}/workers/domains`, {
                    method: "PUT",
                    body: JSON.stringify({ environment: "production", hostname: host, service: o.worker, zone_id: zone.id }),
                });
                attached.push(host);
            }).catch((error) => {
                todo.push(`Attach ${host}: ${error.message}. If it has DNS records for other hosting, delete them when you are ready to switch.`);
            });
    }
    // 4. Previews: a wildcard route, a proxied wildcard DNS record and a certificate.
    if (o.previewDomain) {
        const suffix = o.previewDomain;
        const zone = await zoneOf(suffix);
        const pattern = `*.${suffix}/*`;
        const sample = `${check}.${suffix}`;
        const all = await routes(zone);
        const existing = all.find((r) => r.pattern === pattern);
        const current = routeFor(all, sample);
        if (existing?.script === o.worker)
            log(`✓ route ${pattern}`);
        else if (existing)
            throw new Error(`Route ${pattern} sends previews to ${existing.script ?? "no Worker"}, not ${o.worker}`);
        else if (current && current.script !== o.worker)
            throw new Error(`Route ${current.pattern} sends previews to ${current.script ?? "no Worker"}, not ${o.worker}`);
        else if (suffix === zone.name)
            todo.push(`Add route ${pattern} for Worker ${o.worker} yourself, once nothing else in ${zone.name} relies on its current hosting: it sends every hostname in the zone without its own route or custom domain to the router.`);
        else
            await change(`add route ${pattern}`, () => api(`/zones/${zone.id}/workers/routes`, { method: "POST", body: JSON.stringify({ pattern, script: o.worker }) }));
        const name = suffix === zone.name ? "*" : `*.${suffix.slice(0, -zone.name.length - 1)}`;
        const addresses = await deps.resolve(sample).catch(() => []);
        if (!addresses.length)
            todo.push(`Add a DNS record in zone ${zone.name}: type A, name ${name}, IPv4 ${PLACEHOLDER_IP}, proxied.`);
        else if (addresses.includes(PLACEHOLDER_IP))
            todo.push(`Turn on the proxy for DNS record ${name} in zone ${zone.name}.`);
        else {
            const res = await probe(`https://${sample}/`);
            if (res instanceof Error)
                todo.push(suffix === zone.name
                    ? `HTTPS to previews failed (${res.message}). New certificates take a few minutes; re-run.`
                    : `Order an advanced certificate for *.${suffix} in zone ${zone.name} (SSL/TLS → Edge Certificates; needs Advanced Certificate Manager), or wait a few minutes if the zone issues them itself (Total TLS). HTTPS failed: ${res.message}.`);
            else if (res.status === 404)
                log(`✓ previews (https://${sample}/ → 404)`);
            else if (o.dryRun)
                log(`~ previews answer ${res.status} until route ${pattern} exists`);
            else
                todo.push(`https://${sample}/ answered ${res.status}, not the router's 404. Check route ${pattern}.`);
        }
    }
    // 5. Router upgrade, checked on a hostname the Worker already served.
    if (settings)
        await upgrade();
    async function upgrade() {
        const { deployments } = await api(`${script}/deployments`);
        const latest = [...deployments].sort((a, b) => b.created_on.localeCompare(a.created_on))[0];
        const current = latest?.versions.find((v) => v.percentage === 100)?.version_id;
        if (!current)
            throw new Error(`Worker ${o.worker} has no single version at 100%; finish its deployment with \`wrangler versions deploy\`, then re-run`);
        const live = await api(`${script}/versions/${current}`);
        const from = live.annotations?.["workers/tag"] ?? `version ${current}`;
        if (from === tag)
            return log(`✓ router ${tag}`);
        const host = checkable[0] ?? served[0];
        if (!host)
            throw new Error(`To check the new router, pass --domain with a hostname ${o.worker} already serves`);
        if (o.dryRun)
            return log(`~ would upgrade router ${from} → ${tag}, checked on ${host}`);
        const paths = ["/", `/${check}`];
        const url = (path) => `https://${host}${path}`;
        const expected = (await Promise.all(paths.map(async (path) => {
            const res = await probe(url(path));
            return res instanceof Error ? res.message : String(res.status);
        }))).join(",");
        if (!/\d/.test(expected))
            throw new Error(`Cannot reach https://${host}/ from here (${expected}), so a new router could not be checked; re-run later`);
        // Retries each request until the new version itself answers it.
        const answers = async (headers) => {
            const statuses = [];
            for (const path of paths) {
                let status = "no answer";
                for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
                    if (attempt)
                        await deps.sleep(RETRY_MS);
                    const res = await probe(url(path), { ...headers, [PROBE_HEADER]: "1" });
                    if (!(res instanceof Error) && res.headers.get(VERSION_HEADER) === id) {
                        status = String(res.status);
                        break;
                    }
                }
                statuses.push(status);
            }
            return statuses.join(",");
        };
        const deploy = (versions, message) => api(`${script}/deployments`, {
            method: "POST",
            body: JSON.stringify({
                strategy: "percentage",
                versions: versions.map(([version_id, percentage]) => ({ version_id, percentage })),
                annotations: { "workers/message": message },
            }),
        });
        const { id } = await upload(`${script}/versions?bindings_inherit=strict`);
        await deploy([[current, 100], [id, 0]], `deploy-to-bucket canary ${tag}`);
        let failure;
        try {
            const canary = await answers({ "Cloudflare-Workers-Version-Overrides": `${o.worker}="${id}"` });
            if (canary !== expected)
                failure = `Router ${tag} returned ${canary} on ${host} in the canary, expected ${expected}`;
            else {
                await deploy([[id, 100]], `deploy-to-bucket ${tag}`);
                const after = await answers({});
                if (after !== expected)
                    failure = `Router ${tag} returned ${after} on ${host} after promotion, expected ${expected}`;
            }
        }
        catch (error) {
            failure = `Upgrading to ${tag} failed: ${error.message}`;
        }
        if (failure?.includes("no answer"))
            failure += ". The new version never answered; if Access, a WAF rule or a challenge guards this hostname, pass a --domain that reaches the Worker directly";
        if (failure) {
            for (let attempt = 1;; attempt++)
                try {
                    await deploy([[current, 100]], `deploy-to-bucket rollback from ${tag}`);
                    break;
                }
                catch (error) {
                    if (attempt === 3)
                        throw new Error(`${failure}. Rolling back failed (${error.message}); run \`CLOUDFLARE_ACCOUNT_ID=${o.account} npx wrangler versions deploy ${current}@100% --name ${o.worker} --yes\``);
                    await deps.sleep(RETRY_MS);
                }
            throw new Error(`${failure}; rolled back to ${from}`);
        }
        log(`+ upgrade router ${from} → ${tag}, checked on ${host}`);
    }
    // 6. Production hostnames answer over HTTPS. A hostname attached seconds ago
    // is not looked up yet, so no resolver caches it as missing.
    for (const host of o.dryRun ? [] : o.domains) {
        if (attached.includes(host)) {
            todo.push(`Re-run in a few minutes to check https://${host}/ once its DNS record and certificate are ready.`);
            continue;
        }
        const res = await probe(`https://${host}/`);
        if (res instanceof Error)
            todo.push(`HTTPS to ${host} failed (${res.message}). New certificates take a few minutes; re-run.`);
        else if (res.status >= 500)
            todo.push(`https://${host}/ answered ${res.status}.`);
        else
            log(`✓ https://${host}/ → ${res.status}`);
    }
    // 7. GitHub repository variables and bucket-scoped secrets.
    if (o.repo) {
        const repo = o.repo;
        const gh = (...args) => deps.run("gh", [...args, "-R", repo]);
        const vars = JSON.parse(gh("variable", "list", "--json", "name,value"));
        const wanted = [
            ["R2_ACCOUNT_ID", o.account],
            ["R2_BUCKET", o.bucket],
            ["WEBSITE_DOMAIN", o.domains[0]],
            ["WEBSITE_PREVIEW_DOMAIN", o.previewDomain],
        ];
        for (const [name, value] of wanted) {
            if (!value)
                continue;
            const have = vars.find((v) => v.name === name)?.value;
            if (have === value)
                log(`✓ ${repo} variable ${name}`);
            else if (have !== undefined)
                log(`! ${repo} variable ${name} is ${have}, not ${value}; left unchanged`);
            else
                await change(`set ${repo} variable ${name}`, async () => gh("variable", "set", name, "--body", value));
        }
        const names = ["R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"];
        const secrets = JSON.parse(gh("secret", "list", "--json", "name")).map((s) => s.name);
        if (names.every((name) => secrets.includes(name)))
            log(`✓ ${repo} secrets ${names.join(", ")}`);
        // Both are set together so a key ID is never paired with another key's secret.
        else if (names.every((name) => deps.env[name]))
            for (const name of names)
                await change(`set ${repo} secret ${name}`, async () => deps.run("gh", ["secret", "set", name, "-R", repo], deps.env[name]));
        else
            todo.push(`Create an R2 API token with Object Read & Write access to only ${o.bucket} (R2 → Manage API Tokens), then re-run with R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY set to its S3 credentials.`);
    }
    return todo;
}
const USAGE = `Usage: deploy-to-bucket setup --account <id> --bucket <name> [options]

Creates or upgrades the bucket, router Worker, hostnames and GitHub settings.
Safe to re-run; to upgrade the router, re-run with a newer version.

  --account <id>          Cloudflare account ID (or CLOUDFLARE_ACCOUNT_ID)
  --bucket <name>         R2 bucket for this website
  --worker <name>         Router Worker name (default: <bucket>-router)
  --domain <hostname>     Production hostname; repeat for aliases and branch hostnames
  --preview-domain <host> Preview suffix: PRs get pr-N.<host>
  --repo <owner/name>     Set the GitHub variables and secrets the workflows use
  --dry-run               Print changes without making them

Signs in with \`npx wrangler login\`, or CLOUDFLARE_API_TOKEN when set.`;
export function parse(argv, env) {
    const { values, positionals } = parseArgs({
        args: argv,
        allowPositionals: true,
        options: {
            account: { type: "string" },
            bucket: { type: "string" },
            worker: { type: "string" },
            domain: { type: "string", multiple: true },
            "preview-domain": { type: "string" },
            repo: { type: "string" },
            "dry-run": { type: "boolean" },
        },
    });
    if (positionals.join(" ") !== "setup")
        throw new Error(USAGE);
    const account = values.account ?? env.CLOUDFLARE_ACCOUNT_ID ?? "";
    const bucket = values.bucket ?? "";
    const worker = values.worker ?? `${bucket}-router`;
    const domains = (values.domain ?? []).map((d) => d.toLowerCase());
    const previewDomain = values["preview-domain"]?.toLowerCase();
    if (!/^[a-f0-9]{32}$/.test(account))
        throw new Error("--account must be a Cloudflare account ID");
    if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket))
        throw new Error("--bucket must be an R2 bucket name");
    // Version override headers need a name that starts with a letter.
    if (!/^[a-z][a-z0-9-]{0,62}$/.test(worker))
        throw new Error("--worker must start with a letter and use a-z, 0-9 and -");
    for (const host of [...domains, previewDomain ?? "example.com"])
        if (!HOSTNAME.test(host))
            throw new Error(`${host} must be a hostname without a scheme or path`);
    if (previewDomain && domains.some((d) => d.endsWith(`.${previewDomain}`)))
        throw new Error("Production hostnames must not be inside the preview suffix");
    if (values.repo && !/^[\w.-]+\/[\w.-]+$/.test(values.repo))
        throw new Error("--repo must be owner/name");
    return { account, bucket, worker, domains, previewDomain, repo: values.repo, dryRun: values["dry-run"] ?? false };
}
async function cli(args) {
    if (args.includes("-h") || args.includes("--help"))
        return console.log(USAGE);
    const options = parse(args, process.env);
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    const todo = await setup(options, {
        fetch,
        run: (command, args, input) => execFileSync(command, args, { input, encoding: "utf8", stdio: ["pipe", "pipe", "inherit"] }),
        resolve: async (hostname) => (await lookup(hostname, { all: true })).map((a) => a.address),
        sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        log: (line) => console.log(line),
        env: process.env,
        code: readFileSync(new URL("./worker.js", import.meta.url), "utf8"),
        wrangler: pkg.devDependencies.wrangler,
    });
    if (options.dryRun)
        console.log("\nDry run: nothing was changed.");
    if (todo.length) {
        console.log("\nTo finish, do these and re-run:");
        todo.forEach((step, i) => console.log(`${i + 1}. ${step}`));
        process.exitCode = 1;
    }
    else if (!options.dryRun)
        console.log("\nReady.");
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))
    cli(process.argv.slice(2)).catch((error) => {
        console.error(error.message);
        process.exitCode = 2;
    });

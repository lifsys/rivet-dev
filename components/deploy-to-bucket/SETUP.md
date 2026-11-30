# Setup guide

One command sets up hosting, and re-running it upgrades the router. CI then builds and uploads the website with bucket-scoped object credentials only.

## 1. Choose the site

Infer the repository, production hostname, Cloudflare account, build command, and output directory from context. Ask the user for anything unclear.

Choose a preview suffix such as `preview.example.com`, used for nothing else: its wildcard route sends every hostname under it to the router. PRs use `pr-42.preview.example.com`, and releases get their own URLs. The production hostname can also be the preview suffix, but cannot be a hostname inside it. Equal domain inputs require a version newer than `v0.1.0`.

When replacing existing hosting, preserve its redirects, headers, and proxy behavior. Verify the new hosting on an unused hostname before switching production.

## 2. Run setup

You need:

- the production and preview domains as zones in one Cloudflare account;
- `npx wrangler login` with access to that account, or `CLOUDFLARE_API_TOKEN`;
- `gh auth login` with admin access to the repository.

```sh
npx --yes --allow-git=root github:rivet-dev/deploy-to-bucket#<commit> setup \
  --account <cloudflare-account-id> \
  --bucket example-website \
  --domain www.example.com \
  --preview-domain preview.example.com \
  --repo owner/site
```

`--allow-git=root` lets npm 12 and later install this package from GitHub.

It creates whatever is missing:

- a private R2 bucket;
- the router Worker `example-website-router` (`--worker` to rename), with workers.dev off;
- each `--domain` as a Worker custom domain (repeat it for aliases and branch hostnames);
- the route `*.preview.example.com/*` (when the preview suffix is the zone itself, it asks you to add that route, because it catches every hostname in the zone);
- the repository variables `R2_ACCOUNT_ID`, `R2_BUCKET`, `WEBSITE_DOMAIN` and `WEBSITE_PREVIEW_DOMAIN`.

Then it lists what only you can do. Do those, and re-run it until it prints `Ready.`

- **Preview DNS:** a proxied `A` record `*.preview` pointing to `192.0.2.1`.
- **Preview certificate:** nested previews need an advanced certificate; see the ACM requirement below.
- **CI credentials:** in **R2 → Manage API Tokens**, create an **Object Read & Write** token for this bucket only. Re-run with its S3 credentials in `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`; setup stores them as repository secrets. They cannot manage Workers, DNS or certificates.

Setup never removes or replaces routes, custom domains or DNS records. It does not attach a hostname that still has DNS records for other hosting; it says so, and you delete those records when you are ready to switch. Add `--dry-run` to see what it would change.

### ACM requirement

**Nested preview hostnames need Advanced Certificate Manager (ACM) or equivalent certificate coverage.** In an `example.com` zone, Universal SSL covers `pr-42.example.com` but not `pr-42.preview.example.com`. The latter needs coverage for `*.preview.example.com`. A wildcard DNS record does not provide a certificate. Confirm any paid certificate option with the user and wait for activation.

## 3. Add the workflows

Copy the [README workflows](README.md#workflows), or the [pnpm deploy](examples/website.yml) and [cleanup](examples/website-cleanup.yml) examples. Adjust the build command and output directory, and keep the concurrency groups identical. Only same-repository PRs deploy.

For optional routing, pass a JSON file through the action's `config` input. For an SPA with hashed files under `assets/`, copy [spa-routing.json](examples/spa-routing.json). Adjust `immutablePrefixes` to match the build; only content-hashed files belong there. The default is `_astro/`.

Check HTTPS, a PR preview and its release URL, pages, assets, redirects, and the PR comment. Close the PR and confirm both preview URLs return `404` and its objects are deleted. The bucket, Worker, wildcard DNS, and certificate remain. Verify production after switching its hostname.

## Upgrade the router

Publishing website files does not update the Worker. To upgrade it, re-run setup with the new commit and a `--domain` the Worker already serves (a custom domain is found on its own). It uploads the router only when its code changed, tries it at 0%, promotes it, and rolls back if the new version answers that hostname differently from the old one. Then pin both workflows to the same commit.

Setup refuses to upgrade a Worker with bindings, compatibility flags or placement it does not manage, since an upload would drop them.

## Retention

Closing a PR deletes its releases and assets. Production deployments retain replaced releases for at least seven days, then remove them on a later deployment. Shared hashed assets are removed only when old enough and unused by retained releases; the active release is always kept.

Do not apply blanket bucket expiration: it can delete live files. Cleanup runs on deployment, so inactive sites retain old files longer. These retention and upload improvements require a version newer than `v0.1.0`; pin a tested commit from `main`.

References: [R2 credentials](https://developers.cloudflare.com/r2/api/tokens/), [Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/), [custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [Universal SSL coverage](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/limitations/).

# Deploy to Bucket

## What is this?

Deploy static websites from CI to Cloudflare R2.

- Build directly in CI.
- Avoid flaky, expensive build infrastructure.
- Use better caching, faster machines, and self-hosted runners.
- Serve cheaply from object storage.

## Features

- Production domains, PR previews, and a separate URL for each release.
- PR comments with preview links; automatic asset cleanup when PRs close.
- Parallel uploads, retries, and reuse of unchanged content-hashed assets.
- Shared hashed assets keep older tabs working while their releases are retained. Defaults to `_astro/`; configure `immutablePrefixes` for other builds. Never reuse an immutable filename for different content.
- Seven-day retention after replacing production releases, with cleanup on subsequent deployments. The active release is always kept.
- Configurable redirects, headers, SPA fallback, and proxy routes.
- One re-runnable setup command for the bucket, router, hostnames and repository settings; re-run it to upgrade the router behind a 0% canary.
- Rides out brief R2 errors: reads retry, release files are cached at the edge, and each hostname's manifest is reused for 10 seconds (set the Worker variable `MANIFEST_CACHE_SECONDS` to change) and, for production hostnames, served up to an hour stale while R2 fails. New releases appear within that window.

## Not supported

- Server-side rendering or application server runtimes; deploy static build output only.
- Framework-aware version-skew protection such as [Next.js deployment-ID detection and automatic reloads](https://nextjs.org/docs/app/guides/self-hosting#version-skew).
- HTTP Range requests. Host media needing seeking or partial downloads on a separate asset service.
- Previews from forked PRs; only trusted same-repository PRs deploy.
- Background cache refresh. The edge cache fills on first request in each Cloudflare location.

## Agent prompt

```text
Follow the quickstart in this README:
https://github.com/rivet-dev/deploy-to-bucket/blob/main/README.md

Run its setup command, then complete the steps it prints (DNS, certificate,
bucket-scoped CI credentials) with browser or computer-use access. Otherwise,
ask me for the access you need.
```

## Quickstart

1. Run the [setup command](SETUP.md#2-run-setup). It creates the bucket, router Worker, hostnames and repository settings, and lists the few steps left for you (DNS, certificate, CI credentials).
2. Add the workflows below and adjust your build command and output directory. Use `@main` below, or pin a tested commit SHA.
3. To upgrade, re-run setup with the new commit and pin the workflows to it.

### ACM requirement

**Nested preview hostnames require ACM or equivalent certificate coverage.** For `pr-42.preview.example.com`, provision a certificate for `*.preview.example.com`. Cloudflare Universal SSL already covers first-level names such as `pr-42.example.com`; a wildcard DNS record alone does not extend that coverage.

### Workflows

**`.github/workflows/website.yml`**

```yaml
name: Website
on:
  push:
    branches: [main]
  pull_request:
    types: [opened, synchronize, reopened]
permissions:
  contents: read
  pull-requests: write
concurrency:
  group: website-r2-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: false
jobs:
  deploy:
    if: github.event_name == 'push' || github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Build
        run: npm ci && npm run build
      - uses: rivet-dev/deploy-to-bucket@main
        with:
          access-key-id: ${{ secrets.R2_ACCESS_KEY_ID }}
          secret-access-key: ${{ secrets.R2_SECRET_ACCESS_KEY }}
          account-id: ${{ vars.R2_ACCOUNT_ID }}
          bucket: ${{ vars.R2_BUCKET }}
          domain: ${{ vars.WEBSITE_DOMAIN }}
          preview-domain: ${{ vars.WEBSITE_PREVIEW_DOMAIN }}
          directory: dist
```

**`.github/workflows/website-cleanup.yml`**

```yaml
name: Website cleanup
on:
  pull_request:
    types: [closed]
permissions:
  contents: read
  pull-requests: write
concurrency:
  group: website-r2-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: false
jobs:
  cleanup:
    if: github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - uses: rivet-dev/deploy-to-bucket@main
        with:
          access-key-id: ${{ secrets.R2_ACCESS_KEY_ID }}
          secret-access-key: ${{ secrets.R2_SECRET_ACCESS_KEY }}
          account-id: ${{ vars.R2_ACCOUNT_ID }}
          bucket: ${{ vars.R2_BUCKET }}
          domain: ${{ vars.WEBSITE_DOMAIN }}
          preview-domain: ${{ vars.WEBSITE_PREVIEW_DOMAIN }}
```

Keep the same concurrency group and hostname in both workflows. Cleanup runs without a checkout or build.

To give a non-production branch a stable hostname, set `branch-domain` only on that branch's push runs (for example, `staging.example.com`). Provision its routing and TLS first. Branch storage stays isolated from production; PR names remain `pr-N`. Leave this input empty for production and PRs.

For pnpm, use the [deployment example](examples/website.yml) and [cleanup example](examples/website-cleanup.yml).

## License

[MIT](LICENSE).

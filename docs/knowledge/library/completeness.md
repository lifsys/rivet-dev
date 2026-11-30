# Completeness

Assessed on 2026-11-29, after the site crawl, the HTML extraction, the sparse repository copy, and the authored chapters. This is the record of what was exploited and what was left upstream on purpose. A later reader should refresh from the upstream URLs rather than assume the snapshots moved.

## Verdict

The public developer surface of Rivet and its first-party libraries is in this tree, with the gaps below stated rather than filled in. The authored chapters cover the hierarchy, the architecture that the public READMEs support, when to use each product, the actor and client manuals, workflows, agents, the four execution layers, deploy, the HTTP API, every mirrored guide, the contributor contracts, and the changelog history.

REA was not used. Rivet ships public source and public docs. A decompiler would not add a page the repositories do not already contain.

## Published pages

`manifest.json` records the crawl of `https://rivet.dev`.

| | Count |
| --- | --- |
| Manifest entries | 902 |
| Saved as markdown (`ok: true`) | 698 |
| Bytes of those files | 3,698,306 |
| HTTP 404 | 197 |
| HTTP 200 that was HTML and not saved as markdown | 7 workflow and agent subroutes, plus the index documents extracted separately |

`llms.txt` was the seed. `llms-full.txt` and `sitemap.xml` returned 404.

The page catalog groups 590 retained pages, including HTML extracts, into 110 sections: [page-catalog.md](page-catalog.md). Coverage that the catalog is counting:

| Section | Pages |
| --- | --- |
| Actors manual | 55, including the index |
| Platform docs under `site/docs` | Architecture, auth, endpoints, versions, namespaces, pools, regions, tracing, and the HTTP API |
| HTTP API | 32 |
| agentOS | 47 |
| secure-exec | 27 |
| Dynamic Apps | 13 |
| Sandbox Agent | about 214 markdown files plus `openapi.json` |
| Guides | 58 |
| Deploy that published markdown | Cloud (2) and BYOC (6) |
| Ecosystem | Durable streams, Pi Durable, workflows, agentOS hosted, agentOS library |

HTML extracts in `site-html/`:

| Set | What was saved |
| --- | --- |
| Blog | Index plus the essays listed in [history.md](history.md) |
| Changelog | Index plus the posts listed in [history.md](history.md), from 2024-02-12 through 2026-11-24 |
| Workflows | One 61,048-character article, 56 headings, including reference and deploy |
| Pi Durable | One article. Subpath files repeat it |
| `docs/deploy` | The HTML index extract at `site-html/docs/deploy.md` |
| `changelog.json` | Kept as JSON in `site/changelog.json`. The HTML extractor correctly skipped it |

Workflow and agent subroutes are a single-page app. Fetching `/workflows/docs/steps.md` returned the same HTML document (about 1.1 MB) six times. Those bytes were not stored. The extract is the readable text. Anchor headings in the extract use the form `##  (#steps)` because the published HTML did not give those headings a text title. The section is still there.

## Repositories

First-party documentation and examples were copied without `.git`, lockfiles, or build outputs. The rivet tree is commit `a9bcdb1`.

| Copy | What it contains |
| --- | --- |
| `repos/rivet` | README, LICENSE, CHANGELOG, justfile, docs MDX (actors, api, general, integrations, durable-streams), all 38 example directories, integration READMEs, selected SDK READMEs, workflow-engine `architecture.md`, engine READMEs for epoxy, depot-volume, telemetry, and api-peer |
| `repos/agentos` | README, LICENSE, AGENTS, CLAUDE, docs, design notes, examples |
| `repos/agents` | README, LICENSE, AGENTS, CLAUDE, docs, examples, and Sandbox Agent README plus CLAUDE |
| `repos/workflows` | README, LICENSE, AGENTS, CLAUDE, the short docs bundle, snippet examples |
| `repos/dynamic-apps` | README, contracts, docs, examples, and the three package trees that matched the copy |
| `repos/open-orange` | README, contracts, docs, internal spec, examples |
| `repos/skills` | Generated skills and embedded examples |
| `repos/rivetkit-swift` | README and the two examples, from branch `swift-sdk` |
| Smaller tools | durable-streams (including CONTRIBUTING), effect-cluster, tunnels, durable-object-migrator, docs-theme, deploy-action, deploy-to-bucket, preview-namespace-action, vbare, vite-plugin-srvx, mintlify-docs |

The examples index found 58 example READMEs and 22 example directories that have source and no top-level README. [examples.md](examples.md).

The organization inventory behind [repository-map.md](repository-map.md) listed the first-party repos and the archived game-era repos. Unrelated forks were not copied.

## Left upstream on purpose

| Gap | Why it is a gap and not an omission by accident |
| --- | --- |
| Rust engine source | The user asked for a documentation library. Crate names are listed in [contributing.md](contributing.md). Behavior is cited only from READMEs and from published pages. Pegboard internals are not invented. |
| Sandbox Agent Cargo and pnpm tree | The published manual and OpenAPI are in `site/sandbox-agent`. The contributor contract and product README are in `repos/agents/sandbox-agent`. The server source stays on GitHub. |
| `rivet-dev/website` | The GitHub API returned 404. `SYNCING_PRODUCT_DOCS.md` is not in this library. The product contracts that point at it were copied. |
| Self-host manual | `https://rivet.dev/docs/deploy/self-host/control-plane` and the sibling node guides returned 404. The `justfile` compose path is not in commit `a9bcdb1`. The Alchemy changelog extract is the public announcement. No compose file was written to fill the hole. |
| `gateway/request` as its own markdown page | The overview describes `ANY /gateway/{actor}/request/path`. The separate URL 404'd. |
| Old paths that moved | `docs/clients/*`, `docs/actors/*`, `docs/setup`, `actors/docs/quickstart/next-js`, `actors/docs/access-control`, `actors/docs/http-api`, `actors/docs/queues`, `durable-streams/docs`. The current pages are the ones in `site/actors` and `site/docs`. |
| Marketing URLs | `/`, `/pricing`, `/enterprise`, `/careers`, `/privacy`, `/terms`, `/support`, `/discord`, `/acceptable-use`. Not developer manuals. |
| Blog and changelog `.md` URLs | They 404. The HTML articles were extracted. |
| Archived game-era docs | Summarized in [history.md](history.md). Not vendored. `toolchain` alone is 437 markdown files of a different product. |
| Templates and benchmark repos | Named in the landscape. They are starters and measurements, not the runtime. |
| Generated skill source of truth | The generated files are here. The generator lives in the website repo and in the agents repo. |

A handful of 404 URLs are crawl damage: changelog and blog links captured with a trailing `%3C/link%3E`. The clean article was extracted under the real slug. Those broken URLs are not missing posts.

## Checks that were done

- Every guide filename cited from the authored chapters exists under `site/guides` (58 files).
- Actor manual pages cited from [actors.md](actors.md) exist under `site/actors/docs`.
- HTTP pages cited from [http-api.md](http-api.md) exist under `site/docs/api`, except the `gateway/request` page noted above.
- Workflow extract headings include quickstart, steps, queues, timers, failure, versioning, patterns, reference, and deploy.
- Epoxy and depot-volume statements in [architecture.md](architecture.md) follow the copied READMEs.
- Package scripts in [contributing.md](contributing.md) were read from `package.json` on `main` through the GitHub API.
- The self-host compose path was checked against the git tree (4,344 blobs, not truncated) and a sparse-checkout of `self-host` failed with a pathspec error.

## Checks that were not done

- Benchmarks were not re-run. Figures in the README are the publisher's figures.
- The website preview command was not run, because the website repo is not public.
- Engine tests were not run, because the engine source is not in this tree.
- This collection was not committed and was not pushed.

## How to refresh

1. Re-fetch `https://rivet.dev/llms.txt` and crawl `url.md` for each doc URL. Reject bodies that start with `<!DOCTYPE`.
2. Re-extract blog, changelog, `/workflows/docs`, and `/agents/docs` from HTML when the markdown URL 404s or returns HTML.
3. Sparse-copy `docs/`, `examples/`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `CHANGELOG.md`, and `CONTRIBUTING.md` from each first-party repo.
4. Rebuild [page-catalog.md](page-catalog.md), [repository-map.md](repository-map.md), and [examples.md](examples.md).
5. Re-read any chapter that cites a page whose hash changed.

Until that refresh, the retrieval timestamp on `manifest.json` is the date these snapshots claim to match.

# Rivet development library

Source of record for building on Rivet and for changing Rivet itself. Retrieved 2026-11-29 from [rivet.dev](https://rivet.dev) and from the public repositories under [github.com/rivet-dev](https://github.com/rivet-dev).

Start here. Open a snapshot only when a chapter sends you there. Provenance and license are in [NOTICE.md](NOTICE.md). The limit of what was public, and what was left upstream on purpose, is in [library/completeness.md](library/completeness.md).

## Read this first

Rivet is a durable actor system. An actor is a long-lived piece of your code, addressed by a key, with its own SQLite database, in-memory variables, HTTP and WebSocket connections, and schedules. A process that runs that code connects outbound to a control plane. The control plane places the actor, wakes it, routes traffic, and persists its data. Object storage such as S3, GCS, or Azure holds the durable copy. Local development starts a control plane for you. Production is Rivet Cloud, Bring Your Own Cloud, or a self-hosted control plane.

Everything else in the organization is a library on that core, or a tool around it.

| If you need | Use | Chapter |
| --- | --- | --- |
| One durable process per user, agent, document, or tenant | `rivetkit` actors | [Actors](library/actors.md) |
| A typed client in TypeScript, React, Effect, Rust, Swift, or Python | The matching client | [Clients](library/clients.md) |
| A multi-step job that sleeps, retries, and replays | `@rivet-dev/workflows` | [Workflows](library/workflows.md) |
| A ready-made durable coding agent | `@rivet-dev/pi` (Pi Durable) | [Agents](library/agents.md) |
| Run untrusted JavaScript or Python inside your process | agentOS, or `secure-exec` for one shot | [Sandboxes](library/sandboxes.md) |
| One API over agentOS, E2B, Daytona, Freestyle, or Docker | `@rivet-dev/sandbox-adapter` | [Sandboxes](library/sandboxes.md) |
| Drive Claude Code, Codex, OpenCode, Cursor, Amp, or Pi inside a full sandbox | Sandbox Agent | [Sandboxes](library/sandboxes.md) |
| Serve an AI-generated app per user | `@rivet-dev/dynamic-apps` | [Sandboxes](library/sandboxes.md) |
| Run existing Cloudflare Workers and Durable Objects on your own cloud | OpenOrange | [Landscape](library/landscape.md) |
| Change the control plane, the SDK, or the docs | The product repo that owns the code | [Contributing](library/contributing.md) |

The decision write-up, including combinations, is [When to use each capability](library/when-to-use.md).

## Contents

1. [Landscape](library/landscape.md). Products, packages, and which repository owns each one.
2. [Architecture](library/architecture.md). Control plane, workers, storage, placement, and the crates that implement them.
3. [When to use each capability](library/when-to-use.md).
4. [Actors](library/actors.md). The `rivetkit` model, lifecycle, SQLite, and the actor examples.
5. [Clients](library/clients.md). TypeScript, React, Effect, Rust, Swift, Python, and raw HTTP.
6. [Workflows](library/workflows.md). Replayable steps on top of actors.
7. [Agents](library/agents.md). Pi Durable, skills, MCP, and agent guides.
8. [Sandboxes](library/sandboxes.md). secure-exec, agentOS, the sandbox adapter, Sandbox Agent, and Dynamic Apps.
9. [Deploy, identity, and operations](library/deploy.md). Endpoints, namespaces, pools, versions, Cloud, and BYOC.
10. [HTTP API](library/http-api.md). Gateway and control plane.
11. [Guides and examples](library/guides.md). Every published guide and where its code lives.
12. [Contributing and adapting the code](library/contributing.md).
13. [History](library/history.md). From the game-server era through Rivet 3.
14. [Completeness](library/completeness.md).

Indexes generated from the snapshots:

- [Page catalog](library/page-catalog.md). 590 retained pages, grouped by site section, with the first sentence of each page.
- [Repository map](library/repository-map.md). First-party repositories inventoried on 2026-11-29.
- [Examples index](library/examples.md). Runnable examples copied into `repos/`.

## Directory layout

| Path | Role |
| --- | --- |
| `site/` | Byte-preserved markdown from rivet.dev. Append `.md` on the upstream URL to match the fetch. |
| `site-html/` | Text extracted from HTML-only pages: blog, changelog, the Workflows document, and the Pi Durable document. |
| `repos/rivet/` | Actors, platform, and HTTP API source in MDX, plus the actor examples and the engine READMEs that exist. |
| `repos/agentos/` | agentOS docs, design notes, and examples. |
| `repos/agents/` | Pi Durable and agent guides, plus the Sandbox Agent contributor contract. |
| `repos/workflows/` | Workflow package docs and snippet examples. |
| `repos/dynamic-apps/` | Dynamic Apps docs, package READMEs, and examples. |
| `repos/open-orange/` | OpenOrange docs and examples. Published docs also live at openorange.dev. |
| `repos/skills/` | Generated skill files. Edit the owning product docs, then regenerate. |
| `manifest.json` | Crawl record: URL, local path, status, bytes, SHA-256, retrieval time. |
| `llms.txt` | Publisher index used as a crawl seed. |

A page in `site/actors/docs/sqlite.md` is the published rendering of `repos/rivet/docs/actors/content/docs/sqlite.mdx`. Prefer the MDX when you are changing the docs. Prefer the site file when you want the page a reader saw on the retrieval date. The website rewrites snippets and navigation during publish, so the two are related and not identical.

## How to change Rivet after reading this

1. Pick the owning repository from [Landscape](library/landscape.md).
2. Read that repository's `AGENTS.md` or `docs/CLAUDE.md` in `repos/` before editing. Those files are the authoring contracts.
3. Change the code and the doc page in the same change. TypeScript in docs is a real file under `examples/`, embedded with `CodeSnippet`, and type-checked.
4. Publish by the website sync described in [Contributing](library/contributing.md). The website repository itself was not public on the retrieval date.

## Terms that drift

Public platform pages say **node** for a process running your code (`site/docs/nodes.md`, `site/docs/architecture.md`). The Agents and docs authoring contract says **worker** for that process, and **control plane** for the service that routes, schedules, and persists. Engine crate names still say `rivet-engine`, `pegboard-envoy`, and similar. This library keeps the word the cited page uses, and it does not collapse the three vocabularies into one.

Spell the VM product `agentOS`. Capitalize Rivet Actor when the docs do. The current product domain in authoring rules is `rivet.dev`.

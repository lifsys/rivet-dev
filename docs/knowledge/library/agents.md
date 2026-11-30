# Agents

Two ideas share this word. An agent you write is an actor whose actions call a model and whose SQLite holds the transcript. Pi Durable is the packaged version of that actor. Sandbox Agent, covered in [Sandboxes](sandboxes.md), is the daemon that drives someone else's coding-agent CLI inside a full sandbox. This chapter is the first idea, plus the guides that teach it.

## Write the actor yourself

The repository README's sample is the pattern: one actor per agent key, a `messages` table, `c.vars` for who is online, `c.broadcast` for tokens, and `streamText` from the AI SDK inside an action. The file is [repos/rivet/README.md](../repos/rivet/README.md).

Runnable projects:

| Example | What it shows |
| --- | --- |
| [repos/rivet/examples/ai-agent](../repos/rivet/examples/ai-agent) | Actors that answer each message in order and stream AI SDK responses |
| [repos/rivet/examples/ai-agent-effect](../repos/rivet/examples/ai-agent-effect) | The same loop in Effect, with history in SQLite |
| [repos/rivet/examples/ai-agent-rust](../repos/rivet/examples/ai-agent-rust) | The same loop in Rust |
| [repos/rivet/examples/experimental-durable-streams-ai-agent](../repos/rivet/examples/experimental-durable-streams-ai-agent) | The transcript as a durable stream |
| [repos/rivet/examples/sandbox-coding-agent](../repos/rivet/examples/sandbox-coding-agent) | The actor stays up and reaches a sandbox through `rivetkit/sandbox` |

The guide for the hand-written agent is [site/guides/ai-agent.md](../site/guides/ai-agent.md). Durable agents as a topic are [site/guides/durable-ai-agents.md](../site/guides/durable-ai-agents.md). A personal agent is [site/guides/personal-agent.md](../site/guides/personal-agent.md).

Use this path when the loop is yours: which model, which transcript table, which tools. Use Pi Durable when you want that loop already built.

## Pi Durable

`@rivet-dev/pi` runs the Pi coding agent as a durable Rivet actor. It takes `rivetkit` as a peer dependency because the actor is registered in the user's registry. The companion package name that appears in the public materials is `@earendil-works/pi-durable`. The product is beta in the published pages.

The website serves Pi Durable as a single page. Client routes under `/agents/docs/...` return that same page. The extracted text is [site-html/agents/docs.md](../site-html/agents/docs.md). Several files under `site-html/agents/docs/` are the same extract saved again for subpaths. Read `docs.md` once. The ecosystem blurb is [site/ecosystem/pi-durable.md](../site/ecosystem/pi-durable.md). Launch notes: [site-html/changelog/2026-10-01-introducing-pi-1-0-for-rivet.md](../site-html/changelog/2026-10-01-introducing-pi-1-0-for-rivet.md) and [site-html/changelog/2026-10-07-introducing-pi-durable-for-rivet.md](../site-html/changelog/2026-10-07-introducing-pi-durable-for-rivet.md).

Source layout, from [repos/agents/docs/CLAUDE.md](../repos/agents/docs/CLAUDE.md):

```text
docs/content/docs/index.mdx     -> /agents/docs     the one Pi Durable page
docs/content/guides/*.mdx       -> /guides/...      merged with other products
examples/docs/<topic>/*.ts      snippets embedded with CodeSnippet
```

Do not add a second page under `content/docs/`. A new article is a guide. The local MDX is [repos/agents/docs](../repos/agents/docs). Snippets are [repos/agents/examples/docs](../repos/agents/examples/docs).

## Guides for agent behavior

These are the published guides mirrored under [site/guides](../site/guides). Grouped by the job they teach.

Coordination:

| Guide | Snapshot |
| --- | --- |
| Multi-agent system | [site/guides/multi-agent-system.md](../site/guides/multi-agent-system.md) |
| Subagents | [site/guides/subagents.md](../site/guides/subagents.md) |
| Agent to agent | [site/guides/agent-to-agent.md](../site/guides/agent-to-agent.md) |
| Agent swarms | [site/guides/agent-swarms.md](../site/guides/agent-swarms.md) |
| Forking subagents | [site/guides/forking-subagents.md](../site/guides/forking-subagents.md) |
| Branch conversations | [site/guides/branch-conversations.md](../site/guides/branch-conversations.md) |
| Side questions | [site/guides/side-questions.md](../site/guides/side-questions.md) |
| Agent workflows | [site/guides/agent-workflows.md](../site/guides/agent-workflows.md) |
| Agent schedules | [site/guides/agent-schedules.md](../site/guides/agent-schedules.md) |

Tools and instructions:

| Guide | Snapshot |
| --- | --- |
| Custom tools | [site/guides/agent-custom-tools.md](../site/guides/agent-custom-tools.md) |
| Built-in tools | [site/guides/agent-built-in-tools.md](../site/guides/agent-built-in-tools.md) |
| Pi extensions | [site/guides/pi-extensions.md](../site/guides/pi-extensions.md) |
| System prompt | [site/guides/agent-system-prompt.md](../site/guides/agent-system-prompt.md) |
| Skills | [site/guides/agent-skills.md](../site/guides/agent-skills.md) |
| Human in the loop | [site/guides/agent-human-in-the-loop.md](../site/guides/agent-human-in-the-loop.md) |
| Scoped access | [site/guides/scoped-access.md](../site/guides/scoped-access.md) |
| Design patterns | [site/guides/agent-design-patterns.md](../site/guides/agent-design-patterns.md) |
| Observability | [site/guides/agent-observability.md](../site/guides/agent-observability.md) |
| Code mode in a sandbox | [site/guides/sandbox-code-mode.md](../site/guides/sandbox-code-mode.md) |

Clients and connectors:

| Guide | Snapshot |
| --- | --- |
| Agent client SDK | [site/guides/agent-client-sdk.md](../site/guides/agent-client-sdk.md) |
| Agent React SDK | [site/guides/agent-react-sdk.md](../site/guides/agent-react-sdk.md) |
| User subscriptions | [site/guides/user-subscriptions.md](../site/guides/user-subscriptions.md) |
| Slack | [site/guides/connect-slack.md](../site/guides/connect-slack.md) |
| Linear | [site/guides/connect-linear.md](../site/guides/connect-linear.md) |
| GitHub | [site/guides/connect-github.md](../site/guides/connect-github.md) |
| Discord | [site/guides/connect-discord.md](../site/guides/connect-discord.md) |
| Sign in with ChatGPT | [site/guides/sign-in-with-chatgpt.md](../site/guides/sign-in-with-chatgpt.md) |

Coding agents that run inside a sandbox, as opposed to Pi Durable in an actor, are the Sandbox Agent guides: [site/guides/run-claude-code.md](../site/guides/run-claude-code.md), [site/guides/run-codex.md](../site/guides/run-codex.md), [site/guides/run-opencode.md](../site/guides/run-opencode.md), [site/guides/run-amp.md](../site/guides/run-amp.md), [site/guides/agent-sandboxes.md](../site/guides/agent-sandboxes.md), [site/guides/sandbox-adapter.md](../site/guides/sandbox-adapter.md).

## Skills and MCP

The skills repository is generated. [repos/skills/README.md](../repos/skills/README.md) says the top-level `rivet-*` skills are produced by `rivet-dev/website` (`.github/workflows/skills.yml`), and `skills/sandbox-agent` is produced by `rivet-dev/agents`. To change a skill, edit the source documentation in the owning repository. The local tree is [repos/skills](../repos/skills), including `rivet-actors`, `rivet-agentos`, `rivet-dynamic-apps`, `rivet-sandbox-agent`, and `rivet-secure-exec`.

Install for a coding agent:

```text
npx skills add rivet-dev/skills
```

The platform page is [site/docs/skill.md](../site/docs/skill.md).

The Rivet MCP endpoint published in the docs is `https://mcp.rivet.dev/mcp`. The page is [site/docs/mcp.md](../site/docs/mcp.md). The 2026-09-10 changelog is [site-html/changelog/2026-09-10-introducing-rivet-mcp.md](../site-html/changelog/2026-09-10-introducing-rivet-mcp.md). OpenOrange's README tells a coding agent to add that MCP before running a Worker on Rivet. The MCP is an operator and authoring aid. It is not the data plane your users' agents call.

## How the packages are allowed to depend

From [repos/agents/AGENTS.md](../repos/agents/AGENTS.md):

- `packages/` holds `@rivet-dev/pi` and `@rivet-dev/sandbox-adapter`.
- Pi peers on `rivetkit`.
- The sandbox adapter must not depend on RivetKit.
- `scripts/check-boundaries.mjs` enforces both.
- `sandbox-agent/` is a separate workspace. Its commands run inside that directory.
- The whole agents repository releases on one version line, tag `v<version>`, via `just release` (`scripts/release/main.ts`). Do not version a package alone.

Root scripts: `pnpm build`, `pnpm check-types` after build, `pnpm test`, `pnpm lint`, `pnpm check-boundaries`, `pnpm test:packed`.

## Where the harness should run

The published recommendation is to keep the harness in the actor and to enter a VM only for a tool that runs code. Memory, context, and the WebSocket stay in the actor, which can sleep. The VM does not sit idle during model latency. The write-up is the README section in [repos/rivet/README.md](../repos/rivet/README.md) and the blog extract [site-html/blog/2026-07-27-run-your-harness-outside-the-sandbox.md](../site-html/blog/2026-07-27-run-your-harness-outside-the-sandbox.md). The companion piece is [site-html/blog/2026-06-29-sandboxless-coding-agents.md](../site-html/blog/2026-06-29-sandboxless-coding-agents.md).

If the harness you must run is Claude Code or Codex and it expects a machine, use Sandbox Agent inside the sandbox and keep the durable session record in Rivet or in your own store. Sandbox Agent's README states that transcripts otherwise die with the sandbox.

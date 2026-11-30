# Notice

This monorepo collects Lifsys checkouts of Rivet-related projects and FoundationDB so they can be developed as one system. It was assembled on 2026-11-29.

## Imported trees

Each directory under `components/` is a copy of a `lifsys` GitHub repository at the commit named in that directory's `UPSTREAM.md`. The `.git` directory of the source checkout was not imported. Those eight repositories were archived on 2026-11-29. Their earlier git history stays in the archived GitHub repositories. This monorepo copied the default-branch tip of each one and starts its own history with that import.

| Component | Origin |
| --- | --- |
| rivet | https://github.com/lifsys/rivet.git |
| agentos | https://github.com/lifsys/agentos.git |
| agents | https://github.com/lifsys/agents.git |
| workflows | https://github.com/lifsys/workflows.git |
| dynamic-apps | https://github.com/lifsys/dynamic-apps.git |
| rivet-durable-streams | https://github.com/lifsys/rivet-durable-streams.git |
| skills | https://github.com/lifsys/skills.git |
| foundationdb | https://github.com/lifsys/foundationdb.git |

Those Lifsys repositories are forks of the public projects. Rivet product source is Apache-2.0 unless the component `LICENSE` says otherwise. FoundationDB is Apache-2.0. Keep each `LICENSE` and any `NOTICE` that shipped with the component.

## Handbook

`docs/knowledge/` is an original handbook plus indexes copied from the Nexsys vault path `references/documentation/rivet/`. The vault still holds the byte-preserved rivet.dev crawl. This copy does not include that crawl. See `docs/knowledge/WHERE.md`.

## Original documents

Files written for this monorepo under `docs/architecture/`, `docs/integration/`, `docs/stacks/`, `docs/templates/`, `examples/composed-agent/`, `README.md`, and `AGENTS.md` are Lifsys documents about how to compose the imported trees. They are not Rivet's published manual. Where they describe upstream behavior, the component source and `docs/knowledge/` are the evidence.

## Not included on purpose

OpenOrange, the Swift client, and the deploy helper repositories were not part of the requested import. They are named in the root README as recommended additions. The Rust engine was not rewritten. The missing self-host compose path was not fabricated.

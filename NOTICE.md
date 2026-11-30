# Notice

This monorepo collects Lifsys checkouts of Rivet-related projects and FoundationDB so they can be developed as one system. It was assembled on 2026-11-29.

## Imported trees

Each directory under `components/` is a copy of one GitHub repository at the commit named in that directory's `UPSTREAM.md`. The `.git` directory of the source checkout was not imported. The eight `lifsys` repositories were archived on 2026-11-29. Their earlier git history stays in the archived GitHub repositories. The five `rivet-dev` repositories added on 2026-11-30 stay public upstream. This monorepo copied a branch tip of each one and keeps a single history.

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
| open-orange | https://github.com/rivet-dev/open-orange.git |
| rivetkit-swift | https://github.com/rivet-dev/rivetkit-swift.git |
| deploy-action | https://github.com/rivet-dev/deploy-action.git |
| deploy-to-bucket | https://github.com/rivet-dev/deploy-to-bucket.git |
| preview-namespace-action | https://github.com/rivet-dev/preview-namespace-action.git |

The first eight rows are Lifsys forks of the public projects. They were archived on 2026-11-29. The last five rows were copied from `rivet-dev` on 2026-11-30. They were not archived. Rivet product source is Apache-2.0 unless the component `LICENSE` says otherwise. FoundationDB is Apache-2.0. OpenOrange is Apache-2.0. `deploy-to-bucket` is MIT. `deploy-action`, `preview-namespace-action`, and `rivetkit-swift` shipped without a `LICENSE` file in the imported commit. Keep each `LICENSE` and any `NOTICE` that shipped with the component.

## Handbook

`docs/knowledge/` is an original handbook plus indexes copied from the Nexsys vault path `references/documentation/rivet/`. The vault still holds the byte-preserved rivet.dev crawl. This copy does not include that crawl. See `docs/knowledge/WHERE.md`.

## Original documents

Files written for this monorepo under `docs/architecture/`, `docs/integration/`, `docs/stacks/`, `docs/templates/`, `examples/composed-agent/`, `examples/otel-collector/`, `README.md`, and `AGENTS.md` are Lifsys documents about how to compose the imported trees. They are not Rivet's published manual. Where they describe upstream behavior, the component source and `docs/knowledge/` are the evidence.

## Not included on purpose

The Rust engine was not rewritten. The missing self-host compose path was not fabricated. The example collector prints spans. It is not a hosted metrics backend. `clickhouse-promql-otel-adapter` was not imported.

# Notice

This directory is a developer library for the Rivet environment published by Rivet (github.com/rivet-dev). It was assembled on 2026-11-29 from public pages and public repositories.

## What is original

The files under `library/` other than `page-catalog.md`, `repository-map.md`, and `examples.md` are original analysis written for this collection. They explain how the products fit together, when to use each one, and how to change the code. They are not Rivet documentation and they are not a substitute for the snapshots they cite.

`page-catalog.md`, `repository-map.md`, and `examples.md` are indexes generated from the snapshots on the same date.

## What is retained

`site/` holds markdown that rivet.dev published on the retrieval date. Those files are kept as retrieved. They do not have added frontmatter. The crawl manifest is `manifest.json`. Each successful entry records the source URL, the local path, the byte length, and the SHA-256.

`llms.txt` is the official page index at `https://rivet.dev/llms.txt`, kept as retrieved. `https://rivet.dev/llms-full.txt` and `https://rivet.dev/sitemap.xml` returned 404 on the retrieval date.

`site-html/` holds article text extracted from HTML pages that do not publish a markdown representation. Each file starts with an `extracted-article` comment. Those files are not the original bytes. The index is `site-html-manifest.json`.

`repos/` holds documentation, examples, licenses, and contributor instructions copied from public git trees. Git metadata, lockfiles, build outputs, and engine source were not copied. The Rivet tree used for the copy is commit `a9bcdb1` on `main`.

## License and attribution

Repository source, including documentation source in the product repositories, is Apache-2.0 unless a copied `LICENSE` file says otherwise. `docs-theme`, `mintlify-docs`, `durable-object-migrator`, `deploy-to-bucket`, and several smaller tools use MIT. See each copied `LICENSE` and the license column in [library/repository-map.md](library/repository-map.md).

Website markdown is retained as published by rivet.dev. HTML extracts are derived from those pages. Use the upstream URL in `manifest.json` when you need the publisher's copy.

Performance figures quoted in the authored chapters are the publisher's figures. This collection did not re-run the benchmarks. The method is in [site/docs/benchmarking.md](site/docs/benchmarking.md) and in `https://github.com/rivet-dev/bench-rivet-actors-vs-durable-objects`.

## What this collection does not include

The website repository `rivet-dev/website` returned 404 to the GitHub API on the retrieval date. Product docs say that repository owns layout, the guides index, deploy guides, and `SYNCING_PRODUCT_DOCS.md`. That playbook is not in this library.

Rust engine source is not vendored. Crate names are listed from the public tree in [library/contributing.md](library/contributing.md). Read the crates on GitHub before changing them.

Unrelated forks in the rivet-dev organization (for example wasmer, foundationdb, daytona, tldraw, nats.rs) are not part of this library. Archived game-server repositories are described in [library/history.md](library/history.md) and are not vendored.

A completeness record, including pages that 404 and source that was deliberately left upstream, is [library/completeness.md](library/completeness.md).

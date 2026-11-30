# Where the knowledge library sits

This folder is the developer handbook assembled on 2026-11-29. It was copied from the Nexsys vault at `references/documentation/rivet/`. The vault copy remains the byte-preserved snapshot of rivet.dev (`site/`, `site-html/`, `manifest.json`). Those crawl files were not duplicated into this monorepo.

Source trees that the handbook calls `repos/<name>/` now live in this monorepo as `components/<name>/`. When a handbook page links to `../repos/rivet/...`, open `components/rivet/...` instead. When it links to `../site/...`, open the vault snapshot or the upstream page on https://rivet.dev.

The monorepo root `README.md` and `AGENTS.md` are the operating instructions for building a system out of these components. This handbook is the reference behind those instructions.

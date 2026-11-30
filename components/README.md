# Components

Each directory is one former `lifsys` repository, imported without its `.git` directory. The commit that was copied is in `UPSTREAM.md` inside that directory.

Build and test inside the directory. The root `justfile` only forwards a few of those commands. Read the component `AGENTS.md` or `README.md` before changing it.

Application code for a new system does not belong in these directories. Put it in `apps/` or `examples/` at the monorepo root, and depend on the packages these trees publish.

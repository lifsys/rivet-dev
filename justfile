# Entry points for this monorepo. Each recipe runs inside one component.
# There is no recipe that builds Rivet, agentOS, and FoundationDB together.

default:
	@just --list

# Show the map.
map:
	@echo "Read README.md, then AGENTS.md."
	@echo "Architecture: docs/architecture/system.md"
	@echo "Drawings:     docs/architecture/drawings.md"
	@echo "Integrate:    docs/integration/interoperability.md"
	@echo "Buckets:      docs/integration/object-storage.md"
	@echo "Collector:    examples/otel-collector"
	@echo "OpenOrange:   components/open-orange"
	@echo "Swift:        components/rivetkit-swift"

# Actor platform. Requires Node 20+ and pnpm 10.13.1.
rivet-test:
	pnpm --dir components/rivet test

rivet-docs-check:
	pnpm --dir components/rivet docs:check-api

# Workflow package.
workflows-test:
	pnpm --dir components/workflows test

# Durable streams tests need the Rust toolchain. See that directory's CONTRIBUTING.md.
streams-test:
	cd components/rivet-durable-streams && just test

# FoundationDB is a separate C++ build. This recipe only prints the next step.
foundationdb-info:
	@echo "Build FoundationDB from components/foundationdb using its own README."
	@echo "Point a host process at it with FDB_CLUSTER_FILE. Do not import the client into a guest VM."

# Observability

Actor and workflow traces leave the worker over OTLP. The published contract is `components/rivet/docs/general/content/tracing.mdx`. Setting `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` turns that export on. Actor requests continue if the collector is slow or down. Spans can be dropped.

Run the collector in [examples/otel-collector](../../examples/otel-collector) beside the worker pool, on a network the workers can reach. Workers post HTTP protobuf to port 4318. The path in the endpoint is `/v1/traces`.

The control plane exporter is a different switch. Set `RIVET_OTEL_ENABLED=1`. It sends gRPC to `RIVET_OTEL_GRPC_ENDPOINT`, which defaults to `http://localhost:4317`. `RIVET_OTEL_SAMPLER_RATIO` defaults to `0.001`. The source is `components/rivet/engine/packages/metrics-server/src/providers.rs`.

The example collector prints spans with the debug exporter. It does not choose a dashboard. Point its exporters at the backend you run when you have one.

SQLite spans do not record SQL text, bindings, or results. Do not put the Rivet admin token, actor rows, or a FoundationDB cluster file into span attributes. `OTEL_EXPORTER_OTLP_HEADERS` is for the collector's own credential. Do not commit that header.

BYOC metric shipping is `https://rivet.dev/docs/deploy/byoc/shipping-metrics`. It is not this collector. `clickhouse-promql-otel-adapter` is a separate repository and is not required.

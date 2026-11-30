# Collector beside the workers

This is the OpenTelemetry Collector config for the worker pool and the control plane. The specification is [docs/integration/observability.md](../../docs/integration/observability.md).

On each worker process, next to `RIVET_ENDPOINT`:

```bash
OTEL_SERVICE_NAME=rivet-workers
OTEL_EXPORTER_OTLP_TRACES_ENDPOINT=http://127.0.0.1:4318/v1/traces
OTEL_EXPORTER_OTLP_TRACES_PROTOCOL=http/protobuf
```

On the control plane process:

```bash
RIVET_OTEL_ENABLED=1
RIVET_OTEL_GRPC_ENDPOINT=http://127.0.0.1:4317
```

`config.yaml` listens on 4317 (gRPC) and 4318 (HTTP) and prints spans. It does not forward them.

The Collector release checked on 2026-11-30 is `0.166.0`. Pin the image you run.

```bash
docker run --rm -p 4317:4317 -p 4318:4318 \
  -v "$PWD/config.yaml:/etc/otelcol/config.yaml:ro" \
  otel/opentelemetry-collector:0.166.0 \
  --config /etc/otelcol/config.yaml
```

Run that command from this directory. Replace the debug exporter in `config.yaml` when you want a backend. Do not put a token in the file.

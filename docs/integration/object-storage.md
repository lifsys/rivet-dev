# Object storage buckets

The control plane offloads actor data to one primary object store. Recent actor data stays on control plane disks. Object storage is off the acknowledgement path of a write. Application code does not open this bucket to read or write `c.db`.

The config key is `object_storage.primary` in the engine configuration. The schema is `components/rivet/engine/packages/config/src/config/object_storage.rs`. Backends are `in_memory`, `file_system`, `s3`, `gcs`, and `azure`. The default is `in_memory`. That backend drops cluster metadata and cold data when the process exits. `file_system` is one directory for one process. Its field is `path`. Shared storage uses `s3`, `gcs`, or `azure`.

## One bucket per environment

Dev, preview, and prod each get their own bucket. A `prefix` is a path inside one bucket. It is not an environment boundary. Do not point two environments at the same bucket.

Preview namespaces from `components/preview-namespace-action` are Rivet namespaces. They use the preview environment's bucket. The action does not create a bucket.

Static sites from `components/deploy-to-bucket` use another bucket. That bucket holds website files on Cloudflare R2. It is not `object_storage.primary`.

Do not commit access keys. On S3 the secret field is `secret_access_key`. On Azure it is `access_key`. On GCS it is `service_account_key`.

One environment, with the secret left out:

```yaml
object_storage:
  primary:
    s3:
      bucket: rivet-prod
      region: us-east-1
```

Use `rivet-dev` and `rivet-preview` the same way, each in the config file of that environment. GCS names `bucket` and an optional `prefix`. Azure names `account` and `container`, plus an optional `prefix`.

An S3-compatible `endpoint` must be HTTPS. The check is in `components/rivet/engine/packages/engine-context/src/production/object_storage.rs`.

## What stays separate

| Store | Owner | Bucket |
| --- | --- | --- |
| Actor cold data | Control plane `object_storage.primary` | One bucket for that environment |
| Website files | `components/deploy-to-bucket` | A bucket dedicated to that site |
| Guest files | agentOS S3 filesystem mount | A bucket the host mounts. Credentials stay on the host |
| Migration backup | `migrate_from_v2.backup` | Optional, same backend shape, not the live bucket |

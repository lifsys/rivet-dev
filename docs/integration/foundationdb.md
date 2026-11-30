# FoundationDB next to Rivet actors

FoundationDB sits beside Rivet in this monorepo. It is not a store inside the control plane, and RivetKit does not expose a FoundationDB binding. Use this page when a fact does not fit in one actor. Do not use it to copy the actor database into a second system.

## What already owns actor data

Actor SQLite is the system of record for one actor key. The actor is one instance of your module, addressed by that key, and its private rows live in its own SQLite database. `rivetkit/db` and Drizzle are the interfaces the actor manual documents. Another database does not replace that SQLite database.

Epoxy reserves keys. It is the geo-distributed key-value store the engine uses so two creates of the same actor key cannot both win. A reservation is a set-if-absent write on one key. Epoxy does not order unrelated keys, and it is not a general database.

Depot replicates volume writes. The volume layer records write order, quorum evidence, and admission bounds. A peer answers only after its shard has written the request to disk.

Object storage holds the offloaded copy. The published architecture keeps recent actor data on SSDs in the control plane and later offloads batches to S3, GCS, or Azure. Object storage is off the acknowledgement path of a write.

Those four roles stay where they are. FoundationDB is an additional database for facts that one actor key cannot own alone.

## When to use it

Use FoundationDB when the workload needs a multi-key transaction across tenants, a global index, or a counter that many actors must update atomically.

Do not mirror every actor row into FoundationDB. A row that belongs to one actor key stays in that actor's SQLite. Copying it into FoundationDB would create a second system of record. Rivet does not reconcile two copies of the same fact.

Epoxy remains the reservation for the actor key itself. Do not reimplement actor key reservation in FoundationDB.

## How the process connects

The actor process is a FoundationDB client. You link that client in the same process that calls `registry.start()`. The control plane does not open the cluster for you. This page does not name a Rivet API for the database, because there is not one in the actor runtime.

The actor key is a prefix. Keys for that actor live under a prefix taken from the actor key. This page does not define the byte layout. Choose the layout in the client you link, and keep it stable for the life of the data.

Writes that must be atomic across actors go to FoundationDB from the host, not from an agentOS guest. Host code may run the transaction directly. Guest code calls a host function. The host function runs in the actor process and performs the transaction there. That is the same boundary agentOS already documents for host functions. The guest receives the result of the call, not a database handle.

Credentials and the cluster file stay on the host. Do not mount them into the guest, and do not pass them through the arguments of the host function.

## Failure and a single owner

If FoundationDB is unavailable, the actor action fails with a typed error. Do not catch that failure and write the same fact into actor SQLite. Rivet will not reconcile the two stores for you.

Do not write the same fact to SQLite and FoundationDB without a single owner. Pick one owner per fact.

If the fact is private to one actor key, SQLite owns it. If the fact must be atomic across actors, FoundationDB owns it. The other store does not keep a copy.

Do not put the cluster file path or database credentials in an error a client can read.

## Local development

FoundationDB has its own build. It is a large C++ system. Build and start that database on its own, outside Rivet.

Do not require FoundationDB for `registry.start()`. Actors that never touch the database still start with the embedded control plane and no endpoint.

A developer who needs the database starts FoundationDB separately and passes a cluster file path via the environment variable `FDB_CLUSTER_FILE`. Rivet does not read that variable. Your host code does. There is no Rivet configuration key for the cluster file. Do not add one.

If the variable is unset, or the cluster cannot be reached, the actions that need FoundationDB fail with a typed error. The actor process still starts.

## Operations

Backup of the FoundationDB cluster is independent of `RIVET_NODE_VERSION`. Version upgrades of the FoundationDB cluster are independent of `RIVET_NODE_VERSION`. Plan those two schedules separately and run them separately.

`RIVET_NODE_VERSION` tells the control plane which worker processes are the newest place for new and waking actors. Raising it rolls actor code. It does not upgrade FoundationDB. Upgrading FoundationDB does not roll actors and does not require a new node version.

Back up the running cluster with FoundationDB's own procedures. Those backups are not Rivet snapshots. Do not record a database backup or a database upgrade by raising `RIVET_NODE_VERSION`.

## Where the trees are

The database source is [components/foundationdb](../../components/foundationdb). It is the lifsys fork of FoundationDB under the Apache-2.0 license. The tree is in this monorepo so the database can be developed beside Rivet. It is not wired into the Rivet control plane.

Actors live in [components/rivet](../../components/rivet). That is the tree for `registry.start()`, actor SQLite, and the control plane.

The foundationdb fork in the rivet-dev organization is not this component. The handbook treats that fork as unrelated and does not vendor it. Build and link against `components/foundationdb`.

The storage model above is the one in the handbook chapter [Architecture](../knowledge/library/architecture.md). The Rivet tree that chapter studied is commit `a9bcdb1`.

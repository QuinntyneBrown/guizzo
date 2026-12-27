# Connect Tutti

## Overview

Tutti is the local service that runs approved jobs. A client identity limits which jobs Guizzo can inspect.

## Description

Angular `ConnectionPage` follows the [settings mock](../../../mocks/pages/settings/default.html). `ConnectionClient` maps API replies to view state. ASP.NET Core `ConnectionEndpoints` delegates to `ConnectionHandler`. EF Core maps `ClientSettings` in the local store.

Settings requests server-local replacement or removal by secret reference. The server reads the secret store or `TUTTI_TOKEN`. The browser never receives or submits token bytes. The response includes a presence flag only.

A typed HTTP client restricts routes to the integration contract and disables redirects. TLS checks the host, chain and expiry before sending credentials. Only the configured Tutti authority without a revocation list skips revocation checking. A destination change invalidates pending previews. Recovery stays bound to the original client and destination.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Probe` | `POST /api/connection/test` | Record client name and contact time | Missing configuration or failed TLS — keep planning available and show remedy |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-036` | `L1-008` | The server holds a Tutti client that calls only the routes in the integration contracts, with a configurable address, a per-client bearer token and TLS validation against Tutti's certificate authority. |
| `L2-052` | `L1-011` | The Tutti token stays on the server in a secret store or `TUTTI_TOKEN`. The passphrase is stored only as a salted hash. |

## Diagrams

Tutti is the local service that runs approved jobs.

![Connect Tutti — c4 context](diagrams/c4-context.png)

Angular presents the settings surface. The .NET host accesses `ClientSettings` through SQLite.

![Connect Tutti — c4 container](diagrams/c4-container.png)

`ConnectionHandler` coordinates the operations below.

![Connect Tutti — c4 component](diagrams/c4-component.png)

The handler uses `ClientSettings` facts to construct a typed page result.

![Connect Tutti — class](diagrams/class.png)

`Probe` — check configured endpoint and token presence.

![Connect Tutti — sequence probe](diagrams/sequence-probe.png)

# Sign in

## Overview

Guizzo serves one owner. Loopback access stays on the host computer. Enabling network access lets the owner connect from another device.

## Description

Angular `SessionPage` follows the [sign in mock](../../../mocks/pages/sign-in/default.html). `SessionClient` maps API replies to view state. ASP.NET Core `SessionEndpoints` delegates to `SessionHandler`. EF Core maps `AccessPolicy` in the local store.

Kestrel binds loopback by default. A local settings action checks the HTTPS certificate and a salted passphrase hash before switching listeners. Network mode requires an authenticated session on every API route except sign-in.

The server issues a secure HTTP-only same-site cookie and invalidates sessions on credential change. State changes check Host, Origin and antiforgery proof. After ten failures in a rolling 60 s interval the handler delays and records further attempts without logging secrets.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Enable` | `PUT /api/access` | Persist access policy and restart listener | Missing prerequisite — keep loopback binding |
| `Authenticate` | `POST /api/sign-in` | Issue owner session | Invalid credentials or throttled — delay repeated attempts and record failure |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-051` | `L1-011` | Guizzo has one owner. It listens on loopback unless network access is turned on, which requires a passphrase and HTTPS (A-06). |
| `L2-052` | `L1-011` | The Tutti token stays on the server in a secret store or `TUTTI_TOKEN`. The passphrase is stored only as a salted hash. |

## Diagrams

Guizzo serves one owner.

![Sign in — c4 context](diagrams/c4-context.png)

Angular presents the sign in surface. The .NET host accesses `AccessPolicy` through SQLite.

![Sign in — c4 container](diagrams/c4-container.png)

`SessionHandler` coordinates the operations below.

![Sign in — c4 component](diagrams/c4-component.png)

The handler uses `AccessPolicy` facts to construct a typed page result.

![Sign in — class](diagrams/class.png)

`Enable` — validate local owner, certificate and passphrase.

![Sign in — sequence enable](diagrams/sequence-enable.png)

`Authenticate` — check failure window and salted hash.

![Sign in — sequence authenticate](diagrams/sequence-authenticate.png)

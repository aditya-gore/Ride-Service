# Ride Service – Architecture

## Overview

Backend-only, ride service built with **Node.js**, **Express**, **JavaScript**, and **MongoDB**. It uses a **microservices** layout, **AWS SQS** for notifications, **OSRM** (public) for distance/duration, and **Strategy** pattern for driver matching and fare calculation.

## High-Level Architecture

```
                    ┌─────────────────┐
                    │   API Gateway   │  (port 3000, aggregated Swagger)
                    └────────┬────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
         ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ Auth (3001) │     │ Users(3002) │     │ Drivers(3003)│
└─────────────┘     └─────────────┘     └──────┬──────┘
         │                   │                   │
         │                   │                   │
         ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ Rides(3004) │◄────│  MongoDB    │────►│Notifications│
└──────┬──────┘     │ (one server,│     │  (3005)     │
       │            │  DB per svc)│     └──────┬──────┘
       │            └─────────────┘            │
       │                                       │
       │            ┌─────────────┐            ▼
       └───────────►│ OSRM (public)│     AWS SQS
                    └─────────────┘
```

- **Single MongoDB** instance; each service uses a **separate database** (e.g. `auth_db`, `users_db`, `drivers_db`, `rides_db`, `notifications_db`).
- **Transactions** are used only where needed: fare calculation + payment recording inside the Rides service. Everything else is **eventual consistency** (e.g. ride status updates, notifications via SQS).
- **API Gateway** exposes one aggregated **Swagger** doc and forwards requests to the right service.

## Services

| Service       | Port | Responsibility                                                                           |
| ------------- | ---- | ---------------------------------------------------------------------------------------- |
| API Gateway   | 3000 | Routing, aggregated OpenAPI doc                                                          |
| Auth          | 3001 | Register, login, refresh token, JWT issuance                                             |
| Users         | 3002 | User profile, role (rider / driver / admin)                                              |
| Drivers       | 3003 | Driver profile, vehicle, availability, location                                          |
| Rides         | 3004 | Ride lifecycle, matching, fare, OSRM, payment record                                     |
| Notifications | 3005 | Consume SQS; send email (Strategy: SMTP/SES); internal call to Users for recipient email |

## Data Model (per-service DBs)

- **Auth DB:** credentials (e.g. `userId`, `email`, `passwordHash`), refresh tokens.
- **Users DB:** users (e.g. `userId`, `name`, `email`, `role`: rider | driver | admin).
- **Drivers DB:** drivers (e.g. `driverId`, `userId`, `vehicleTypeId`, `location`, `isAvailable`).
- **Rides DB:** rides, vehicle types, fare config, payment records (transactions for fare + payment).
- **Notifications DB:** optional audit log of sent notifications.

## Authentication & Authorization

- **One user type**, with **role**: `rider`, `driver`, or `admin`.
- **JWT** for access; **refresh token** (stored in Auth DB) for renewal.
- JWT payload includes `userId` and `role`; services authorize by role where needed (e.g. only driver can accept ride, only admin can list all users).

## Cross-Cutting

- **Shared library** (`shared/`): HTTP errors, logger, JWT validation middleware, OSRM client, env config. Used by all services.
- **Design patterns:** Strategy for **driver matching** and **fare calculation** (Rides); **EmailProvider** Strategy for email (Notifications: SMTP vs SES). Same pattern keeps the codebase consistent and easy to extend.
- **Service-to-service auth:** Internal APIs (e.g. Notifications → Users to resolve email) use a shared secret (`INTERNAL_API_SECRET`). For production at scale, OAuth2 client credentials or mTLS are preferred; see `docs/DESIGN_DECISIONS.md`.
- **OSRM:** Public OSRM used for route distance/duration (fare and ETA). Failures/rate limits handled with fallbacks or clear errors.

## Notifications service structure

- **Handler** (thin): SQS message → delegate to `notificationService.handle(payload)`.
- **notificationService:** Orchestrates: resolve rider/driver email via **userClient** (Users internal API), build content via **templates**, send via **emailSender**.
- **emailSender:** Delegates to the configured **EmailProvider** (Strategy): `SmtpEmailProvider` (Mailpit/local) or `SesEmailProvider` (AWS SES). Same Strategy pattern as Rides (matching, fare).

## Monitoring (local, optional)

When running with Docker profile `monitoring` (`docker compose --profile monitoring up -d`):

- **Prometheus** scrapes `/metrics` from each service (gateway and all five backends) via `host.docker.internal`. Metrics include HTTP request count and duration (and default Node.js metrics).
- **Jaeger** receives distributed traces from all services via OTLP (HTTP on port 4318). Each service is instrumented with OpenTelemetry and sends spans so you can see request flow across gateway and backends.
- **Grafana** uses Prometheus (and optionally Jaeger) as data sources. A pre-provisioned "Services overview" dashboard shows request rate and p95 latency by service. Prometheus and Jaeger are configured automatically on first load.

All three run only when the `monitoring` profile is used; the app works without them.

## Testing

- **Jest** (unit) and **Supertest** (API) from repo root; **mongodb-memory-server** for in-memory MongoDB in API tests.
- **Unit tests:** Shared (errors, JWT, OSRM, metrics, auth middleware), Rides strategies (fare, matching), and service-layer (auth, users, drivers, rides, notifications) with mocked Mongoose/HTTP.
- **API tests:** Per-service `*.api.test.js` under `services/*/src/__tests__/`; each uses the exportable **app** from `src/app.js` and in-memory MongoDB where the app uses Mongoose. Auth, Users, Drivers, Rides, Notifications (health), and Gateway (health, api-docs, openapi.json) are covered.
- **Coverage:** Global thresholds (e.g. 70% statements/lines, 60% branches, 65% functions). **`npm run test:coverage`** produces a console summary plus an **HTML report** at **`coverage/index.html`** (open in a browser for line-by-line coverage). The `coverage/` directory is gitignored. See README “Testing” for full commands and layout.

## Documentation

- **API:** Single **aggregated Swagger** at the API Gateway (e.g. `/api-docs`).
- **Design:** `docs/DESIGN_DECISIONS.md` explains patterns, trade-offs, service-to-service auth (and alternatives), and interview-ready talking points.

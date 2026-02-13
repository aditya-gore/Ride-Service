# Design Decisions & Trade-offs

This document explains the main design choices so you can discuss them clearly in interviews.

---

## 1. Microservices with separate databases (single MongoDB server)

**Decision:** One MongoDB server; each service has its own database (e.g. `auth_db`, `users_db`, `drivers_db`, `rides_db`, `notifications_db`).

**Why:**  
- Clear ownership: each service only touches its DB.  
- You can later move a DB to its own cluster if a service scales.  
- Avoids one giant monolith DB and shared tables.

**Trade-offs:**  
- **Pro:** Boundaries are clear; no accidental cross-service queries.  
- **Con:** No cross-DB transactions; cross-service consistency is eventual (which we accepted).

---

## 2. Why NoSQL (MongoDB) instead of SQL (PostgreSQL/MySQL)

**Decision:** Use MongoDB (document store) rather than a relational database such as PostgreSQL or MySQL.

**Why:**  
- **Document shape matches our domain:** Auth (credentials, refresh tokens), users, drivers, rides, and notifications are naturally expressed as documents (JSON-like). We rarely need joins across services—each service owns its data and talks to others via APIs, so relational integrity across services is not the main concern.  
- **Flexibility for v1:** Schemas can evolve (e.g. adding fields to a ride or driver) without migrations in the early stages. We still use Mongoose schemas for validation and consistency, but the storage model is flexible.  
- **Strong Node.js ecosystem:** MongoDB and Mongoose are widely used with Express; driver support, connection pooling, and transaction support (used for fare + payment) are mature.  
- **Operational simplicity for this scope:** A single MongoDB server with one database per service is easy to run locally and in a small deployment. Horizontal scaling (sharding, replica sets) is available when needed.  
- **Transactions where we need them:** We use MongoDB multi-document transactions only for ride completion (fare + payment). That’s one place; the rest of the flow is eventually consistent, which fits a document model.

**Trade-offs:**  
- **Pro:** Good fit for document-oriented, service-owned data; fast iteration; same DB can serve all services with separate DBs.  
- **Con:** No native joins across collections; no declarative referential integrity. We accept that—cross-service consistency is handled at the API/orchestration layer, not by the DB.  
- **When SQL might be better:** If the system were a single monolith with heavy reporting, complex multi-table transactions, or strict relational constraints across many entities, PostgreSQL or MySQL would be a strong choice. For a microservices-style backend with clear service boundaries and mostly document-shaped aggregates, MongoDB is a good fit.

---

## 3. Transactions only for payments and fare calculation

**Decision:** MongoDB transactions are used only when recording fare and payment in the Rides service. Rest of the system is eventual consistency.

**Why:**  
- Fare + payment must be atomic (either both stored or neither).  
- Ride lifecycle (requested → matched → accepted → started → completed) can tolerate eventual consistency; notifications and status updates are async.

**Trade-offs:**  
- **Pro:** Fewer transactions → simpler and better performance; transactions are only where correctness is critical.  
- **Con:** If we add a separate Payment service later, we’d need sagas or two-phase commit; for v1 we keep payment inside Rides.

---

## 4. Strategy pattern for driver matching and fare calculation

**Decision:** Driver matching and fare calculation are implemented with the Strategy pattern (interchangeable algorithms).

**Why:**  
- **Matching:** Different strategies (e.g. nearest-by-distance, nearest-by-ETA, first-available) can be swapped or chosen by config without changing the ride flow.  
- **Fare:** Different formulas (e.g. per vehicle type: base + per-km + per-minute) live behind one interface; adding a new vehicle type or formula is a new strategy.

**Trade-offs:**  
- **Pro:** Open/closed principle—easy to add strategies; testable in isolation.  
- **Con:** Slightly more code (interfaces + concrete strategies).

---

## 5. OSRM (public) for distance and duration

**Decision:** Use the public OSRM API (e.g. `router.project-osrm.org`) for route distance and duration (fare and ETA).

**Why:**  
- No self-hosted routing stack; quick to integrate.  
- Same data (distance/duration) used for both fare and driver ETA.

**Trade-offs:**  
- **Pro:** Fast to build; no OSRM ops.  
- **Con:** Rate limits and availability; not for production at scale. Fallback: fail clearly or cache; for resume we document this and suggest self-hosted OSRM or another provider for production.

---

## 6. JWT with refresh tokens; single user type with roles

**Decision:** One user entity with role (`rider` | `driver` | `admin`). Access via JWT; refresh via refresh tokens stored in Auth service.

**Why:**  
- Single user type simplifies “same person can be rider and driver” and admin is just another role.  
- Short-lived JWT reduces exposure; refresh tokens allow renewal without re-login.

**Trade-offs:**  
- **Pro:** Simple model; role in JWT so services don’t need to look up user on every request.  
- **Con:** Role change requires new JWT (e.g. after refresh or re-login).

---

## 7. Layered notification service (SQS + email Strategy)

**Decision:** A single **layered notification service** handles all notifications: it consumes events from **AWS SQS**, orchestrates in a **service layer** (resolve recipients via internal API, pick templates), and **delivers** via pluggable channels—today **email** via an **EmailProvider** Strategy (SMTP/SES), with rider/driver–specific content. Flow: **handler** (thin, SQS → delegate) → **notificationService** (orchestrate) → **userClient**, **templates**, **emailSender** (delegates to configured provider). Same Strategy pattern as driver matching and fare in Rides.

**Why:**  
- **Event flow (SQS):** Decouples “something happened” from “user was notified”; ride flow doesn’t wait on delivery; can retry and scale consumers independently.  
- **Delivery (Strategy):** Swapping SMTP vs SES is config-only; new channels (e.g. SendGrid, SMS) = new provider without changing orchestration.  
- **Layering:** Handlers stay thin, business logic in services, transport behind a strategy—aligns with the rest of the codebase.

**Trade-offs:**  
- **Pro:** One pipeline for events and delivery; resilient and scalable; open/closed for new channels.  
- **Con:** At-least-once delivery (SQS)—consumer must be idempotent; a few extra files for providers.

---

## 8. Service-to-service authentication (internal APIs)

**Decision:** Internal endpoints (e.g. Notifications calling Users to resolve rider/driver email) are protected by a **shared secret** (`INTERNAL_API_SECRET`) sent in a header (`X-Internal-Secret`). No JWT or user context—only service-to-service.

**Why:**  
- Simple to implement and reason about; no extra auth service or token issuance for internal calls.  
- Good enough for v1 and small teams where the same secret is set in each service’s env.

**Trade-offs and real-world alternatives:**  
- **Pro (shared secret):** No extra infra; easy to add to any internal route.  
- **Con (shared secret):** One secret shared by all services—rotation touches every service; no per-caller identity or audit of “which service called.”  
- **Better alternatives in production:**  
  - **OAuth2 client credentials:** Each service has its own client id/secret; tokens from a central auth server. Enables per-service identity, revocation, and audit.  
  - **mTLS (mutual TLS):** Services present client certificates; server verifies caller. Strong, but more operational overhead (cert issuance, rotation).  
  - **Service mesh (e.g. Istio):** Identity via workload certificates; no shared secret in app code. Fits Kubernetes well.  
  - **Signed requests / JWT with service identity:** Caller signs a JWT with its service identity; callee verifies. No shared secret if using asymmetric keys.

---

## 9. API Gateway with aggregated Swagger

**Decision:** One API Gateway that reverse-proxies to services and serves a single aggregated OpenAPI (Swagger) document.

**Why:**  
- One place for clients to discover and call all APIs.  
- Each service can still own its OpenAPI fragment; gateway (or build step) merges them.

**Trade-offs:**  
- **Pro:** Single base URL and one doc for the whole system.  
- **Con:** Gateway is a single point of entry; for local dev we accept that.

---

## 10. Vehicle types influencing fare (no surge)

**Decision:** Fare = f(vehicle type): base fare + per-km + per-minute; no surge multiplier in v1.

**Why:**  
- Vehicle type (e.g. economy, premium, xl) is the main differentiator for price.  
- Surge can be added later as another strategy or multiplier.

**Trade-offs:**  
- **Pro:** Clear, predictable pricing; easy to explain and test.  
- **Con:** No demand-based pricing in v1.

---

## Summary table (for quick interview prep)

| Topic              | Decision                          | Trade-off in one line                    |
|--------------------|-----------------------------------|------------------------------------------|
| DB layout          | One MongoDB, DB per service      | Clear boundaries; no cross-DB transactions |
| DB type            | NoSQL (MongoDB) vs SQL           | Document model fits service-owned data; SQL better for heavy joins/reporting |
| Transactions       | Only fare + payment in Rides     | Correctness where it matters; rest eventual |
| Matching / Fare    | Strategy pattern                 | Easy to extend; small extra abstraction  |
| OSRM               | Public API                       | Fast to build; production would use own  |
| Auth               | JWT + refresh; one user, roles   | Simple; role change needs new token     |
| Notifications      | Layered service: SQS + Strategy (email SMTP/SES) | One pipeline; scalable; pluggable channels |
| Service-to-service auth | Shared secret (v1)           | Simple; production: OAuth2 client creds or mTLS |
| API doc            | Aggregated Swagger at gateway    | One doc; gateway is single entry        |
| Fare model         | Vehicle type, no surge           | Simple v1; surge can be added later     |

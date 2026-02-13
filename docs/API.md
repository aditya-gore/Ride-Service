# API Reference (Summary)

Full interactive docs: **http://localhost:3000/api-docs** (Swagger UI).

Base URL when using the gateway: `http://localhost:3000`.

## Authentication

- **Register:** `POST /auth/register` — body: `{ "email", "password", "name", "role" }` (`role`: `rider` | `driver`).
- **Login:** `POST /auth/login` — body: `{ "email", "password" }`. Returns `accessToken`, `refreshToken`, `expiresIn`.
- **Refresh:** `POST /auth/refresh` — body: `{ "refreshToken" }` or `{ "refresh_token" }`.

Use the access token in requests: `Authorization: Bearer <accessToken>`.

## Users

- **List users (admin):** `GET /users/admin?role=&page=&limit=`
- **Get user:** `GET /users/:id`
- **Update user:** `PATCH /users/:id` — body: `{ "name" }` (admin can also send `role`, `email`).

## Drivers

- **Create driver profile (driver role):** `POST /drivers` — body: `{ "vehicleTypeId", "vehicleName?", "licensePlate?", "lat?", "lng?" }`.
- **Get my profile:** `GET /drivers/me`
- **Update my profile:** `PATCH /drivers/me`
- **List available:** `GET /drivers/available?vehicleTypeId=&limit=`
- **Get by ID:** `GET /drivers/:id`
- **Update location:** `PATCH /drivers/:id/location` — body: `{ "lat", "lng" }`.

## Rides

- **Request ride (rider):** `POST /rides` — body: `{ "pickupLat", "pickupLng", "dropoffLat", "dropoffLng", "vehicleTypeId" }`. Returns ride with matched driver and fare.
- **List my rides:** `GET /rides?status=`
- **Get ride:** `GET /rides/:id`
- **Accept (driver):** `PATCH /rides/:id/accept`
- **Start (driver):** `PATCH /rides/:id/start`
- **Complete (driver):** `PATCH /rides/:id/complete` — records payment in a transaction.

## Vehicle types

- **List:** `GET /vehicle-types` (no auth).
- **Get by ID:** `GET /vehicle-types/:id`
- **Create (admin):** `POST /vehicle-types` — body: `{ "name", "baseFare", "perKm", "perMinute" }`.
- **Update (admin):** `PATCH /vehicle-types/:id`.

## Error response shape

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

Common codes: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.

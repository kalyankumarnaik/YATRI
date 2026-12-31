# YATRI Versioned REST & Realtime API Reference

- **Base URL:** `http://localhost:4000/api/v1` (Swagger / OpenAPI interactive UI at `/api/docs`)
- **Authentication:** `Authorization: Bearer <accessToken>` (JWT access tokens + rotating refresh tokens)
- **Rate Limiting:** Configured globally via `@nestjs/throttler` (`RedactedLoggingInterceptor` strips sensitive tokens/passwords/OTPs from logs)
- **Monetary Precision:** All currency fields (`*Paise`, `*Bps`) are strictly integers (`1 INR = 100 paise`, `10000 bps = 1.00x`)
- **Error Envelope:** `{ statusCode, code, message, details?, path, timestamp }`

---

## 1. Core Endpoints by Route Prefix

### Auth & Users

| Prefix               | Endpoints                                                                                                                                                                                                                     | Access                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `/api/v1/health`     | `GET /`, `GET /ready`                                                                                                                                                                                                         | Public                                |
| `/api/v1/auth`       | `POST /register`, `POST /login`, `POST /refresh`, `POST /otp/request`, `POST /otp/verify`, `POST /forgot-password`, `POST /reset-password`, `POST /google`, `POST /logout`, `POST /logout-all`, `GET /me`, `GET /admin-probe` | Public / JWT (`admin-probe`: `ADMIN`) |
| `/api/v1/users`      | `GET /me`, `PATCH /me`, `GET /me/export`, `DELETE /me`                                                                                                                                                                        | Authenticated User                    |
| `/api/v1/passengers` | `GET\|PATCH /preferences`, `GET\|POST /emergency-contacts`, `DELETE /emergency-contacts/:id`, `GET\|POST /addresses`, `DELETE /addresses/:id`                                                                                 | Authenticated Passenger               |

### Locations, Pricing & FareLock

| Prefix              | Endpoints                                                                                                                             | Notes                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `/api/v1/locations` | `GET /autocomplete`, `GET /reverse`, `POST /route-estimate`, `GET /nearby-drivers`, `GET /zones` _(TTL cached 60s)_, `GET /safe-hubs` | Dev nearby drivers explicitly set `isSimulated: true`   |
| `/api/v1/pricing`   | `GET /categories` _(TTL cached 60s)_, `POST /estimate`, `POST /farelock`, `POST /farelock/verify`                                     | HMAC-SHA256 signed quotes with bounded TTL (`60s–600s`) |

### Rides & SmartMatch Dispatch

| Prefix             | Endpoints                                                                                                                                                                          | Access / Behavior                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `/api/v1/rides`    | `POST /`, `GET /`, `GET /:id`, `POST /:id/cancel`, `POST /:id/arriving`, `POST /:id/arrived`, `POST /:id/verify-otp`, `POST /:id/complete`, `POST /:id/repeat`, `GET /:id/invoice` | Idempotent `idempotencyKey`, strict 10-state transition machine, 4-digit ride OTP |
| `/api/v1/matching` | `POST /dispatch`, `POST /accept` (`DRIVER`/`ADMIN`), `POST /reject` (`DRIVER`/`ADMIN`), `POST /reassign`, `GET /rides/:rideId`                                                     | Concurrent booking lock prevents assigning active Captain twice                   |

### Realtime, Messaging & Notifications

| Prefix                  | Endpoints / Events                                                                                                                         | Behavior                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `/api/v1/realtime`      | `POST /telemetry` (`DRIVER`/`ADMIN`), `POST /rides/:rideId/simulate-step`, `GET /rides/:rideId/sync`                                       | 1000 ms ingestion throttling, stale GPS detection, reconnection snapshot |
| Socket.IO Gateway       | Rooms per `rideId`; events `ride.join`, `ride.location`, `ride.status`, `driver.offer`                                                     | Tagged `isSimulated` when telemetry originates from simulator            |
| `/api/v1/messages`      | `GET\|POST /rides/:rideId`                                                                                                                 | Strict participant access check + 16-digit card number redaction         |
| `/api/v1/notifications` | `GET /`, `GET /unread-count`, `POST /:id/read`, `POST /read-all`, `POST /dispatch` (`ADMIN`/`SUPPORT_AGENT`), `GET /diagnostics` (`ADMIN`) | Deduplication keys + mock email/SMS adapters                             |

### Payments, Wallet, Refunds, Subscriptions & Rewards

| Prefix                  | Endpoints                                                                        | Behavior                                                                            |
| ----------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `/api/v1/wallet`        | `GET /`, `GET /transactions`, `POST /topup`                                      | Auditable integer-paise ledger; overdraft prevention                                |
| `/api/v1/payments`      | `POST /orders`, `POST /:id/capture`, `POST /webhooks/razorpay`, `GET /`          | Razorpay sandbox HMAC-SHA256 webhook verification & replay idempotency              |
| `/api/v1/refunds`       | `POST /`, `GET /`, `POST /:id/process` (`SUPPORT_AGENT`/`ADMIN`)                 | Validates `amountPaise <= paymentTotal` and credits wallet idempotently             |
| `/api/v1/subscriptions` | `GET /plans`, `GET /me`, `POST /purchase`, `POST /redeem-credit`, `POST /cancel` | 6 configurable YATRI Plus plans; `.edu`/`.ac.in` eligibility check for Student Pass |
| `/api/v1/rewards`       | `GET /me`, `POST /redeem`                                                        | Minimum 40 points (`₹10`); auditable ledger                                         |
| `/api/v1/referrals`     | `GET /me`, `POST /claim`                                                         | Self-referral & duplicate device fingerprint blocking                               |

### Mobility Verticals, Safety & Sustainability

| Prefix             | Endpoints                                                                                                                       | Notes                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `/api/v1/campus`   | `GET /list`, `POST /verify`, `GET /dashboard`, `POST /event-shuttles`                                                           | Multi-campus verified student commute & shuttles                                        |
| `/api/v1/pool`     | `POST /`, `GET /discover`, `POST /:id/join`, `POST /:id/leave`                                                                  | Corridor overlap & max-detour enforcement + proportional paise split                    |
| `/api/v1/parcels`  | `GET /policy`, `POST /`, `GET /`, `POST /:id/pickup`, `POST /:id/deliver`                                                       | Prohibited items acknowledgment, 15 kg max weight, pickup/delivery OTPs                 |
| `/api/v1/commutes` | `POST\|GET /`, `PATCH\|DELETE /:id`                                                                                             | Recurring Office/College rides with exception dates                                     |
| `/api/v1/safety`   | `POST\|GET /incidents`, `POST /share`, `GET /share/:token`, `POST /share/:token/revoke`, `POST /check-in`, `GET /well-lit-hubs` | Clearly flagged simulated YATRI Shield alerts; expired/revoked shares return `410 Gone` |
| `/api/v1/green`    | `GET /summary`                                                                                                                  | Includes baseline estimation notice (non-telematics software model)                     |

### Captains, Fleets, Support, AI/ML & Enterprise Admin

| Prefix              | Endpoints                                                                                                                                                                                                                                                                                                                                                                                                                                 | Access                                                             |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `/api/v1/drivers`   | `POST /onboard`, `GET /me`, `POST\|GET /documents`, `PATCH /availability`, `POST /:driverId/kyc-review` (`ADMIN`), `GET /earnings`, `POST /payouts`, `GET /ev-charging-hubs`, `GET /training`, `POST /training/:moduleId/complete`                                                                                                                                                                                                        | `DRIVER` / `ADMIN`                                                 |
| `/api/v1/vehicles`  | `POST\|GET /`, `PATCH /:id/active`                                                                                                                                                                                                                                                                                                                                                                                                        | `DRIVER` / `FLEET_MANAGER` / `ADMIN`                               |
| `/api/v1/fleets`    | `POST\|GET /`, `POST /:id/members`, `POST /:id/maintenance`, `POST /:id/expenses`, `GET /:id/analytics`, `GET /:id/export.csv`                                                                                                                                                                                                                                                                                                            | Org-isolated (`FLEET_MANAGER` / `ADMIN` / `DRIVER` expenses)       |
| `/api/v1/support`   | `POST\|GET /tickets`, `GET /tickets/:id`, `POST /tickets/:id/assign`, `POST /tickets/:id/messages`, `POST /tickets/:id/escalate`, `GET /analytics`                                                                                                                                                                                                                                                                                        | `SUPPORT_AGENT` / `ADMIN` (internal notes stripped from non-staff) |
| `/api/v1/ai`        | `POST /query`, `POST /confirm`, `POST /demand-predict`                                                                                                                                                                                                                                                                                                                                                                                    | Bridges FastAPI services with deterministic rule/baseline fallback |
| `/api/v1/analytics` | `GET /overview`, `GET /demand-heatmap`                                                                                                                                                                                                                                                                                                                                                                                                    | Staff analytics & synthetic corridor forecast                      |
| `/api/v1/admin`     | `GET /users`, `PATCH /users/:id/status`, `GET /drivers/pending`, `POST /drivers/:driverId/review`, `GET\|POST /fraud-cases`, `GET /feature-flags`, `PUT /feature-flags/:key`, `GET /config`, `PUT /config/:key`, `GET /audit-logs`, `GET /audit-logs/export.csv`, `GET\|PUT /categories`, `GET\|PUT /zones`, `GET\|POST /pricing-rules`, `GET\|POST /promos`, `POST /campaigns/notify`, `POST /refunds/:id/process`, `GET /system-health` | Strictly `ADMIN`                                                   |

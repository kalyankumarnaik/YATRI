# YATRI Security Model

## 1. Authentication & Session Integrity

- **Password Storage:** `crypto.scryptSync` with 16-byte random per-user salts and constant-time comparison (`crypto.timingSafeEqual`).
- **Access & Refresh Tokens:** Short-lived JWT access tokens (`15m`) paired with rotating `7d` refresh tokens carrying unique `jti` and `tokenFamily` claims.
- **Reuse Detection:** Replaying any previously rotated refresh token triggers immediate revocation of the entire `tokenFamily` in `Session`.
- **OTP Verification:** 4–6 digit cryptographically random OTPs hashed via SHA-256 at rest, with 10-minute expiry and a 5-attempt lockout threshold.

## 2. Authorization & Input Validation

- **RBAC:** Enforced backend-side via `JwtAuthGuard` + `RolesGuard` (`@Roles(...)`) across `PASSENGER`, `DRIVER`, `FLEET_MANAGER`, `SUPPORT_AGENT`, and `ADMIN`, and mirrored in frontend role routing.
- **Resource Ownership:** Rides, wallets, invoices, fleets, and support tickets verify caller ownership or organization scope.
- **Schema Validation:** Request bodies pass through `ZodValidationPipe` backed by `@yatri/validation`.

## 3. Transport, Headers, & Financial Safety

- `helmet()` security headers, strict `CORS_ORIGINS` allowlist, and `@nestjs/throttler` rate limiting.
- Raw payment card details are never collected or stored; payment webhooks require cryptographic HMAC signature validation and idempotency keys.
- All monetary values use integer `paise` to prevent rounding manipulation.

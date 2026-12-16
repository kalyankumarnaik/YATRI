# YATRI Threat Model (STRIDE Summary)

| Threat Category            | Attack Vector                                             | Mitigation in YATRI                                                                                                                     |
| -------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Spoofing**               | Stolen refresh token replay; forged FareLock quotes       | Refresh token rotation + family revocation on replay; HMAC-SHA256 signed `FareLockQuote` verified server-side                           |
| **Tampering**              | Client-modified fare totals or ride state skipping        | Server-side integer paise calculation; validated ride state machine rejecting illegal transitions; immutable `WalletTransaction` ledger |
| **Repudiation**            | Disputed ride status changes, refunds, or admin overrides | `RideStatusHistory` and `AuditLog` capturing actor ID, role, timestamp, and metadata                                                    |
| **Information Disclosure** | PII leaked in logs, stack traces, or support tickets      | `GlobalExceptionFilter` redaction; masked email/phone helpers; role-scoped support views                                                |
| **Denial of Service**      | Booking spam, OTP brute force, GPS websocket flooding     | `@nestjs/throttler` rate limits, 5-attempt OTP lock, location update throttling, idempotency keys                                       |
| **Elevation of Privilege** | Passenger calling admin/captain/fleet endpoints           | Global `JwtAuthGuard` + `RolesGuard`, fleet organization isolation, separate portal boundaries                                          |

# Indian Transportation, Payments & Data Privacy Compliance Considerations

> [!IMPORTANT]
> This engineering reference documents architectural design alignment with Indian regulatory frameworks. It does **not** represent legal advice, regulatory registration, or official third-party compliance certification. Prior to production launch with real passengers and funds, independent legal, RBI/NPCI, and security audits are required.

---

## 1. Motor Vehicle Aggregator Guidelines (MoRTH 2020 Alignment)

YATRI incorporates engineering controls reflecting common Indian aggregator licensing expectations:

| Requirement Area                   | Implemented Architectural Control                                                                                                                                                 | Reference                                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **Bounded Surge Ceiling**          | Configurable `clampSurgeBps()` bounds surge multipliers (`1.00x` floor, `2.00x–2.50x` policy cap) with admin audit logging                                                        | `packages/pricing/src/index.ts`, `apps/api/src/modules/admin` |
| **Cancellation Penalty Caps**      | Transparent integer-paise cancellation fee logic (`0` during matching, `50%` en route, `100%` after arrival; `0` when driver-cancelled)                                           | `apps/api/src/modules/rides/ride-state-machine.ts`            |
| **Captain KYC & Vehicle Fitness**  | Onboarding workflow captures driving licence expiry, RC, commercial insurance, police clearance, and Admin KYC approval (`VERIFIED` gate)                                         | `apps/api/src/modules/drivers`, `apps/admin/src/app/kyc`      |
| **In-App SOS & Live Tracking**     | Expiring/revocable `YATRI Shield` trip share links (`410 Gone` after expiry/revocation) and simulated safety incident workflows (clearly disclosed as software-simulated locally) | `apps/api/src/modules/safety`                                 |
| **Commission & Fare Transparency** | Itemized base, distance, duration, surge, platform fee, tax (`GST`), discount, and invoice breakdown in integer INR paise                                                         | `apps/api/src/modules/rides`                                  |

---

## 2. Payments, Wallet Ledger & RBI Sandbox Rules

- **Sandbox-Only Default:** `PAYMENT_MODE=sandbox` and `ENABLE_REAL_PAYMENTS=false` prevent accidental live settlement unless explicitly enabled with production credentials and PA/PG compliance signoff.
- **No Raw Card Storage:** Raw PAN/CVV card fields are never persisted; chat messages run regex redaction for 16-digit card patterns (`[REDACTED_CARD]`), and `RedactedLoggingInterceptor` strips sensitive keys.
- **Webhook Signature & Idempotency:** Razorpay sandbox webhooks validate HMAC-SHA256 signatures and deduplicate replayed events cleanly against an integer-paise double-entry-style wallet ledger.
- **PPI / Closed-Wallet Note:** Launching a live open-loop or semi-closed stored wallet in India requires applicable RBI PPI authorization or partnering with an RBI-licensed banking/PPI sponsor.

---

## 3. Digital Personal Data Protection (DPDP Act, 2023) Alignment

| Principle                                    | Architectural Implementation                                                                                                                                    |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Purpose Limitation & Explicit Consent**    | Explicit terms acceptance on registration (`acceptedTerms: true`) and browser geolocation consent prompts before location lookup                                |
| **Data Principal Rights (Access & Erasure)** | Self-service profile data export (`GET /api/v1/users/me/export`) and account deletion anonymization (`DELETE /api/v1/users/me`)                                 |
| **PII Minimization & Masking**               | Support agent queues mask requester email (`p***@yatri.in`), redact internal staff notes from passenger responses, and strip 16-digit cards from ride chats     |
| **Location & Session Retention**             | `DATABASE_SCHEMA.md` defines bounded retention policies (30 days expired sessions/OTPs, 90 days granular GPS breadcrumbs unless tied to safety/dispute records) |

---

## 4. Parcel Delivery Prohibitions (`YATRI Express`)

- All `YATRI Express` parcel requests enforce a 15 kg weight ceiling, pickup/delivery OTP verification, and mandatory acknowledgment of prohibited goods (`confirmedNoProhibitedItems: true`, covering hazardous, explosive, illegal, and restricted items under `GET /api/v1/parcels/policy`).

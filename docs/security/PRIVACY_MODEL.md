# YATRI Privacy Model & Compliance Considerations

## 1. Data Minimization & Consent

- Location coordinates are requested only after explicit browser/device permission or manual address selection.
- Passengers control marketing consent, telemetry opt-in, and notification channels (`push`, `sms`, `email`) in `PassengerProfile`.
- Live trip-sharing (`TripShare`) issues revocable, time-limited tokens that expire automatically upon trip completion or manual revocation.

## 2. PII Redaction & Support Scoping

- Server logs and error responses pass through `redactSensitiveObject` (`@yatri/utils`) to strip passwords, tokens, OTPs, and secrets.
- Support agents see masked contact summaries unless elevated permissions are required for dispute resolution.
- CSV exports sanitize spreadsheet formula prefixes (`=`, `+`, `-`, `@`) to prevent CSV injection.

## 3. Indian Regulatory Considerations (Informational)

The following regional considerations inform YATRI's architecture (this repository does not claim formal legal certification or regulatory approval):

- **Digital Personal Data Protection Act (DPDP, India):** Supports explicit consent flags, purpose limitation, structured user data export, and account deletion/anonymization workflows.
- **Motor Vehicles Aggregator Guidelines (MVAG):** Supports captain KYC document expiry tracking (driving licence, RC, insurance, permit), bounded demand surge caps (`maxSurgeMultiplierBps`), and trip safety sharing.
- **RBI Payment & Wallet Guidelines:** Sandbox/mock modes are isolated (`ENABLE_REAL_PAYMENTS=false` by default); no raw card storage and auditable wallet transaction ledgers.

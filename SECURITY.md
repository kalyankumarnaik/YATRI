# Security Policy

## Supported Versions

Only the latest `main` branch of YATRI receives security updates.

## Reporting a Vulnerability

If you discover a security vulnerability in YATRI, please report it responsibly:

- **Do not** open a public GitHub issue for unpatched security vulnerabilities.
- Use GitHub Security Advisories (Private Vulnerability Reporting) on `kalyankumarnaik/YATRI` or contact the maintainers directly.
- Include steps to reproduce, affected components, impact assessment, and any suggested remediation.

## Security Guarantees & Boundaries

- Passwords are hashed with strong adaptive algorithms; raw payment card data is never stored.
- JWT access tokens are short-lived and paired with rotating refresh tokens with reuse detection.
- Payment webhooks require cryptographic signature verification and idempotency guards.
- Simulated safety alerts (`YATRI Shield` / `NightGuard`) do not claim live government emergency dispatch unless explicitly integrated and verified.

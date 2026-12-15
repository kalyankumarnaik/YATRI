# Contributing to YATRI

Thank you for contributing to **YATRI** — _Your Journey, Our Priority._

## Development Workflow

1. Create a focused branch from `main` using conventional prefixes:
   - `feat/<scope>` for new capabilities
   - `fix/<scope>` for bug fixes
   - `test/<scope>` for test suites
   - `docs/<scope>` for documentation
   - `perf/<scope>` for performance improvements
   - `ci/<scope>` or `chore/<scope>` for automation and tooling
2. Follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat(pricing): implement FareLock HMAC quote verification`
   - `fix(wallet): enforce idempotent credit ledger writes`
3. Ensure all quality gates pass locally before opening a PR:
   - `pnpm lint`
   - `pnpm typecheck`
   - `pnpm test`
   - `pnpm format:check`
4. Open a pull request against `main` using the repository PR template, including verification commands and test evidence.

## Code Quality Standards

- Keep shared business logic inside `packages/*`; avoid duplicating logic across `apps/*`.
- Never use floating-point arithmetic for monetary amounts; use integer minor currency units (`paise`).
- Never commit secrets, API keys, tokens, or real user data.
- Clearly distinguish simulated safety, telemetry, and payment sandbox behaviors from live integrations.

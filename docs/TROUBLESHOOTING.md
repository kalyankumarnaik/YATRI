# YATRI Troubleshooting Guide

Common setup, runtime, and test issues when developing locally or building containers:

---

## 1. Windows Node.js / `pnpm` Not Found in Subshells

- **Symptom:** `pnpm : The term 'pnpm' is not recognized`
- **Fix:** Ensure `C:\Program Files\nodejs` is present on `PATH`:
  ```powershell
  $env:PATH = "C:\Program Files\nodejs;$env:PATH"
  ```

## 2. Compiled API Throws `ERR_PACKAGE_PATH_NOT_EXPORTED` on `@yatri/*`

- **Symptom:** `node apps/api/dist/main.js` fails when CommonJS requires an ESM workspace package.
- **Root Cause:** Every shared workspace package's `exports` map must specify `"default"` alongside `"import"` so Node.js CJS-require-ESM resolves cleanly. Fixed in `packages/utils/package.json`.
- **Fix:** Ensure `pnpm build` completes cleanly before starting `node apps/api/dist/main.js`.

## 3. Running Backend Integration Tests Without Local Postgres/Redis

- **Symptom:** Jest fails trying to establish a TCP connection to PostgreSQL.
- **Fix:** Run API test suites with in-memory fallback enabled:
  ```powershell
  $env:SKIP_DB_CONNECT = "true"
  $env:NODE_ENV = "test"
  pnpm --filter @yatri/api test
  ```

## 4. Playwright Browser Binary Download Behind TLS Proxy

- **Symptom:** `playwright install chromium` reports `UNABLE_TO_VERIFY_LEAF_SIGNATURE`.
- **Fix:** On Windows development hosts, `tests/e2e/playwright.config.ts` automatically resolves the local system Chrome channel (`channel: 'chrome'`) outside CI, so `pnpm test:e2e` runs cleanly without re-downloading Chromium. Remember to build `@yatri/web` (`pnpm --filter @yatri/web build`) beforehand.

## 5. Python FastAPI Service Import Errors

- **Symptom:** `ModuleNotFoundError: No module named 'app'` or `'ai_assistant'`.
- **Fix:** Run uvicorn or pytest with `--app-dir` / from the repo root using `services/demand-prediction/tests/conftest.py` and `services/ai-assistant/tests/conftest.py`:
  ```powershell
  pytest -v services/demand-prediction
  pytest -v services/ai-assistant
  ```

## 6. Commitlint Fails on Pre-Commit Hook

- **Symptom:** Husky `commit-msg` rejects commits like `infra(docker): ...`.
- **Fix:** Use allowed Conventional Commit prefixes: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert` (headers <= 100 characters).

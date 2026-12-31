# YATRI Testing & Quality Assurance Guide

YATRI separates verification into fast domain unit tests, React Testing Library UI & accessibility checks, full-stack NestJS HTTP/RBAC integration suites, Python FastAPI tests, Playwright browser E2E checks, and single-node HTTP load benchmarks.

---

## 1. Test Pyramid Summary

| Layer                              | Runner                        | Target Packages / Services                                                                         |
| ---------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------- |
| Shared Core Logic                  | Vitest                        | `packages/{types,config,utils,validation,geospatial,pricing,ride-matching,notifications,database}` |
| Design System & Accessibility      | Vitest + RTL                  | `packages/ui`                                                                                      |
| Web Portals & Role Apps            | Vitest + RTL (jsdom)          | `apps/web`, `apps/captain`, `apps/fleet`, `apps/admin`                                             |
| Background Workers                 | Vitest                        | `apps/worker`                                                                                      |
| Backend REST, RBAC & Full Journeys | Jest + Supertest              | `apps/api`                                                                                         |
| AI & ML Microservices              | Pytest + HTTPX TestClient     | `services/demand-prediction`, `services/ai-assistant`                                              |
| Real Browser End-to-End            | Playwright (Desktop + Mobile) | `tests/e2e/landing-and-booking.spec.ts`                                                            |
| Loopback API Load Benchmark        | Node HTTP Runner              | `tests/performance/api-benchmark.mjs`                                                              |

---

## 2. Running Test Suites Locally

### Run all Node/TypeScript workspace suites

```powershell
$env:SKIP_DB_CONNECT = "true"
$env:NODE_ENV = "test"
pnpm test
```

Setting `SKIP_DB_CONNECT=true` enables deterministic execution of all `@yatri/api` Jest + Supertest E2E suites using clean in-memory repositories without requiring a live PostgreSQL server.

### Run code coverage across workspaces

```powershell
$env:SKIP_DB_CONNECT = "true"
pnpm test:coverage
```

### Run Python FastAPI tests

```powershell
pytest -v services/demand-prediction
pytest -v services/ai-assistant
```

### Run Playwright Browser E2E Suite

Build `@yatri/web` first, then run the Playwright runner (`tests/e2e/run-e2e.mjs` starts `next start`, runs desktop & mobile Chrome viewports, and terminates cleanly):

```powershell
pnpm --filter @yatri/web build
pnpm test:e2e
```

### Run Loopback Performance Benchmark

```powershell
pnpm --filter @yatri/api build
node tests/performance/api-benchmark.mjs
```

---

## 3. Code Quality & Pre-Commit Checks

All pull requests are validated via:

- Prettier formatting (`pnpm format:check`)
- ESLint (`pnpm lint`)
- Strict TypeScript type checking (`pnpm typecheck`)
- Production builds across all apps and packages (`pnpm build`)
- Commitlint conventional commit validation via Husky hooks

<div align="center">
  <svg width="72" height="72" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="YATRI emblem">
    <rect x="2" y="2" width="44" height="44" rx="12" fill="#10151E" stroke="#C4FA45" stroke-opacity="0.45" stroke-width="1.5"/>
    <path d="M12 12L24 25L36 12" stroke="#C4FA45" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M24 25V38" stroke="#7965F5" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M24 28V35" stroke="#F4F7FA" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 2"/>
    <path d="M20.5 14L24 10.5L27.5 14" stroke="#C4FA45" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>

  <h1>YATRI</h1>
  <p><strong>Your Journey, Our Priority.</strong> &bull; Smarter &bull; Safer &bull; Greener</p>
</div>

---

## 1. Project Overview

**YATRI** is an original, full-stack urban mobility, fleet operations, parcel logistics, and AI/ML mobility platform built as a production-oriented **pnpm + Turborepo** monorepo. It supports five strict RBAC roles (**Passenger**, **Captain/Driver**, **Fleet Manager**, **Support Agent**, **Administrator**) and nine independent vehicle categories across responsive Next.js 15 App Router portals, a transactional NestJS API + Socket.IO realtime gateway, BullMQ background workers, PostgreSQL/PostGIS, Redis, and Python FastAPI AI/ML microservices.

### Problem Statement & Proposed Solution

- **Opaque surge & surprise fares:** Solved by **YATRI FareLock** (HMAC-SHA256 signed quotes locked for configurable `60s–600s` windows) and policy-bounded `clampSurgeBps()` rules using integer INR `paise` arithmetic.
- **Safety & late-night gaps:** Solved by **YATRI Shield** (expiring/revokable live trip-sharing links returning `410 Gone` on revocation, route deviation alerts, simulated SOS workflows) and **YATRI NightGuard** (`22:00–05:00 IST` safety check-ins & well-lit pickup hubs).
- **Fragmented campus & eco commutes:** Solved by **YATRI Campus** (`.edu`/`.ac.in` verification, recurring commutes, group shuttles), **YATRI Pool** (corridor detour verification & exact proportional paise split), and **YATRI Green** (EV-first mode & modeled baseline CO2 savings estimates).
- **Vendor lock-in on conversational/ML tooling:** Solved by Python FastAPI **AI Mobility Assistant** (rule-based offline fallback + explicit confirmation gating) and **SmartDemand ML** (`GradientBoostingRegressor` vs `Ridge` baseline trained on transparent synthetic datasets).

---

## 2. Key Platform Capabilities & Vehicle Categories

### Nine Independent Service Categories

| Category          | Service Scope                                                                          |
| ----------------- | -------------------------------------------------------------------------------------- |
| **YATRI Bike**    | Rapid two-wheeler solo hops with helmet compliance rules                               |
| **YATRI Auto**    | Three-wheeler auto-rickshaw neighborhood & metro feeder trips                          |
| **YATRI Mini**    | Everyday compact hatchbacks                                                            |
| **YATRI Prime**   | Executive sedans with priority comfort                                                 |
| **YATRI XL**      | Group & family MUVs (6+ passengers)                                                    |
| **YATRI EV**      | Electric vehicles with upstream-adjusted carbon savings tracking                       |
| **YATRI Pool**    | Route-compatible shared rides with max-detour limits                                   |
| **YATRI Express** | Parcel pickup/delivery (`<= 15 kg`, dual pickup/delivery OTPs, prohibited-item policy) |
| **YATRI Campus**  | Student commute passes, verified campus hubs & college event shuttles                  |

### Unique Innovations

1. **SmartMatch Engine (`@yatri/ride-matching`)** — Explainable multi-factor dispatch scoring (proximity, ETA, acceptance rate, daily workload fairness, EV preference, reliability) with deterministic fallback and concurrent-booking locks.
2. **FareLock (`@yatri/pricing`)** — Cryptographically signed quote lock (`flq_*`) preventing client price manipulation.
3. **YATRI Shield & NightGuard** — Live trip-share tokens, route deviation detection (`@yatri/geospatial`), well-lit hubs, and check-ins.
4. **YATRI Plus & Rewards** — Six configurable pass plans, auditable wallet/reward ledgers, and anti-abuse referral checks.
5. **YATRI AI Assistant & SmartDemand ML (`services/*`)** — FastAPI natural-language trip assistant and hourly zone demand heatmaps.

---

## 3. Technology Stack

- **Frontends (`apps/web`, `apps/captain`, `apps/fleet`, `apps/admin`):** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, `@yatri/ui`, Framer Motion, Zustand, TanStack Query, React Hook Form, Zod, Recharts, Lucide Icons, Leaflet (OpenStreetMap + offline fallbacks).
- **Backend & Workers (`apps/api`, `apps/worker`):** Node.js 22, NestJS 11, REST (`/api/v1/*`) + Swagger (`/api/docs`), Socket.IO realtime gateway, BullMQ 7-queue workers, Helmet, rate limiting, PII-redacting logging interceptor.
- **Database & Cache (`packages/database`):** PostgreSQL 16 + PostGIS 3.4 (Prisma ORM + spatial GIST indexes), Redis 7.
- **AI / ML (`services/ai-assistant`, `services/demand-prediction`):** Python 3.12+, FastAPI, Uvicorn, Pydantic, NumPy, Scikit-learn, Pytest.
- **Quality & DevOps:** Vitest, Jest, Supertest, React Testing Library, Playwright (Desktop & Mobile Chromium), Docker, Docker Compose, GitHub Actions, ESLint, Prettier, Husky, Commitlint, Dependabot.

---

## 4. Architecture & Data Model Preview

```mermaid
flowchart LR
  Web["Next.js Portals (web / captain / fleet / admin)"] -->|REST + JWT + Socket.IO| API["NestJS API (apps/api)"]
  API --> PG[("PostgreSQL + PostGIS")]
  API --> RD[("Redis Cache & Locks")]
  API -->|HTTP + Fallback| AI["FastAPI AI Assistant & SmartDemand ML"]
  Worker["BullMQ Workers (apps/worker)"] --> RD
```

```mermaid
erDiagram
  User ||--o| PassengerProfile : has
  User ||--o| DriverProfile : has
  User ||--o| Wallet : owns
  DriverProfile ||--o{ Vehicle : operates
  Fleet ||--o{ Vehicle : owns
  Ride ||--o{ RideStatusHistory : transitions
  Ride ||--o{ Payment : settles
  Ride ||--o{ SafetyIncident : flags
  Ride ||--o{ TripShare : shares
  Wallet ||--o{ WalletTransaction : records
```

Detailed diagrams (including all 49 normalized models and the 10-state ride lifecycle diagram) live in [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md) and [`docs/database/DATABASE_SCHEMA.md`](docs/database/DATABASE_SCHEMA.md).

---

## 5. Reproducible Local Setup

### Prerequisites

- Node.js `>= 20` (tested with Node `22`/`24`), `pnpm 12.15.0`
- Python `3.12+` (for `services/ai-assistant` & `services/demand-prediction`)
- Docker Desktop (optional for PostgreSQL + PostGIS & Redis)

### Installation & Environment Variables

```bash
git clone https://github.com/kalyankumarnaik/YATRI.git
cd YATRI
cp .env.example .env
pnpm install
```

### Database Migration & Seed (when PostgreSQL + PostGIS are running)

```bash
docker compose up -d postgres redis
pnpm db:generate
pnpm --filter @yatri/database db:push
pnpm --filter @yatri/database db:seed
```

> **Seed Demo Accounts (Local Development Only):** When `db:seed` runs, five role accounts are provisioned (`passenger@yatri.local`, `captain@yatri.local`, `fleet@yatri.local`, `support@yatri.local`, `admin@yatri.local`) using the password configured via `DEMO_SEED_PASSWORD` (do **not** reuse dev seed passwords in deployed environments).

### Build & Run All Workspaces

```bash
pnpm build
pnpm dev
```

Or run the entire multi-container stack via Docker Compose:

```bash
docker compose --profile full up -d --build
```

Port mapping:

- Passenger Web & Support Workspace (`@yatri/web`): `http://localhost:3000` (`/`, `/book`, `/safety`, `/campus`, `/plus`, `/support`, `/dashboard/*`)
- Captain Portal (`@yatri/captain`): `http://localhost:3002`
- Fleet Portal (`@yatri/fleet`): `http://localhost:3003`
- Enterprise Admin Portal (`@yatri/admin`): `http://localhost:3004`
- Core API & Swagger (`@yatri/api`): `http://localhost:4000/api/v1` and `http://localhost:4000/api/docs`
- AI Assistant & SmartDemand ML (`services/*`): `http://localhost:8001` & `http://localhost:8002`

---

## 6. Testing & Verification

```powershell
# All workspace TypeScript/Node tests (Vitest + NestJS Jest E2E with in-memory fallback)
$env:SKIP_DB_CONNECT = "true"
pnpm test

# Python FastAPI service suites
pytest -v services/demand-prediction
pytest -v services/ai-assistant

# Browser End-to-End (Desktop Chrome + Mobile Pixel 5 viewports)
pnpm --filter @yatri/web build
pnpm test:e2e

# Single-node loopback API load benchmark
pnpm --filter @yatri/api build
node tests/performance/api-benchmark.mjs
```

---

## 7. Security, Transparency Disclosures & Documentation Index

- **Payments (`sandbox` default):** `PAYMENT_MODE=sandbox` & `ENABLE_REAL_PAYMENTS=false` ensure zero unintended real-money settlement. Card numbers and tokens are never stored raw or logged.
- **Simulated Local Services:** Local SOS dispatch (`YATRI Shield`), synthetic GPS movement telemetry (`isSimulated: true`), mock SMS/Email adapters, synthetic SmartDemand datasets (`ML_MODEL_CARD.md`), and baseline-modeled carbon savings are explicitly labeled across UI and API payloads.

| Document                                                                                   | Topic                                                        |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md)                   | System topology, ride state machine, realtime sequence       |
| [`docs/api/API_REFERENCE.md`](docs/api/API_REFERENCE.md)                                   | Complete REST `/api/v1` & Socket.IO reference                |
| [`docs/database/DATABASE_SCHEMA.md`](docs/database/DATABASE_SCHEMA.md)                     | Normalized ER diagrams, PostGIS indexes & retention policies |
| [`docs/security/SECURITY_MODEL.md`](docs/security/SECURITY_MODEL.md)                       | Auth rotation, RBAC, HMAC & input security                   |
| [`docs/security/PRIVACY_MODEL.md`](docs/security/PRIVACY_MODEL.md)                         | PII masking, redaction & trip-share controls                 |
| [`docs/security/THREAT_MODEL.md`](docs/security/THREAT_MODEL.md)                           | Threat boundaries & mitigations                              |
| [`docs/security/COMPLIANCE_CONSIDERATIONS.md`](docs/security/COMPLIANCE_CONSIDERATIONS.md) | Indian aggregator, RBI sandbox & DPDP Act notes              |
| [`docs/machine-learning/ML_MODEL_CARD.md`](docs/machine-learning/ML_MODEL_CARD.md)         | SmartDemand synthetic dataset, features & limitations        |
| [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md)                                 | Observed single-node API latency percentiles & throughput    |
| [`docs/deployment/DEPLOYMENT_GUIDE.md`](docs/deployment/DEPLOYMENT_GUIDE.md)               | Vercel, Render, Neon/Supabase, Upstash & rollback steps      |
| [`docs/TESTING_GUIDE.md`](docs/TESTING_GUIDE.md)                                           | Test pyramid & local reproduction commands                   |
| [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md)                                       | Common environment & build fixes                             |
| [`docs/ROADMAP.md`](docs/ROADMAP.md)                                                       | Post-v1 production readiness roadmap                         |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) & [`SECURITY.md`](SECURITY.md)                        | Contribution & responsible vulnerability disclosure          |

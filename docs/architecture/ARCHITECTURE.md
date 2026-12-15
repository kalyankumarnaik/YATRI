# YATRI System Architecture

**Tagline:** _Your Journey, Our Priority._  
**Values:** Smarter, Safer, Greener.

## 1. High-Level Architecture

YATRI is structured as a modular `pnpm` + `Turborepo` monorepo separating user-facing Next.js portals, a NestJS transactional API and Socket.IO realtime gateway, BullMQ background workers, Python AI/ML sidecar services, and reusable domain packages.

```mermaid
flowchart LR
  subgraph Clients["Next.js App Router Portals"]
    WEB["apps/web\n(Public + Passenger + Support)"]
    CAP["apps/captain\n(Driver/Captain Portal)"]
    FLT["apps/fleet\n(Fleet Management)"]
    ADM["apps/admin\n(Enterprise Admin)"]
  end

  subgraph Core["Core Backend & Workers"]
    API["apps/api\n(NestJS REST /api/v1 + Socket.IO)"]
    WRK["apps/worker\n(BullMQ Async Jobs & Telemetry Sim)"]
  end

  subgraph AI["Python FastAPI Sidecars"]
    AIA["services/ai-assistant\n(Intent + Tool Calls + Rule Fallback)"]
    DMD["services/demand-prediction\n(Scikit-learn Demand Forecasting)"]
  end

  subgraph Data["Persistence & Messaging"]
    PG[("PostgreSQL + PostGIS\n(Prisma ORM + GIST Indexes)")]
    RD[("Redis\n(Locks, Cache, Queues, Pub/Sub)")]
  end

  Clients -->|REST + JWT + Socket.IO| API
  API --> PG
  API --> RD
  API -->|HTTP + Circuit Breaker| AIA
  API -->|HTTP + Fallback| DMD
  WRK --> RD
  WRK --> PG
```

## 2. Shared Domain Packages (`packages/*`)

| Package                | Responsibility                                                              |
| ---------------------- | --------------------------------------------------------------------------- |
| `@yatri/types`         | Domain enums, integer paise FareBreakdown, Socket.IO contracts              |
| `@yatri/config`        | Design tokens, 9 vehicle categories, serviceable cities, emission baselines |
| `@yatri/utils`         | Integer paise arithmetic, OTP crypto, PII redaction, CSV neutralization     |
| `@yatri/validation`    | Zod request & schema validators shared across API and web portals           |
| `@yatri/geospatial`    | Haversine, service-zone polygons, route overlap, deviation detection        |
| `@yatri/pricing`       | Configurable fare engine, FareLock HMAC quotes, Pool splitting              |
| `@yatri/ride-matching` | YATRI SmartMatch weighted scoring + Pool route compatibility                |
| `@yatri/notifications` | Multi-channel notification templates, dedup keys, mock providers            |
| `@yatri/database`      | Prisma schema, PostGIS migrations, deterministic seed data                  |
| `@yatri/ui`            | Dark-first Tailwind design system, YATRI SVG logo, Leaflet maps, charts     |

## 3. Core Architectural Invariants

1. **Integer Monetary Precision:** All fares, wallet balances, commissions, refunds, and payouts are stored and computed in integer `paise` (`1 INR = 100 paise`).
2. **Idempotency & Concurrency:** Ride bookings, driver assignments, payment captures, and webhook handlers enforce idempotency keys, database transactions, and Redis distributed locks.
3. **Explicit Simulation Boundaries:** Local simulated GPS telemetry, Razorpay sandbox orders, mock email/SMS dispatchers, and simulated YATRI Shield safety dispatches are explicitly labeled and never presented as live third-party integrations unless configured.

# YATRI Performance & Reliability Report

## 1. Benchmark Test Environment (Observed)

All throughput and latency numbers below were measured directly using [`tests/performance/api-benchmark.mjs`](../../tests/performance/api-benchmark.mjs) against a compiled local production build of `@yatri/api` (`node dist/main.js`).

| Property             | Measured Value                                                                          |
| -------------------- | --------------------------------------------------------------------------------------- |
| **Timestamp (UTC)**  | `2026-12-28T11:44:28.233Z`                                                              |
| **Node.js Runtime**  | `v24.16.0`                                                                              |
| **Operating System** | `win32 10.0.26300 (x64)`                                                                |
| **CPU**              | `13th Gen Intel(R) Core(TM) i5-13420H` (12 logical cores)                               |
| **System Memory**    | `15.6 GB`                                                                               |
| **API Runtime Mode** | NestJS 11 compiled build (`SKIP_DB_CONNECT=true`, in-memory state + bounded `TtlCache`) |
| **Load Profile**     | `80` requests per endpoint, `concurrency = 8`                                           |

> [!NOTE]
> Results below reflect single-node loopback HTTP performance without external PostgreSQL/PostGIS or Redis network round-trips (`SKIP_DB_CONNECT=true`). Multi-instance distributed benchmarks must be re-run in staging with live Postgres and Redis enabled.

---

## 2. Measured Endpoint Latency & Throughput

| Endpoint Scenario                                | Requests (`OK / Total`) | 429 / Errors | Throughput (`req/s`) | Mean (`ms`) | p50 (`ms`) | p95 (`ms`) | p99 (`ms`) |
| ------------------------------------------------ | ----------------------- | ------------ | -------------------- | ----------- | ---------- | ---------- | ---------- |
| `GET /api/v1/health` _(cold warmup)_             | `80 / 80`               | `0 / 0`      | `56.4`               | `138.70`    | `92.19`    | `559.90`   | `696.05`   |
| `GET /api/v1/locations/zones` _(TTL cached)_     | `80 / 80`               | `0 / 0`      | `384.8`              | `19.93`     | `18.63`    | `30.78`    | `40.25`    |
| `GET /api/v1/pricing/categories` _(TTL cached)_  | `80 / 80`               | `0 / 0`      | `463.7`              | `16.39`     | `15.74`    | `20.00`    | `30.67`    |
| `POST /api/v1/pricing/estimate` _(9 categories)_ | `80 / 80`               | `0 / 0`      | `245.8`              | `30.22`     | `20.00`    | `108.93`   | `126.46`   |

### Observations

- Static/catalog GET routes backed by [`TtlCache`](../../apps/api/src/common/ttl-cache.ts) (`max-age=60`) sustained **384–463 req/s** with sub-20 ms median latency on single-node loopback.
- Pure integer-paise multi-category computation (`POST /api/v1/pricing/estimate` across all 9 categories) maintained **245.8 req/s** at `20.00 ms` p50 latency.
- The initial `GET /api/v1/health` batch absorbed V8 JIT & Express warmup tail latency (`559.90 ms` p95) on the first 8 concurrent connections.

---

## 3. Implemented Reliability & Performance Mechanisms

- **Bounded Catalog Caching**: `LocationsController` (`/locations/zones`) and `PricingController` (`/pricing/categories`) cache responses for 60s via bounded `TtlCache` plus `Cache-Control: public, max-age=60`.
- **Telemetry Throttling**: `RealtimeService` enforces a minimum `1000 ms` interval between driver GPS location ingestion pings per active trip to curb write amplification.
- **Connection Recovery & Stale Ping Detection**: `RealtimeGateway` and `/api/v1/realtime/rides/:id/sync` provide stateful snapshot recovery and flag stale driver telemetry >15s.
- **Async Offloading**: Matching timeout escalations, notification delivery with retry/dead-letter handling, carbon aggregation, and expiry sweeps are structured into dedicated BullMQ queues in `@yatri/worker`.
- **Static & Chunked Next.js Apps**: Passenger (`@yatri/web` — 34 routes), Captain (`@yatri/captain`), Fleet (`@yatri/fleet`), and Admin (`@yatri/admin` — 12 routes) statically prerender shell routes at build time.

---

## 4. How to Reproduce Locally

```powershell
pnpm --filter @yatri/api build
node tests/performance/api-benchmark.mjs
```

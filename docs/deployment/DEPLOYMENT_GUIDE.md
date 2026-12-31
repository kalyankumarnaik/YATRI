# YATRI Deployment Guide

This guide covers full-stack containerized local deployment (`docker-compose.yml`) and managed production deployment across **Vercel** (frontends), **Render** (API, persistent BullMQ worker, Python sidecars), **Neon/Supabase** (PostgreSQL + PostGIS), and **Upstash** (Redis).

---

## 1. Local Docker Compose Environment

Start backing infrastructure (`postgres` with PostGIS 16-3.4 + `redis` 7):

```bash
cp .env.example .env
docker compose up -d postgres redis
```

Apply schema, PostGIS GIST indexes, and seed synthetic development records:

```bash
pnpm db:generate
pnpm --filter @yatri/database db:push
pnpm --filter @yatri/database db:seed
```

Start the entire containerized multi-portal stack (`web`, `captain`, `fleet`, `admin`, `api`, `worker`, `ai-assistant`, `demand-prediction`):

```bash
docker compose --profile full up -d --build
```

Verify container health probes:

- API: `curl http://localhost:4000/api/v1/health`
- AI Assistant: `curl http://localhost:8001/health`
- SmartDemand ML: `curl http://localhost:8002/health`

---

## 2. Production Target Architecture

### Database (Neon or Supabase PostgreSQL + PostGIS)

1. Provision a PostgreSQL 16 instance and enable PostGIS:
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
2. Set `DATABASE_URL` in Render / secret manager using SSL (`?sslmode=require`).
3. Run migrations before shifting traffic:
   ```bash
   pnpm --filter @yatri/database db:migrate
   ```

### Redis (Upstash)

- Enable TLS (`rediss://...`) for `REDIS_URL`. BullMQ requires `maxRetriesPerRequest: null` (configured in `apps/worker/src/index.ts`).

### Backend, Worker & Python Sidecars (Render Blueprint)

Deploy using [`infrastructure/deployment/render.yaml`](../../infrastructure/deployment/render.yaml):

- `yatri-api` (Node Web Service, port `4000`, health check `/api/v1/health`)
- `yatri-worker` (Persistent Node Background Worker executing BullMQ queues)
- `yatri-ai-assistant` (Docker Python 3.12 service from `services/ai-assistant/Dockerfile`)
- `yatri-demand-prediction` (Docker Python 3.12 service from `services/demand-prediction/Dockerfile`)

### Frontend Portals (Vercel)

Deploy `@yatri/web`, `@yatri/captain`, `@yatri/fleet`, and `@yatri/admin` as separate Vercel projects pointing at the monorepo root with root directory set per app and build settings derived from [`infrastructure/deployment/vercel.web.json`](../../infrastructure/deployment/vercel.web.json):

- `NEXT_PUBLIC_API_URL=https://api.<domain>/api/v1`
- `NEXT_PUBLIC_WS_URL=https://api.<domain>`
- `NEXT_PUBLIC_DEMO_MODE=false`

---

## 3. Payment & Compliance Production Guardrails

- Start from [`infrastructure/deployment/env.production.example`](../../infrastructure/deployment/env.production.example).
- Keep `PAYMENT_MODE=sandbox` and `ENABLE_REAL_PAYMENTS=false` until merchant KYB, webhook secret rotation (`RAZORPAY_WEBHOOK_SECRET`), and RBI PA/PG compliance checks are completed.
- Generate distinct 64-hex cryptographic secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `FARELOCK_HMAC_SECRET`.

---

## 4. Rollback Runbook

1. **Frontend Rollback (Vercel):** Promote the immediately preceding immutable deployment in the Vercel dashboard (`Rollback`).
2. **Backend / Sidecar Rollback (Render):** Trigger manual redeploy of the prior verified Git commit SHAs in Render UI (`Manual Deploy -> Deploy commit`).
3. **Database Migration Rollback:** Avoid destructive `DROP` migrations in zero-downtime releases; keep schema additions additive (`NULL`able columns first) so older API pods remain compatible during rollback. If a forward migration must be reverted, restore the Neon/Supabase point-in-time snapshot taken immediately prior to deploy.

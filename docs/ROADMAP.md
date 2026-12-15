# YATRI Engineering Roadmap & Backlog

## Delivery Phases

1. **Foundation & Tooling (PRs 1–8):** Monorepo, ESLint/Prettier/Commitlint, CI/Security/Python workflows, shared `@yatri/types`, `@yatri/config`, `@yatri/utils`, `@yatri/validation`, architecture docs & ADRs.
2. **Design System & Public Frontend:** `@yatri/ui` dark-first design tokens, YATRI SVG logo, Leaflet OSM maps, Recharts/tables, Next.js `apps/web` landing & public service pages, accessibility tests.
3. **Database & Authentication:** 40+ Prisma models, PostGIS spatial SQL, seed data, ER diagram, NestJS API bootstrap + Swagger, JWT refresh rotation, OTP/RBAC across 5 roles.
4. **Core Mobility Engine:** `@yatri/geospatial`, `@yatri/pricing` + FareLock HMAC quotes, `@yatri/ride-matching` SmartMatch & Pool, validated ride state machine, Socket.IO realtime tracking, BullMQ worker & notifications.
5. **Role Portals:** Passenger Dashboard, Captain (`apps/captain`), Fleet (`apps/fleet`), Support Agent (`/support`), Enterprise Admin (`apps/admin`).
6. **Payments, Safety & Mobility Verticals:** Razorpay sandbox/UPI/wallet ledger/refunds/payouts, YATRI Plus, Rewards & Referrals, YATRI Shield & NightGuard, YATRI Green, Campus, Pool, Express, Commute.
7. **AI & ML Services:** Python FastAPI `ai-assistant` (intent + tool calls + rule fallback) and `demand-prediction` (Scikit-learn pipeline, Ridge baseline comparison, model card).
8. **QA, Security, Infra & Release:** Playwright E2E, integration & load tests, Dockerfiles & Docker Compose, deployment templates, documentation & repository audit.

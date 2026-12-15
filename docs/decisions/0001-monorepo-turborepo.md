# ADR 0001: Modular Monorepo with pnpm Workspaces and Turborepo

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

YATRI spans four Next.js role portals (`web`, `captain`, `fleet`, `admin`), a NestJS API (`api`), a BullMQ worker (`worker`), two Python sidecars, and shared domain logic (pricing, geospatial, SmartMatch, validation, types).

## Decision

Use `pnpm` workspaces orchestrated by `Turborepo` with strict TypeScript project references and shared `packages/*` libraries.

## Consequences

- Shared business logic (pricing, FareLock, SmartMatch, Zod schemas) has a single source of truth across frontend validation and backend enforcement.
- Turborepo caches lint, typecheck, test, and build outputs per workspace package.
- Python FastAPI services live under `services/*` with independent `requirements.txt` and `pytest` CI pipelines.

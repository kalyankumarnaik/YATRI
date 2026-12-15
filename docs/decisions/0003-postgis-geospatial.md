# ADR 0003: PostgreSQL + PostGIS with Deterministic Geospatial Package Fallback

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

YATRI requires nearby driver discovery, geographic service zone checks, route overlap for YATRI Pool, and route deviation alerts for YATRI Shield.

## Decision

Use PostgreSQL with PostGIS (`geography(Point, 4326)` and GIST indexes) in production/CI, paired with pure TypeScript spatial math in `@yatri/geospatial` for unit testing and offline/local fallback.

## Consequences

- Fast spatial radius and polygon queries in PostgreSQL.
- Unit tests and local development remain fast and deterministic without requiring live external geocoding APIs.

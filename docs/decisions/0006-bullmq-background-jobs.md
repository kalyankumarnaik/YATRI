# ADR 0006: BullMQ Background Queues for Timeouts, Expiry & Notifications

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

Ride-matching timeouts, FareLock quote expirations, recurring YATRI Commute triggers, monthly carbon summaries, driver document expiry warnings, and notification retries should not block interactive REST request latency.

## Decision

Isolate asynchronous jobs in a dedicated workspace (`@yatri/worker`) backed by Redis + BullMQ (`YATRI_QUEUES` covering 7 dedicated queues), with pure deterministic processor functions separated from Redis transport so every handler is fast to unit test.

## Consequences

- API request/response latency remains decoupled from SMTP/SMS provider slowdowns and scheduled sweeps.
- Processors support idempotent deduplication keys and dead-letter accounting via `@yatri/notifications`.

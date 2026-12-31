# ADR 0004: Socket.IO Realtime Rooms with Throttling & State Sync Recovery

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

Urban ride tracking requires bi-directional low-latency updates for Captain GPS coordinates, ride lifecycle transitions, incoming dispatch offers, and participant chat, while gracefully handling mobile network drops without flooding storage.

## Decision

Implement `RealtimeGateway` using NestJS + Socket.IO paired with REST recovery endpoints (`GET /api/v1/realtime/rides/:rideId/sync`) and server-side location ingestion throttling (`>= 1000 ms` per trip) in `RealtimeService`. Simulated GPS steps for local testing explicitly tag `isSimulated: true`.

## Consequences

- Clients recover missed telemetry/status updates after brief cellular drops via `/sync`.
- Telemetry spam is bounded in memory and database writes remain predictable.
- Demo telemetry never impersonates verified physical driver GPS pings.

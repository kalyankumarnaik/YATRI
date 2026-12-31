# ADR 0005: Deterministic Rule-Based Fallback & Confirmation Gating for YATRI AI

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

Passengers expect natural-language assistance ("Book a bike ride to my college", "Compare an auto and a cab", "Explain cancellation charges") even when external LLM provider keys are unconfigured or rate-limited. Moreover, autonomous booking/payment actions carry financial risk.

## Decision

Implement a structured Python FastAPI service (`services/ai-assistant`) with a deterministic rule-based intent parser (`LLM_PROVIDER=fallback`) plus a NestJS bridge (`AiService`). Consequential drafts (`BOOK_RIDE_DRAFT`, `SCHEDULE_RIDE`) return `requires_confirmation: true` and execute only after explicit confirmation via `/assistant/confirm` (one-time single-use action IDs).

## Consequences

- Zero vendor lock-in: the AI Assistant works identically offline and in sandbox CI runs.
- Eliminates accidental double bookings or unconfirmed charges from natural-language prompts.

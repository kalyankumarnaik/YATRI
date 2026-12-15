# ADR 0002: Integer Minor Currency Units (Paise) for All Financial Arithmetic

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

IEEE-754 floating-point arithmetic introduces rounding drift (`0.1 + 0.2 !== 0.3`), which is unacceptable for fare calculation, wallet ledgers, GST/taxes, commission splits, and refunds.

## Decision

Represent all currency values in integer minor units (`paise`, where `100 paise = ₹1`) and express rates/multipliers in integer basis points (`10000 bps = 1.00x`). Remainder allocation during proportional fare splitting uses deterministic integer distribution (`splitPaiseByWeights`) so `sum(parts) === totalPaise` always holds.

## Consequences

- Zero floating-point drift across wallet ledgers, Razorpay order amounts, and driver payouts.
- Frontend displays convert integer paise via `@yatri/utils` `formatInrFromPaise`.

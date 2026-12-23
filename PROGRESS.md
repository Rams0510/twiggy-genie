# Twiggy Genie — Progress

## Done
- **Phase 1 (Schema, Seed & Auth)**:
  - Initialized Next.js (TypeScript, App Router, Tailwind CSS) + Drizzle ORM + Zod + Vitest.
  - Defined Postgres schema in `src/db/schema.ts` (`users`, `tokens`, `restaurants`, `dishes`, `carts`, `cart_items`, `order_confirmations`, `orders`, `order_items`).
  - Pushed schema to Neon Postgres and seeded 120 restaurants (`R001`–`R120`), 3,000 dishes (`D0001`–`D3000`), and 2 demo users (`veg@twiggy.demo`, `nonveg@twiggy.demo`).
  - Implemented auth service (`src/lib/services/auth.ts`) with bcrypt password hashing, SHA-256 bearer token hashing, and `POST /api/auth/signup`, `POST /api/auth/login`, `GET/PATCH /api/auth/profile`, `POST /api/eval/token`.
  - Phase 1 tests passing (`tests/phase1-auth.test.ts`).

## Next
- **Phase 2 (Commerce API & Guardrails)**:
  - Inspect `data/intents.json` for budget & diet expectations.
  - Implement shared commerce service + guardrails + REST endpoints + Phase 2 tests.

## Known Bugs
- None.

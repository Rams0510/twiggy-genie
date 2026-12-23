# Twiggy Genie — Progress

## Done
- **Phase 1 (Schema, Seed & Auth)**:
  - Initialized Next.js (TypeScript, App Router, Tailwind CSS) + Drizzle ORM + Zod + Vitest.
  - Defined Postgres schema in `src/db/schema.ts` and seeded 120 restaurants, 3,000 dishes, and 2 demo users.
  - Implemented auth service (`src/lib/services/auth.ts`) and endpoints (`/api/auth/signup`, `/api/auth/login`, `/api/auth/profile`, `/api/eval/token`).
- **Phase 2 (Commerce API & Guardrails)**:
  - Implemented `src/lib/services/guardrails.ts` and `src/lib/services/commerce.ts` (shared service layer).
  - Implemented REST routes: `/api/restaurants`, `/api/restaurants/[id]/menu`, `/api/cart`, `/api/orders/preview`, `/api/orders`, `/api/orders/[id]`.
  - All 11 tests passing (`tests/phase1-auth.test.ts`, `tests/phase2-commerce.test.ts`).

## Next
- **Phase 3 (MCP Server)**:
  - Expose stateless Streamable HTTP `/mcp` endpoint with per-user bearer auth and all 8 tools, tested with MCP Inspector.

## Known Bugs
- None.

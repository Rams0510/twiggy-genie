# Twiggy Genie — Progress

## Done
- **Phase 1 (Schema, Seed & Auth)**: Next.js + Drizzle + Neon Postgres + 120 restaurants + 3,000 dishes + auth & `/api/eval/token`.
- **Phase 2 (Commerce API & Guardrails)**: Shared service layer (`src/lib/services/guardrails.ts`, `src/lib/services/commerce.ts`), REST API, strict budget + `request_budget` enforcement, and 11 passing tests.
- **Phase 3 (MCP Server)**: Stateless Streamable HTTP `/mcp` endpoint (`src/app/mcp/route.ts`, `src/lib/mcp/server.ts`) with per-user bearer auth and all 8 tools.

## Next
- **Phase 4 (Deploy)**: Deploy to Vercel Hobby (`sin1`), configure env vars, verify `/api/eval/token` and `/mcp` live.

## Known Bugs
- None.

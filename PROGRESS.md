# Twiggy Genie — Progress

## Done
- **Phase 1 (Schema, Seed & Auth)**: Next.js + Drizzle + Neon Postgres + 120 restaurants + 3,000 dishes + auth & `/api/eval/token`.
- **Phase 2 (Commerce API & Guardrails)**: Shared service layer (`src/lib/services/guardrails.ts`, `src/lib/services/commerce.ts`), REST API, strict budget + `request_budget` enforcement, and 11 passing tests.
- **Phase 3 (MCP Server)**: Stateless Streamable HTTP `/mcp` endpoint (`src/app/mcp/route.ts`, `src/lib/mcp/server.ts`) with per-user bearer auth and all 8 tools.
- **Phase 4 (Deploy)**: Deployed to Vercel (`https://twiggy-genie-three-beta.vercel.app`), MCP tested and working.
- **Phase 5 (Genie Web App)**:
  - Server-side confirmation gate (`src/lib/services/confirmation-gate.ts`) + 4 unit tests (`tests/phase5-genie.test.ts`).
  - `/api/chat` route (`src/app/api/chat/route.ts`) using `@ai-sdk/mcp` to call `/mcp` with Gemini (`gemini-2.5-flash`) + automatic Groq (`llama-3.3-70b-versatile`) fallback.
  - Genie UI (`src/app/page.tsx`, `AuthScreen.tsx`, `ProfileModal.tsx`, `GenieChat.tsx`, `CartAndTracker.tsx`) with warm Genie theme, streaming chat, expandable tool-call trace, dish cards, order preview card, live cart + budget bar, order status timeline, and mobile bottom sheet.
  - All 15 tests pass and `npm run build` succeeds.

## Next
- **Phase 6 (Evals & Docs)**: Run ≥25 intents end-to-end eval script, write `README.md`, `ARCHITECTURE.md`, and `.env.example`.

## Known Bugs
- None.

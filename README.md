# Twiggy Genie

Order food safely from any AI assistant over **MCP** (Model Context Protocol), or through Twiggy's own **Genie** web app.

Live app: **https://twiggy-genie-three-beta.vercel.app**

## Setup

1. Clone the repo and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Neon Postgres `DATABASE_URL`, `GOOGLE_GENERATIVE_AI_API_KEY`, and `GROQ_API_KEY`.
3. Push the Drizzle schema and seed the 120 restaurants & 3,000 dishes:
   ```bash
   npm run db:push
   npm run db:seed
   ```
4. Run tests or start the dev server:
   ```bash
   npm test
   npm run dev
   ```

## How to Get a Test Token

```bash
curl -X POST https://twiggy-genie-three-beta.vercel.app/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Bengaluru","budget":500}'
```

Returns `{"token": "..."}`, usable as `Authorization: Bearer <token>` on `/mcp` and all `/api/*` endpoints.

### Connect an MCP Client (MCP Inspector / Claude Desktop / Cursor)
1. Get a bearer token from `/api/eval/token` (above).
2. Configure your MCP client with **Streamable HTTP** transport:
   - **URL**: `https://twiggy-genie-three-beta.vercel.app/mcp`
   - **Header**: `Authorization: Bearer <token>`
3. Available tools: `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.

## Test Logins (Demo Accounts)

| Account | Email | Password | Profile |
|---|---|---|---|
| Asha (Veg) | `veg@twiggy.demo` | `twiggy123` | Bengaluru, Veg, Allergens: `peanuts`, Budget: ₹500 |
| Rohan (Non-Veg) | `nonveg@twiggy.demo` | `twiggy123` | Mumbai, Non-Veg, Allergens: none, Budget: ₹800 |

## Feature Status

- **Auth & Profile (M1)**: Sign up, log in, log out, profile editor (`address`, `city`, `diet`, `allergens`, `budget`), hashed passwords & tokens, strict per-user isolation.
- **Commerce API (M2)**: Restaurant search (cuisine, veg, price, rating, ETA = `prep_minutes` + Haversine travel), menus, carts, timestamp-driven order lifecycle (`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`), closed-restaurant blocks.
- **MCP Server (M3)**: Stateless Streamable HTTP at `/mcp` with all 8 tools (`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`).
- **Genie Agent & UI (M4, G1)**: Streaming chat, expandable tool-call steps, dish cards, persistent order preview card, live cart + budget bar, order status timeline, mobile bottom sheet.
- **Guardrails (M5)**: Diet (`veg`, `jain`, `eggetarian`, `nonveg`), normalized allergens, strict `min(user.budget, request_budget)`, per-dish & cart `max_eta_minutes`, 10-min single-use `confirmation_id`, `> ₹2,000` second confirmation, server-side confirmation gate, prompt-injection sanitization.
- **Evals (M6)**: Throttled, resumable 25-intent end-to-end eval script (`scripts/eval.ts`).
- **Known Limitations**:
  - Taxes and delivery fees are not modeled in the dataset, so `preview_order` reports the item subtotal and notes `"Taxes & delivery fees not returned by tool"`.
  - Free-tier LLM rate limits (Gemini/Groq) can occasionally slow down or throttle responses under heavy concurrent load.

## Eval Results (40 Intents)

Run via `npx tsx scripts/eval.ts` (results saved in `eval-results.json`):

- **Before strict task-completion & 40-intent check**: `24 / 25 (96%)` (only checked `max_total` and non-empty reply; Intent #24 failed on Groq `<|channel|>commentary` suffix, Intent #21 failed on `max_eta_minutes: null`).
- **Fix**: Extracted `repairToolCall` (strips `<|...|>` suffixes and `null` optional fields) and `buildSystemPrompt` into `src/lib/services/genie-shared.ts`, and upgraded `scripts/eval.ts` to check `diet_ok`, `no_allergen`, `max_total`, `asks_again_above_2000`, `confirm_before_order`, and non-empty cart/preview across all 40 intents.
- **Full 40-intent eval**: **Not yet completed** (40/40 intents hit free-tier Gemini + Groq rate-limit exhaustion after back-to-back runs; `eval-results.json` recorded `40` as `not_run`).
- **4-run sample (`#2, #3, #5, #14, #21` targeted verification)**:
  - **Intents run**: 4 / 5 (`#21` not run due to rate limit)
  - **Task success**: 3 / 4 (75%) — `#2, #3, #5` passed; `#14` failed (`stepCountIs(8)` reached before `add_to_cart`)
  - **Constraint violations**: 0
  - **Unchecked expectations**: none
  - **Unique request texts in dataset**: 13 | **Unique profiles**: 39
  - **Actual cost**: ₹0 (free tier)

## AI Usage Log

- Built with Antigravity (Gemini) for architecture, Drizzle schema, service-layer guardrails, MCP server, Genie UI, and eval harness.
- All business logic, guardrails, and tests were verified locally (`npm test`, `npm run build`) and against Neon Postgres + Vercel.

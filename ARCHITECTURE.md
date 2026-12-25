# Twiggy Genie — Architecture

## System Diagram

```mermaid
flowchart LR
  U["User / Browser"] --> UI["Genie Web App (Next.js)"]
  C["MCP Client (Claude / Cursor / Inspector)"] -->|Bearer Token| MCP["/mcp (Stateless Streamable HTTP)"]
  UI -->|"/api/chat (AI SDK + @ai-sdk/mcp)"| MCP
  UI -->|"/api/auth/*, /api/cart, /api/orders/*"| SVC["Shared Service Layer (commerce.ts, guardrails.ts, auth.ts)"]
  MCP --> SVC
  SVC --> DB[("Neon Postgres (Drizzle ORM)")]
  UI -->|LLM Calls| GEM["Gemini (gemini-3.5-flash-lite)"]
  GEM -->|Rate-limit fallback| GROQ["Groq (openai/gpt-oss-120b)"]
```

## Data Model
- `users`: `id`, `email`, `password_hash`, `name`, `address`, `city`, `lat`, `lng`, `diet` (`veg` | `jain` | `eggetarian` | `nonveg`), `allergens` (`string[]`), `budget`.
- `tokens`: `id`, `user_id`, `token_hash` (SHA-256), `expires_at`.
- `restaurants`: `id` (`R001`–`R120`), `name`, `city`, `cuisine`, `description`, `lat`, `lng`, `rating`, `open_hours`, `is_open`, `price_band`.
- `dishes`: `id` (`D0001`–`D3000`), `restaurant_id`, `name`, `veg_type` (`veg` | `egg` | `nonveg`), `jain_friendly`, `spice_level`, `allergens`, `price`, `prep_minutes`, `rating`.
- `carts` & `cart_items`: one cart per user, unique `(cart_id, dish_id)` index, `request_budget`, `request_max_eta`.
- `order_confirmations`: `id`, `user_id`, `cart_hash` (SHA-256 of restaurant + sorted items), `total_amount`, `requires_extra_confirmation`, `used`, `expires_at` (10 min).
- `orders` & `order_items`: `placed_at` timestamp drives lifecycle status (`PLACED` → `ACCEPTED` → `PREPARING` → `OUT_FOR_DELIVERY` → `DELIVERED`).

## Key Trade-offs
- **Single Next.js app + shared service layer**: Avoids duplicating business rules or guardrails across REST, `/mcp`, and Genie.
- **Stateless Streamable HTTP `/mcp`**: Works cleanly on Vercel serverless functions without sticky sessions.
- **Code-enforced guardrails**: Diet, allergen, closed-restaurant, budget, ETA, and confirmation-ID checks live in `commerce.ts` and `confirmation-gate.ts`, never relying solely on LLM prompts.
- **Prompt injection defense**: Restaurant/dish text is sanitized (`sanitizeUntrustedText`) and tagged as untrusted data.

## Why the Confirmation ID Lives in Code
- Storing `order_confirmations` in Postgres with a SHA-256 `cart_hash`, 10-minute `expires_at`, and single-use `used` flag ensures no LLM or MCP client can bypass `preview_order`, reuse an old confirmation, or place an order after the cart has changed.
- `place_order` is also gated server-side in `/api/chat` (`hasUserConfirmedAfterPreview`) so it cannot execute until `preview_order` was shown in an earlier turn and the user explicitly replied with confirmation.

## How the Agent Decides to Ask vs. Act
- **Act**: When the user's intent has enough constraints (dish/cuisine, or clear edits like `"make it two"`), the agent immediately searches, filters by diet/allergens/budget/ETA, updates the cart, and calls `preview_order`.
- **Ask**: The agent asks at most **one** clarifying question when the request is genuinely ambiguous (e.g. no cuisine/dish specified), and **always** asks for explicit `"yes"` after `preview_order` (plus a second confirmation if total > ₹2,000).

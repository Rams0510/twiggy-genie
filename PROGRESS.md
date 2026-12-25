# Twiggy Genie — Progress

## Done
- **Stage 0 (Eval Failures & Guardrail Fix)**:
  - Fixed `#35` server-side: `addToCart` in `src/lib/services/commerce.ts` now enforces `projectedTotal <= effectiveBudget` at add-to-cart time (shared by REST and `/mcp`).
  - Reran the 7 failed intents (`#35, #6, #15, #20, #29, #34, #37`) into `eval-rerun.json`: `#35` passed with `0` constraint violations.
  - Updated `README.md` with full 40-intent (`33/40`, `1` violation) and 7-intent rerun (`1/7`, `0` violations) results.

## Next
- **Stage 1 (Vibrant Redesign)**: Chilli raspberry `#D6134A`, mango `#FFB400`, leaf green `#12824C`, cream `#FFF8EC`, original SVG logo + favicon, Inter 16px+, local free-licence photos, `CREDITS.md`, shadcn/ui + Motion + anime.js.

## Known Bugs
- None.

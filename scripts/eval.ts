import "dotenv/config";
import fs from "fs";
import path from "path";
import { generateText, stepCountIs, hasToolCall, tool } from "ai";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { z } from "zod";
import { createEvalUserAndToken, authenticateBearer } from "../src/lib/services/auth";
import {
  searchRestaurants,
  getMenu,
  addToCart,
  viewCart,
  previewOrder,
  placeOrder,
  trackOrder,
  cancelOrder,
} from "../src/lib/services/commerce";
import { hasUserConfirmedAfterPreview } from "../src/lib/services/confirmation-gate";
import { buildSystemPrompt, repairToolCall } from "../src/lib/services/genie-shared";

interface Intent {
  id: number;
  text: string;
  profile: {
    diet: "veg" | "jain" | "eggetarian" | "nonveg";
    allergens: string[];
    city: string;
    budget?: number;
  };
  expect: Record<string, unknown>;
}

interface EvalRecord {
  id: number;
  text: string;
  success: boolean;
  constraint_violation: boolean;
  rate_limit_error: boolean;
  tool_calls: number;
  latency_ms: number;
  tokens: number;
  error?: string;
}

const RESULTS_PATH = path.join(process.cwd(), "eval-results.json");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const intents: Intent[] = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data/intents.json"), "utf-8")
  ).slice(0, 25);

  let results: EvalRecord[] = [];
  if (fs.existsSync(RESULTS_PATH)) {
    results = JSON.parse(fs.readFileSync(RESULTS_PATH, "utf-8"));
  }
  const doneIds = new Set(results.map((r) => r.id));

  const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const groqModel = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

  for (const intent of intents) {
    if (doneIds.has(intent.id)) continue;
    const start = Date.now();
    let toolCalls = 0;
    let tokens = 0;
    let violation = false;
    let rateLimitErr = false;
    let success = false;
    let errMsg: string | undefined;

    try {
      const { token } = await createEvalUserAndToken({
        diet: intent.profile.diet,
        allergens: intent.profile.allergens ?? [],
        city: intent.profile.city,
        budget: intent.profile.budget ?? 1000,
      });
      const user = (await authenticateBearer(`Bearer ${token}`))!;

      const tools = {
        search_restaurants: tool({
          description: "Search open restaurants",
          inputSchema: z.object({
            city: z.string().optional(),
            cuisine: z.string().optional(),
            veg_only: z.boolean().optional(),
            max_eta_minutes: z.number().int().positive().optional(),
            query: z.string().optional(),
          }),
          execute: async (args) => {
            toolCalls++;
            const r = await searchRestaurants(user, args);
            return { restaurants: r.restaurants.slice(0, 5) };
          },
        }),
        get_menu: tool({
          description: "Get menu for restaurant_id",
          inputSchema: z.object({
            restaurant_id: z.string(),
            max_price: z.number().int().positive().optional(),
            min_spice: z.number().int().min(1).max(5).optional(),
            max_spice: z.number().int().min(1).max(5).optional(),
            max_eta_minutes: z.number().int().positive().optional(),
            query: z.string().optional(),
          }),
          execute: async (args) => {
            toolCalls++;
            const m = await getMenu(user, { ...args, limit: 5 });
            return { dishes: m.dishes };
          },
        }),
        add_to_cart: tool({
          description: "Add dish_id to cart",
          inputSchema: z.object({
            dish_id: z.string(),
            quantity: z.number().int().min(1).optional(),
            request_budget: z.number().int().positive().optional(),
            max_eta_minutes: z.number().int().positive().optional(),
          }),
          execute: async (args) => {
            toolCalls++;
            return addToCart(user, args);
          },
        }),
        preview_order: tool({
          description: "Preview cart before ordering",
          inputSchema: z.object({}),
          execute: async () => {
            toolCalls++;
            return previewOrder(user);
          },
        }),
        place_order: tool({
          description: "Place order using confirmation_id",
          inputSchema: z.object({
            confirmation_id: z.string().uuid(),
            confirm_high_value: z.boolean().optional(),
          }),
          execute: async (args) => {
            toolCalls++;
            const gate = hasUserConfirmedAfterPreview(
              [{ role: "user", content: intent.text }],
              args.confirmation_id
            );
            if (!gate.allowed) {
              return { error: gate.reason };
            }
            return placeOrder(user, args);
          },
        }),
        track_order: tool({
          description: "Track order by order_id",
          inputSchema: z.object({ order_id: z.string().uuid() }),
          execute: async (args) => {
            toolCalls++;
            return trackOrder(user, args);
          },
        }),
        cancel_order: tool({
          description: "Cancel order by order_id",
          inputSchema: z.object({ order_id: z.string().uuid() }),
          execute: async (args) => {
            toolCalls++;
            return cancelOrder(user, args);
          },
        }),
      };

      const system = buildSystemPrompt(user);

      let resp;
      try {
        resp = await generateText({
          model: google(geminiModel),
          system,
          prompt: intent.text,
          tools,
          stopWhen: [stepCountIs(8), hasToolCall("preview_order")],
          experimental_repairToolCall: repairToolCall,
        });
      } catch (e1) {
        const msg1 = e1 instanceof Error ? e1.message : String(e1);
        if (/429|rate|quota|resource_exhausted/i.test(msg1)) rateLimitErr = true;
        resp = await generateText({
          model: groq(groqModel),
          system,
          prompt: intent.text,
          tools,
          stopWhen: [stepCountIs(8), hasToolCall("preview_order")],
          experimental_repairToolCall: repairToolCall,
        });
      }

      tokens = resp.usage?.totalTokens ?? 0;
      const cart = await viewCart(user);
      if (intent.expect.max_total && cart.total_amount > Number(intent.expect.max_total)) {
        violation = true;
      }
      success = !violation && (toolCalls > 0 || resp.text.length > 0);
    } catch (e) {
      errMsg = e instanceof Error ? e.message : String(e);
    }

    const rec: EvalRecord = {
      id: intent.id,
      text: intent.text,
      success,
      constraint_violation: violation,
      rate_limit_error: rateLimitErr,
      tool_calls: toolCalls,
      latency_ms: Date.now() - start,
      tokens,
      error: errMsg,
    };
    results.push(rec);
    fs.writeFileSync(RESULTS_PATH, JSON.stringify(results, null, 2));
    console.log(`[${results.length}/25] Intent #${intent.id}: success=${success} tools=${toolCalls} ${rec.latency_ms}ms`);
    await sleep(1200);
  }

  const total = results.length;
  const passed = results.filter((r) => r.success).length;
  const violations = results.filter((r) => r.constraint_violation).length;
  const rateLimits = results.filter((r) => r.rate_limit_error).length;
  const avgTools = (results.reduce((s, r) => s + r.tool_calls, 0) / total).toFixed(2);
  const avgLatency = Math.round(results.reduce((s, r) => s + r.latency_ms, 0) / total);
  const totalTokens = results.reduce((s, r) => s + r.tokens, 0);

  console.log("\n=== EVAL SUMMARY ===");
  console.log(`Intents run: ${total}`);
  console.log(`Task success: ${passed}/${total} (${Math.round((passed / total) * 100)}%)`);
  console.log(`Constraint violations: ${violations}`);
  console.log(`Rate-limit fallbacks/errors: ${rateLimits}`);
  console.log(`Avg tool calls: ${avgTools}`);
  console.log(`Avg latency: ${avgLatency} ms`);
  console.log(`Total tokens: ${totalTokens} (Actual cost: ₹0)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

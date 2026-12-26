import { NextRequest, NextResponse } from "next/server";
import { streamText, stepCountIs, hasToolCall, convertToModelMessages } from "ai";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { createMCPClient } from "@ai-sdk/mcp";
import { authenticateBearer } from "@/lib/services/auth";
import {
  hasUserConfirmedAfterPreview,
  type ChatMessageLike,
} from "@/lib/services/confirmation-gate";
import { buildSystemPrompt, repairToolCall } from "@/lib/services/genie-shared";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { clearCart } from "@/lib/services/commerce";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const user = await authenticateBearer(authHeader);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const messages = (body.messages ?? []) as ChatMessageLike[];

  // "clear my cart" is handled in code, without the AI
  const lastUser = [...(body.messages ?? [])]
    .reverse()
    .find((m: { role?: string }) => m.role === "user");
  const lastText: string =
    lastUser?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("") ??
    lastUser?.content ??
    "";

  if (
    /^\s*(please\s+)?(clear|empty|reset)\s+(my\s+|the\s+)?(live\s+)?cart(\s+(also|too|please))?\s*[.!]*\s*$/i.test(
      lastText
    )
  ) {
    await clearCart(user);
    return createUIMessageStreamResponse({
      stream: createUIMessageStream({
        execute: ({ writer }) => {
          writer.write({ type: "text-start", id: "clear" });
          writer.write({ type: "text-delta", id: "clear", delta: "Your cart is now empty." });
          writer.write({ type: "text-end", id: "clear" });
        },
      }),
    });
  }

  const origin = req.nextUrl.origin;
  const mcpClient = await createMCPClient({
    transport: {
      type: "http",
      url: `${origin}/mcp`,
      headers: {
        Authorization: authHeader!,
      },
    },
  });

  try {
    const rawTools = await mcpClient.tools();

    // Compact tool results sent to the LLM (top 5, essential fields) without changing /mcp schemas
    const compactResult = (toolName: string, res: unknown) => {
      try {
        const obj = res as { content?: Array<{ type?: string; text?: string }>; isError?: boolean };
        if (obj?.isError || !Array.isArray(obj?.content) || !obj.content[0]?.text) return res;
        const data = JSON.parse(obj.content[0].text);
        if (toolName === "search_restaurants" && Array.isArray(data.restaurants)) {
          data.restaurants = data.restaurants.slice(0, 15).map((r: Record<string, unknown>) => ({
            id: r.id,
            name: r.name,
            cuisine: r.cuisine,
            rating: r.rating,
            eta_minutes: r.eta_minutes,
            price_band: r.price_band,
            is_open: r.is_open,
          }));
        } else if (toolName === "get_menu" && Array.isArray(data.dishes)) {
          data.dishes = data.dishes.slice(0, 15).map((d: Record<string, unknown>) => ({
            id: d.id,
            name: d.name,
            veg_type: d.veg_type,
            spice_level: d.spice_level,
            price: d.price,
            prep_minutes: d.prep_minutes,
            safe_for_user: d.safe_for_user,
          }));
        }
        return {
          ...obj,
          content: [{ type: "text" as const, text: JSON.stringify(data) }],
        };
      } catch {
        return res;
      }
    };

    for (const name of ["search_restaurants", "get_menu"] as const) {
      const tool = rawTools[name];
      if (tool?.execute) {
        const orig = tool.execute;
        rawTools[name] = {
          ...tool,
          execute: (async (args: unknown, options: Parameters<typeof orig>[1]) => {
            const res = await orig(args, options);
            return compactResult(name, res) as Awaited<ReturnType<typeof orig>>;
          }) as typeof orig,
        };
      }
    }

    // Prevent duplicate add_to_cart for the same dish_id in a single turn
    const addedInTurn = new Set<string>();
    if (rawTools.add_to_cart?.execute) {
      const origAdd = rawTools.add_to_cart.execute;
      rawTools.add_to_cart = {
        ...rawTools.add_to_cart,
        execute: (async (args: unknown, options: Parameters<typeof origAdd>[1]) => {
          const rec = (args ?? {}) as Record<string, unknown>;
          const dishId = String(rec.dish_id ?? "");
          if (dishId && addedInTurn.has(dishId)) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: JSON.stringify({ note: "Dish already added in this turn." }),
                },
              ],
            } as unknown as Awaited<ReturnType<typeof origAdd>>;
          }
          if (dishId) addedInTurn.add(dishId);
          return origAdd(args, options);
        }) as typeof origAdd,
      };
    }

    // Server-side confirmation gate on place_order
    if (rawTools.place_order && rawTools.place_order.execute) {
      const originalExecute = rawTools.place_order.execute;
      rawTools.place_order = {
        ...rawTools.place_order,
        execute: (async (
          args: unknown,
          options: Parameters<typeof originalExecute>[1]
        ) => {
          const record = (args ?? {}) as Record<string, unknown>;
          const confirmationId = String(record.confirmation_id ?? "");
          const gate = hasUserConfirmedAfterPreview(messages, confirmationId);
          if (!gate.allowed) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: JSON.stringify({ error: gate.reason }),
                },
              ],
              isError: true,
            } as unknown as Awaited<ReturnType<typeof originalExecute>>;
          }
          return originalExecute(args, options);
        }) as typeof originalExecute,
      };
    }

    const modelMessages = await convertToModelMessages(
      messages as Parameters<typeof convertToModelMessages>[0]
    );
    const system = buildSystemPrompt(user);

    const runWithModel = async (model: Parameters<typeof streamText>[0]["model"]) => {
      return streamText({
        model,
        system,
        messages: modelMessages,
        tools: rawTools,
        stopWhen: [stepCountIs(8), hasToolCall("preview_order")],
        experimental_repairToolCall: repairToolCall,
        onFinish: async () => {
          await mcpClient.close();
        },
      });
    };

    const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const groqModel = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

    try {
      const result = await runWithModel(google(geminiModel));
      return result.toUIMessageStreamResponse();
    } catch (geminiErr) {
      console.warn(`Gemini (${geminiModel}) failed, falling back to Groq (${groqModel}):`, geminiErr);
      try {
        const result = await runWithModel(groq(groqModel));
        return result.toUIMessageStreamResponse();
      } catch (groqErr) {
        await mcpClient.close();
        console.error("Both Gemini and Groq failed:", groqErr);
        return NextResponse.json(
          {
            error:
              "Genie is taking a short breather (both AI providers are rate-limited). Please try again in a few seconds!",
          },
          { status: 429 }
        );
      }
    }
  } catch (err) {
    await mcpClient.close();
    console.error("Chat error:", err);
    return NextResponse.json(
      { error: "Something went wrong talking to Genie." },
      { status: 500 }
    );
  }
}
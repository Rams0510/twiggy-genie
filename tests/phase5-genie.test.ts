import { describe, it, expect } from "vitest";
import { hasUserConfirmedAfterPreview } from "@/lib/services/confirmation-gate";
import { repairToolCall } from "@/lib/services/genie-shared";

describe("Phase 5: Genie Server-Side Confirmation Gate", () => {
  const confId = "11111111-1111-4111-8111-111111111111";

  it("blocks place_order when no preview was shown in an earlier turn", () => {
    const res = hasUserConfirmedAfterPreview(
      [{ role: "user", content: "yes, place order" }],
      confId
    );
    expect(res.allowed).toBe(false);
  });

  it("blocks place_order when user says no after preview", () => {
    const res = hasUserConfirmedAfterPreview(
      [
        { role: "user", content: "order paneer" },
        {
          role: "assistant",
          content: `Preview ready: confirmation_id ${confId}`,
        },
        { role: "user", content: "no, change it" },
      ],
      confId
    );
    expect(res.allowed).toBe(false);
  });

  it("blocks place_order when user has not confirmed yet", () => {
    const res = hasUserConfirmedAfterPreview(
      [
        { role: "user", content: "order paneer" },
        {
          role: "assistant",
          content: `Preview ready: confirmation_id ${confId}`,
        },
        { role: "user", content: "make it two" },
      ],
      confId
    );
    expect(res.allowed).toBe(false);
  });

  it("allows place_order only after preview_order in earlier turn + explicit yes", () => {
    const res = hasUserConfirmedAfterPreview(
      [
        { role: "user", content: "order paneer" },
        {
          role: "assistant",
          parts: [
            {
              type: "tool-preview_order",
              output: { confirmation_id: confId, total_amount: 250 },
            },
          ],
        },
        { role: "user", content: "Yes, place order" },
      ],
      confId
    );
    expect(res.allowed).toBe(true);
  });

  it("repairToolCall strips hallucinated <|channel|> suffixes and null optional fields", async () => {
    const fixed = await repairToolCall({
      toolCall: {
        toolName: "search_restaurants<|channel|>commentary",
        input: JSON.stringify({ city: "Delhi", max_eta_minutes: null }),
      },
    });
    expect(fixed.toolName).toBe("search_restaurants");
    expect(JSON.parse(fixed.input as string)).toEqual({ city: "Delhi" });
  });
});

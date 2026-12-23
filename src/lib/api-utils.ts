import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { authenticateBearer } from "@/lib/services/auth";

export async function requireAuth(req: NextRequest) {
  const user = await authenticateBearer(req.headers.get("authorization"));
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { user, errorResponse: null };
}

export function handleServiceError(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: "Invalid input", details: err.flatten() },
      { status: 400 }
    );
  }
  if (err instanceof Error) {
    const msg = err.message;
    if (
      msg === "RESTAURANT_NOT_FOUND" ||
      msg === "DISH_NOT_FOUND" ||
      msg === "ORDER_NOT_FOUND"
    ) {
      return NextResponse.json({ error: msg }, { status: 404 });
    }
    if (
      msg.startsWith("GUARDRAIL_") ||
      msg === "RESTAURANT_CLOSED" ||
      msg === "EMPTY_CART" ||
      msg === "DIFFERENT_RESTAURANT" ||
      msg === "INVALID_CONFIRMATION" ||
      msg === "CONFIRMATION_ALREADY_USED" ||
      msg === "CONFIRMATION_EXPIRED" ||
      msg === "CART_CHANGED_AFTER_PREVIEW" ||
      msg === "REQUIRES_HIGH_VALUE_CONFIRMATION" ||
      msg === "EXCEEDS_USER_BUDGET" ||
      msg === "CANNOT_CANCEL_IN_TRANSIT"
    ) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

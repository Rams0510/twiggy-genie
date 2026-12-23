import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-utils";
import { getMenu } from "@/lib/services/commerce";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const { id } = await context.params;
    const sp = req.nextUrl.searchParams;
    const result = await getMenu(user!, {
      restaurant_id: id,
      max_price: sp.get("max_price") ? Number(sp.get("max_price")) : undefined,
      max_spice: sp.get("max_spice") ? Number(sp.get("max_spice")) : undefined,
      min_spice: sp.get("min_spice") ? Number(sp.get("min_spice")) : undefined,
      safe_only: sp.get("safe_only") === "false" ? false : true,
    });
    return NextResponse.json(result);
  } catch (err) {
    return handleServiceError(err);
  }
}

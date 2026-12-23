import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-utils";
import { searchRestaurants } from "@/lib/services/commerce";

export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const sp = req.nextUrl.searchParams;
    const result = await searchRestaurants(user!, {
      city: sp.get("city") ?? undefined,
      cuisine: sp.get("cuisine") ?? undefined,
      veg_only: sp.get("veg_only") === "true" ? true : undefined,
      max_price_band: sp.get("max_price_band")
        ? Number(sp.get("max_price_band"))
        : undefined,
      min_rating: sp.get("min_rating")
        ? Number(sp.get("min_rating"))
        : undefined,
      max_eta_minutes: sp.get("max_eta_minutes")
        ? Number(sp.get("max_eta_minutes"))
        : undefined,
      open_only: sp.get("open_only") === "false" ? false : true,
      query: sp.get("query") ?? undefined,
      limit: sp.get("limit") ? Number(sp.get("limit")) : 15,
    });
    return NextResponse.json(result);
  } catch (err) {
    return handleServiceError(err);
  }
}

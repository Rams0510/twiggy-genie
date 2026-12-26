import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-utils";
import { addToCart, viewCart } from "@/lib/services/commerce";


export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const result = await viewCart(user!);
    return NextResponse.json(result);
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const body = await req.json();
    const result = await addToCart(user!, body);
    return NextResponse.json(result);
  } catch (err) {
    return handleServiceError(err);
  }
}

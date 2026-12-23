import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-utils";
import { cancelOrder, trackOrder } from "@/lib/services/commerce";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const { id } = await context.params;
    const result = await trackOrder(user!, { order_id: id });
    return NextResponse.json(result);
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const { id } = await context.params;
    const result = await cancelOrder(user!, { order_id: id });
    return NextResponse.json(result);
  } catch (err) {
    return handleServiceError(err);
  }
}

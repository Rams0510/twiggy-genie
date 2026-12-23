import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-utils";
import { previewOrder } from "@/lib/services/commerce";

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const result = await previewOrder(user!);
    return NextResponse.json(result);
  } catch (err) {
    return handleServiceError(err);
  }
}

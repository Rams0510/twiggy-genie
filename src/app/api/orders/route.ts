import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { computeOrderStatus } from "@/lib/services/guardrails";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-utils";
import { placeOrder } from "@/lib/services/commerce";

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const body = await req.json();
    const result = await placeOrder(user!, body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;
  try {
    const rows = await db.select().from(orders)
      .where(eq(orders.userId, user!.id))
      .orderBy(desc(orders.placedAt))
      .limit(10);
    const items = rows.length
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((o) => o.id)))
      : [];
    return NextResponse.json({
      orders: rows.map((o) => ({
        order_id: o.id,
        total_amount: o.totalAmount,
        placed_at: o.placedAt.toISOString(),
        status: computeOrderStatus(o.placedAt, o.cancelled),
        items: items.filter((i) => i.orderId === o.id).map((i) => i.quantity + " × " + i.dishName),
      })),
    });
  } catch (err) {
    return handleServiceError(err);
  }
}

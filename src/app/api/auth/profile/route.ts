import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  authenticateBearer,
  sanitizeUser,
  updateProfile,
} from "@/lib/services/auth";

export async function GET(req: NextRequest) {
  const user = await authenticateBearer(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user: sanitizeUser(user) });
}

export async function PATCH(req: NextRequest) {
  const user = await authenticateBearer(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const updated = await updateProfile(user.id, body);
    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: err.flatten() },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

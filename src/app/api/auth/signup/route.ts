import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { signupUser } from "@/lib/services/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await signupUser(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: err.flatten() },
        { status: 400 }
      );
    }
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { isGoogleAuthConfigured } from "@/lib/googleAuth";

/** GET /api/auth/google/status — indica ao cliente se o botão deve aparecer. */
export async function GET() {
  return NextResponse.json({ available: isGoogleAuthConfigured() });
}

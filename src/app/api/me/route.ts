import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

// RR-478 · is this visitor signed in? Asked by the static pages' header when the hint cookie is missing (a session made
// before RR-461, or a cleared cookie). Yes or no only: no id, no email, no plan. No session cookie means no database read.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  const user = await getCurrentUser().catch(() => null);
  return NextResponse.json({ signedIn: Boolean(user) }, { headers: { "Cache-Control": "private, no-store" } });
}

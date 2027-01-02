import { NextResponse } from "next/server";
import { getPublicVapidKey } from "@/lib/push";

export async function GET() {
  const publicKey = getPublicVapidKey();
  if (!publicKey) return NextResponse.json({ error: "Push not configured" }, { status: 503 });
  return NextResponse.json({ publicKey });
}

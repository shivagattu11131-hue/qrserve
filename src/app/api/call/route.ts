import { NextRequest, NextResponse } from "next/server";
import { addWaiterCall } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body.slug || "");
    const table = String(body.table || "");
    const note = String(body.note || "");
    if (!slug) return NextResponse.json({ error: "Missing slug" }, { status: 400 });
    const call = await addWaiterCall(slug, table, note);
    if (!call) return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    return NextResponse.json({ ok: true, call });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

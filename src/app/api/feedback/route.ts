import { NextRequest, NextResponse } from "next/server";
import { addFeedback } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body.slug || "");
    const table = String(body.table || "");
    const itemId = String(body.itemId || "");
    const itemName = String(body.itemName || "");
    const rating = Number(body.rating || 5);
    const message = String(body.message || "");
    if (!slug) return NextResponse.json({ error: "Missing slug" }, { status: 400 });
    if (!message.trim() && !itemName.trim()) return NextResponse.json({ error: "Please add a message or select an item." }, { status: 400 });
    const fb = await addFeedback(slug, { table, itemId, itemName, rating, message });
    if (!fb) return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    return NextResponse.json({ ok: true, feedback: fb });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

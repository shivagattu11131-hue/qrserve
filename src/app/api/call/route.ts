import { NextRequest, NextResponse } from "next/server";
import { addWaiterCall, getRestaurantBySlug } from "@/lib/db";
import { sendPushToRestaurant } from "@/lib/push";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body.slug || "");
    const table = String(body.table || "");
    const note = String(body.note || "");
    if (!slug) return NextResponse.json({ error: "Missing slug" }, { status: 400 });
    const call = await addWaiterCall(slug, table, note);
    if (!call) return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });

    const r = await getRestaurantBySlug(slug);
    if (r) {
      const title = `Table ${table || "?"} needs help`;
      const bodyText = note ? `${r.name}: ${note}` : `${r.name}: A customer called for assistance.`;
      sendPushToRestaurant(r, {
        title,
        body: bodyText,
        url: `/dashboard?r=${encodeURIComponent(r.slug)}&tab=calls`,
        tag: `call-${call.id}`,
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, call });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

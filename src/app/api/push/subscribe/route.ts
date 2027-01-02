import { NextRequest, NextResponse } from "next/server";
import { addPushSubscription, getRestaurantById, getRestaurantBySlug } from "@/lib/db";
import { canAccessRestaurant, isAdmin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const restaurantId = String(body.restaurantId || "");
    const slug = String(body.slug || "");
    const pin = String(body.pin || req.headers.get("x-owner-pin") || "");
    const subscription = body.subscription;
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
    }
    const r = restaurantId ? await getRestaurantById(restaurantId) : slug ? await getRestaurantBySlug(slug) : null;
    if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const access = canAccessRestaurant(r, pin, req);
    if (!access.ok) return NextResponse.json({ error: "Invalid PIN" }, { status: 403 });
    await addPushSubscription(r.id, {
      endpoint: String(subscription.endpoint),
      keys: { p256dh: String(subscription.keys.p256dh), auth: String(subscription.keys.auth) },
      role: access.role === "staff" ? "staff" : "owner",
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const restaurantId = String(body.restaurantId || "");
    const pin = String(body.pin || req.headers.get("x-owner-pin") || "");
    const endpoint = String(body.endpoint || "");
    if (!restaurantId || !endpoint) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const r = await getRestaurantById(restaurantId);
    if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const access = canAccessRestaurant(r, pin, req);
    if (!access.ok && !isAdmin(req)) return NextResponse.json({ error: "Invalid PIN" }, { status: 403 });
    const { removePushSubscription } = await import("@/lib/db");
    await removePushSubscription(restaurantId, endpoint);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

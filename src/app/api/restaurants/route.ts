import { NextRequest, NextResponse } from "next/server";
import { getRestaurantById, getRestaurantBySlug, listRestaurants, updateRestaurant, resolveCall } from "@/lib/db";
import type { Restaurant } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  const id = searchParams.get("id");
  if (id) {
    const r = await getRestaurantById(id);
    if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ restaurant: r });
  }
  if (slug) {
    const r = await getRestaurantBySlug(slug);
    if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ restaurant: r });
  }
  const all = await listRestaurants();
  return NextResponse.json({ restaurants: all.map(({ id, slug, name, phone, createdAt }) => ({ id, slug, name, phone, createdAt })) });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id || "");
    const pin = String(body.pin || "");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const existing = await getRestaurantById(id);
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (existing.ownerPin !== pin) return NextResponse.json({ error: "Invalid PIN" }, { status: 403 });

    const patch = body.patch as Partial<Restaurant>;
    const updated = await updateRestaurant(id, patch);
    return NextResponse.json({ ok: true, restaurant: updated });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || "");
    if (action === "resolveCall") {
      const restaurantId = String(body.restaurantId || "");
      const callId = String(body.callId || "");
      const pin = String(body.pin || "");
      const existing = await getRestaurantById(restaurantId);
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
      if (existing.ownerPin !== pin) return NextResponse.json({ error: "Invalid PIN" }, { status: 403 });
      const r = await resolveCall(restaurantId, callId);
      return NextResponse.json({ ok: true, restaurant: r });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

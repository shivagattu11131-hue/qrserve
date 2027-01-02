import { NextRequest, NextResponse } from "next/server";
import { getRestaurantById, getRestaurantBySlug, getRestaurantStatus, listRestaurants, updateRestaurant, resolveCall } from "@/lib/db";
import { canAccessRestaurant, canManageRestaurant, isAdmin as isAdminReq } from "@/lib/auth";
import type { Restaurant } from "@/lib/types";

function safeRestaurant(r: Restaurant) {
  const copy: Partial<Restaurant> = { ...r };
  delete copy.ownerPin;
  delete copy.staffPin;
  delete copy.pushSubscriptions;
  return copy;
}

async function resolveRestaurant(id: string, slug: string) {
  if (id) return getRestaurantById(id);
  if (slug) return getRestaurantBySlug(slug);
  return null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug") || "";
  const id = searchParams.get("id") || "";
  const pin = searchParams.get("pin") || req.headers.get("x-owner-pin") || "";
  const admin = isAdminReq(req);

  if (id || slug) {
    const r = await resolveRestaurant(id, slug);
    if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const access = canAccessRestaurant(r, pin, req);
    if (!access.ok) return NextResponse.json({ error: "Invalid PIN" }, { status: 403 });
    if (!admin && access.role === "owner" && getRestaurantStatus(r) !== "approved") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ restaurant: safeRestaurant(r), role: access.role });
  }

  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const all = await listRestaurants();
  return NextResponse.json({ restaurants: all.map(({ id, slug, name, phone, createdAt }) => ({ id, slug, name, phone, createdAt })) });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id || "");
    const slug = String(body.slug || "");
    const pin = String(body.pin || "");
    if (!id && !slug) return NextResponse.json({ error: "Missing restaurant identifier" }, { status: 400 });
    const existing = await resolveRestaurant(id, slug);
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const access = canAccessRestaurant(existing, pin, req);
    if (!access.ok) return NextResponse.json({ error: "Invalid PIN" }, { status: 403 });

    const rawPatch = (body.patch || {}) as Partial<Restaurant>;
    const patchKeys = Object.keys(rawPatch).filter((k) => !["status", "ownerPin", "staffPin", "slug", "id", "createdAt", "pushSubscriptions"].includes(k));
    if (access.role === "staff") {
      if (patchKeys.length > 0) return NextResponse.json({ error: "Staff account cannot edit settings" }, { status: 403 });
      return NextResponse.json({ ok: true, restaurant: safeRestaurant(existing), role: access.role });
    }

    const patch: Partial<Restaurant> = { ...rawPatch };
    delete patch.status;
    delete patch.ownerPin;
    delete patch.staffPin;
    delete patch.slug;
    delete patch.id;
    delete patch.createdAt;
    delete patch.pushSubscriptions;
    const updated = await updateRestaurant(existing.id, patch);
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const role = isAdminReq(req) ? "admin" : "owner";
    return NextResponse.json({ ok: true, restaurant: safeRestaurant(updated), role });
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
      const pin = String(body.pin || req.headers.get("x-owner-pin") || "");
      const existing = await getRestaurantById(restaurantId);
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const access = canAccessRestaurant(existing, pin, req);
      if (!access.ok) return NextResponse.json({ error: "Invalid PIN" }, { status: 403 });
      const r = await resolveCall(restaurantId, callId);
      return NextResponse.json({ ok: true, restaurant: r ? safeRestaurant(r) : null, role: access.role });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

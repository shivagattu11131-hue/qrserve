import { NextRequest, NextResponse } from "next/server";
import { getRestaurantStatus, listRestaurants, updateRestaurant } from "@/lib/db";
import type { Restaurant, RestaurantStatus } from "@/lib/types";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const key = req.headers.get("x-admin-key") || "";
  return key === expected;
}

function toSummary(r: Restaurant) {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    phone: r.phone,
    address: r.address,
    upiId: r.upiId,
    ownerPin: r.ownerPin,
    staffPin: r.staffPin || "",
    status: getRestaurantStatus(r),
    createdAt: r.createdAt,
    scanCount: r.scanCount || 0,
    menuItemCount: (r.categories || []).reduce((sum, c) => sum + (c.items || []).length, 0),
  };
}

const VALID_STATUSES: RestaurantStatus[] = ["pending", "approved", "rejected"];

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const all = await listRestaurants();
  return NextResponse.json({ restaurants: all.map(toSummary) });
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const id = String(body.id || "");
    const status = String(body.status || "") as RestaurantStatus;
    const ownerPin = body.ownerPin !== undefined ? String(body.ownerPin || "").trim() : undefined;
    const staffPin = body.staffPin !== undefined ? String(body.staffPin || "").trim() : undefined;
    if (!id || !VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (ownerPin !== undefined && !/^\d{4}$/.test(ownerPin)) {
      return NextResponse.json({ error: "Owner PIN must be 4 digits" }, { status: 400 });
    }
    if (staffPin !== undefined && !/^\d{4}$/.test(staffPin)) {
      return NextResponse.json({ error: "Staff PIN must be 4 digits" }, { status: 400 });
    }
    const patch: Partial<Restaurant> = { status };
    if (ownerPin !== undefined) patch.ownerPin = ownerPin;
    if (staffPin !== undefined) patch.staffPin = staffPin;
    const updated = await updateRestaurant(id, patch);
    if (!updated) return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    return NextResponse.json({ ok: true, restaurant: toSummary(updated) });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

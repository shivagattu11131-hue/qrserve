import { NextRequest, NextResponse } from "next/server";
import { createRestaurant } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const address = String(body.address || "").trim();
    const upiId = String(body.upiId || "").trim();
    const upiName = String(body.upiName || name).trim();
    const googleReviewUrl = String(body.googleReviewUrl || "").trim();
    const hours = String(body.hours || "").trim();
    const ownerPin = String(body.ownerPin || "").trim();

    if (!name || !phone || !upiId) {
      return NextResponse.json({ error: "Name, phone and UPI ID are required." }, { status: 400 });
    }
    if (ownerPin && !/^\d{4}$/.test(ownerPin)) {
      return NextResponse.json({ error: "PIN must be 4 digits." }, { status: 400 });
    }

    const defaultPin = String(Math.floor(1000 + Math.random() * 9000));
    const r = await createRestaurant({ name, phone, address, upiId, upiName, googleReviewUrl, hours, ownerPin: ownerPin || defaultPin });
    return NextResponse.json({ ok: true, restaurant: { id: r.id, slug: r.slug, name: r.name, status: r.status } });
  } catch {
    return NextResponse.json({ error: "Could not create restaurant." }, { status: 500 });
  }
}

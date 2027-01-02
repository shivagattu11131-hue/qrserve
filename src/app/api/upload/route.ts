import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { getRestaurantById } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 6 * 1024 * 1024;

function isAdmin(req: NextRequest) {
  const expected = process.env.ADMIN_PASSWORD;
  return !!expected && req.headers.get("x-admin-key") === expected;
}

function pinMatches(pin: string) {
  const adminPass = process.env.ADMIN_PASSWORD || "";
  return adminPass !== "" && pin === adminPass;
}

function detectImage(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) {
    return { ext: "png", mime: "image/png" };
  }
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return { ext: "webp", mime: "image/webp" };
  }
  if (buf.subarray(0, 3).toString("ascii") === "GIF") {
    return { ext: "gif", mime: "image/gif" };
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const raw = formData.get("file");
    const restaurantId = String(formData.get("restaurantId") || "");
    const pin = String(formData.get("pin") || req.headers.get("x-owner-pin") || "");

    const admin = isAdmin(req);
    if (!admin) {
      if (!restaurantId) return NextResponse.json({ error: "Missing restaurant identifier" }, { status: 400 });
      const restaurant = await getRestaurantById(restaurantId);
      if (!restaurant) return NextResponse.json({ error: "Not found" }, { status: 404 });
      if (!pin || (restaurant.ownerPin !== pin && !pinMatches(pin))) {
        return NextResponse.json({ error: "Invalid PIN" }, { status: 403 });
      }
    }

    if (!raw || !(raw instanceof File)) {
      return NextResponse.json({ error: "Please choose an image file" }, { status: 400 });
    }
    if (raw.size < 12) {
      return NextResponse.json({ error: "Image file is empty or invalid" }, { status: 400 });
    }
    if (raw.size > MAX_BYTES) {
      return NextResponse.json({ error: "Photo is too large (max 6MB)." }, { status: 413 });
    }

    const buf = Buffer.from(await raw.arrayBuffer());
    const detected = detectImage(buf);
    if (!detected) {
      return NextResponse.json({ error: "Unsupported file. Please upload a JPG, PNG, WEBP, or GIF image." }, { status: 400 });
    }

    const name = `${crypto.randomBytes(16).toString("hex")}.${detected.ext}`;
    const dir = path.join(process.cwd(), "data", "uploads");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), buf);

    return NextResponse.json({ ok: true, url: `/api/uploads/${name}` });
  } catch {
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 400 });
  }
}

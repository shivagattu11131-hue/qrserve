import { NextRequest, NextResponse } from "next/server";
import { incrementMenuView, incrementScan } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body.slug || "");
    const type = String(body.type || "");
    if (!slug) return NextResponse.json({ ok: false }, { status: 400 });
    if (type === "scan") await incrementScan(slug);
    if (type === "menu") await incrementMenuView(slug);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}

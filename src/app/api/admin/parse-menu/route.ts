import { NextRequest, NextResponse } from "next/server";
import { getRestaurantById, updateRestaurant, makeId } from "@/lib/db";
import type { MenuCategory, MenuItem } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAdmin(req: NextRequest) {
  const expected = process.env.ADMIN_PASSWORD;
  return !!expected && req.headers.get("x-admin-key") === expected;
}

function detectImage(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (buf.subarray(0, 3).toString("ascii") === "GIF") return { ext: "gif", mime: "image/gif" };
  return null;
}

type ParsedItem = { name?: unknown; description?: unknown; price?: unknown; isVeg?: unknown };
type ParsedCategory = { name?: unknown; items?: unknown };

function asText(v: unknown, max: number) {
  return String(v ?? "").trim().slice(0, max);
}
function asPrice(v: unknown) {
  const n = Number(String(v ?? "").replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n);
}
function asBool(v: unknown, fallback: boolean) {
  if (typeof v === "boolean") return v;
  const s = String(v ?? "").trim().toLowerCase();
  if (["true", "yes", "veg", "1"].includes(s)) return true;
  if (["false", "no", "non-veg", "nonveg", "0"].includes(s)) return false;
  return fallback;
}

async function generateItemImage(name: string, category: string, isVeg: boolean): Promise<string | null> {
  const apiKey = process.env.IMAGE_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const baseUrl = (process.env.IMAGE_BASE_URL || process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.IMAGE_MODEL || "gpt-image-1-mini";
  const prompt = `Professional appetizing food photo of Indian restaurant dish "${name}" (${category}), ${isVeg ? "vegetarian" : "non-vegetarian"}, clean plated presentation, natural lighting, realistic, no text, no watermark.`;
  const res = await fetch(`${baseUrl}/images/generations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, prompt, size: "1024x1024", n: 1 }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || data?.error || `Image API failed (${res.status})`;
    throw new Error(String(msg).slice(0, 200));
  }
  const b64 = data?.data?.[0]?.b64_json;
  if (typeof b64 === "string" && b64) return `data:image/png;base64,${b64}`;
  const url = data?.data?.[0]?.url;
  if (typeof url === "string" && /^https?:\/\//.test(url)) return url;
  return null;
}

function normalizeMenu(raw: unknown): MenuCategory[] {
  const obj = (raw && typeof raw === "object") ? (raw as Record<string, unknown>) : {};
  const cats = Array.isArray(obj.categories) ? (obj.categories as ParsedCategory[]) : [];
  const out: MenuCategory[] = [];
  for (const c of cats) {
    const name = asText(c?.name, 80);
    const itemsRaw = Array.isArray(c?.items) ? (c.items as ParsedItem[]) : [];
    const items: MenuItem[] = [];
    for (const it of itemsRaw) {
      const itemName = asText(it?.name, 120);
      if (!itemName) continue;
      items.push({
        id: makeId("item"),
        name: itemName,
        description: asText(it?.description, 240),
        price: asPrice(it?.price),
        image: asText((it as { image?: unknown })?.image, 500000),
        available: true,
        isVeg: asBool(it?.isVeg, true),
      });
    }
    if (!name && items.length === 0) continue;
    out.push({ id: makeId("cat"), name: name || "Menu", items });
  }
  return out.slice(0, 30).map((c) => ({ ...c, items: c.items.slice(0, 80) }));
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try { return JSON.parse(trimmed); } catch {}
  const m = trimmed.match(/\{[\s\S]*\}/);
  if (m) return JSON.parse(m[0]);
  throw new Error("Model did not return JSON");
}

async function parseWithOpenAI(images: { mime: string; base64: string }[]) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("Missing OPENAI_API_KEY on server");
  const model = process.env.MENU_PARSE_MODEL || "gpt-4o-mini";
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");

  const prompt = [
    "Extract the restaurant menu from this image.",
    "Return ONLY valid JSON with this exact shape:",
    '{"categories":[{"name":"Category name","items":[{"name":"Item","description":"","price":0,"isVeg":true}]}]}',
    "Rules:",
    "- Keep category and item names as shown (clean obvious OCR mistakes).",
    "- price must be a number only (no currency symbol). If unclear/missing use 0.",
    "- isVeg true for veg items, false for non-veg/egg items when clear; otherwise true.",
    "- description should be short; empty string if none.",
    "- Include every visible item. Do not invent items.",
    "- If multiple images are provided, combine into one menu.",
  ].join("\n");

  const content: Array<{ type: string; text?: string; image_url?: { url: string; detail: string } }> = [
    { type: "text", text: prompt },
    ...images.map((img) => ({ type: "image_url", image_url: { url: `data:${img.mime};base64,${img.base64}`, detail: "high" } })),
  ];

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content }],
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || data?.error || `OpenAI request failed (${res.status})`;
    throw new Error(String(msg).slice(0, 300));
  }
  const text = data?.choices?.[0]?.message?.content;
  if (!text || typeof text !== "string") throw new Error("Empty model response");
  return extractJson(text);
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const form = await req.formData();
    const files = form.getAll("files").filter((x): x is File => x instanceof File && x.size > 0);
    const single = form.get("file");
    if (single instanceof File && single.size > 0 && files.length === 0) files.push(single);
    if (files.length === 0) return NextResponse.json({ error: "Please upload a menu image" }, { status: 400 });
    if (files.length > 6) return NextResponse.json({ error: "Maximum 6 images at a time" }, { status: 400 });
    const generateImages = String(form.get("generateImages") || "") === "1";

    const images: { mime: string; base64: string }[] = [];
    for (const f of files) {
      if (f.size > 8 * 1024 * 1024) return NextResponse.json({ error: `Image too large: ${f.name || "file"} (max 8MB)` }, { status: 413 });
      const buf = Buffer.from(await f.arrayBuffer());
      const detected = detectImage(buf);
      if (!detected) return NextResponse.json({ error: `Unsupported image: ${f.name || "file"}` }, { status: 400 });
      images.push({ mime: detected.mime, base64: buf.toString("base64") });
    }

    const raw = await parseWithOpenAI(images);
    const categories = normalizeMenu(raw);
    if (categories.length === 0) return NextResponse.json({ error: "Could not detect menu items. Try a clearer photo." }, { status: 422 });

    let imageWarning = "";
    if (generateImages) {
      const maxImages = Math.min(Number(process.env.MENU_IMAGE_MAX || "12") || 12, 30);
      let generated = 0;
      for (const cat of categories) {
        for (const item of cat.items) {
          if (generated >= maxImages) { imageWarning = imageWarning || `generated ${generated} images (limit ${maxImages})`; break; }
          if (item.image) continue;
          try {
            const img = await generateItemImage(item.name, cat.name, item.isVeg);
            if (img) { item.image = img; generated++; }
          } catch (e) {
            imageWarning = e instanceof Error ? e.message : "image generation failed";
            break;
          }
        }
        if (imageWarning && imageWarning !== `generated ${generated} images (limit ${maxImages})`) break;
      }
    }

    const itemCount = categories.reduce((n, c) => n + c.items.length, 0);
    return NextResponse.json({ ok: true, categories, itemCount, categoryCount: categories.length, imageWarning: imageWarning || undefined });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Menu parse failed";
    const status = msg.includes("Missing OPENAI_API_KEY") ? 400 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function PUT(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const restaurantId = String(body.restaurantId || "");
    const mode = String(body.mode || "append") === "replace" ? "replace" : "append";
    const categories = normalizeMenu(body);
    if (!restaurantId) return NextResponse.json({ error: "Missing restaurantId" }, { status: 400 });
    if (categories.length === 0) return NextResponse.json({ error: "No categories to apply" }, { status: 400 });
    const existing = await getRestaurantById(restaurantId);
    if (!existing) return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    const nextCategories = mode === "replace" ? categories : [...(existing.categories || []), ...categories];
    const updated = await updateRestaurant(restaurantId, { categories: nextCategories });
    if (!updated) return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    return NextResponse.json({ ok: true, menuItemCount: (updated.categories || []).reduce((n, c) => n + (c.items?.length || 0), 0), categoryCount: (updated.categories || []).length });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Apply failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

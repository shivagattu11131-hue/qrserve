import { promises as fs } from "fs";
import path from "path";
import { Restaurant, RestaurantStatus, WaiterCall, Feedback } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "restaurants.json");

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40) || "restaurant";
}

export function getRestaurantStatus(r: Restaurant): RestaurantStatus {
  return r.status || "approved";
}

function seedRestaurant(): Restaurant {
  return {
    id: uid("r"),
    slug: "demo-cafe",
    status: "approved",
    name: "Demo Cafe",
    tagline: "Fresh food. Honest prices.",
    phone: "+91 98765 43210",
    address: "12, MG Road, Indiranagar, Bengaluru 560038",
    hours: "Mon–Sun: 9:00 AM – 10:30 PM",
    googleReviewUrl: "https://g.page/r/demo-cafe/review",
    upiId: "democafe@upi",
    upiName: "Demo Cafe",
    ownerPin: "1234",
    staffPin: "5678",
    callWaiterEnabled: true,
    scanCount: 24,
    menuViewCount: 18,
    createdAt: new Date().toISOString(),
    specials: [
      { id: uid("s"), name: "Masala Dosa Combo", price: 149, description: "Crispy dosa + filter coffee. Today only." },
      { id: uid("s"), name: "Mango Lassi", price: 79, description: "Made with fresh Alphonso." },
    ],
    categories: [
      {
        id: uid("c"),
        name: "Starters",
        items: [
          { id: uid("i"), name: "Gobi Manchurian", description: "Crispy cauliflower tossed in spicy sauce", price: 160, image: "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=600&q=80&auto=format&fit=crop", available: true, isVeg: true },
          { id: uid("i"), name: "Paneer Tikka", description: "Smoky grilled paneer with mint chutney", price: 220, image: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600&q=80&auto=format&fit=crop", available: true, isVeg: true },
        ],
      },
      {
        id: uid("c"),
        name: "Main Course",
        items: [
          { id: uid("i"), name: "Paneer Butter Masala", description: "Rich tomato gravy, served with butter naan", price: 260, image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&q=80&auto=format&fit=crop", available: true, isVeg: true },
          { id: uid("i"), name: "Chicken Biryani", description: "Aromatic basmati, slow-cooked with spices", price: 320, image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80&auto=format&fit=crop", available: true, isVeg: false },
        ],
      },
      {
        id: uid("c"),
        name: "Beverages",
        items: [
          { id: uid("i"), name: "Filter Coffee", description: "South Indian style, freshly brewed", price: 49, image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80&auto=format&fit=crop", available: true, isVeg: true },
          { id: uid("i"), name: "Fresh Lime Soda", description: "Sweet or salted, your choice", price: 69, image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&q=80&auto=format&fit=crop", available: true, isVeg: true },
        ],
      },
    ],
    calls: [],
    feedbacks: [],
    pushSubscriptions: [],
  };
}

async function ensureDataFile() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.access(DATA_FILE);
  } catch {
    const seed = [seedRestaurant()];
    await fs.writeFile(DATA_FILE, JSON.stringify(seed, null, 2), "utf-8");
  }
}

function normalizeRestaurant(r: Restaurant): Restaurant {
  return {
    ...r,
    staffPin: typeof r.staffPin === "string" && /^\d{4}$/.test(r.staffPin) ? r.staffPin : "",
    pushSubscriptions: Array.isArray(r.pushSubscriptions) ? r.pushSubscriptions : [],
    calls: Array.isArray(r.calls) ? r.calls : [],
    feedbacks: Array.isArray((r as Restaurant).feedbacks) ? (r as Restaurant).feedbacks : [],
  };
}

async function readAll(): Promise<Restaurant[]> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Restaurant[]).map(normalizeRestaurant) : [];
  } catch {
    return [];
  }
}

async function writeAll(data: Restaurant[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
}

export async function listRestaurants(): Promise<Restaurant[]> {
  return readAll();
}

export async function getRestaurantBySlug(slug: string): Promise<Restaurant | null> {
  const all = await readAll();
  return all.find((r) => r.slug === slug) || null;
}

export async function getRestaurantById(id: string): Promise<Restaurant | null> {
  const all = await readAll();
  return all.find((r) => r.id === id) || null;
}

function randomPin() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function createRestaurant(input: {
  name: string;
  phone: string;
  address: string;
  upiId: string;
  upiName: string;
  googleReviewUrl: string;
  hours: string;
  ownerPin: string;
}): Promise<Restaurant> {
  const all = await readAll();
  const base = slugify(input.name);
  let slug = base;
  let n = 1;
  while (all.some((r) => r.slug === slug)) {
    slug = `${base}-${n++}`;
  }
  const r: Restaurant = {
    id: uid("r"),
    slug,
    status: "pending",
    name: input.name.trim(),
    tagline: "Good food, made with care.",
    phone: input.phone.trim(),
    address: input.address.trim(),
    hours: input.hours.trim() || "Mon–Sun: 9:00 AM – 10:00 PM",
    googleReviewUrl: input.googleReviewUrl.trim(),
    upiId: input.upiId.trim(),
    upiName: (input.upiName || input.name).trim(),
    ownerPin: input.ownerPin.trim() || "1234",
    staffPin: randomPin(),
    callWaiterEnabled: true,
    scanCount: 0,
    menuViewCount: 0,
    createdAt: new Date().toISOString(),
    specials: [],
    categories: [
      {
        id: uid("c"),
        name: "Main Menu",
        items: [],
      },
    ],
    calls: [],
    feedbacks: [],
    pushSubscriptions: [],
  };
  all.push(r);
  await writeAll(all);
  return r;
}

export async function updateRestaurant(id: string, patch: Partial<Restaurant>): Promise<Restaurant | null> {
  const all = await readAll();
  const idx = all.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  const protectedKeys = new Set(["id", "slug", "createdAt", "calls", "scanCount", "menuViewCount"]);
  const safe: Partial<Restaurant> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (!protectedKeys.has(k)) (safe as Record<string, unknown>)[k] = v;
  }
  all[idx] = { ...all[idx], ...safe };
  await writeAll(all);
  return all[idx];
}

export async function addPushSubscription(restaurantId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string }; role: "owner" | "staff" }) {
  const all = await readAll();
  const r = all.find((x) => x.id === restaurantId);
  if (!r) return null;
  const list = (r.pushSubscriptions || []).filter((s) => s.endpoint !== sub.endpoint);
  list.push({ endpoint: sub.endpoint, keys: sub.keys, role: sub.role, createdAt: new Date().toISOString() });
  r.pushSubscriptions = list.slice(-50);
  await writeAll(all);
  return r;
}

export async function removePushSubscription(restaurantId: string, endpoint: string) {
  const all = await readAll();
  const r = all.find((x) => x.id === restaurantId);
  if (!r) return null;
  r.pushSubscriptions = (r.pushSubscriptions || []).filter((s) => s.endpoint !== endpoint);
  await writeAll(all);
  return r;
}

export async function prunePushSubscriptions(restaurantId: string, deadEndpoints: string[]) {
  if (deadEndpoints.length === 0) return;
  const all = await readAll();
  const r = all.find((x) => x.id === restaurantId);
  if (!r) return;
  const dead = new Set(deadEndpoints);
  r.pushSubscriptions = (r.pushSubscriptions || []).filter((s) => !dead.has(s.endpoint));
  await writeAll(all);
}

export async function incrementScan(slug: string) {
  const all = await readAll();
  const r = all.find((x) => x.slug === slug);
  if (r && getRestaurantStatus(r) === "approved") {
    r.scanCount = (r.scanCount || 0) + 1;
    await writeAll(all);
  }
}

export async function incrementMenuView(slug: string) {
  const all = await readAll();
  const r = all.find((x) => x.slug === slug);
  if (r && getRestaurantStatus(r) === "approved") {
    r.menuViewCount = (r.menuViewCount || 0) + 1;
    await writeAll(all);
  }
}

export async function addFeedback(slug: string, input: { table: string; itemId: string; itemName: string; rating: number; message: string }) {
  const all = await readAll();
  const r = all.find((x) => x.slug === slug);
  if (!r || getRestaurantStatus(r) !== "approved") return null;
  const feedback: Feedback = {
    id: uid("fb"),
    createdAt: new Date().toISOString(),
    table: (input.table || "").trim().slice(0, 20),
    itemId: (input.itemId || "").trim().slice(0, 80),
    itemName: (input.itemName || "").trim().slice(0, 120) || "General",
    rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
    message: (input.message || "").trim().slice(0, 500),
  };
  r.feedbacks = [feedback, ...(r.feedbacks || [])].slice(0, 100);
  await writeAll(all);
  return feedback;
}

export async function addWaiterCall(slug: string, table: string, note: string) {
  const all = await readAll();
  const r = all.find((x) => x.slug === slug);
  if (!r || getRestaurantStatus(r) !== "approved") return null;
  const call: WaiterCall = {
    id: uid("call"),
    table: table.trim() || "Unknown table",
    note: note.trim(),
    createdAt: new Date().toISOString(),
    status: "pending",
  };
  const next = [call, ...(r.calls || [])];
  const pending = next.filter((x) => x.status === "pending");
  const done = next.filter((x) => x.status !== "pending").slice(0, 5);
  r.calls = [...pending, ...done];
  await writeAll(all);
  return call;
}

export async function resolveCall(restaurantId: string, callId: string) {
  const all = await readAll();
  const r = all.find((x) => x.id === restaurantId);
  if (!r) return null;
  const c = r.calls.find((x) => x.id === callId);
  if (c) c.status = "done";
  const pending = (r.calls || []).filter((x) => x.status === "pending");
  const done = (r.calls || []).filter((x) => x.status !== "pending").slice(0, 5);
  r.calls = [...pending, ...done];
  await writeAll(all);
  return r;
}

export function makeId(prefix = "id") {
  return uid(prefix);
}

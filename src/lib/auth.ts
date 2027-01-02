import { NextRequest } from "next/server";
import type { Restaurant } from "@/lib/types";

export function isAdmin(req: NextRequest) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return req.headers.get("x-admin-key") === expected;
}

export function isAdminPin(pin: string) {
  const adminPass = process.env.ADMIN_PASSWORD || "";
  return adminPass !== "" && pin === adminPass;
}

export function canAccessRestaurant(r: Restaurant, pin: string, req: NextRequest) {
  if (isAdmin(req)) return { ok: true as const, role: "admin" as const };
  if (isAdminPin(pin)) return { ok: true as const, role: "admin" as const };
  if (pin && r.ownerPin === pin) return { ok: true as const, role: "owner" as const };
  if (pin && r.staffPin && r.staffPin === pin) return { ok: true as const, role: "staff" as const };
  return { ok: false as const, role: null };
}

export function canManageRestaurant(r: Restaurant, pin: string, req: NextRequest) {
  const a = canAccessRestaurant(r, pin, req);
  return a.ok && (a.role === "admin" || a.role === "owner");
}

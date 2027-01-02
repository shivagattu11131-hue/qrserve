import * as webpush from "web-push";
import type { Restaurant, PushSubscriptionRecord } from "@/lib/types";
import { prunePushSubscriptions } from "@/lib/db";

let configured = false;
function ensureConfigured() {
  if (configured) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@theqrserve.com";
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return true;
}

export function getPublicVapidKey() {
  return process.env.VAPID_PUBLIC_KEY || "";
}

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag?: string;
};

export async function sendPushToRestaurant(r: Restaurant, payload: PushPayload) {
  if (!ensureConfigured()) return { sent: 0, removed: 0, skipped: "not-configured" as const };
  const subs = r.pushSubscriptions || [];
  if (subs.length === 0) return { sent: 0, removed: 0, skipped: "no-subs" as const };
  const dead: string[] = [];
  let sent = 0;
  await Promise.all(subs.map(async (sub: PushSubscriptionRecord) => {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: sub.keys },
        JSON.stringify(payload),
        { TTL: 120 }
      );
      sent += 1;
    } catch (err: unknown) {
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 404 || status === 410) dead.push(sub.endpoint);
    }
  }));
  if (dead.length) await prunePushSubscriptions(r.id, dead);
  return { sent, removed: dead.length, skipped: null };
}

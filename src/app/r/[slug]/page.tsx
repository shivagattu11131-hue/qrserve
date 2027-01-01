import { getRestaurantBySlug } from "@/lib/db";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CustomerPage } from "./customer-page";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = await getRestaurantBySlug(slug);
  if (!r) return { title: "Restaurant not found | QRServe" };
  return {
    title: `${r.name} | QRServe`,
    description: `View the menu, leave a Google review, or pay ${r.name} directly via UPI.`,
  };
}

export default async function RestaurantPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string; src?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const r = await getRestaurantBySlug(slug);
  if (!r) notFound();
  return <CustomerPage restaurant={r} table={sp.t || ""} source={sp.src || ""} />;
}

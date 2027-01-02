import { getRestaurantBySlug, getRestaurantStatus } from "@/lib/db";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CustomerPage } from "./customer-page";

export const dynamic = "force-dynamic";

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
  const status = getRestaurantStatus(r);
  if (status !== "approved") {
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center px-5">
        <div className="max-w-[460px] w-full bg-white border border-line rounded-2xl p-8 text-center shadow-sm">
          <p className="text-[0.75rem] font-semibold tracking-[0.12em] uppercase text-brand mb-3">QRServe</p>
          <h1 className="font-display text-[1.8rem] text-ink leading-tight mb-3">{r.name}</h1>
          {status === "pending" ? (
            <p className="text-ink-muted text-[0.95rem] leading-relaxed">This restaurant is pending admin approval. Its menu and QR page will go live once approved.</p>
          ) : (
            <p className="text-ink-muted text-[0.95rem] leading-relaxed">This restaurant page is currently unavailable.</p>
          )}
        </div>
      </div>
    );
  }
  return <CustomerPage restaurant={r} table={sp.t || ""} source={sp.src || ""} />;
}

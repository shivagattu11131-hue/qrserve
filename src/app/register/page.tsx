"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    hours: "Mon–Sun: 9:00 AM – 10:00 PM",
    googleReviewUrl: "",
    upiId: "",
    upiName: "",
    ownerPin: "",
  });
  const [tableCount, setTableCount] = useState("10");
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState("");

  const onChange = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("saving");
    setError("");
    try {
      const res = await fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      const n = Math.max(1, Math.min(200, Number(tableCount) || 10));
      localStorage.setItem("qrserve_restaurant_id", data.restaurant.id);
      localStorage.setItem("qrserve_restaurant_slug", data.restaurant.slug);
      localStorage.setItem("qrserve_pin", form.ownerPin || "1234");
      router.push(`/dashboard?new=1&tables=${n}`);
    } catch (err: unknown) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-white/90 backdrop-blur">
        <div className="container-page h-[68px] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-[9px] bg-brand text-white">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h2v2h-2zM17 17h4v4h-4z" /></svg>
            </span>
            <span className="font-display text-[1.45rem] tracking-tight text-ink">QRServe</span>
          </Link>
          <Link href="/dashboard" className="text-[0.9rem] text-ink-muted hover:text-ink">Already registered? Open dashboard</Link>
        </div>
      </header>

      <main className="container-page py-12 md:py-16">
        <div className="max-w-[980px] mx-auto grid md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-5">
            <p className="text-[0.8rem] font-semibold tracking-[0.12em] uppercase text-brand mb-4">Get started</p>
            <h1 className="font-display text-[2.4rem] md:text-[3rem] leading-[1.1] tracking-tight text-ink mb-4">Set up your restaurant in minutes.</h1>
            <p className="text-ink-muted leading-[1.8] mb-8">Create your digital menu, add your UPI ID, and get QR codes for each of your tables so customers can order, review, pay, and call a waiter.</p>
            <div className="space-y-4">
              {[
                ["Your menu, your way", "Add categories, items, prices and photos. Update anytime."],
                ["Direct UPI payments", "Customers pay your UPI ID directly. No gateway, no commission."],
                ["QRs for every table", "One QR per table so waiter calls show the exact table number. Links never change when your menu changes."],
              ].map(([t, d]) => (
                <div key={t} className="flex gap-3">
                  <span className="mt-1 w-5 h-5 rounded-full bg-brand-pale text-brand flex items-center justify-center shrink-0">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                  </span>
                  <div>
                    <p className="font-medium text-[0.95rem] text-ink">{t}</p>
                    <p className="text-[0.84rem] text-ink-muted mt-0.5 leading-relaxed">{d}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-10 p-5 bg-[#f3ede3] rounded-xl border border-[#e8dfd0]">
              <p className="text-[0.85rem] text-ink-muted leading-relaxed"><span className="font-medium text-ink">Simple pricing:</span> ₹1,999 one-time setup + ₹699/month. Includes QR stands for your tables.</p>
            </div>
          </div>

          <div className="md:col-span-7">
            <form onSubmit={submit} className="bg-white border border-line rounded-2xl p-6 md:p-8 shadow-[0_8px_30px_-16px_rgba(26,46,37,0.12)]">
              <h2 className="font-display text-[1.6rem] text-ink mb-1">Restaurant details</h2>
              <p className="text-[0.88rem] text-ink-muted mb-6">You can edit everything later from your dashboard.</p>

              <div className="field">
                <label className="label" htmlFor="name">Restaurant name *</label>
                <input id="name" className="input" required placeholder="e.g. ABC Restaurant" value={form.name} onChange={(e) => onChange("name", e.target.value)} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="field">
                  <label className="label" htmlFor="phone">Phone number *</label>
                  <input id="phone" className="input" required placeholder="+91 98765 43210" value={form.phone} onChange={(e) => onChange("phone", e.target.value)} />
                </div>
                <div className="field">
                  <label className="label" htmlFor="hours">Opening hours</label>
                  <input id="hours" className="input" placeholder="Mon–Sun: 9:00 AM – 10:00 PM" value={form.hours} onChange={(e) => onChange("hours", e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label className="label" htmlFor="address">Address</label>
                <input id="address" className="input" placeholder="Street, area, city" value={form.address} onChange={(e) => onChange("address", e.target.value)} />
              </div>

              <div className="my-6 border-t border-line" />
              <p className="text-[0.8rem] font-semibold tracking-[0.08em] uppercase text-ink-muted mb-4">Payments &amp; reviews</p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="field">
                  <label className="label" htmlFor="upiId">UPI ID *</label>
                  <input id="upiId" className="input font-mono text-[0.9rem]" required placeholder="yourname@upi" value={form.upiId} onChange={(e) => onChange("upiId", e.target.value)} />
                  <p className="text-[0.74rem] text-ink-muted mt-1.5">Customers will pay directly to this UPI ID.</p>
                </div>
                <div className="field">
                  <label className="label" htmlFor="upiName">UPI display name</label>
                  <input id="upiName" className="input" placeholder="Name shown in UPI app" value={form.upiName} onChange={(e) => onChange("upiName", e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label className="label" htmlFor="gReview">Google review link</label>
                <input id="gReview" className="input" placeholder="https://g.page/r/..." value={form.googleReviewUrl} onChange={(e) => onChange("googleReviewUrl", e.target.value)} />
                <p className="text-[0.74rem] text-ink-muted mt-1.5">Paste your Google &quot;Ask for reviews&quot; link. You can add this later.</p>
              </div>

              <div className="my-6 border-t border-line" />
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="field">
                  <label className="label" htmlFor="pin">Dashboard PIN (4 digits) *</label>
                  <input id="pin" className="input" required inputMode="numeric" pattern="\d{4}" maxLength={4} placeholder="e.g. 1234" value={form.ownerPin} onChange={(e) => onChange("ownerPin", e.target.value.replace(/\D/g, "").slice(0, 4))} />
                  <p className="text-[0.74rem] text-ink-muted mt-1.5">You&apos;ll use this to open your dashboard.</p>
                </div>
                <div className="field">
                  <label className="label" htmlFor="tableCount">Number of tables</label>
                  <input id="tableCount" className="input" type="number" min={1} max={200} value={tableCount} onChange={(e) => setTableCount(e.target.value)} />
                  <p className="text-[0.74rem] text-ink-muted mt-1.5">We&apos;ll prepare a separate QR code for each table.</p>
                </div>
              </div>

              {error && <p className="text-[0.88rem] text-[#b83d2e] mb-4 bg-[#fbeae8] border border-[#f2d4d1] rounded-lg px-4 py-3">{error}</p>}

              <button type="submit" disabled={status === "saving"} className="btn btn-primary w-full py-3.5 text-[1rem] disabled:opacity-60">
                {status === "saving" ? "Creating your restaurant..." : "Create my restaurant"}
              </button>
              <p className="text-[0.75rem] text-ink-muted mt-4 text-center">By continuing, you agree to set up a QRServe account for your restaurant.</p>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

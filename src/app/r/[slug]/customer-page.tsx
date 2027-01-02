"use client";



import { useEffect, useMemo, useState } from "react";

import type { Restaurant, MenuCategory } from "@/lib/types";

import { buildUpiLink, formatInr } from "@/lib/utils";



function IconBack() {

  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>;

}

function IconStar() {

  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.5 14.9 9l6.1.9-4.4 4.3 1 6.1-5.6-2.9-5.6 2.9 1-6.1L1 9.9 7.1 9 12 3.5Z"/></svg>;

}

function IconRupee() {

  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4h10M7 9h10M7 9c0 3 2 5 5 5h0c3 0 5 2 5 5 0 1.5-.5 2.5-1.5 3.5M6 20l5.5-6"/></svg>;

}

function IconMenu() {

  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v16l-3-2-3 2-3-2-3 2-3-2V4a1 1 0 0 1 1-1Z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>;

}

function IconBell() {

  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>;

}

function IconFeedback() {

  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>;

}

function IconClock() {

  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>;

}

function IconPin() {

  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>;

}

function IconPhone() {

  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07A19.5 19.5 0 0 1 5.17 12.8 19.8 19.8 0 0 1 2.11 4.14 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.72c.13 1 .37 1.98.72 2.92a2 2 0 0 1-.45 2.11L8.1 10a16 16 0 0 0 5.9 5.9l1.27-1.27a2 2 0 0 1 2.11-.45c.94.35 1.92.59 2.92.72A2 2 0 0 1 22 16.9Z"/></svg>;

}



type View = "home" | "menu" | "pay" | "call" | "feedback";



type Props = { restaurant: Restaurant; table: string; source: string };



export function CustomerPage({ restaurant: r, table, source }: Props) {

  const [view, setView] = useState<View>("home");

  const [activeCat, setActiveCat] = useState(r.categories[0]?.id || "");

  const [note, setNote] = useState("");

  const [tableInput, setTableInput] = useState(table);

  const [callStatus, setCallStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const [amount, setAmount] = useState("");

  const [feedbackItem, setFeedbackItem] = useState("");
  const [feedbackItemQuery, setFeedbackItemQuery] = useState("");
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [feedbackError, setFeedbackError] = useState("");
  const menuItems = useMemo(() => r.categories.flatMap((c) => c.items.map((i) => ({ id: i.id, name: i.name, category: c.name }))), [r.categories]);
  const filteredMenuItems = useMemo(() => {
    const q = feedbackItemQuery.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter((m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q) || m.id === feedbackItem);
  }, [menuItems, feedbackItemQuery, feedbackItem]);



  useEffect(() => {

    fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: r.slug, type: "scan", source }) }).catch(() => {});

  }, [r.slug, source]);



  const upiLink = useMemo(() => {

    if (!r.upiId) return "";

    return buildUpiLink({ pa: r.upiId, pn: r.upiName || r.name, am: amount ? amount.trim() : undefined, tn: `Payment to ${r.name}` });

  }, [r.upiId, r.upiName, r.name, amount]);



  const openMenu = () => {

    setView("menu");

    fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: r.slug, type: "menu" }) }).catch(() => {});

  };



  const placeCall = async () => {

    setCallStatus("sending");

    try {

      const res = await fetch("/api/call", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: r.slug, table: tableInput, note }) });

      if (!res.ok) throw new Error();

      setCallStatus("sent");

      setNote("");

    } catch {

      setCallStatus("error");

    }

  };



  const submitFeedback = async () => {

    if (!feedbackMsg.trim() && !feedbackItem) {

      setFeedbackError("Please select an item or write a message.");

      return;

    }

    setFeedbackStatus("sending");

    setFeedbackError("");

    try {

      const selected = menuItems.find((m) => m.id === feedbackItem);

      const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: r.slug, table: tableInput, itemId: feedbackItem, itemName: selected?.name || "", rating: feedbackRating, message: feedbackMsg }) });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) throw new Error(data.error || "Could not send feedback");

      setFeedbackStatus("sent");

      setFeedbackMsg("");

      setFeedbackItem("");

      setFeedbackRating(5);

    } catch (err) {

      setFeedbackStatus("error");

      setFeedbackError(err instanceof Error ? err.message : "Could not send feedback");

    }

  };



  const header = (

    <div className="bg-white/95 backdrop-blur border-b border-line sticky top-0 z-30">

      <div className="max-w-[720px] mx-auto px-5 py-4 flex items-center gap-3">

        {view !== "home" ? (

          <button onClick={() => { setView("home"); setCallStatus("idle"); }} className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-ink-muted hover:bg-paper-warm hover:text-ink transition-colors" aria-label="Back">

            <IconBack />

          </button>

        ) : (

          <div className="w-10 h-10 rounded-full bg-brand-pale flex items-center justify-center text-brand font-display text-[1.1rem] shrink-0">

            {r.name.charAt(0).toUpperCase()}

          </div>

        )}

        <div className="min-w-0 flex-1">

          <p className="font-semibold text-[0.98rem] text-ink truncate leading-tight">{r.name}</p>

          <p className="text-[0.72rem] text-ink-muted truncate">{view === "home" ? r.tagline || r.address : view === "menu" ? "Digital menu" : view === "pay" ? "Pay via UPI" : view === "call" ? "Call for assistance" : "Share feedback"}</p>

        </div>

        {table && view === "home" && <span className="text-[0.68rem] font-semibold tracking-wide uppercase text-brand bg-brand-pale px-2.5 py-1 rounded-full">Table {table}</span>}

      </div>

    </div>

  );



  return (

    <div className="min-h-screen bg-[linear-gradient(180deg,#dcf5e9_0%,#f3faf7_40%,#ffffff_100%)] text-ink pb-10">

      {header}

      <div className="max-w-[720px] mx-auto px-5 pt-6">



        {view === "home" && (

          <div className="animate-fade-in">

            <div className="mb-7">

              <p className="text-[0.72rem] font-semibold tracking-[0.14em] uppercase text-brand mb-2">Welcome</p>

              <h1 className="font-display text-[2.2rem] sm:text-[2.6rem] leading-[1.1] tracking-tight text-ink">

                What would you

                <span className="block text-brand">like to do?</span>

              </h1>

            </div>



            {r.specials.length > 0 && (

              <div className="mb-6">

                <div className="flex items-center gap-2 mb-3">

                  <span className="text-[0.72rem] font-semibold tracking-[0.12em] uppercase text-brand">Today&apos;s specials</span>

                  <span className="h-px flex-1 bg-line" />

                </div>

                <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1">

                  {r.specials.map((s) => (

                    <div key={s.id} className="min-w-[240px] bg-brand-pale/50 border border-line rounded-xl p-4 shrink-0">

                      <div className="flex items-start justify-between gap-3">

                        <p className="font-semibold text-[0.92rem] text-ink leading-snug">{s.name}</p>

                        <p className="font-semibold text-[0.9rem] text-brand whitespace-nowrap">{formatInr(s.price)}</p>

                      </div>

                      {s.description && <p className="text-[0.78rem] text-ink-muted mt-1.5 leading-relaxed">{s.description}</p>}

                    </div>

                  ))}

                </div>

              </div>

            )}



            <div className="space-y-3">

              <button onClick={openMenu} className="w-full text-left bg-white border border-line rounded-2xl p-4 flex items-center gap-4 hover:border-[#cfdad3] hover:shadow-[0_4px_16px_-8px_rgba(26,46,37,0.12)] transition-all group">

                <span className="w-12 h-12 rounded-xl bg-brand-pale text-brand flex items-center justify-center shrink-0"><IconMenu /></span>

                <div className="min-w-0 flex-1">

                  <p className="font-semibold text-[1rem] text-ink">View Digital Menu</p>

                  <p className="text-[0.78rem] text-ink-muted mt-0.5">Browse dishes, prices &amp; today&apos;s specials</p>

                </div>

                <svg className="text-[#8fb5a4] group-hover:text-brand transition-colors shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 18 6-6-6-6"/></svg>

              </button>



              <a href={r.googleReviewUrl || "#"} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (!r.googleReviewUrl) e.preventDefault(); }} className={`w-full text-left bg-white border border-line rounded-2xl p-4 flex items-center gap-4 hover:border-[#cfdad3] hover:shadow-[0_4px_16px_-8px_rgba(26,46,37,0.12)] transition-all group ${!r.googleReviewUrl ? "opacity-60 cursor-not-allowed" : ""}`}>

                <span className="w-12 h-12 rounded-xl bg-[#fdf3e0] text-[#c98a12] flex items-center justify-center shrink-0"><IconStar /></span>

                <div className="min-w-0 flex-1">

                  <p className="font-semibold text-[1rem] text-ink">Rate Us on Google</p>

                  <p className="text-[0.78rem] text-ink-muted mt-0.5">{r.googleReviewUrl ? "Love your visit? A quick review helps us a lot" : "Google review link not added yet"}</p>

                </div>

                <svg className="text-[#8fb5a4] group-hover:text-brand transition-colors shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 18 6-6-6-6"/></svg>

              </a>



              <button onClick={() => setView("pay")} className="w-full text-left bg-brand-pale border border-[#cfe3d8] rounded-2xl p-4 flex items-center gap-4 hover:border-[#9fcab5] hover:shadow-[0_4px_16px_-8px_rgba(31,106,84,0.18)] transition-all group">

                <span className="w-12 h-12 rounded-xl bg-white text-brand flex items-center justify-center shrink-0 border border-[#d6e8df]"><IconRupee /></span>

                <div className="min-w-0 flex-1">

                  <p className="font-semibold text-[1rem] text-ink">Pay Now via UPI</p>

                  <p className="text-[0.78rem] text-ink-muted mt-0.5">Pay {r.name} directly &mdash; no extra charges</p>

                </div>

                <svg className="text-[#8fb5a4] group-hover:text-brand transition-colors shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 18 6-6-6-6"/></svg>

              </button>



              {r.callWaiterEnabled && (

                <button onClick={() => { setView("call"); setCallStatus("idle"); }} className="w-full text-left bg-white border border-line rounded-2xl p-4 flex items-center gap-4 hover:border-[#cfdad3] hover:shadow-[0_4px_16px_-8px_rgba(26,46,37,0.12)] transition-all group">

                  <span className="w-12 h-12 rounded-xl bg-brand-pale text-brand flex items-center justify-center shrink-0"><IconBell /></span>

                  <div className="min-w-0 flex-1">

                    <p className="font-semibold text-[1rem] text-ink">Call Waiter</p>

                    <p className="text-[0.78rem] text-ink-muted mt-0.5">Need help? We&apos;ll let the staff know</p>

                  </div>

                  <svg className="text-[#8fb5a4] group-hover:text-brand transition-colors shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 18 6-6-6-6"/></svg>

                </button>

              )}



              <button onClick={() => { setView("feedback"); setFeedbackStatus("idle"); setFeedbackError(""); }} className="w-full text-left bg-white border border-line rounded-2xl p-4 flex items-center gap-4 hover:border-[#cfdad3] hover:shadow-[0_4px_16px_-8px_rgba(26,46,37,0.12)] transition-all group">

                <span className="w-12 h-12 rounded-xl bg-[#eef6ff] text-[#2f6fb3] flex items-center justify-center shrink-0"><IconFeedback /></span>

                <div className="min-w-0 flex-1">

                  <p className="font-semibold text-[1rem] text-ink">Give Feedback</p>

                  <p className="text-[0.78rem] text-ink-muted mt-0.5">Tell the owner about a dish or your experience</p>

                </div>

                <svg className="text-[#8fb5a4] group-hover:text-brand transition-colors shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 18 6-6-6-6"/></svg>

              </button>

            </div>



            <div className="mt-8 bg-white border border-line rounded-2xl p-5 space-y-4">

              <p className="text-[0.72rem] font-semibold tracking-[0.12em] uppercase text-ink-muted">About this place</p>

              {r.hours && <div className="flex items-start gap-3 text-[0.88rem]"><span className="text-brand mt-0.5"><IconClock /></span><div><p className="text-ink font-medium">Hours</p><p className="text-ink-muted mt-0.5">{r.hours}</p></div></div>}

              {r.address && <div className="flex items-start gap-3 text-[0.88rem]"><span className="text-brand mt-0.5"><IconPin /></span><div><p className="text-ink font-medium">Address</p><p className="text-ink-muted mt-0.5">{r.address}</p></div></div>}

              {r.phone && <div className="flex items-start gap-3 text-[0.88rem]"><span className="text-brand mt-0.5"><IconPhone /></span><div><p className="text-ink font-medium">Phone</p><a href={`tel:${r.phone}`} className="text-brand mt-0.5 inline-block hover:underline">{r.phone}</a></div></div>}

            </div>



            <p className="mt-8 text-center text-[0.7rem] tracking-[0.08em] uppercase text-[#a8a29a]">

              Powered by <span className="font-semibold text-[#7f8a82]">QRServe</span>

            </p>

          </div>

        )}



        {view === "menu" && (

          <div className="animate-fade-in">

            <div className="mb-5">

              <h2 className="font-display text-[2rem] text-ink tracking-tight">Our Menu</h2>

              <p className="text-[0.88rem] text-ink-muted mt-1">Freshly prepared, served with care.</p>

            </div>



            {r.specials.length > 0 && (

              <div className="mb-6 bg-brand-pale/50 border border-line rounded-2xl p-5">

                <p className="text-[0.72rem] font-semibold tracking-[0.12em] uppercase text-brand mb-3">Today&apos;s specials</p>

                <div className="space-y-3">

                  {r.specials.map((s) => (

                    <div key={s.id} className="flex items-start justify-between gap-4">

                      <div>

                        <p className="font-medium text-[0.94rem] text-ink">{s.name}</p>

                        {s.description && <p className="text-[0.78rem] text-ink-muted mt-0.5">{s.description}</p>}

                      </div>

                      <p className="font-semibold text-brand whitespace-nowrap">{formatInr(s.price)}</p>

                    </div>

                  ))}

                </div>

              </div>

            )}



            <div className="flex gap-2 overflow-x-auto pb-2 mb-5 -mx-1 px-1">

              {r.categories.map((c) => (

                <button key={c.id} onClick={() => setActiveCat(c.id)} className={`px-4 py-2 rounded-full text-[0.82rem] font-semibold whitespace-nowrap transition-colors border ${activeCat === c.id ? "bg-brand text-white border-brand" : "bg-white text-ink-muted border-line hover:border-brand/40"}`}>

                  {c.name}

                </button>

              ))}

            </div>



            {r.categories.filter(c => c.id === activeCat).map((cat) => (

              <MenuCategoryBlock key={cat.id} category={cat} />

            ))}



            {r.categories.length === 0 && <p className="text-ink-muted text-center py-16">Menu coming soon.</p>}

          </div>

        )}



        {view === "pay" && (

          <div className="animate-fade-in max-w-[520px]">

            <h2 className="font-display text-[2rem] text-ink tracking-tight mb-1">Pay {r.name}</h2>

            <p className="text-[0.9rem] text-ink-muted mb-7 leading-relaxed">Pay directly to the restaurant&apos;s UPI account. No extra charges.</p>



            {!r.upiId ? (

              <div className="bg-white border border-line rounded-2xl p-6 text-center text-ink-muted">

                <p className="font-medium text-ink mb-1">UPI not configured yet</p>

                <p className="text-sm">Please ask the staff for the payment QR.</p>

              </div>

            ) : (

              <div className="bg-white border border-line rounded-2xl p-6">

                <div className="bg-brand-pale border border-[#d3e6dc] rounded-xl p-4 mb-5">

                  <p className="text-[0.72rem] font-semibold tracking-[0.1em] uppercase text-brand mb-1">Paying to</p>

                  <p className="font-semibold text-ink text-[1.05rem]">{r.upiName || r.name}</p>

                  <p className="text-[0.82rem] text-ink-muted mt-0.5 font-mono">{r.upiId}</p>

                </div>



                <label className="label" htmlFor="amount">Amount (optional)</label>

                <div className="relative mb-5">

                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted font-medium">₹</span>

                  <input id="amount" type="number" min="1" step="1" inputMode="numeric" placeholder="Enter amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="input pl-9" />

                </div>



                <a href={upiLink} className="btn btn-primary w-full py-4 text-[1rem]">

                  <IconRupee />

                  Open UPI app to pay

                </a>

                <p className="text-[0.75rem] text-ink-muted mt-4 leading-relaxed text-center">

                  This will open Google Pay, PhonePe, Paytm, or another UPI app on your phone. Payment goes directly to the restaurant.

                </p>



                <div className="mt-6 pt-5 border-t border-line">

                  <p className="text-[0.78rem] text-ink-muted leading-relaxed">

                    <span className="font-medium text-ink">On a desktop?</span> Ask the staff for the printed QR stand, or scan it with your phone&apos;s camera.

                  </p>

                </div>

              </div>

            )}

          </div>

        )}



        {view === "feedback" && (

          <div className="animate-fade-in max-w-[520px]">

            <h2 className="font-display text-[2rem] text-ink tracking-tight mb-1">Give feedback</h2>

            <p className="text-[0.9rem] text-ink-muted mb-7 leading-relaxed">Share feedback about a dish or your experience. The restaurant owner can see this.</p>



            <div className="bg-white border border-line rounded-2xl p-6">

              {feedbackStatus === "sent" ? (

                <div className="text-center py-6">

                  <div className="w-14 h-14 rounded-full bg-brand-pale text-brand flex items-center justify-center mx-auto mb-4">

                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>

                  </div>

                  <p className="font-display text-[1.5rem] text-ink mb-1">Thank you</p>

                  <p className="text-[0.9rem] text-ink-muted mb-6">Your feedback was sent to the restaurant.</p>

                  <button onClick={() => { setFeedbackStatus("idle"); setView("home"); }} className="btn btn-outline">Back to home</button>

                </div>

              ) : (

                <>

                  <div className="field">
                    <label className="label" htmlFor="fb-item-search">Item (optional)</label>
                    <input id="fb-item-search" className="input" placeholder="Search item..." value={feedbackItemQuery} onChange={(e) => setFeedbackItemQuery(e.target.value)} />
                    <div className="mt-2 border border-line rounded-xl overflow-hidden max-h-52 overflow-y-auto bg-white">
                      <button type="button" onClick={() => setFeedbackItem(" ".trim())} className={`w-full text-left px-3 py-2.5 text-[0.84rem] border-b border-line last:border-b-0 ${feedbackItem === "" ? "bg-brand-pale text-brand font-medium" : "text-ink hover:bg-paper"}`}>General feedback</button>
                      {filteredMenuItems.map((m) => (
                        <button key={m.id} type="button" onClick={() => setFeedbackItem(m.id)} className={`w-full text-left px-3 py-2.5 text-[0.84rem] border-b border-line last:border-b-0 ${feedbackItem === m.id ? "bg-brand-pale text-brand font-medium" : "text-ink hover:bg-paper"}`}>
                          <span>{m.name}</span> <span className="text-ink-muted">({m.category})</span>
                        </button>
                      ))}
                      {feedbackItemQuery.trim() && filteredMenuItems.length === 0 && <p className="px-3 py-2.5 text-[0.8rem] text-ink-muted">No matching item.</p>}
                    </div>
                  </div>

                  <div className="field">

                    <p className="label">Rating</p>

                    <div className="flex items-center gap-2">

                      {[1,2,3,4,5].map((n) => (

                        <button key={n} type="button" onClick={() => setFeedbackRating(n)} className={`w-10 h-10 rounded-lg border text-[1rem] ${feedbackRating >= n ? "bg-[#fdf3e0] border-[#f1d38a] text-[#c98a12]" : "bg-white border-line text-ink-muted"}`} aria-label={`${n} star`}>{String.fromCharCode(9733)}</button>

                      ))}

                      <span className="text-[0.82rem] text-ink-muted ml-1">{feedbackRating}/5</span>

                    </div>

                  </div>

                  <div className="field">

                    <label className="label" htmlFor="fb-msg">Message</label>

                    <textarea id="fb-msg" className="input min-h-[110px] resize-y" placeholder="e.g. Loved the Vennela, but it was a bit too spicy..." value={feedbackMsg} onChange={(e) => setFeedbackMsg(e.target.value)} />

                  </div>

                  {feedbackError && <p className="text-[0.85rem] text-[#b83d2e] mb-4">{feedbackError}</p>}

                  <button onClick={submitFeedback} disabled={feedbackStatus === "sending"} className="btn btn-primary w-full py-3.5 disabled:opacity-60">

                    <IconFeedback />

                    {feedbackStatus === "sending" ? "Sending..." : "Send feedback"}

                  </button>

                </>

              )}

            </div>

          </div>

        )}



        {view === "call" && (

          <div className="animate-fade-in max-w-[520px]">

            <h2 className="font-display text-[2rem] text-ink tracking-tight mb-1">Call a waiter</h2>

            <p className="text-[0.9rem] text-ink-muted mb-7 leading-relaxed">We&apos;ll notify the staff right away.</p>



            <div className="bg-white border border-line rounded-2xl p-6">

              {callStatus === "sent" ? (

                <div className="text-center py-6">

                  <div className="w-14 h-14 rounded-full bg-brand-pale text-brand flex items-center justify-center mx-auto mb-4">

                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>

                  </div>

                  <p className="font-display text-[1.5rem] text-ink mb-1">Staff notified</p>

                  <p className="text-[0.9rem] text-ink-muted mb-6">Someone will be with you shortly.</p>

                  <button onClick={() => { setCallStatus("idle"); setView("home"); }} className="btn btn-outline">Back to home</button>

                </div>

              ) : (

                <>

                  <div className="field">

                    <label className="label" htmlFor="table">Table number{!table && " (optional)"}</label>

                    <input id="table" className={`input ${table ? "bg-[#f5faf8] text-ink-muted" : ""}`} placeholder="e.g. 4" value={tableInput} readOnly={!!table} onChange={(e) => setTableInput(e.target.value)} />

                    {table && <p className="text-[0.74rem] text-ink-muted mt-1.5">Set automatically from your table&apos;s QR code.</p>}

                  </div>

                  <div className="field">

                    <label className="label" htmlFor="note">What do you need? (optional)</label>

                    <textarea id="note" className="input min-h-[100px] resize-y" placeholder="e.g. Water, bill please, extra spoon..." value={note} onChange={(e) => setNote(e.target.value)} />

                  </div>

                  {callStatus === "error" && <p className="text-[0.85rem] text-[#b83d2e] mb-4">Something went wrong. Please try again or wave to a staff member.</p>}

                  <button onClick={placeCall} disabled={callStatus === "sending"} className="btn btn-primary w-full py-3.5 disabled:opacity-60">

                    <IconBell />

                    {callStatus === "sending" ? "Notifying staff..." : "Call waiter"}

                  </button>

                </>

              )}

            </div>

          </div>

        )}

      </div>

    </div>

  );

}



function MenuCategoryBlock({ category }: { category: MenuCategory }) {

  if (category.items.length === 0) {

    return <div className="bg-white border border-line rounded-2xl p-8 text-center text-ink-muted text-[0.9rem]">No items in this category yet.</div>;

  }

  return (

    <div className="space-y-4">

      {category.items.map((item) => (

        <div key={item.id} className={`bg-white border border-line rounded-2xl p-4 flex gap-4 ${!item.available ? "opacity-60" : ""}`}>

          <div className="flex-1 min-w-0">

            <div className="flex items-start gap-2 mb-1">

              <span className={`mt-1.5 inline-block w-3 h-3 rounded-full shrink-0 ${item.isVeg ? "bg-green-600" : "bg-[#c0392b]"}`} title={item.isVeg ? "Veg" : "Non-veg"} aria-label={item.isVeg ? "Veg" : "Non-veg"} />

              <div className="min-w-0">

                <div className="flex items-center gap-2 flex-wrap">

                  <h3 className="font-semibold text-[0.98rem] text-ink leading-snug">{item.name}</h3>

                  {!item.available && <span className="text-[0.65rem] font-semibold tracking-wide uppercase bg-[#eef3f0] text-ink-muted px-2 py-0.5 rounded-full">Unavailable</span>}

                </div>

                {item.description && <p className="text-[0.8rem] text-ink-muted mt-1 leading-relaxed">{item.description}</p>}

                <p className="mt-2.5 font-semibold text-[0.95rem] text-ink">{formatInr(item.price)}</p>

              </div>

            </div>

          </div>

          {item.image && (

            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-paper-warm shrink-0 border border-line">

              {/* eslint-disable-next-line @next/next/no-img-element */}

              <img src={item.image} alt={item.name} className="w-full h-full object-cover" loading="lazy" onError={(e) => { const box = e.currentTarget.parentElement; if (box) box.style.display = "none"; }} />

            </div>

          )}

        </div>

      ))}

    </div>

  );

}


"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Restaurant, MenuCategory, MenuItem, Special } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

type RestaurantSummary = { id: string; slug: string; name: string; phone: string; createdAt: string };

const ADMIN_KEY_STORAGE = "qrserve_admin_key";

function makeLocalId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function DashboardPage() {
  const [stage, setStage] = useState<"loading" | "admin-login" | "owner-login" | "pick" | "pin" | "ready">("loading");
  const [restaurants, setRestaurants] = useState<RestaurantSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [ownerSlug, setOwnerSlug] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [adminInput, setAdminInput] = useState("");
  const [pin, setPin] = useState("");
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [tab, setTab] = useState<"overview" | "menu" | "specials" | "settings" | "calls">("overview");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [newlyCreated, setNewlyCreated] = useState(false);
  const [initialTableCount, setInitialTableCount] = useState<number>(10);


  const loginWithCredentials = useCallback(async (opts: { id?: string; slug?: string; credential: string }): Promise<boolean> => {
    const res = await fetch("/api/restaurants", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: opts.id || "", slug: opts.slug || "", pin: opts.credential, patch: {} }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error === "Invalid PIN" ? "Wrong PIN. Please try again." : (data.error || "Could not log in."));
      return false;
    }
    setRestaurant(data.restaurant);
    setPin(opts.credential);
    localStorage.setItem("qrserve_restaurant_id", data.restaurant.id);
    localStorage.removeItem("qrserve_pin");
    setStage("ready");
    return true;
  }, []);

  const loadAdminRestaurants = useCallback(async (key: string): Promise<boolean> => {
    const res = await fetch("/api/restaurants", { headers: { "x-admin-key": key } });
    if (!res.ok) return false;
    const data = await res.json();
    setRestaurants(data.restaurants || []);
    return true;
  }, []);

  useEffect(() => {
    const init = async () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("new") === "1") setNewlyCreated(true);
      const tParam = Number(params.get("tables"));
      if (Number.isFinite(tParam) && tParam >= 1) {
        setInitialTableCount(Math.max(1, Math.min(200, Math.round(tParam))));
      }
      const slugParam = (params.get("r") || "").trim();
      const pinParam = (params.get("pin") || "").trim();
      const savedAdminKey = sessionStorage.getItem(ADMIN_KEY_STORAGE) || "";

      if (savedAdminKey && (await loadAdminRestaurants(savedAdminKey))) {
        setAdminKey(savedAdminKey);
        setPin(savedAdminKey);
        if (slugParam) {
          const listRes = await fetch("/api/restaurants", { headers: { "x-admin-key": savedAdminKey } });
          const listData = await listRes.json();
          const found = ((listData.restaurants || []) as RestaurantSummary[]).find((x) => x.slug === slugParam);
          if (found && (await loginWithCredentials({ id: found.id, credential: savedAdminKey }))) return;
        }
        setStage("pick");
        return;
      }

      if (slugParam) {
        setOwnerSlug(slugParam);
        if (pinParam) {
          const ok = await loginWithCredentials({ slug: slugParam, credential: pinParam });
          if (ok) {
            window.history.replaceState({}, "", `/dashboard?r=${encodeURIComponent(slugParam)}`);
            return;
          }
        }
        setStage("pin");
        return;
      }
      setStage("admin-login");
    };
    init().catch(() => setStage("admin-login"));
  }, [loadAdminRestaurants, loginWithCredentials]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const key = adminInput.trim();
    if (!key) { setError("Enter admin password."); return; }
    const ok = await loadAdminRestaurants(key);
    if (!ok) { setError("Wrong admin password."); return; }
    sessionStorage.setItem(ADMIN_KEY_STORAGE, key);
    setAdminKey(key);
    setPin(key);
    setAdminInput("");
    setStage("pick");
  };

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const slug = ownerSlug.trim().replace(/^.*\/r\//, "").replace(/^\/+/, "").replace(/\/+$/, "");
    if (!slug) { setError("Enter restaurant link or slug."); return; }
    if (pin.length !== 4) { setError("Enter your 4-digit PIN."); return; }
    await loginWithCredentials({ slug, credential: pin });
  };

  const handlePick = (id: string) => {
    setSelectedId(id);
    setError("");
    loginWithCredentials({ id, credential: adminKey });
  };

  const refresh = async () => {
    if (!restaurant) return;
    const res = await fetch(`/api/restaurants?id=${encodeURIComponent(restaurant.id)}`, {
      headers: { "x-owner-pin": pin, "x-admin-key": adminKey || pin },
    });
    const data = await res.json();
    if (res.ok) setRestaurant(data.restaurant);
  };

  const savePatch = async (patch: Partial<Restaurant>, quiet = false) => {
    if (!restaurant) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/restaurants", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: restaurant.id, pin, patch }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setRestaurant(data.restaurant);
      if (!quiet) { setNotice("Saved."); setTimeout(() => setNotice(""), 2000); }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const publicUrl = useMemo(() => {
    if (!restaurant) return "";
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/r/${restaurant.slug}`;
  }, [restaurant]);

  useEffect(() => {
    if (!publicUrl) return;
    let cancelled = false;
    import("qrcode").then((QRCode) => {
      QRCode.toDataURL(publicUrl, { width: 560, margin: 2, color: { dark: "#1a2e25", light: "#ffffff" } }).then((url: string) => {
        if (!cancelled) setQrDataUrl(url);
      });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [publicUrl]);

  const logout = () => {
    sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    localStorage.removeItem("qrserve_pin");
    localStorage.removeItem("qrserve_restaurant_id");
    setRestaurant(null);
    setPin("");
    setAdminKey("");
    setRestaurants([]);
    setOwnerSlug("");
    setStage("admin-login");
  };

  if (stage === "loading") {
    return <div className="min-h-screen bg-paper flex items-center justify-center text-ink-muted">Loading...</div>;
  }

  if (stage !== "ready") {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <header className="border-b border-line bg-white/90">
          <div className="container-page h-[68px] flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-[9px] bg-brand text-white">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h2v2h-2zM17 17h4v4h-4z" /></svg>
              </span>
              <span className="font-display text-[1.45rem] tracking-tight text-ink">QRServe</span>
            </Link>
            <Link href="/" className="text-[0.9rem] text-ink-muted hover:text-ink">Home</Link>
          </div>
        </header>
        <main className="container-page py-14">
          <div className="max-w-[520px] mx-auto">
            <p className="text-[0.8rem] font-semibold tracking-[0.12em] uppercase text-brand mb-4">Dashboard</p>
            <h1 className="font-display text-[2rem] md:text-[2.4rem] leading-[1.1] tracking-tight text-ink mb-3">Sign in to continue.</h1>
            <p className="text-ink-muted mb-8 leading-relaxed text-[0.92rem]">Dashboards require admin login or a restaurant PIN provided by admin.</p>

            {error && <div className="mb-4 bg-[#fdeeed] border border-[#f5dada] text-[#b83d2e] rounded-lg px-4 py-3 text-[0.88rem]">{error}</div>}

            {stage === "admin-login" && (
              <form onSubmit={handleAdminLogin} className="bg-white border border-line rounded-2xl p-6">
                <p className="font-medium text-ink mb-1">Admin login</p>
                <p className="text-[0.84rem] text-ink-muted mb-5">Enter the admin password to open dashboards.</p>
                <div className="field">
                  <label className="label" htmlFor="adminPass">Admin password</label>
                  <input id="adminPass" type="password" className="input" value={adminInput} onChange={(e) => setAdminInput(e.target.value)} placeholder="1234" autoFocus required />
                </div>
                <button type="submit" className="btn btn-primary w-full">Open admin dashboard</button>
                <div className="mt-4 text-center">
                  <button type="button" onClick={() => { setStage("owner-login"); setError(""); }} className="text-[0.84rem] text-ink-muted hover:text-ink underline">Log in as restaurant owner with PIN</button>
                </div>
              </form>
            )}

            {stage === "owner-login" && (
              <form onSubmit={handleOwnerLogin} className="bg-white border border-line rounded-2xl p-6">
                <p className="font-medium text-ink mb-1">Owner login</p>
                <p className="text-[0.84rem] text-ink-muted mb-5">Enter the restaurant link and PIN shared by admin.</p>
                <div className="field">
                  <label className="label" htmlFor="ownerSlug">Restaurant link or name slug</label>
                  <input id="ownerSlug" className="input" value={ownerSlug} onChange={(e) => setOwnerSlug(e.target.value)} placeholder="1234" required />
                </div>
                <div className="field">
                  <label className="label" htmlFor="ownerPinInput">PIN</label>
                  <input id="ownerPinInput" className="input max-w-[180px] tracking-[0.3em] font-mono" inputMode="numeric" pattern="\d{4}" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="1234" required />
                </div>
                <button type="submit" className="btn btn-primary w-full">Log in</button>
                <div className="mt-4 text-center">
                  <button type="button" onClick={() => { setStage("admin-login"); setPin(""); setError(""); }} className="text-[0.84rem] text-ink-muted hover:text-ink underline">Admin login</button>
                </div>
              </form>
            )}

            {stage === "pin" && (
              <form onSubmit={(e) => { e.preventDefault(); handleOwnerLogin(e); }} className="bg-white border border-line rounded-2xl p-6">
                <p className="font-medium text-ink mb-1">Restaurant: /{ownerSlug}</p>
                <p className="text-[0.82rem] text-ink-muted mb-5">Enter the 4-digit PIN provided by admin.</p>
                <div className="field">
                  <label className="label" htmlFor="pin">PIN</label>
                  <input id="pin" className="input max-w-[200px] tracking-[0.3em] font-mono" inputMode="numeric" pattern="\d{4}" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="1234" autoFocus required />
                </div>
                <button type="submit" className="btn btn-primary">Open dashboard</button>
              </form>
            )}

            {stage === "pick" && (
              <div className="bg-white border border-line rounded-2xl p-6">
                <p className="font-medium text-ink mb-3">Select a restaurant to manage (Admin)</p>
                <div className="space-y-2">
                  {restaurants.map((r) => (
                    <button key={r.id} onClick={() => handlePick(r.id)} className="w-full text-left px-4 py-3.5 rounded-xl border border-line hover:border-[#b9cfc3] hover:bg-brand-pale/40 transition-colors flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-ink">{r.name}</p>
                        <p className="text-[0.78rem] text-ink-muted mt-0.5">/{r.slug}</p>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex justify-between items-center">
                  <Link href="/admin" className="text-[0.84rem] text-brand hover:underline">Go to approvals</Link>
                  <button onClick={logout} className="text-[0.84rem] text-ink-muted hover:text-ink">Log out</button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  if (!restaurant) return null;

  const pendingCalls = restaurant.calls.filter((c) => c.status === "pending");
  const rStatus = restaurant.status || "approved";

  return (
    <div className="min-h-screen bg-[#f6faf8] text-ink">
      <header className="bg-white border-b border-line sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-5 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="inline-flex items-center justify-center w-8 h-8 rounded-[9px] bg-brand text-white shrink-0">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h2v2h-2zM17 17h4v4h-4z" /></svg>
            </Link>
            <div className="min-w-0">
              <p className="font-semibold text-[0.95rem] text-ink truncate leading-tight">{restaurant.name}</p>
              <p className="text-[0.72rem] text-ink-muted truncate">/r/{restaurant.slug}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {adminKey && <Link href="/admin" className="btn btn-ghost text-[0.84rem] hidden sm:inline-flex shrink-0 whitespace-nowrap">Approvals</Link>}
            <a href={`/r/${restaurant.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline py-2 px-4 text-[0.84rem] shrink-0 whitespace-nowrap">View live page</a>
            <button onClick={logout} className="btn btn-ghost text-[0.84rem] shrink-0 whitespace-nowrap">Log out</button>
          </div>
        </div>
      </header>

      <div className="max-w-[1280px] mx-auto px-5 py-6">
        {rStatus !== "approved" && (
          <div className={`mb-5 rounded-xl px-5 py-4 border ${rStatus === "pending" ? "bg-[#fdf3e0] border-[#f1dfb9] text-[#7d520d]" : "bg-[#fdeeed] border-[#f5dada] text-[#9c3325]"}`}>
            <p className="font-semibold text-[0.95rem]">{rStatus === "pending" ? "Pending admin approval" : "Restaurant not public"}</p>
            <p className="text-[0.85rem] mt-0.5 leading-relaxed">The public QR page is only visible once this restaurant is approved by admin.</p>
          </div>
        )}
        {newlyCreated && rStatus === "approved" && (
          <div className="mb-5 bg-brand-pale border border-[#cfe3d8] text-brand rounded-xl px-5 py-4 flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-[0.95rem]">Your restaurant is live.</p>
              <p className="text-[0.84rem] text-[#2f6a58] mt-0.5">Add your menu items, then download and print a QR code for each table from the Table QR codes section below.</p>
            </div>
            <button onClick={() => setNewlyCreated(false)} className="text-brand/70 hover:text-brand text-sm">Dismiss</button>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1 mb-6">
          {([
            ["overview", "Overview"],
            ["menu", "Menu"],
            ["specials", "Today\'s specials"],
            ["calls", `Waiter calls${pendingCalls.length ? ` (${pendingCalls.length})` : ""}`],
            ["settings", "Settings"],
          ] as const).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`px-4 py-2.5 rounded-lg text-[0.86rem] font-semibold whitespace-nowrap transition-colors ${tab === k ? "bg-ink text-white" : "bg-white text-ink-muted border border-line hover:text-ink"}`}>
              {label}
            </button>
          ))}
        </div>

        {error && <div className="mb-4 bg-[#fdeeed] border border-[#f5dada] text-[#b83d2e] rounded-lg px-4 py-3 text-[0.88rem]">{error}</div>}
        {notice && <div className="mb-4 bg-brand-pale border border-[#cfe3d8] text-brand rounded-lg px-4 py-3 text-[0.88rem]">{notice}</div>}

        {tab === "overview" && <OverviewTab restaurant={restaurant} publicUrl={publicUrl} qrDataUrl={qrDataUrl} initialTableCount={initialTableCount} onRefresh={refresh} />}
        {tab === "menu" && <MenuTab restaurant={restaurant} pin={pin} onSaved={setRestaurant} setError={setError} setNotice={setNotice} setSaving={setSaving} saving={saving} />}
        {tab === "specials" && <SpecialsTab restaurant={restaurant} onSave={(specials) => savePatch({ specials })} saving={saving} />}
        {tab === "calls" && <CallsTab restaurant={restaurant} pin={pin} onRefresh={refresh} />}
        {tab === "settings" && <SettingsTab restaurant={restaurant} onSave={(patch) => savePatch(patch)} saving={saving} />}
      </div>
    </div>
  );
}

function OverviewTab({ restaurant: r, publicUrl, qrDataUrl, initialTableCount, onRefresh }: { restaurant: Restaurant; publicUrl: string; qrDataUrl: string; initialTableCount: number; onRefresh: () => void }) {
  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `${r.slug}-qrserve-qr.png`;
    a.click();
  };
  const copyLink = async () => {
    await navigator.clipboard.writeText(publicUrl);
  };

  return (
    <div className="space-y-6">
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 min-w-0 space-y-6">
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { label: "QR scans", value: r.scanCount || 0, note: "Total scans tracked" },
            { label: "Menu views", value: r.menuViewCount || 0, note: "Opened the menu" },
            { label: "Menu items", value: r.categories.reduce((a, c) => a + c.items.length, 0), note: `Across ${r.categories.length} categories` },
          ].map((s) => (
            <div key={s.label} className="bg-white border border-line rounded-2xl p-5">
              <p className="text-[0.78rem] font-semibold tracking-[0.06em] uppercase text-ink-muted mb-2">{s.label}</p>
              <p className="font-display text-[2.2rem] text-ink leading-none">{s.value}</p>
              <p className="text-[0.75rem] text-ink-muted mt-2">{s.note}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-line rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-[1.4rem] text-ink">Your public page</h2>
              <p className="text-[0.85rem] text-ink-muted mt-1">This is what customers see when they scan your QR.</p>
            </div>
            <button onClick={onRefresh} className="btn btn-ghost text-[0.82rem]">Refresh</button>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <div className="flex-1 bg-paper-warm border border-line rounded-lg px-4 py-3 text-[0.86rem] text-ink-muted font-mono break-all">{publicUrl}</div>
            <button onClick={copyLink} className="btn btn-outline py-2.5 px-4 text-[0.84rem]">Copy link</button>
          </div>
          <div className="mt-5 grid sm:grid-cols-2 gap-3 text-[0.86rem]">
            <div className="p-4 rounded-xl bg-[#f7faf8] border border-line">
              <p className="text-ink-muted text-[0.75rem] uppercase tracking-wide font-semibold mb-1">UPI ID</p>
              <p className="text-ink font-mono">{r.upiId || <span className="text-[#b83d2e] font-sans">Not set</span>}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#f7faf8] border border-line">
              <p className="text-ink-muted text-[0.75rem] uppercase tracking-wide font-semibold mb-1">Google review link</p>
              <p className="text-ink truncate">{r.googleReviewUrl ? <a href={r.googleReviewUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline">{r.googleReviewUrl}</a> : <span className="text-[#b07a2e]">Not set</span>}</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-line rounded-2xl p-6">
          <h2 className="font-display text-[1.4rem] text-ink mb-1">Quick checklist</h2>
          <p className="text-[0.85rem] text-ink-muted mb-5">A few things to finish before you print your QR.</p>
          <div className="space-y-3">
            {[
              { ok: r.categories.some((c) => c.items.length > 0), label: "Add at least one menu item" },
              { ok: !!r.upiId, label: "Add your UPI ID" },
              { ok: !!r.googleReviewUrl, label: "Add your Google review link" },
              { ok: !!r.address, label: "Add your address & hours" },
              { ok: r.specials.length > 0, label: "Add a today's special (optional)" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 text-[0.9rem]">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${item.ok ? "bg-brand-pale text-brand" : "bg-[#e8f1ec] text-ink-muted/50"}`}>
                  {item.ok ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg> : <span className="w-1.5 h-1.5 rounded-full bg-[#cfc6b8]" />}
                </span>
                <span className={item.ok ? "text-ink-muted line-through decoration-line" : "text-ink"}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 min-w-0">
        <div className="bg-white border border-line rounded-2xl p-4 sm:p-6 sticky top-[92px]">
          <h2 className="font-display text-[1.4rem] text-ink mb-1">Main / counter QR</h2>
          <p className="text-[0.85rem] text-ink-muted mb-5">A general QR for your counter or window. For individual tables, download table QRs below.</p>
          <div className="bg-[#f6fbf9] border border-line rounded-2xl p-4 sm:p-6 flex flex-col items-center">
            <div className="bg-white p-3 sm:p-4 rounded-xl border border-line shadow-sm w-full max-w-[244px]">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrDataUrl} alt={`QR code for ${r.name}`} className="w-full aspect-square h-auto block" />
              ) : (
                <div className="w-full aspect-square bg-paper-warm rounded-lg animate-pulse" />
              )}
            </div>
            <p className="font-display text-[1.35rem] text-ink mt-5">{r.name}</p>
            <p className="text-[0.75rem] text-ink-muted mt-1">Scan to view menu, reviews &amp; pay</p>
            <div className="mt-5 flex gap-3 w-full">
              <button onClick={downloadQr} disabled={!qrDataUrl} className="btn btn-primary flex-1 min-w-0 py-2.5 px-3 text-[0.86rem] disabled:opacity-60">Download QR</button>
              <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline flex-1 min-w-0 py-2.5 px-3 text-[0.86rem]">Open page</a>
            </div>
          </div>
        </div>
      </div>
    </div>
    <TableQrs slug={r.slug} name={r.name} baseUrl={publicUrl} initialCount={initialTableCount} />
    </div>
  );
}

function TableQrs({ slug, name, baseUrl, initialCount }: { slug: string; name: string; baseUrl: string; initialCount: number }) {
  const [count, setCount] = useState<number>(initialCount);
  const [qrs, setQrs] = useState<Record<number, string>>({});
  const [copied, setCopied] = useState<number | null>(null);

  useEffect(() => {
    if (!baseUrl) return;
    let cancelled = false;
    import("qrcode").then(async (QRCode) => {
      const next: Record<number, string> = {};
      for (let i = 1; i <= count; i++) {
        next[i] = await QRCode.toDataURL(`${baseUrl}?t=${i}`, { width: 420, margin: 2, color: { dark: "#1a2e25", light: "#ffffff" } });
      }
      if (!cancelled) setQrs(next);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [baseUrl, count]);

  const downloadOne = (t: number) => {
    const url = qrs[t];
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-table-${t}-qr.png`;
    a.click();
  };

  const downloadAll = () => {
    let delay = 0;
    for (let t = 1; t <= count; t++) {
      setTimeout(() => downloadOne(t), delay);
      delay += 350;
    }
  };

  const copyTableLink = async (t: number) => {
    await navigator.clipboard.writeText(`${baseUrl}?t=${t}`);
    setCopied(t);
    setTimeout(() => setCopied((c) => (c === t ? null : c)), 1500);
  };

  return (
    <div className="bg-white border border-line rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-[1.5rem] text-ink">Table QR codes</h2>
          <p className="text-[0.86rem] text-ink-muted mt-1">One QR per table. Each links to <span className="font-mono text-[0.8rem]">/r/{slug}?t=table</span>, so &quot;Call Waiter&quot; automatically knows which table called.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-[0.85rem] text-ink-muted flex items-center gap-2">
            Tables:
            <input type="number" min={1} max={200} value={count} onChange={(e) => setCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))} className="input w-[84px] py-2 px-3 text-center" />
          </label>
          <button onClick={downloadAll} className="btn btn-primary py-2.5 px-4 text-[0.86rem]">Download all</button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: count }, (_, idx) => idx + 1).map((t) => (
          <div key={t} className="border border-line rounded-xl p-4 flex flex-col items-center bg-[#fafcfb] min-w-0">
            <div className="bg-white p-2.5 rounded-lg border border-line w-full max-w-[172px]">
              {qrs[t] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrs[t]} alt={`QR code for Table ${t} at ${name}`} className="w-full aspect-square h-auto block" />
              ) : (
                <div className="w-full aspect-square bg-paper-warm rounded animate-pulse" />
              )}
            </div>
            <p className="font-display text-[1.25rem] text-ink mt-3">Table {t}</p>
            <p className="text-[0.7rem] text-ink-muted font-mono truncate max-w-full mt-0.5">?t={t}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 w-full">
              <button onClick={() => downloadOne(t)} disabled={!qrs[t]} className="btn btn-primary py-2 px-3 text-[0.78rem] flex-1 disabled:opacity-60">Download</button>
              <button onClick={() => copyTableLink(t)} className="btn btn-outline py-2 px-3 text-[0.78rem] flex-1">{copied === t ? "Copied!" : "Copy link"}</button>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[0.78rem] text-ink-muted mt-5 leading-relaxed">Tip: print each QR on its own stand or sticker labeled with the table number, and place it on that table. Menu edits and UPI updates work for all tables automatically.</p>
    </div>
  );
}

function compressImage(file: File): Promise<File> {
  return new Promise((resolve) => {
    try {
      if (file.size < 250 * 1024 && /^image\/(jpeg|png|webp)$/.test(file.type)) {
        resolve(file);
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        try {
          const maxDim = 1200;
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;
          if (!width || !height) { resolve(file); return; }
          if (width > maxDim || height > maxDim) {
            const scale = maxDim / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) { resolve(file); return; }
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            if (blob && blob.size > 0) resolve(new File([blob], "photo.jpg", { type: "image/jpeg" }));
            else resolve(file);
          }, "image/jpeg", 0.85);
        } catch {
          resolve(file);
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    } catch {
      resolve(file);
    }
  });
}

function MenuTab({ restaurant, pin, onSaved, setError, setNotice, setSaving, saving }: { restaurant: Restaurant; pin: string; onSaved: (r: Restaurant) => void; setError: (s: string) => void; setNotice: (s: string) => void; setSaving: (b: boolean) => void; saving: boolean }) {
  const [categories, setCategories] = useState<MenuCategory[]>(restaurant.categories);
  const [newCatName, setNewCatName] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const uploadImage = async (catId: string, itemId: string, rawFile: File) => {
    setUploadingId(itemId);
    setError("");
    try {
      const prepared = await compressImage(rawFile);
      const fd = new FormData();
      fd.append("file", prepared);
      fd.append("restaurantId", restaurant.id);
      fd.append("pin", pin);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "Photo upload failed. Please try again.");
      updateItem(catId, itemId, { image: data.url });
      setNotice("Photo uploaded. Click \"Save menu\" to publish it to your menu.");
      setTimeout(() => setNotice(""), 4000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Photo upload failed. Please try again.");
    } finally {
      setUploadingId(null);
    }
  };
  const [lastSynced, setLastSynced] = useState(restaurant.categories);
  if (restaurant.categories !== lastSynced) {
    setLastSynced(restaurant.categories);
    setCategories(restaurant.categories);
  }

  const persist = async (next: MenuCategory[]) => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/restaurants", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: restaurant.id, pin, patch: { categories: next } }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      onSaved(data.restaurant);
      setCategories(data.restaurant.categories);
      setNotice("Menu saved.");
      setTimeout(() => setNotice(""), 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    const next = [...categories, { id: makeLocalId("c"), name, items: [] }];
    setCategories(next);
    setNewCatName("");
    persist(next);
  };

  const renameCategory = (id: string, name: string) => {
    setCategories((prev) => prev.map((c) => c.id === id ? { ...c, name } : c));
  };

  const deleteCategory = (id: string) => {
    const next = categories.filter((c) => c.id !== id);
    setCategories(next);
    persist(next);
  };

  const addItem = (catId: string) => {
    const next = categories.map((c) => c.id === catId ? { ...c, items: [...c.items, { id: makeLocalId("i"), name: "", description: "", price: 0, image: "", available: true, isVeg: true }] } : c);
    setCategories(next);
  };

  const updateItem = (catId: string, itemId: string, patch: Partial<MenuItem>) => {
    setCategories((prev) => prev.map((c) => c.id === catId ? { ...c, items: c.items.map((i) => i.id === itemId ? { ...i, ...patch } : i) } : c));
  };

  const deleteItem = (catId: string, itemId: string) => {
    const next = categories.map((c) => c.id === catId ? { ...c, items: c.items.filter((i) => i.id !== itemId) } : c);
    setCategories(next);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-line rounded-2xl p-6 flex flex-col sm:flex-row sm:items-end gap-4 justify-between">
        <div>
          <h2 className="font-display text-[1.5rem] text-ink">Menu</h2>
          <p className="text-[0.86rem] text-ink-muted mt-1">Add categories and items. Changes go live when you hit Save menu.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <input className="input sm:w-[240px]" placeholder="Category name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
          <button onClick={addCategory} className="btn btn-outline py-2.5 px-4 shrink-0">Add category</button>
        </div>
      </div>

      {categories.length === 0 && (
        <div className="bg-white border border-line rounded-2xl p-10 text-center text-ink-muted">
          <p className="font-medium text-ink mb-1">No categories yet</p>
          <p className="text-[0.9rem]">Add a category like &quot;Starters&quot; or &quot;Main Course&quot; to get started.</p>
        </div>
      )}

      {categories.map((cat) => (
        <div key={cat.id} className="bg-white border border-line rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-line bg-[#f7faf8] flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div className="flex items-center gap-3 flex-1">
              <input className="font-display text-[1.35rem] text-ink bg-transparent border-b border-transparent hover:border-brand/40 focus:border-brand outline-none w-full max-w-[360px] py-1" value={cat.name} onChange={(e) => renameCategory(cat.id, e.target.value)} />
              <span className="text-[0.75rem] text-ink-muted whitespace-nowrap">{cat.items.length} items</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => addItem(cat.id)} className="btn btn-ghost text-[0.82rem] text-brand hover:bg-brand-pale">+ Add item</button>
              <button onClick={() => deleteCategory(cat.id)} className="btn btn-ghost text-[0.82rem] text-[#b85a4a] hover:bg-[#fdeeed]">Delete category</button>
            </div>
          </div>
          <div className="divide-y divide-line">
            {cat.items.length === 0 && <div className="px-5 py-8 text-center text-[0.88rem] text-ink-muted">No items yet. <button onClick={() => addItem(cat.id)} className="text-brand hover:underline">Add your first item</button>.</div>}
            {cat.items.map((item) => (
              <div key={item.id} className="p-5 grid md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-5 min-w-0 space-y-3">
                  <div>
                    <label className="label">Item name</label>
                    <input className="input" value={item.name} onChange={(e) => updateItem(cat.id, item.id, { name: e.target.value })} placeholder="Item name" />
                  </div>
                  <div>
                    <label className="label">Description</label>
                    <input className="input" value={item.description} onChange={(e) => updateItem(cat.id, item.id, { description: e.target.value })} placeholder="Short description (optional)" />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="label">Price (₹)</label>
                  <input className="input" type="number" min="0" value={item.price} onChange={(e) => updateItem(cat.id, item.id, { price: Number(e.target.value) })} />
                </div>
                <div className="md:col-span-3 min-w-0">
                  <label className="label">Photo (optional)</label>
                  <div className="flex items-start gap-3">
                    {item.image ? (
                      <div className="w-16 h-16 rounded-xl overflow-hidden border border-line bg-paper-warm shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.image} alt={item.name || "Item photo"} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.opacity = "0"; }} />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl border border-dashed border-line bg-[#f7faf8] flex items-center justify-center text-[0.66rem] text-ink-muted text-center leading-tight px-1 shrink-0">No photo</div>
                    )}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className={`btn btn-outline py-1.5 px-3 text-[0.78rem] cursor-pointer ${uploadingId === item.id ? "opacity-60 pointer-events-none" : ""}`}>
                          {uploadingId === item.id ? "Uploading..." : item.image ? "Change" : "Upload photo"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif"
                            className="hidden"
                            disabled={uploadingId === item.id}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = "";
                              if (f) uploadImage(cat.id, item.id, f);
                            }}
                          />
                        </label>
                        {item.image && (
                          <button type="button" onClick={() => updateItem(cat.id, item.id, { image: "" })} className="text-[0.76rem] text-[#b85a4a] hover:underline py-1 px-1">Clear</button>
                        )}
                      </div>
                      <input className="input py-1.5 px-2.5 text-[0.78rem]" value={item.image} onChange={(e) => updateItem(cat.id, item.id, { image: e.target.value })} placeholder="Or paste image URL" aria-label="Image URL" />
                    </div>
                  </div>
                </div>
                <div className="md:col-span-2 flex flex-col gap-3">
                  <label className="label">Options</label>
                  <label className="inline-flex items-center gap-2 text-[0.84rem] text-ink-muted">
                    <input type="checkbox" checked={item.isVeg} onChange={(e) => updateItem(cat.id, item.id, { isVeg: e.target.checked })} className="accent-brand" /> Veg
                  </label>
                  <label className="inline-flex items-center gap-2 text-[0.84rem] text-ink-muted">
                    <input type="checkbox" checked={item.available} onChange={(e) => updateItem(cat.id, item.id, { available: e.target.checked })} className="accent-brand" /> Available
                  </label>
                  <button onClick={() => deleteItem(cat.id, item.id)} className="text-[0.8rem] text-[#b85a4a] hover:underline text-left py-2 -my-1">Remove</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="flex items-center gap-3">
        <button onClick={() => persist(categories)} disabled={saving} className="btn btn-primary px-6 disabled:opacity-60">{saving ? "Saving..." : "Save menu"}</button>
        <span className="text-[0.8rem] text-ink-muted">This updates your live menu immediately.</span>
      </div>
    </div>
  );
}

function SpecialsTab({ restaurant, onSave, saving }: { restaurant: Restaurant; onSave: (specials: Special[]) => void; saving: boolean }) {
  const [specials, setSpecials] = useState<Special[]>(restaurant.specials);
  const [lastSynced, setLastSynced] = useState(restaurant.specials);
  if (restaurant.specials !== lastSynced) {
    setLastSynced(restaurant.specials);
    setSpecials(restaurant.specials);
  }

  const update = (id: string, patch: Partial<Special>) => setSpecials((prev) => prev.map((s) => s.id === id ? { ...s, ...patch } : s));
  const add = () => setSpecials((prev) => [...prev, { id: makeLocalId("s"), name: "", price: 0, description: "" }]);
  const remove = (id: string) => setSpecials((prev) => prev.filter((s) => s.id !== id));

  return (
    <div className="max-w-[860px] space-y-6">
      <div className="bg-white border border-line rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-[1.5rem] text-ink">Today&apos;s specials</h2>
            <p className="text-[0.86rem] text-ink-muted mt-1">Highlight a dish or offer. These show up at the top of your customer page.</p>
          </div>
          <button onClick={add} className="btn btn-outline py-2.5 px-4 text-[0.84rem]">+ Add special</button>
        </div>

        {specials.length === 0 && (
          <div className="text-center py-10 border border-dashed border-line rounded-xl bg-[#f7faf8]">
            <p className="text-ink font-medium mb-1">No specials right now</p>
            <p className="text-[0.86rem] text-ink-muted mb-4">Add a special to draw attention to something you want to sell today.</p>
            <button onClick={add} className="btn btn-primary py-2.5 px-4 text-[0.84rem]">Add a special</button>
          </div>
        )}

        <div className="space-y-4">
          {specials.map((s) => (
            <div key={s.id} className="grid sm:grid-cols-12 gap-4 items-start border border-line rounded-xl p-4 bg-[#f7faf8]">
              <div className="sm:col-span-3 min-w-0">
                <label className="label">Name</label>
                <input className="input" value={s.name} onChange={(e) => update(s.id, { name: e.target.value })} placeholder="Dish name" />
              </div>
              <div className="sm:col-span-2 min-w-0">
                <label className="label">Price (₹)</label>
                <input className="input" type="number" min="0" value={s.price} onChange={(e) => update(s.id, { price: Number(e.target.value) })} />
              </div>
              <div className="sm:col-span-5 min-w-0">
                <label className="label">Description</label>
                <input className="input" value={s.description} onChange={(e) => update(s.id, { description: e.target.value })} placeholder="Short description" />
              </div>
              <div className="sm:col-span-2 flex sm:justify-end pt-6">
                <button onClick={() => remove(s.id)} className="text-[0.82rem] text-[#b85a4a] hover:underline py-1.5 px-2">Remove</button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button onClick={() => onSave(specials)} disabled={saving} className="btn btn-primary px-6 disabled:opacity-60">{saving ? "Saving..." : "Save specials"}</button>
        </div>
      </div>
    </div>
  );
}

function CallsTab({ restaurant, pin, onRefresh }: { restaurant: Restaurant; pin: string; onRefresh: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const pending = restaurant.calls.filter((c) => c.status === "pending");
  const done = restaurant.calls.filter((c) => c.status === "done");

  const resolve = async (callId: string) => {
    setBusy(callId);
    try {
      await fetch("/api/restaurants", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "resolveCall", restaurantId: restaurant.id, callId, pin }) });
      await onRefresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="max-w-[860px] space-y-6">
      <div className="bg-white border border-line rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-[1.5rem] text-ink">Waiter calls</h2>
            <p className="text-[0.86rem] text-ink-muted mt-1">When a customer taps &quot;Call Waiter&quot; on your page, it shows up here. Keep this tab open during service.</p>
          </div>
          <button onClick={onRefresh} className="btn btn-outline py-2.5 px-4 text-[0.84rem]">Refresh</button>
        </div>

        {restaurant.calls.length === 0 && (
          <div className="text-center py-10 border border-dashed border-line rounded-xl bg-[#f7faf8]">
            <p className="text-ink font-medium mb-1">No calls yet</p>
            <p className="text-[0.86rem] text-ink-muted">When customers request assistance, you&apos;ll see it here.</p>
          </div>
        )}

        {pending.length > 0 && (
          <div className="mb-6">
            <p className="text-[0.74rem] font-semibold tracking-[0.1em] uppercase text-[#9a6410] mb-3">Pending</p>
            <div className="space-y-3">
              {pending.map((c) => (
                <div key={c.id} className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#fdf8ee] border border-[#f1e2bf]">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-ink">Table {c.table || "—"}</p>
                      <span className="text-[0.72rem] text-ink-muted">{timeAgo(c.createdAt)}</span>
                    </div>
                    {c.note && <p className="text-[0.86rem] text-ink-muted mt-1">{c.note}</p>}
                  </div>
                  <button onClick={() => resolve(c.id)} disabled={busy === c.id} className="btn btn-primary py-2 px-4 text-[0.8rem] shrink-0 disabled:opacity-60">{busy === c.id ? "..." : "Mark done"}</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {done.length > 0 && (
          <div>
            <p className="text-[0.74rem] font-semibold tracking-[0.1em] uppercase text-ink-muted mb-3">Resolved</p>
            <div className="space-y-2">
              {done.slice(0, 10).map((c) => (
                <div key={c.id} className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#f7faf8] border border-line">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-ink-muted">Table {c.table || "—"}</p>
                      <span className="text-[0.72rem] text-ink-muted">{timeAgo(c.createdAt)}</span>
                    </div>
                    {c.note && <p className="text-[0.84rem] text-ink-muted mt-1">{c.note}</p>}
                  </div>
                  <span className="text-[0.72rem] font-semibold text-brand bg-brand-pale px-2.5 py-1 rounded-full">Done</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="text-[0.8rem] text-ink-muted">Note: calls appear when you refresh this page. For a busy service, keep this tab open and refresh periodically.</p>
    </div>
  );
}

function SettingsTab({ restaurant, onSave, saving }: { restaurant: Restaurant; onSave: (patch: Partial<Restaurant>) => void; saving: boolean }) {
  const [form, setForm] = useState({
    name: restaurant.name,
    tagline: restaurant.tagline,
    phone: restaurant.phone,
    address: restaurant.address,
    hours: restaurant.hours,
    googleReviewUrl: restaurant.googleReviewUrl,
    upiId: restaurant.upiId,
    upiName: restaurant.upiName,
    callWaiterEnabled: restaurant.callWaiterEnabled,
  });
  const [lastSynced, setLastSynced] = useState(restaurant);
  if (restaurant !== lastSynced) {
    setLastSynced(restaurant);
    setForm({
      name: restaurant.name,
      tagline: restaurant.tagline,
      phone: restaurant.phone,
      address: restaurant.address,
      hours: restaurant.hours,
      googleReviewUrl: restaurant.googleReviewUrl,
      upiId: restaurant.upiId,
      upiName: restaurant.upiName,
      callWaiterEnabled: restaurant.callWaiterEnabled,
    });
  }

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="max-w-[860px]">
      <div className="bg-white border border-line rounded-2xl p-6 md:p-8">
        <h2 className="font-display text-[1.5rem] text-ink mb-1">Restaurant settings</h2>
        <p className="text-[0.86rem] text-ink-muted mb-6">These details appear on your public QR page.</p>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="field">
            <label className="label">Restaurant name</label>
            <input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div className="field">
            <label className="label">Tagline</label>
            <input className="input" value={form.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="e.g. Fresh food. Honest prices." />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="field">
            <label className="label">Phone</label>
            <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div className="field">
            <label className="label">Opening hours</label>
            <input className="input" value={form.hours} onChange={(e) => set("hours", e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="label">Address</label>
          <input className="input" value={form.address} onChange={(e) => set("address", e.target.value)} />
        </div>

        <div className="my-6 border-t border-line" />
        <p className="text-[0.8rem] font-semibold tracking-[0.08em] uppercase text-ink-muted mb-4">Payments &amp; reviews</p>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="field">
            <label className="label">UPI ID</label>
            <input className="input font-mono text-[0.9rem]" value={form.upiId} onChange={(e) => set("upiId", e.target.value)} placeholder="name@bank" />
          </div>
          <div className="field">
            <label className="label">UPI display name</label>
            <input className="input" value={form.upiName} onChange={(e) => set("upiName", e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="label">Google review link</label>
          <input className="input" value={form.googleReviewUrl} onChange={(e) => set("googleReviewUrl", e.target.value)} placeholder="https://g.page/r/..." />
        </div>

        <div className="my-6 border-t border-line" />
        <label className="inline-flex items-center gap-3 text-[0.92rem] text-ink cursor-pointer">
          <input type="checkbox" checked={form.callWaiterEnabled} onChange={(e) => set("callWaiterEnabled", e.target.checked)} className="accent-brand w-4 h-4" />
          <span>
            <span className="font-medium block">Enable &quot;Call waiter&quot; button</span>
            <span className="text-[0.8rem] text-ink-muted">Show a button on your public page that lets customers request assistance.</span>
          </span>
        </label>

        <div className="mt-8 flex items-center gap-3">
          <button onClick={() => onSave(form)} disabled={saving} className="btn btn-primary px-6 disabled:opacity-60">{saving ? "Saving..." : "Save settings"}</button>
        </div>
      </div>
    </div>
  );
}





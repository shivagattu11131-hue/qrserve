"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { RestaurantStatus } from "@/lib/types";

type AdminRestaurant = {
  id: string;
  slug: string;
  name: string;
  phone: string;
  address: string;
  upiId: string;
  ownerPin: string;
  staffPin: string;
  status: RestaurantStatus;
  createdAt: string;
  scanCount: number;
  menuItemCount: number;
};

type DraftItem = { name: string; description: string; price: number; isVeg: boolean; image?: string };
type DraftCategory = { name: string; items: DraftItem[] };

const KEY_STORAGE = "qrserve_admin_key";

function getSavedAdminKey() {
  return sessionStorage.getItem(KEY_STORAGE) || "";
}

function clearSavedAdminKey() {
  sessionStorage.removeItem(KEY_STORAGE);
}

export default function AdminPage() {
  const [key, setKey] = useState("");
  const [inputKey, setInputKey] = useState("");
  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>([]);
  const [filter, setFilter] = useState<"all" | RestaurantStatus>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [staffPinInputs, setStaffPinInputs] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [importFor, setImportFor] = useState<string | null>(null);
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [importDraft, setImportDraft] = useState<DraftCategory[] | null>(null);
  const [importBusy, setImportBusy] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<{ id: string; ok: boolean; text: string } | null>(null);

  const loadRestaurants = useCallback(async (adminKey: string): Promise<boolean> => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin", { headers: { "x-admin-key": adminKey } });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error === "Unauthorized" ? "Wrong admin password." : (data.error || "Failed to load"));
        return false;
      }
      setRestaurants(data.restaurants || []);
      return true;
    } catch {
      setError("Could not reach server.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setOrigin(window.location.origin), 0);
    const saved = getSavedAdminKey();
    if (!saved) return () => clearTimeout(timer);
    let active = true;
    fetch("/api/admin", { headers: { "x-admin-key": saved } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data) {
          setRestaurants(data.restaurants || []);
          setKey(saved);
        } else {
          clearSavedAdminKey();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputKey.trim();
    if (!trimmed) return;
    const ok = await loadRestaurants(trimmed);
    if (ok) {
      sessionStorage.setItem(KEY_STORAGE, trimmed);
      setKey(trimmed);
      setInputKey("");
    }
  };

  const changeStatus = async (id: string, status: RestaurantStatus) => {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Action failed");
      } else {
        await loadRestaurants(key);
      }
    } finally {
      setBusyId(null);
    }
  };

  const savePin = async (r: AdminRestaurant, kind: "owner" | "staff") => {
    const value = (kind === "owner" ? (pinInputs[r.id] ?? r.ownerPin) : (staffPinInputs[r.id] ?? r.staffPin)).trim();
    if (!/^\d{4}$/.test(value)) {
      setError((kind === "owner" ? "Owner" : "Staff") + " PIN must be exactly 4 digits.");
      return;
    }
    setBusyId(r.id + "-" + kind);
    setError("");
    try {
      const res = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ id: r.id, status: r.status, ...(kind === "owner" ? { ownerPin: value } : { staffPin: value }) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not update PIN.");
      } else {
        if (kind === "owner") setPinInputs((prev) => { const next = { ...prev }; delete next[r.id]; return next; });
        else setStaffPinInputs((prev) => { const next = { ...prev }; delete next[r.id]; return next; });
        await loadRestaurants(key);
      }
    } finally {
      setBusyId(null);
    }
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      setError("Could not copy. Please select and copy the URL manually.");
    }
  };

  const copyLoginDetails = async (r: AdminRestaurant, kind: "owner" | "staff") => {
    const base = origin || window.location.origin;
    const pinValue = kind === "owner" ? r.ownerPin : r.staffPin;
    const label = kind === "owner" ? "Owner" : "Staff (waiter calls only)";
    const text = `${r.name} - ${label} Login\nDashboard URL: ${base}/dashboard?r=${r.slug}\nPIN: ${pinValue}${kind === "staff" ? "\n\nOpen this link, enter the staff PIN, then tap Enable notifications to receive waiter-call alerts on this phone." : ""}`;
    await copyText(`details-${kind}-${r.id}`, text);
  };

  const parseMenuImages = async (r: AdminRestaurant) => {
    if (importFiles.length === 0) { setImportMsg({ id: r.id, ok: false, text: "Choose one or more menu photos first." }); return; }
    setImportBusy(r.id + "-parse");
    setImportMsg(null);
    try {
      const fd = new FormData();
      for (const f of importFiles) fd.append("files", f);
      fd.append("generateImages", "1");
      const res = await fetch("/api/admin/parse-menu", { method: "POST", headers: { "x-admin-key": key }, body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setImportMsg({ id: r.id, ok: false, text: data.error || "Could not read menu image." }); return; }
      const cats = Array.isArray(data.categories) ? (data.categories as DraftCategory[]) : [];
      setImportDraft(cats);
      const warn = data.imageWarning ? ` (images: ${data.imageWarning})` : "";
      setImportMsg({ id: r.id, ok: true, text: `Found ${data.categoryCount || cats.length} categories, ${data.itemCount || 0} items. Review then apply.${warn}` });
    } catch {
      setImportMsg({ id: r.id, ok: false, text: "Could not read menu image." });
    } finally { setImportBusy(null); }
  };

  const applyMenuImport = async (r: AdminRestaurant, mode: "append" | "replace") => {
    if (!importDraft || importDraft.length === 0) return;
    setImportBusy(r.id + "-apply-" + mode);
    setImportMsg(null);
    try {
      const res = await fetch("/api/admin/parse-menu", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ restaurantId: r.id, mode, categories: importDraft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setImportMsg({ id: r.id, ok: false, text: data.error || "Could not apply menu." }); return; }
      setImportMsg({ id: r.id, ok: true, text: `Menu ${mode === "replace" ? "replaced" : "added"} (${data.itemCount} items).` });
      setImportDraft(null); setImportFiles([]);
      await loadRestaurants(key);
    } catch {
      setImportMsg({ id: r.id, ok: false, text: "Could not apply menu." });
    } finally { setImportBusy(null); }
  };

  const setDraftCatName = (ci: number, name: string) => setImportDraft((prev) => prev ? prev.map((c, i) => i === ci ? { ...c, name } : c) : prev);
  const setDraftItem = (ci: number, ii: number, patch: Partial<DraftItem>) => setImportDraft((prev) => prev ? prev.map((c, i) => i !== ci ? c : ({ ...c, items: c.items.map((it, j) => j === ii ? { ...it, ...patch } : it) })) : prev);
  const removeDraftItem = (ci: number, ii: number) => setImportDraft((prev) => prev ? prev.map((c, i) => i !== ci ? c : ({ ...c, items: c.items.filter((_, j) => j !== ii) })) : prev);
  const removeDraftCat = (ci: number) => setImportDraft((prev) => prev ? prev.filter((_, i) => i !== ci) : prev);


  const logout = () => {
    clearSavedAdminKey();
    setKey("");
    setRestaurants([]);
  };

  const counts = {
    pending: restaurants.filter((r) => r.status === "pending").length,
    approved: restaurants.filter((r) => r.status === "approved").length,
    rejected: restaurants.filter((r) => r.status === "rejected").length,
    all: restaurants.length,
  };
  const visible = restaurants.filter((r) => (filter === "all" ? true : r.status === filter));

  const badgeClass = (s: RestaurantStatus) =>
    s === "approved"
      ? "bg-brand-pale text-brand"
      : s === "pending"
        ? "bg-[#fdf3e0] text-[#9a6410]"
        : "bg-[#fdeeed] text-[#b83d2e]";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-white">
        <div className="container-page h-[68px] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-[9px] bg-brand text-white">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h2v2h-2zM17 17h4v4h-4z" /></svg>
            </span>
            <span className="font-display text-[1.45rem] text-ink">QRServe Admin</span>
          </Link>
          {key ? (
            <div className="flex items-center gap-2">
              <button onClick={() => loadRestaurants(key)} className="btn btn-outline py-2 px-4 text-[0.84rem]" disabled={loading}>
                {loading ? "Loading..." : "Refresh"}
              </button>
              <button onClick={logout} className="btn btn-ghost text-[0.84rem]">Log out</button>
            </div>
          ) : (
            <Link href="/" className="text-[0.9rem] text-ink-muted hover:text-ink">Home</Link>
          )}
        </div>
      </header>

      <main className="container-page py-10">
        {!key ? (
          <div className="max-w-[420px] mx-auto bg-white border border-line rounded-2xl p-7 mt-8">
            <h1 className="font-display text-[1.7rem] text-ink mb-1">Admin login</h1>
            <p className="text-ink-muted text-[0.88rem] mb-6">Enter the admin password to approve or manage restaurants.</p>
            <form onSubmit={handleLogin}>
              <div className="field">
                <label className="label" htmlFor="adminKey">Password</label>
                <input id="adminKey" type="password" className="input" value={inputKey} onChange={(e) => setInputKey(e.target.value)} autoFocus required />
              </div>
              {error && <p className="text-[0.85rem] text-[#b83d2e] mb-4">{error}</p>}
              <button type="submit" disabled={loading} className="btn btn-primary w-full py-3 disabled:opacity-60">{loading ? "Checking..." : "Log in"}</button>
            </form>
          </div>
        ) : (
          <div>
            <div className="mb-6">
              <h1 className="font-display text-[2rem] text-ink mb-1">Restaurants &amp; owner URLs</h1>
              <p className="text-ink-muted text-[0.9rem]">Approve restaurants, view and share each owner&apos;s dashboard URL and PIN, and open their pages.</p>
            </div>

            {error && <div className="mb-4 bg-[#fdeeed] border border-[#f5dada] text-[#b83d2e] rounded-lg px-4 py-3 text-[0.88rem]">{error}</div>}

            <div className="flex gap-2 flex-wrap mb-6">
              {([
                ["all", `All (${counts.all})`],
                ["pending", `Pending (${counts.pending})`],
                ["approved", `Approved (${counts.approved})`],
                ["rejected", `Rejected (${counts.rejected})`],
              ] as const).map(([k, label]) => (
                <button key={k} onClick={() => setFilter(k)} className={`px-4 py-2.5 rounded-lg text-[0.86rem] font-semibold transition-colors ${filter === k ? "bg-ink text-white" : "bg-white text-ink-muted border border-line hover:text-ink"}`}>
                  {label}
                </button>
              ))}
            </div>

            {visible.length === 0 ? (
              <div className="bg-white border border-dashed border-line rounded-xl p-10 text-center text-ink-muted">
                No restaurants in this list.
              </div>
            ) : (
              <div className="space-y-4">
                {visible.map((r) => {
                  const dashUrl = `${origin}/dashboard?r=${r.slug}`;
                  const publicUrl = `${origin}/r/${r.slug}`;
                  return (
                    <div key={r.id} className="bg-white border border-line rounded-xl p-5 flex flex-col xl:flex-row xl:items-start justify-between gap-5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <p className="font-semibold text-[1.05rem] text-ink">{r.name}</p>
                          <span className={`text-[0.7rem] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full ${badgeClass(r.status)}`}>{r.status}</span>
                        </div>
                        <p className="text-[0.84rem] text-ink-muted mt-1">{r.phone} · UPI: {r.upiId} · {r.menuItemCount} menu items · {r.scanCount} scans</p>

                        <div className="mt-3 bg-[#f8faf9] border border-line rounded-lg p-3.5 space-y-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <span className="text-[0.76rem] font-semibold text-ink w-[150px] shrink-0">Share URL (for owner):</span>
                            <span className="font-mono text-[0.78rem] text-ink bg-white border border-line rounded px-2 py-1 break-all flex-1">{dashUrl}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button onClick={() => copyText(`dash-${r.id}`, dashUrl)} className="btn btn-primary py-1.5 px-2.5 text-[0.75rem]">
                                {copiedId === `dash-${r.id}` ? "Copied!" : "Copy URL"}
                              </button>
                              <a href={dashUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost py-1.5 px-2 text-[0.75rem]">Open</a>
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <span className="text-[0.76rem] font-semibold text-ink w-[150px] shrink-0">Public menu URL:</span>
                            <span className="font-mono text-[0.78rem] text-ink-muted bg-white border border-line rounded px-2 py-1 break-all flex-1">{publicUrl}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button onClick={() => copyText(`pub-${r.id}`, publicUrl)} className="btn btn-outline py-1.5 px-2.5 text-[0.75rem]">
                                {copiedId === `pub-${r.id}` ? "Copied!" : "Copy"}
                              </button>
                              <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost py-1.5 px-2 text-[0.75rem]">Open</a>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="text-[0.75rem] text-ink-muted w-[78px]" htmlFor={`pin-${r.id}`}>Owner PIN:</label>
                            <input
                              id={`pin-${r.id}`}
                              className="input w-[100px] py-1.5 px-2.5 text-[0.85rem] font-mono"
                              value={pinInputs[r.id] ?? r.ownerPin}
                              maxLength={4}
                              inputMode="numeric"
                              onChange={(e) => setPinInputs((prev) => ({ ...prev, [r.id]: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                            />
                            {(pinInputs[r.id] ?? r.ownerPin) !== r.ownerPin && (
                              <button onClick={() => savePin(r, "owner")} disabled={busyId === r.id + "-owner"} className="btn btn-outline py-1.5 px-3 text-[0.78rem]">Save owner PIN</button>
                            )}
                            <button onClick={() => copyLoginDetails(r, "owner")} className="btn btn-outline py-1.5 px-3 text-[0.78rem]">
                              {copiedId === `details-owner-${r.id}` ? "Copied!" : "Copy owner message"}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="text-[0.75rem] text-ink-muted w-[78px]" htmlFor={`staff-pin-${r.id}`}>Staff PIN:</label>
                            <input
                              id={`staff-pin-${r.id}`}
                              className="input w-[100px] py-1.5 px-2.5 text-[0.85rem] font-mono"
                              value={staffPinInputs[r.id] ?? r.staffPin}
                              maxLength={4}
                              inputMode="numeric"
                              onChange={(e) => setStaffPinInputs((prev) => ({ ...prev, [r.id]: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                            />
                            {(staffPinInputs[r.id] ?? r.staffPin) !== r.staffPin && (
                              <button onClick={() => savePin(r, "staff")} disabled={busyId === r.id + "-staff"} className="btn btn-outline py-1.5 px-3 text-[0.78rem]">Save staff PIN</button>
                            )}
                            <button onClick={() => copyLoginDetails(r, "staff")} className="btn btn-outline py-1.5 px-3 text-[0.78rem]">
                              {copiedId === `details-staff-${r.id}` ? "Copied!" : "Copy staff message"}
                            </button>
                            <span className="text-[0.72rem] text-ink-muted">Staff can only see waiter calls (no menu/settings).</span>
                          </div>
                        </div>

                        <div className="mt-3 border-t border-line pt-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => { setImportFor(importFor === r.id ? null : r.id); setImportMsg(null); setImportDraft(null); setImportFiles([]); }}
                              className="btn btn-outline py-1.5 px-3 text-[0.78rem]"
                            >
                              {importFor === r.id ? "Close menu import" : "Import menu from photo"}
                            </button>
                            <span className="text-[0.72rem] text-ink-muted">Admin only. Upload menu photo ? auto-extract ? review ? apply.</span>
                          </div>
                          {importFor === r.id && (
                            <div className="mt-3 bg-white border border-line rounded-lg p-3 space-y-3">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  multiple
                                  className="text-[0.8rem] text-ink-muted"
                                  onChange={(e) => setImportFiles(Array.from(e.target.files || []))}
                                />
                                <button onClick={() => parseMenuImages(r)} disabled={importBusy === r.id + "-parse"} className="btn btn-primary py-2 px-3 text-[0.78rem] disabled:opacity-60">
                                  {importBusy === r.id + "-parse" ? "Reading menu..." : "Extract menu"}
                                </button>
                              </div>
                              <p className="text-[0.72rem] text-ink-muted">Uses server <code>OPENAI_API_KEY</code> vision model. Review before applying; admin can edit names/prices.</p>
                              {importMsg && importMsg.id === r.id && (
                                <p className={`text-[0.8rem] ${importMsg.ok ? "text-brand" : "text-[#b83d2e]"}`}>{importMsg.text}</p>
                              )}
                              {importDraft && (
                                <div className="space-y-3">
                                  <div className="flex flex-wrap gap-2">
                                    <button onClick={() => applyMenuImport(r, "append")} disabled={!!importBusy} className="btn btn-primary py-2 px-3 text-[0.78rem] disabled:opacity-60">{importBusy === r.id + "-apply-append" ? "Applying..." : "Append to menu"}</button>
                                    <button onClick={() => applyMenuImport(r, "replace")} disabled={!!importBusy} className="btn btn-outline py-2 px-3 text-[0.78rem] text-[#b83d2e] disabled:opacity-60">{importBusy === r.id + "-apply-replace" ? "Replacing..." : "Replace menu"}</button>
                                  </div>
                                  <div className="max-h-[420px] overflow-auto space-y-3 pr-1">
                                    {importDraft.map((cat, ci) => (
                                      <div key={ci} className="border border-line rounded-lg p-3 bg-[#fbfcfb]">
                                        <div className="flex items-center gap-2 mb-2">
                                          <input className="input py-1.5 px-2 text-[0.84rem] font-semibold" value={cat.name} onChange={(e) => setDraftCatName(ci, e.target.value)} placeholder="Category name" />
                                          <button onClick={() => removeDraftCat(ci)} className="text-[0.74rem] text-[#b83d2e] hover:underline shrink-0">Remove</button>
                                        </div>
                                        <div className="space-y-2">
                                          {cat.items.map((it, ii) => (
                                            <div key={ii} className="grid grid-cols-1 sm:grid-cols-[1fr_90px_90px_70px] gap-2 items-center">
                                              <input className="input py-1.5 px-2 text-[0.8rem]" value={it.name} onChange={(e) => setDraftItem(ci, ii, { name: e.target.value })} placeholder="Item name" />
                                              <input className="input py-1.5 px-2 text-[0.8rem]" value={String(it.price ?? "")} onChange={(e) => setDraftItem(ci, ii, { price: Number(e.target.value.replace(/[^0-9.]/g, "")) || 0 })} placeholder="Price" inputMode="numeric" />
                                              <select className="input py-1.5 px-2 text-[0.8rem]" value={it.isVeg ? "veg" : "nonveg"} onChange={(e) => setDraftItem(ci, ii, { isVeg: e.target.value === "veg" })}>
                                                <option value="veg">Veg</option>
                                                <option value="nonveg">Non-veg</option>
                                              </select>
                                              <button onClick={() => removeDraftItem(ci, ii)} className="text-[0.74rem] text-[#b83d2e] hover:underline text-left sm:text-center">Remove</button>
                                            </div>
                                          ))}
                                          {cat.items.length === 0 && <p className="text-[0.75rem] text-ink-muted">No items.</p>}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {r.status !== "approved" && (
                          <button onClick={() => changeStatus(r.id, "approved")} disabled={busyId === r.id} className="btn btn-primary py-2 px-4 text-[0.84rem] disabled:opacity-60">
                            {busyId === r.id ? "..." : "Approve"}
                          </button>
                        )}
                        {r.status !== "pending" && (
                          <button onClick={() => changeStatus(r.id, "pending")} disabled={busyId === r.id} className="btn btn-outline py-2 px-4 text-[0.84rem] disabled:opacity-60">
                            Suspend
                          </button>
                        )}
                        {r.status !== "rejected" && (
                          <button onClick={() => changeStatus(r.id, "rejected")} disabled={busyId === r.id} className="btn btn-outline py-2 px-4 text-[0.84rem] text-[#b83d2e] hover:bg-[#fdeeed] disabled:opacity-60">
                            Reject
                          </button>
                        )}
                        {r.status === "approved" && (
                          <a href={`/r/${r.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline py-2 px-4 text-[0.84rem]">View live</a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

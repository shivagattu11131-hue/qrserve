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
  status: RestaurantStatus;
  createdAt: string;
  scanCount: number;
  menuItemCount: number;
};

const KEY_STORAGE = "qrserve_admin_key";

export default function AdminPage() {
  const [key, setKey] = useState("");
  const [inputKey, setInputKey] = useState("");
  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>([]);
  const [filter, setFilter] = useState<"all" | RestaurantStatus>("pending");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
    const saved = sessionStorage.getItem(KEY_STORAGE) || "";
    if (!saved) return;
    let active = true;
    fetch("/api/admin", { headers: { "x-admin-key": saved } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data) {
          setRestaurants(data.restaurants || []);
          setKey(saved);
        } else {
          sessionStorage.removeItem(KEY_STORAGE);
        }
      })
      .catch(() => {});
    return () => { active = false; };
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

  const savePin = async (r: AdminRestaurant) => {
    const newPin = (pinInputs[r.id] ?? r.ownerPin).trim();
    if (!/^\d{4}$/.test(newPin)) {
      setError("PIN must be 4 digits.");
      return;
    }
    setBusyId(r.id);
    setError("");
    try {
      const res = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ id: r.id, status: r.status, ownerPin: newPin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error || "Could not update PIN.");
      else await loadRestaurants(key);
    } finally {
      setBusyId(null);
    }
  };

  const copyLoginDetails = async (r: AdminRestaurant) => {
    const origin = window.location.origin;
    const text = `${r.name} Dashboard Login\nDashboard URL: ${origin}/dashboard?r=${r.slug}\nPIN: ${r.ownerPin}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(r.id);
      setTimeout(() => setCopiedId((prev) => (prev === r.id ? null : prev)), 2000);
    } catch {
      setError("Could not copy. Please copy manually.");
    }
  };

  const logout = () => {
    sessionStorage.removeItem(KEY_STORAGE);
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
              <h1 className="font-display text-[2rem] text-ink mb-1">Restaurant approvals</h1>
              <p className="text-ink-muted text-[0.9rem]">New restaurants stay hidden publicly until you approve them.</p>
            </div>

            {error && <div className="mb-4 bg-[#fdeeed] border border-[#f5dada] text-[#b83d2e] rounded-lg px-4 py-3 text-[0.88rem]">{error}</div>}

            <div className="flex gap-2 flex-wrap mb-6">
              {([
                ["pending", `Pending (${counts.pending})`],
                ["approved", `Approved (${counts.approved})`],
                ["rejected", `Rejected (${counts.rejected})`],
                ["all", `All (${counts.all})`],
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
              <div className="space-y-3">
                {visible.map((r) => (
                  <div key={r.id} className="bg-white border border-line rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <p className="font-semibold text-[1.05rem] text-ink">{r.name}</p>
                        <span className={`text-[0.7rem] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full ${badgeClass(r.status)}`}>{r.status}</span>
                      </div>
                      <p className="text-[0.84rem] text-ink-muted mt-1">/r/{r.slug} · {r.phone} · UPI: {r.upiId}</p>
                      {r.address && <p className="text-[0.82rem] text-ink-muted mt-0.5">{r.address}</p>}
                      <p className="text-[0.75rem] text-ink-muted mt-1.5">
                        {r.menuItemCount} menu items · {r.scanCount} scans · {new Date(r.createdAt).toLocaleString()}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <label className="text-[0.75rem] text-ink-muted" htmlFor={`pin-${r.id}`}>Owner PIN:</label>
                        <input
                          id={`pin-${r.id}`}
                          className="input w-[100px] py-1.5 px-2.5 text-[0.85rem] font-mono"
                          value={pinInputs[r.id] ?? r.ownerPin}
                          maxLength={4}
                          inputMode="numeric"
                          onChange={(e) => setPinInputs((prev) => ({ ...prev, [r.id]: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                        />
                        {(pinInputs[r.id] ?? r.ownerPin) !== r.ownerPin && (
                          <button onClick={() => savePin(r)} disabled={busyId === r.id} className="btn btn-outline py-1.5 px-3 text-[0.78rem]">Save PIN</button>
                        )}
                        <button onClick={() => copyLoginDetails(r)} className="btn btn-outline py-1.5 px-3 text-[0.78rem]">
                          {copiedId === r.id ? "Copied!" : "Copy URL + PIN"}
                        </button>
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
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

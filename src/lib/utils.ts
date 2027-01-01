export function buildUpiLink(params: { pa: string; pn: string; am?: string; cu?: string; tn?: string }) {
  const q = new URLSearchParams();
  q.set("pa", params.pa);
  q.set("pn", params.pn);
  q.set("cu", params.cu || "INR");
  if (params.am) q.set("am", params.am);
  if (params.tn) q.set("tn", params.tn);
  return `upi://pay?${q.toString()}`;
}

export function formatInr(n: number) {
  return `₹${n.toFixed(0)}`;
}

export function timeAgo(iso: string) {
  const d = new Date(iso).getTime();
  const diff = Date.now() - d;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  return `${days}d ago`;
}

export function cn(...parts: Array<string | false | undefined | null>) {
  return parts.filter(Boolean).join(" ");
}

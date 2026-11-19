export const bdt = (n: number | null | undefined) =>
  n == null ? "—" : "৳" + Math.round(n).toLocaleString("en-US");
export const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }) : "—";
export const CATEGORY_LABEL: Record<string, string> = {
  cpu: "CPU", gpu: "GPU", motherboard: "Motherboard", ram: "RAM", storage: "Storage", psu: "Power Supply", case: "Case", cooler: "CPU Cooler",
};
export const ORDER = ["cpu", "gpu", "motherboard", "ram", "storage", "psu", "case", "cooler"];
export const COMPAT_LABEL: Record<string, { text: string; cls: string; hint: string }> = {
  compatible: { text: "Verified compatible", cls: "bg-green-50 text-ok border-green-200", hint: "Every compatibility rule was evaluated against recorded specifications and passed." },
  warning: { text: "Compatible with warnings", cls: "bg-amber-50 text-warn border-amber-200", hint: "No critical conflict, but some checks raised warnings or could not be fully evaluated." },
  unknown: { text: "Not fully verified", cls: "bg-surface text-muted border-line", hint: "No conflict found, but some critical specifications are missing, so compatibility is not confirmed." },
  incompatible: { text: "Incompatible", cls: "bg-red-50 text-bad border-red-200", hint: "A known critical conflict exists." },
};
export const WORKLOADS = [
  { id: "gaming", name: "Gaming", desc: "High frame rates and strong graphics" },
  { id: "programming", name: "Programming", desc: "Compilers, containers, virtual machines" },
  { id: "editing", name: "Video & Photo Editing", desc: "Timelines, exports and large files" },
  { id: "office", name: "Office & Study", desc: "Documents, browsing, video calls" },
  { id: "general", name: "General Use", desc: "A balanced everyday computer" },
];
export const spec = (k: string, v: unknown) => {
  const label = k.replace(/_/g, " ").replace(/\bghz\b/i, "GHz").replace(/\bw\b/i, "W").replace(/\bmm\b/i, "mm").replace(/\bgb\b/i, "GB").replace(/\bmhz\b/i, "MHz");
  return [label, Array.isArray(v) ? v.join(", ") : typeof v === "object" && v ? JSON.stringify(v) : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)];
};

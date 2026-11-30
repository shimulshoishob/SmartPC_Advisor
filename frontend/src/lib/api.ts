export const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Uploaded images are served by the backend; other image paths are used as they are. */
export const imageSrc = (url: string) => (url.startsWith("/uploads/") ? API + url : url);

export async function api<T = any>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(init.headers as any) };
  if (token) headers.Authorization = `Bearer ${token}`;
  let r: Response;
  try {
    r = await fetch(API + path, { ...init, headers });
  } catch {
    throw new Error("Cannot reach the SmartPC_Advisor server. Is the backend running?");
  }
  if (!r.ok) {
    let msg = r.statusText;
    try {
      const j = await r.json();
      msg = typeof j.detail === "string" ? j.detail : Array.isArray(j.detail) ? j.detail.map((d: any) => d.msg).join("; ") : msg;
    } catch {}
    throw new Error(msg);
  }
  return r.json();
}

export const post = <T = any>(p: string, body: unknown, token?: string) =>
  api<T>(p, { method: "POST", body: JSON.stringify(body) }, token);

// Per-browser convenience lists (no accounts): saved builds and compare selection.
const read = (k: string): string[] => {
  try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; }
};
const write = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const store = {
  saved: () => read("spa:saved"),
  toggleSaved(id: string) { const s = read("spa:saved"); const n = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; write("spa:saved", n); return n; },
  compare: () => read("spa:compare"),
  toggleCompare(id: string) { const s = read("spa:compare"); const n = s.includes(id) ? s.filter((x) => x !== id) : [...s, id].slice(-3); write("spa:compare", n); return n; },
};

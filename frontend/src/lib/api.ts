export const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Uploaded images are served by the backend, which can resize them (`square` pads to a uniform
 *  white square without cropping); other image paths are used as they are. */
export const imageSrc = (url: string, width?: 160 | 640 | 1280, square = false) =>
  url.startsWith("/uploads/") ? API + url + (width ? `?w=${width}${square ? "&fit=square" : ""}` : "") : url;

const TIMEOUT_MS = 20_000;
const RETRY_DELAYS_MS = [400, 1500];
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reading requests are safe to repeat, so they are retried while the server is briefly unavailable
 *  (for example while it restarts). Requests that change data are sent once. */
async function send(path: string, init: RequestInit): Promise<Response> {
  const delays = !init.method || init.method === "GET" ? RETRY_DELAYS_MS : [];
  for (let attempt = 0; ; attempt++) {
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
    const cancel = () => timeout.abort();
    init.signal?.addEventListener("abort", cancel);
    try {
      const r = await fetch(API + path, { ...init, signal: timeout.signal });
      if (![502, 503, 504].includes(r.status) || attempt >= delays.length) return r;
    } catch {
      if (init.signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      if (timeout.signal.aborted) throw new Error("The server took too long to answer. Please try again.");
      if (attempt >= delays.length) throw new Error("Cannot reach the SmartPC_Advisor server. Is the backend running?");
    } finally {
      clearTimeout(timer);
      init.signal?.removeEventListener("abort", cancel);
    }
    await pause(delays[attempt]);
  }
}

export async function api<T = any>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = { ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers as any) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await send(path, { ...init, headers });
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

import { afterEach, describe, expect, it, vi } from "vitest";
import { api, imageSrc, post } from "./api";

const answer = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
afterEach(() => vi.unstubAllGlobals());

describe("api", () => {
  it("retries a read while the server is briefly unavailable", async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new TypeError("down")).mockResolvedValueOnce(answer(503)).mockResolvedValueOnce(answer(200, { ok: true }));
    vi.stubGlobal("fetch", fetch);
    await expect(api("/api/meta")).resolves.toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it("never repeats a request that changes data", async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError("down"));
    vi.stubGlobal("fetch", fetch);
    await expect(post("/api/recommendations", {})).rejects.toThrow("Cannot reach");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("shows the server's explanation and does not retry it", async () => {
    const fetch = vi.fn().mockResolvedValue(answer(429, { detail: "Too many requests." }));
    vi.stubGlobal("fetch", fetch);
    await expect(api("/api/meta")).rejects.toThrow("Too many requests.");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("imageSrc", () => {
  it("asks the backend for a resized upload and leaves other images alone", () => {
    expect(imageSrc("/uploads/components/a.jpg", 640)).toBe("http://localhost:8000/uploads/components/a.jpg?w=640");
    expect(imageSrc("/uploads/components/a.jpg", 160, true)).toBe("http://localhost:8000/uploads/components/a.jpg?w=160&fit=square");
    expect(imageSrc("/components/a.jpg", 640)).toBe("/components/a.jpg");
  });
});

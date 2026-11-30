import { describe, expect, it } from "vitest";
import { THEME_SCRIPT } from "./theme";

function run(saved: string | null | Error, prefersDark: boolean) {
  let theme = "";
  const storage = { getItem: () => { if (saved instanceof Error) throw saved; return saved; } };
  const match = () => ({ matches: prefersDark });
  const doc = { documentElement: { setAttribute: (_: string, value: string) => { theme = value; } } };
  new Function("localStorage", "window", "matchMedia", "document", THEME_SCRIPT)(storage, { matchMedia: match }, match, doc);
  return theme;
}

describe("theme before first paint", () => {
  it("uses the saved choice", () => { expect(run("pink", true)).toBe("pink"); expect(run("light", true)).toBe("light"); });
  it("follows the device when nothing valid is saved", () => { expect(run(null, true)).toBe("dark"); expect(run("purple", false)).toBe("light"); });
  it("still picks a theme when storage is blocked", () => expect(run(new Error("blocked"), true)).toBe("dark"));
});

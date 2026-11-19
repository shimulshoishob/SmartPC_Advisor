import { describe, expect, it } from "vitest";
import { bdt, COMPAT_LABEL, spec } from "./format";

describe("format", () => {
  it("formats BDT without decimals", () => { expect(bdt(80000)).toBe("৳80,000"); expect(bdt(null)).toBe("—"); });
  it("never labels non-verified states as verified", () => {
    expect(COMPAT_LABEL.unknown.text).not.toMatch(/verified compatible/i);
    expect(COMPAT_LABEL.warning.text).not.toMatch(/^verified/i);
    expect(COMPAT_LABEL.compatible.text).toBe("Verified compatible");
  });
  it("renders spec values", () => { expect(spec("igpu", true)[1]).toBe("Yes"); expect(spec("sockets", ["AM5", "AM4"])[1]).toBe("AM5, AM4"); });
});

import { describe, expect, it } from "vitest";
import { readSelection, writeSelection } from "./builder";

describe("builder address", () => {
  it("round-trips a selection in slot order", () => {
    const url = writeSelection({ gpu: 16, cpu: 4, motherboard: 25 }, { budget: "90000" });
    expect(url).toBe("/builder?cpu=4&motherboard=25&gpu=16&budget=90000");
    expect(readSelection(new URLSearchParams(url.split("?")[1]))).toEqual({ cpu: 4, motherboard: 25, gpu: 16 });
  });
  it("ignores values that are not component numbers", () => {
    expect(readSelection(new URLSearchParams("cpu=abc&gpu=-1&ram=1.5&psu=3&unknown=9"))).toEqual({ psu: 3 });
  });
  it("has a plain address when empty", () => expect(writeSelection({})).toBe("/builder"));
});

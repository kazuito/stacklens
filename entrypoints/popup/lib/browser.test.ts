import { describe, expect, it, vi } from "vitest";
import { currentBrowser } from "./browser";

function stubBrands(...brands: string[]) {
  vi.stubGlobal("navigator", { userAgentData: { brands: brands.map((brand) => ({ brand })) } });
}

describe("currentBrowser", () => {
  it.each([
    ["Google Chrome", "Chrome"],
    ["Microsoft Edge", "Edge"],
    ["Brave", "Brave"],
    ["Opera", "Opera"],
  ])("recognizes %s among the Chromium brands", (brand, name) => {
    stubBrands("Chromium", "Not.A/Brand", brand);
    expect(currentBrowser().name).toBe(name);
  });

  it("falls back to Chromium for unknown brands and missing client hints", () => {
    stubBrands("Chromium", "Some Fork");
    expect(currentBrowser().name).toBe("Chromium");
    vi.stubGlobal("navigator", {});
    expect(currentBrowser().name).toBe("Chromium");
  });
});

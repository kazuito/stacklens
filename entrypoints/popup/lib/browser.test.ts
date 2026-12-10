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
    ["Opera GX", "Opera GX"],
    ["Opera Air", "Opera Air"],
    ["Vivaldi", "Vivaldi"],
  ])("recognizes %s among the Chromium brands", (brand, name) => {
    stubBrands("Chromium", "Not.A/Brand", brand);
    expect(currentBrowser().name).toBe(name);
  });

  it.each([
    [["Google Chrome", "Chromium", "Not:A-Brand", "Vivaldi"]],
    [["Microsoft Edge", "Chromium", "Vivaldi", "Not=A?Brand"]],
    [["Vivaldi", "Not:A-Brand", "Chromium", "Google Chrome"]],
  ])("prefers Vivaldi over the brand it masks as in %j", (brands) => {
    stubBrands(...brands);
    expect(currentBrowser().name).toBe("Vivaldi");
  });

  it("falls back to Chromium for unknown brands and missing client hints", () => {
    stubBrands("Chromium", "Some Fork");
    expect(currentBrowser().name).toBe("Chromium");
    vi.stubGlobal("navigator", {});
    expect(currentBrowser().name).toBe("Chromium");
  });
});

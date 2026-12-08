import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { analyticsDefinitions } from "./analytics";

describe("Google tags", () => {
  it("does not report Tag Manager for a gtag.js-only page", () => {
    vi.stubGlobal("google_tag_manager", { "G-ABC123": {} });

    const collector = runAll(analyticsDefinitions);

    expect(collector.libraries.get("google-analytics")?.modes).toEqual(["GA4"]);
    expect(collector.has("google-tag-manager")).toBe(false);
  });

  it("reports Tag Manager from a container id", () => {
    vi.stubGlobal("google_tag_manager", { "GTM-XYZ": {} });

    expect(runAll(analyticsDefinitions).has("google-tag-manager")).toBe(true);
  });
});

describe("Microsoft Clarity", () => {
  it("is only likely from the clarity() queue that UET also sets up", () => {
    vi.stubGlobal("clarity", () => {});

    expect(runAll(analyticsDefinitions).libraries.get("clarity")?.confidence).toBe("likely");
  });

  it("reads the version from the tag script", () => {
    document.head.innerHTML = '<script src="https://scripts.clarity.ms/0.8.9/clarity.js"></script>';

    expect(runAll(analyticsDefinitions).libraries.get("clarity")).toMatchObject({
      version: "0.8.9",
      confidence: "certain",
    });
  });
});

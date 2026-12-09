import { describe, expect, it } from "vitest";
import { Collector } from "./collector";

describe("Collector", () => {
  it("creates a finding on first sight", () => {
    const collector = new Collector();

    const finding = collector.framework("next", "Next.js", "meta", {
      version: "15.1.0",
      modes: ["App Router"],
    });

    expect(finding).toEqual({
      id: "next",
      name: "Next.js",
      role: "meta",
      version: "15.1.0",
      modes: ["App Router"],
      confidence: "certain",
      evidence: [],
    });
    expect(collector.frameworks.get("next")).toBe(finding);
  });

  it("merges evidence without duplicates", () => {
    const collector = new Collector();

    collector.library("lib", "Lib", "other", { evidence: [{ kind: "global", path: "Lib" }] });
    const finding = collector.library("lib", "Lib", "other", {
      evidence: [
        { kind: "global", path: "Lib" },
        { kind: "selector", selector: "lib-root" },
      ],
    });

    expect(finding.evidence).toEqual([
      { kind: "global", path: "Lib" },
      { kind: "selector", selector: "lib-root" },
    ]);
  });

  it("treats a signal without confidence as certain", () => {
    const collector = new Collector();

    expect(collector.library("gsap", "GSAP", "animation").confidence).toBe("certain");
  });

  it("keeps a likely-only finding likely", () => {
    const collector = new Collector();

    collector.library("css-modules", "CSS Modules", "styling", { confidence: "likely" });
    const finding = collector.library("css-modules", "CSS Modules", "styling", {
      confidence: "likely",
    });

    expect(finding.confidence).toBe("likely");
  });

  it("upgrades to certain but never downgrades", () => {
    const collector = new Collector();

    collector.framework("vue", "Vue", "runtime", { confidence: "likely" });
    collector.framework("vue", "Vue", "runtime", { confidence: "certain" });
    const finding = collector.framework("vue", "Vue", "runtime", { confidence: "likely" });

    expect(finding.confidence).toBe("certain");
  });

  it("keeps the first version it receives", () => {
    const collector = new Collector();

    collector.framework("react", "React", "runtime", { version: "19.1.0" });
    const finding = collector.framework("react", "React", "runtime", { version: "19+" });

    expect(finding.version).toBe("19.1.0");
  });

  it("fills a missing version from a later signal", () => {
    const collector = new Collector();

    collector.framework("react", "React", "runtime", { version: null });
    const finding = collector.framework("react", "React", "runtime", { version: "18" });

    expect(finding.version).toBe("18");
  });

  it("merges modes without duplicates or empty entries", () => {
    const collector = new Collector();

    collector.framework("next", "Next.js", "meta", { modes: ["App Router", false, null] });
    const finding = collector.framework("next", "Next.js", "meta", {
      modes: ["App Router", undefined, "Prerendered"],
    });

    expect(finding.modes).toEqual(["App Router", "Prerendered"]);
  });

  it("keeps frameworks and libraries apart and answers has() for both", () => {
    const collector = new Collector();

    collector.framework("react", "React", "runtime");
    collector.library("tailwind", "Tailwind CSS", "styling");

    expect([...collector.frameworks.keys()]).toEqual(["react"]);
    expect([...collector.libraries.keys()]).toEqual(["tailwind"]);
    expect(collector.has("react")).toBe(true);
    expect(collector.has("tailwind")).toBe(true);
    expect(collector.has("vue")).toBe(false);
  });
});

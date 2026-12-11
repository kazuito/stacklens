import { describe, expect, it } from "vitest";
import { framework, library } from "@/test/report";
import { sortFrameworks, sortLibraries } from "./sort";

describe("sortFrameworks", () => {
  it("orders meta-frameworks, then routers, then runtimes", () => {
    const input = [
      framework({ id: "react", role: "runtime" }),
      framework({ id: "react-router", role: "router" }),
      framework({ id: "next", role: "meta" }),
    ];

    expect(sortFrameworks(input).map((finding) => finding.id)).toEqual([
      "next",
      "react-router",
      "react",
    ]);
    expect(input.map((finding) => finding.id)).toEqual(["react", "react-router", "next"]);
  });

  it("puts the runtime a framework ships with directly under it", () => {
    const input = [
      framework({ id: "drupal", role: "meta" }),
      framework({ id: "react" }),
      framework({ id: "lit" }),
      framework({ id: "jquery" }),
    ];

    expect(sortFrameworks(input).map((finding) => finding.id)).toEqual([
      "drupal",
      "jquery",
      "react",
      "lit",
    ]);
  });

  it("ignores the runtime of a widget framework", () => {
    const input = [
      framework({ id: "lit" }),
      framework({ id: "react" }),
      framework({ id: "next", role: "meta", modes: ["Widget"] }),
    ];

    expect(sortFrameworks(input).map((finding) => finding.id)).toEqual(["lit", "react", "next"]);
  });

  it("places widget frameworks after the page's frameworks", () => {
    const input = [
      framework({ id: "vue", role: "router", modes: ["Widget"] }),
      framework({ id: "htmx" }),
    ];

    expect(sortFrameworks(input).map((finding) => finding.id)).toEqual(["htmx", "vue"]);
  });
});

describe("sortLibraries", () => {
  it("groups by category and keeps detection order within a category", () => {
    const input = [
      library({ id: "gtm", category: "analytics" }),
      library({ id: "vite", category: "build" }),
      library({ id: "tailwind", category: "styling" }),
      library({ id: "generator", category: "other" }),
      library({ id: "emotion", category: "styling" }),
      library({ id: "radix", category: "components" }),
    ];

    expect(sortLibraries(input).map((finding) => finding.id)).toEqual([
      "tailwind",
      "emotion",
      "radix",
      "vite",
      "gtm",
      "generator",
    ]);
  });
});

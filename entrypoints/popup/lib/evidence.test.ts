import { describe, expect, it } from "vitest";
import { evidenceParts, evidenceText, shortUrl, splitTail, visibleEvidence } from "./evidence";

describe("shortUrl", () => {
  it("drops the scheme and keeps same-origin paths", () => {
    expect(shortUrl("https://cdn.example.com/lib/app.js")).toBe("cdn.example.com/lib/app.js");
    expect(shortUrl("/_next/static/chunks/main.js")).toBe("/_next/static/chunks/main.js");
  });
});

describe("splitTail", () => {
  it("keeps a short file name as the tail", () => {
    expect(splitTail("c.amazon-adsystem.com/aax2/apstag.js")).toEqual([
      "c.amazon-adsystem.com/aax2",
      "/apstag.js",
    ]);
  });

  it("keeps the last characters of a long file name", () => {
    expect(splitTail("/_next/static/chunks/main-app-0a1b2c3d4e5f6a7b.js")).toEqual([
      "/_next/static/chunks/main-app",
      "-0a1b2c3d4e5f6a7b.js",
    ]);
  });

  it("leaves a short value whole", () => {
    expect(splitTail("/app.js")).toEqual(["", "/app.js"]);
  });
});

describe("evidenceParts", () => {
  it("marks the matched value as code", () => {
    expect(evidenceParts({ kind: "cssVar", name: "--tw-pan-x", on: "body" })).toEqual([
      { text: "CSS variable " },
      { text: "--tw-pan-x", code: true },
      { text: " on body" },
    ]);
    expect(evidenceParts({ kind: "cssVar", name: "--bs-body-font-family" })).toHaveLength(2);
    expect(evidenceParts({ kind: "className", tokens: ["a", "b"] })).toEqual([
      { text: "Classes " },
      { text: "a", code: true, middle: true },
      { text: " " },
      { text: "b", code: true, middle: true },
    ]);
  });

  it("uses the label of a custom check as plain text", () => {
    expect(evidenceParts({ kind: "check", label: "React root container" })).toEqual([
      { text: "React root container" },
    ]);
  });
});

describe("evidenceText", () => {
  it("adds the version and the heuristic flag", () => {
    expect(
      evidenceText({
        kind: "meta",
        name: "generator",
        content: "Hugo 0.140.2",
        version: "0.140.2",
      }),
    ).toBe("Meta tag `generator: Hugo 0.140.2` (version 0.140.2)");
    expect(evidenceText({ kind: "idPrefix", prefix: "radix-", likely: true })).toBe(
      "IDs starting with `radix-` (heuristic)",
    );
  });
});

describe("visibleEvidence", () => {
  it("shows three or fewer items in full", () => {
    expect(visibleEvidence([1, 2, 3], false)).toEqual({ shown: [1, 2, 3], hidden: 0 });
  });

  it("starts four or more items with the first two", () => {
    expect(visibleEvidence([1, 2, 3, 4, 5], false)).toEqual({ shown: [1, 2], hidden: 3 });
  });

  it("shows every item once expanded", () => {
    expect(visibleEvidence([1, 2, 3, 4], true)).toEqual({ shown: [1, 2, 3, 4], hidden: 0 });
  });
});

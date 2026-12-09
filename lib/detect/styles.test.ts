// biome-ignore-all lint/suspicious/noExplicitAny: the CSSOM stand-ins are partial on purpose

import { describe, expect, it, vi } from "vitest";
import { stubFetch } from "@/test/fetch";
import { readStyleSources } from "./styles";

class FakePropertyRule {
  constructor(readonly name: string) {}
}

class FakeLayerStatementRule {
  constructor(readonly nameList: string[]) {}
}

class FakeGroupingRule {
  constructor(readonly cssRules: unknown[]) {}
}

/** happy-dom drops `@property` and `@layer` rules, so the CSSOM is replaced with stand-ins */
function stubStyleSheets(...sheets: (unknown[] | "cross-origin")[]) {
  vi.stubGlobal("CSSPropertyRule", FakePropertyRule);
  vi.stubGlobal("CSSLayerStatementRule", FakeLayerStatementRule);
  const list = sheets.map((rules) =>
    rules === "cross-origin"
      ? {
          get cssRules(): never {
            throw new DOMException("Cannot access rules", "SecurityError");
          },
        }
      : { cssRules: rules },
  );
  vi.spyOn(document, "styleSheets", "get").mockReturnValue(list as any);
}

function stylesheetLinks(count: number) {
  document.head.innerHTML = Array.from(
    { length: count },
    (_, i) => `<link rel="stylesheet" href="https://cdn.test/${i}.css">`,
  ).join("");
}

describe("readStyleSources", () => {
  it("reports nothing on a page without Tailwind", async () => {
    stubFetch();

    await expect(readStyleSources()).resolves.toEqual({
      tailwindHeader: null,
      tailwindV4Rules: false,
    });
  });

  it("reads the version from an inline style's license header", async () => {
    const fetchMock = stubFetch();
    stylesheetLinks(1);
    document.head.insertAdjacentHTML(
      "beforeend",
      "<style>/*! tailwindcss v4.1.11 | MIT License */ :root{} /* Bootstrap v3.4.1 */</style>",
    );

    expect((await readStyleSources()).tailwindHeader).toBe("4.1.11");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("looks for Bootstrap on linked stylesheets even with an inline Tailwind header", async () => {
    stylesheetLinks(1);
    document.head.insertAdjacentHTML("beforeend", "<style>/*! tailwindcss v4.1.11 */</style>");
    stubFetch({
      "https://cdn.test/0.css": () =>
        new Response("/*!\n * Bootstrap v3.3.7 (https://getbootstrap.com)\n */"),
    });

    expect(await readStyleSources()).toMatchObject({
      tailwindHeader: "4.1.11",
      bootstrapHeader: "3.3.7",
    });
  });

  it("keeps prerelease suffixes", async () => {
    stubFetch();
    document.head.innerHTML = "<style>/*! tailwindcss v4.0.0-beta.8 | MIT */</style>";

    expect((await readStyleSources()).tailwindHeader).toBe("4.0.0-beta.8");
  });

  it("falls back to fetching linked stylesheets", async () => {
    stylesheetLinks(2);
    stubFetch({
      "https://cdn.test/0.css": () => new Response("body{}"),
      "https://cdn.test/1.css": () => new Response("/*! tailwindcss v3.4.17 | MIT */"),
    });

    expect((await readStyleSources()).tailwindHeader).toBe("3.4.17");
  });

  it("fetches at most 8 stylesheets from the cache", async () => {
    stylesheetLinks(10);
    const fetchMock = stubFetch();

    await readStyleSources();

    expect(fetchMock).toHaveBeenCalledTimes(8);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://cdn.test/0.css",
      expect.objectContaining({ cache: "force-cache" }),
    );
  });

  it("ignores failed and rejected stylesheet requests", async () => {
    stylesheetLinks(2);
    stubFetch({
      "https://cdn.test/0.css": () => new Response("/*! tailwindcss v3.0.0 */", { status: 500 }),
      "https://cdn.test/1.css": () => Promise.reject(new TypeError("Failed to fetch")),
    });

    expect((await readStyleSources()).tailwindHeader).toBeNull();
  });

  it("detects v4 from a --tw- @property rule nested in a grouping rule", async () => {
    stubFetch();
    stubStyleSheets([new FakeGroupingRule([new FakePropertyRule("--tw-translate-x")])]);

    expect((await readStyleSources()).tailwindV4Rules).toBe(true);
  });

  it("detects v4 from the theme and utilities layer order", async () => {
    stubFetch();
    stubStyleSheets("cross-origin", [new FakeLayerStatementRule(["theme", "base", "utilities"])]);

    expect((await readStyleSources()).tailwindV4Rules).toBe(true);
  });

  it("ignores unrelated @property and @layer rules", async () => {
    stubFetch();
    stubStyleSheets([
      new FakePropertyRule("--brand-hue"),
      new FakeLayerStatementRule(["reset", "utilities"]),
    ]);

    expect((await readStyleSources()).tailwindV4Rules).toBe(false);
  });
});

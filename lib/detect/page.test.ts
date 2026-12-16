// biome-ignore-all lint/suspicious/noExplicitAny: DOM expandos are untyped by nature

import { describe, expect, it, vi } from "vitest";
import {
  cssVar,
  hasAttributeMatching,
  metaContents,
  readProp,
  sameOriginScriptPath,
  scriptMatch,
  snapshotPage,
} from "./page";

function resourceEntry(name: string, initiatorType: string) {
  return { name, initiatorType } as PerformanceResourceTiming;
}

describe("readProp", () => {
  it("reads a dotted path", () => {
    expect(readProp({ a: { b: { c: "x" } } }, "a.b.c")).toBe("x");
  });

  it("returns undefined when a step is missing", () => {
    expect(readProp({ a: null }, "a.b.c")).toBeUndefined();
    expect(readProp(undefined, "a")).toBeUndefined();
  });

  it("returns undefined when a getter throws", () => {
    const target = {
      get broken() {
        throw new Error("cross-origin");
      },
    };

    expect(readProp(target, "broken.value")).toBeUndefined();
  });
});

describe("snapshotPage", () => {
  it("collects class tokens and attribute names", () => {
    document.body.innerHTML =
      '<div class="a b" data-x="1"><span class="b c" aria-label="y"></span></div>';

    const snapshot = snapshotPage();

    expect([...snapshot.classTokens]).toEqual(expect.arrayContaining(["a", "b", "c"]));
    expect([...snapshot.attributeNames]).toEqual(
      expect.arrayContaining(["class", "data-x", "aria-label"]),
    );
  });

  it("reads classes even when a named form control shadows classList", () => {
    const form = document.createElement("form");
    form.setAttribute("class", "checkout\tform\nactive");
    const input = document.createElement("input");
    input.name = "classList";
    form.append(input);
    document.body.append(form);
    Object.defineProperty(form, "classList", { value: input, configurable: true });

    const snapshot = snapshotPage();
    expect([...snapshot.classTokens]).toEqual(
      expect.arrayContaining(["checkout", "form", "active"]),
    );
  });

  it("indexes expandos by their prefix, keeping the first element", () => {
    document.body.innerHTML = '<div id="first"></div><div id="second"></div>';
    const [first, second] = document.querySelectorAll("div");
    (first as any).__reactFiber$abc = {};
    (second as any).__reactFiber$xyz = {};
    (second as any).__vue_app__ = {};

    const snapshot = snapshotPage();

    expect(snapshot.expandos.get("__reactFiber$")).toBe(first);
    expect(snapshot.expandos.get("__vue_app__")).toBe(second);
  });

  it("caps the number of elements", () => {
    document.body.innerHTML = "<i></i>".repeat(6100);

    expect(snapshotPage().elements).toHaveLength(6000);
  });

  it("lists window keys", () => {
    vi.stubGlobal("webpackChunk_app", []);

    expect(snapshotPage().windowKeys).toContain("webpackChunk_app");
  });

  it("merges script tags with fetched scripts, without duplicates", () => {
    document.head.innerHTML =
      '<script src="https://cdn.test/a.js"></script><script>inline()</script>';
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      resourceEntry("https://cdn.test/a.js", "script"),
      resourceEntry("https://cdn.test/b.js", "script"),
      resourceEntry("https://cdn.test/c.css", "link"),
    ]);

    expect(snapshotPage().scripts).toEqual(["https://cdn.test/a.js", "https://cdn.test/b.js"]);
  });
});

describe("scriptMatch", () => {
  it("returns the first matching URL's match", () => {
    document.head.innerHTML =
      '<script src="https://cdn.test/lib@1.2.3/x.js"></script><script src="https://cdn.test/lib@2.0.0/x.js"></script>';

    expect(scriptMatch(snapshotPage(), /lib@([\d.]+)/)?.[1]).toBe("1.2.3");
  });

  it("returns null without a match", () => {
    expect(scriptMatch(snapshotPage(), /nothing/)).toBeNull();
  });
});

describe("metaContents", () => {
  it("reads nonempty matching meta tags in document order", () => {
    document.head.innerHTML =
      '<meta name="generator" content="Hugo 0.140.0"><meta name="Generator" content=" Extra "><meta name="generator" content="">';

    expect(metaContents("generator")).toEqual(["Hugo 0.140.0", "Extra"]);
    expect(metaContents("description")).toEqual([]);
  });
});

describe("hasAttributeMatching", () => {
  it("returns the first matching attribute name", () => {
    document.body.innerHTML = "<div data-radix-popper-content-wrapper></div>";

    expect(hasAttributeMatching(snapshotPage(), /^data-radix-/)).toBe(
      "data-radix-popper-content-wrapper",
    );
    expect(hasAttributeMatching(snapshotPage(), /^data-v-/)).toBeNull();
  });
});

describe("cssVar", () => {
  it("reads a trimmed custom property from :root by default", () => {
    document.documentElement.style.setProperty("--tw-pan-x", "  initial ");

    expect(cssVar("--tw-pan-x")).toBe("initial");
  });

  it("reads from the given element", () => {
    document.body.style.setProperty("--un-rotate", "0");

    expect(cssVar("--un-rotate", document.body)).toBe("0");
    expect(cssVar("--un-rotate")).toBe("");
  });
});

describe("sameOriginScriptPath", () => {
  it("matches only same-origin paths and skips unparsable URLs", () => {
    const snapshot = {
      scripts: [
        "http://[bad",
        "https://cdn.example.org/etc.clientlibs/a.js",
        `${location.origin}/etc.clientlibs/a.js`,
      ],
    } as ReturnType<typeof snapshotPage>;
    expect(sameOriginScriptPath(snapshot, /^\/etc\.clientlibs\//)).toBe(true);
    snapshot.scripts.pop();
    expect(sameOriginScriptPath(snapshot, /^\/etc\.clientlibs\//)).toBe(false);
  });
});

import { describe, expect, it, vi } from "vitest";
import type { Evidence } from "@/lib/types";
import { createContext } from "@/test/context";
import { provider, renderTree } from "@/test/react-fiber";
import { Collector } from "./collector";
import type { Definition, DetectContext, LibraryDefinition, Signal } from "./definition";
import { runDefinitions } from "./engine";

function library(overrides: Partial<LibraryDefinition> = {}): LibraryDefinition {
  return { id: "lib", name: "Lib", category: "other", ...overrides };
}

function run(definitions: Definition[], ctx?: DetectContext) {
  const collector = new Collector();
  runDefinitions(definitions, ctx ?? createContext({ collector }), collector);
  return collector;
}

function runOne(definition: Definition) {
  const collector = run([definition]);
  return collector.frameworks.get(definition.id) ?? collector.libraries.get(definition.id);
}

describe("signals", () => {
  const cases: { type: string; signal: Signal; arrange: () => void; evidence: Evidence }[] = [
    {
      type: "global",
      signal: { global: "htmx.config" },
      arrange: () => vi.stubGlobal("htmx", { config: {} }),
      evidence: { kind: "global", path: "htmx.config" },
    },
    {
      type: "selector",
      signal: { selector: "#__nuxt" },
      arrange: () => {
        document.body.innerHTML = '<div id="__nuxt"></div>';
      },
      evidence: { kind: "selector", selector: "#__nuxt" },
    },
    {
      type: "attribute",
      signal: { attribute: /^data-radix-/ },
      arrange: () => {
        document.body.innerHTML = "<div data-radix-collection-item></div>";
      },
      evidence: { kind: "attribute", name: "data-radix-collection-item" },
    },
    {
      type: "className",
      signal: { className: /^chakra-/, min: 2 },
      arrange: () => {
        document.body.innerHTML = '<div class="chakra-stack"><p class="chakra-text"></p></div>';
      },
      evidence: { kind: "className", tokens: ["chakra-stack", "chakra-text"] },
    },
    {
      type: "idPrefix (id)",
      signal: { idPrefix: "headlessui-" },
      arrange: () => {
        document.body.innerHTML = '<button id="headlessui-menu-button-1"></button>';
      },
      evidence: { kind: "idPrefix", prefix: "headlessui-" },
    },
    {
      type: "idPrefix (ARIA reference)",
      signal: { idPrefix: "radix-" },
      arrange: () => {
        document.body.innerHTML = '<button aria-controls="radix-:r1:"></button>';
      },
      evidence: { kind: "idPrefix", prefix: "radix-" },
    },
    {
      type: "cssVar on :root",
      signal: { cssVar: "--made-with-panda" },
      arrange: () => document.documentElement.style.setProperty("--made-with-panda", "🐼"),
      evidence: { kind: "cssVar", name: "--made-with-panda" },
    },
    {
      type: "cssVar on body",
      signal: { cssVar: "--tw-pan-x", on: "body" },
      arrange: () => document.body.style.setProperty("--tw-pan-x", "initial"),
      evidence: { kind: "cssVar", name: "--tw-pan-x", on: "body" },
    },
    {
      type: "meta",
      signal: { meta: "generator", pattern: /^Hugo/ },
      arrange: () => {
        document.head.innerHTML = '<meta name="generator" content="Hugo 0.140.0">';
      },
      evidence: { kind: "meta", name: "generator", content: "Hugo 0.140.0" },
    },
    {
      type: "windowKey",
      signal: { windowKey: "webpackChunk" },
      arrange: () => vi.stubGlobal("webpackChunk_app", []),
      evidence: { kind: "windowKey", key: "webpackChunk_app" },
    },
    {
      type: "script",
      signal: { script: /\/gtag\/js\?id=G-/ },
      arrange: () => {
        document.head.innerHTML =
          '<script src="https://www.googletagmanager.com/gtag/js?id=G-TEST"></script>';
      },
      evidence: { kind: "script", url: "https://www.googletagmanager.com/gtag/js" },
    },
    {
      type: "context",
      signal: { context: (value) => value.queryCache, label: "QueryClient context" },
      arrange: () => renderTree([provider({ queryCache: {} })]),
      evidence: { kind: "check", label: "QueryClient context" },
    },
    {
      type: "when",
      signal: { when: () => document.title === "Ready", label: "Ready title" },
      arrange: () => {
        document.title = "Ready";
      },
      evidence: { kind: "check", label: "Ready title" },
    },
  ];

  it.each(cases)("matches a $type signal", ({ signal, arrange, evidence }) => {
    arrange();

    expect(runOne(library({ signals: [signal] }))).toMatchObject({
      confidence: "certain",
      evidence: [evidence],
    });
  });

  it.each(cases)("does not match a $type signal without evidence", ({ signal }) => {
    document.title = "";

    expect(runOne(library({ signals: [signal] }))).toBeUndefined();
  });

  it("requires `min` distinct class tokens", () => {
    document.body.innerHTML = '<div class="chakra-stack"></div><div class="chakra-stack"></div>';

    expect(runOne(library({ signals: [{ className: /^chakra-/, min: 2 }] }))).toBeUndefined();
  });

  it("ignores context values that are not objects or whose predicate throws", () => {
    renderTree([provider("theme"), provider(null), provider({ store: null })]);

    const finding = runOne(
      library({ signals: [{ context: (value) => value.store.getState, label: "Store" }] }),
    );

    expect(finding).toBeUndefined();
  });
});

describe("confidence", () => {
  it("is likely when only heuristic signals hit", () => {
    document.body.innerHTML = '<div class="x1a2b3c"></div>';

    const finding = runOne(library({ signals: [{ className: /^x[a-z0-9]{6}$/, likely: true }] }));

    expect(finding?.confidence).toBe("likely");
  });

  it("is certain when a heuristic and a verified signal both hit", () => {
    vi.stubGlobal("Lib", {});
    document.body.innerHTML = '<div class="lib-root"></div>';

    const finding = runOne(
      library({ signals: [{ className: /^lib-/, likely: true }, { global: "Lib" }] }),
    );

    expect(finding?.confidence).toBe("certain");
  });

  it("is certain when a version source resolves, even without signals", () => {
    vi.stubGlobal("Lib", { version: "2.3.4" });

    const finding = runOne(library({ version: [{ global: "Lib.version" }] }));

    expect(finding).toMatchObject({ version: "2.3.4", confidence: "certain" });
  });

  it("upgrades a heuristic match when a version source resolves", () => {
    document.body.innerHTML = '<div class="lib-root"></div>';
    vi.stubGlobal("Lib", { version: "1.0.0" });

    const finding = runOne(
      library({
        signals: [{ className: /^lib-/, likely: true }],
        version: [{ global: "Lib.version" }],
      }),
    );

    expect(finding?.confidence).toBe("certain");
  });
});

describe("version sources", () => {
  it("ignores a global that holds no version number", () => {
    vi.stubGlobal("Lib", { version: "concealed" });

    expect(runOne(library({ version: [{ global: "Lib.version" }] }))).toBeUndefined();
  });

  it("reads a global with an optional prefix", () => {
    vi.stubGlobal("Lib", { version: "3.1" });

    expect(runOne(library({ version: [{ global: "Lib.version", prefix: "v" }] }))?.version).toBe(
      "v3.1",
    );
  });

  it("reads an attribute of the first matching element", () => {
    document.head.innerHTML = '<style data-styled data-styled-version="6.1.13"></style>';

    const finding = runOne(
      library({ version: [{ selector: "style[data-styled]", attribute: "data-styled-version" }] }),
    );

    expect(finding?.version).toBe("6.1.13");
  });

  it("reads the first capture group of a meta tag", () => {
    document.head.innerHTML = '<meta name="generator" content="Docusaurus v3.6.3">';

    const finding = runOne(
      library({ version: [{ meta: "generator", pattern: /^Docusaurus v([\d.]+)/ }] }),
    );

    expect(finding?.version).toBe("3.6.3");
  });

  it("reads the first capture group of a script URL", () => {
    document.head.innerHTML = '<script src="https://cdn.test/npm/lib@4.5.6/dist/lib.js"></script>';

    expect(runOne(library({ version: [{ script: /lib@([\d.]+)\// }] }))?.version).toBe("4.5.6");
  });

  it("calls a reader source with the context", () => {
    const read = vi.fn((ctx: DetectContext) => (ctx.headers ? "from-headers" : null));
    const collector = new Collector();
    const ctx = createContext({ collector, headers: new Headers() });

    runDefinitions([library({ version: [{ label: "Headers", read }] })], ctx, collector);

    expect(read).toHaveBeenCalledWith(ctx);
    expect(collector.libraries.get("lib")?.version).toBe("from-headers");
  });

  it("uses the first source that resolves and skips empty or non-string values", () => {
    vi.stubGlobal("Lib", { version: "", build: 42, release: "1.2.0" });
    const later = vi.fn(() => "9.9.9");

    const finding = runOne(
      library({
        version: [
          { global: "Lib.version" },
          { global: "Lib.build" },
          { global: "Lib.release" },
          { label: "Later", read: later },
        ],
      }),
    );

    expect(finding?.version).toBe("1.2.0");
    expect(later).not.toHaveBeenCalled();
  });

  it("falls back to the first matching signal's version", () => {
    document.body.style.setProperty("--tw-pan-x", "initial");
    document.body.style.setProperty("--tw-ring-offset-shadow", "0 0 #0000");

    const finding = runOne(
      library({
        signals: [
          { cssVar: "--tw-border-style", on: "body", version: "4.x" },
          { cssVar: "--tw-pan-x", on: "body", version: "3.x" },
          { cssVar: "--tw-ring-offset-shadow", on: "body", version: "3.0" },
        ],
      }),
    );

    expect(finding?.version).toBe("3.x");
  });

  it("prefers a resolved source over a signal's fallback version", () => {
    document.body.style.setProperty("--tw-pan-x", "initial");

    const finding = runOne(
      library({
        signals: [{ cssVar: "--tw-pan-x", on: "body", version: "3.x" }],
        version: [{ label: "Stylesheet", read: () => "3.4.17" }],
      }),
    );

    expect(finding?.version).toBe("3.4.17");
  });
});

describe("evidence", () => {
  it("lists every matching signal and marks heuristic ones", () => {
    vi.stubGlobal("Lib", {});
    document.body.innerHTML = '<div class="lib-root"></div>';

    const finding = runOne(
      library({
        signals: [{ className: /^lib-/, likely: true }, { global: "Lib" }, { global: "Missing" }],
      }),
    );

    expect(finding?.evidence).toEqual([
      { kind: "className", tokens: ["lib-root"], likely: true },
      { kind: "global", path: "Lib" },
    ]);
  });

  it("adds the version source that resolved with its version", () => {
    vi.stubGlobal("Lib", { version: "2.0.0" });
    document.head.innerHTML =
      '<script src="https://cdn.test/lib@2.0.0/lib.js?key=secret#x"></script>';

    const finding = runOne(
      library({
        version: [
          { global: "Lib.missing" },
          { script: /lib@([\d.]+)\// },
          { global: "Lib.version" },
        ],
      }),
    );

    expect(finding?.evidence).toEqual([
      { kind: "script", url: "https://cdn.test/lib@2.0.0/lib.js", version: "2.0.0" },
    ]);
  });

  it("puts the version on a signal that found the same thing", () => {
    document.body.innerHTML = '<app-root ng-version="19.2.0"></app-root>';

    const finding = runOne(
      library({
        signals: [{ selector: "[ng-version]" }],
        version: [{ selector: "[ng-version]", attribute: "ng-version" }],
      }),
    );

    expect(finding?.evidence).toEqual([
      { kind: "selector", selector: "[ng-version]", version: "19.2.0" },
    ]);
  });

  it("labels a reader source and accepts only full versions from a semver global", () => {
    vi.stubGlobal("Lib", { version: "beta 2" });

    const finding = runOne(
      library({
        version: [
          { global: "Lib.version", semver: true },
          { label: "Lib API", read: () => "2.1.0" },
        ],
      }),
    );

    expect(finding?.evidence).toEqual([{ kind: "check", label: "Lib API", version: "2.1.0" }]);
  });

  it("samples at most three matching class names", () => {
    document.body.innerHTML = '<p class="x-a x-b x-c x-d x-e"></p>';

    const finding = runOne(library({ signals: [{ className: /^x-/, min: 4 }] }));

    expect(finding?.evidence).toEqual([{ kind: "className", tokens: ["x-a", "x-b", "x-c"] }]);
  });

  it("shortens long meta content", () => {
    document.head.innerHTML = `<meta name="generator" content="Site ${"x".repeat(200)}">`;

    const finding = runOne(library({ signals: [{ meta: "generator", pattern: /^Site/ }] }));

    expect(finding?.evidence).toEqual([
      { kind: "meta", name: "generator", content: `Site ${"x".repeat(75)}` },
    ]);
  });
});

describe("modes", () => {
  it("combines signal modes with definition modes", () => {
    vi.stubGlobal("Lib", {});
    document.body.innerHTML = "<lib-root></lib-root>";

    const finding = runOne(
      library({
        signals: [
          { global: "Lib", mode: "Global build" },
          { selector: "lib-root", mode: "Custom elements" },
          { selector: "lib-missing", mode: "Never" },
        ],
        modes: () => ["SSR", false, null, undefined],
      }),
    );

    expect(finding?.modes).toEqual(["Global build", "Custom elements", "SSR"]);
  });

  it("evaluates definition modes only after a match", () => {
    const modes = vi.fn(() => ["SSR"]);

    runOne(library({ signals: [{ global: "Missing" }], modes }));

    expect(modes).not.toHaveBeenCalled();
  });
});

describe("runDefinitions", () => {
  it("skips a definition whose precondition fails without testing its signals", () => {
    const signal = vi.fn(() => true);

    const finding = runOne(
      library({ when: () => false, signals: [{ when: signal, label: "Signal" }] }),
    );

    expect(finding).toBeUndefined();
    expect(signal).not.toHaveBeenCalled();
  });

  it("records frameworks with a static or computed role", () => {
    vi.stubGlobal("App", {});

    const collector = run([
      { id: "static", name: "Static", role: "runtime", signals: [{ global: "App" }] },
      { id: "computed", name: "Computed", role: () => "meta", signals: [{ global: "App" }] },
    ]);

    expect(collector.frameworks.get("static")?.role).toBe("runtime");
    expect(collector.frameworks.get("computed")?.role).toBe("meta");
    expect(collector.libraries.size).toBe(0);
  });

  it("keeps going when a definition throws", () => {
    vi.stubGlobal("App", {});

    const collector = run([
      library({
        id: "broken",
        signals: [
          {
            when: () => {
              throw new Error("odd page");
            },
            label: "Throws",
          },
        ],
      }),
      library({ id: "fine", signals: [{ global: "App" }] }),
    ]);

    expect(collector.has("broken")).toBe(false);
    expect(collector.has("fine")).toBe(true);
  });

  it("lets ctx.has() see only definitions evaluated earlier", () => {
    vi.stubGlobal("App", {});
    const dependsOnBase = (id: string) =>
      library({ id, signals: [{ when: (ctx) => ctx.has("base"), label: "Base" }] });

    const collector = run([
      dependsOnBase("before"),
      library({ id: "base", signals: [{ global: "App" }] }),
      dependsOnBase("after"),
    ]);

    expect(collector.has("before")).toBe(false);
    expect(collector.has("after")).toBe(true);
  });
});

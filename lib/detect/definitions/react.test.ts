import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import {
  legacyFiberRoot,
  provider,
  react18FiberRoot,
  react19FiberRoot,
  renderTree,
} from "@/test/react-fiber";
import { reactDefinitions } from "./react";

const detectReact = (headers?: Headers) => runAll(reactDefinitions, { headers: headers ?? null });

describe("React", () => {
  it("reads the exact version from React DevTools", () => {
    vi.stubGlobal("__REACT_DEVTOOLS_GLOBAL_HOOK__", {
      renderers: new Map([[1, { version: "19.1.0" }]]),
    });
    renderTree([]);

    expect(detectReact().frameworks.get("react")?.version).toBe("19.1.0");
  });

  it.each([
    ["19+", react19FiberRoot, "createRoot / hydrateRoot"],
    ["18", react18FiberRoot, "createRoot / hydrateRoot"],
    [undefined, legacyFiberRoot, "Legacy root (ReactDOM.render)"],
  ])("infers version %s from the FiberRoot shape", (version, fiberRoot, mode) => {
    renderTree([], fiberRoot);

    const react = detectReact().frameworks.get("react");

    expect(react?.version).toBe(version);
    expect(react?.modes).toEqual([mode]);
  });

  it("counts multiple roots", () => {
    renderTree([]);
    renderTree([]);

    expect(detectReact().frameworks.get("react")?.modes).toContain("2 roots");
  });

  it("labels React only when all mounted roots are widgets", () => {
    vi.stubGlobal("Liferay", { ThemeDisplay: {} });
    renderTree([], react18FiberRoot);
    document.getElementById("root")?.classList.add("lfr-tooltip-scope");

    expect(detectReact().frameworks.get("react")?.modes).toContain("Widget");

    renderTree([], react19FiberRoot);
    const finding = detectReact().frameworks.get("react");
    expect(finding?.modes).not.toContain("Widget");
    expect(finding?.version).toBe("19+");
  });

  it("is likely ≤17 from data-reactroot alone", () => {
    document.body.innerHTML = "<div data-reactroot></div>";

    expect(detectReact().frameworks.get("react")).toMatchObject({
      version: "≤17",
      confidence: "likely",
    });
  });
});

describe("Next.js", () => {
  it.each([
    [{ gssp: true }, "getServerSideProps (SSR)"],
    [{ gsp: true }, "getStaticProps (SSG)"],
    [{ gip: true }, "getInitialProps"],
    [{ autoExport: true }, "Automatic static optimization"],
    [{ nextExport: true, gssp: true }, "Static export"],
  ])("reports the Pages Router data method of %o", (nextData, mode) => {
    vi.stubGlobal("__NEXT_DATA__", nextData);

    expect(detectReact().frameworks.get("next")?.modes).toEqual(["Pages Router", mode]);
  });

  it("reports the App Router and prerendering", () => {
    vi.stubGlobal("__next_f", []);

    const next = detectReact(new Headers({ "x-nextjs-prerender": "1" })).frameworks.get("next");

    expect(next).toMatchObject({ role: "meta", modes: ["App Router", "Prerendered"] });
  });
});

describe("Remix 3", () => {
  it("is found by its hydration comments, without React", () => {
    document.body.innerHTML = "<!-- rmx:h:he058785c --><button></button><!-- /rmx:h -->";

    expect(runAll(reactDefinitions).frameworks.get("remix")).toMatchObject({
      version: "3",
      modes: [],
      confidence: "certain",
    });
  });

  it("is found by the frame comments alone", () => {
    document.body.innerHTML = "<!-- rmx:f:f1 --><p></p><!-- /rmx:f -->";

    expect(runAll(reactDefinitions).frameworks.get("remix")?.version).toBe("3");
  });

  it("keeps the SSR mode of a Remix 2 context", () => {
    vi.stubGlobal("__remixContext", { state: {} });

    expect(runAll(reactDefinitions).frameworks.get("remix")?.modes).toEqual(["SSR"]);
  });

  it("ignores comments that only mention it", () => {
    document.body.innerHTML = "<!-- ported from rmx:h: markers -->";

    expect(runAll(reactDefinitions).has("remix")).toBe(false);
  });
});

describe("React Router", () => {
  const route = (extra: object = {}) => ({ path: "/", ...extra });

  it("is a meta-framework in Framework mode", () => {
    vi.stubGlobal("__reactRouterContext", { isSpaMode: true });
    vi.stubGlobal("__reactRouterVersion", "7.6.0");

    expect(detectReact().frameworks.get("react-router")).toMatchObject({
      role: "meta",
      version: "7.6.0",
      modes: ["Framework mode", "SPA (ssr: false)"],
    });
  });

  it.each([
    [{ ssr: false }, "Prerender (ssr: false)"],
    [{ ssr: true }, "SSR"],
  ])("tells Framework mode rendering apart from %o", (context, mode) => {
    vi.stubGlobal("__reactRouterContext", context);

    expect(detectReact().frameworks.get("react-router")?.modes).toEqual(["Framework mode", mode]);
  });

  it("is a router in Data mode and counts nested and lazy routes", () => {
    const router = {
      navigate: () => {},
      routes: [route({ children: [route({ lazy: () => {} }), route()] }), route()],
    };
    renderTree([provider({ router })]);

    expect(detectReact().frameworks.get("react-router")).toMatchObject({
      role: "router",
      modes: ["Data mode", "4 routes (1 lazy)"],
    });
  });

  it("recognises Declarative mode from the navigation context", () => {
    renderTree([provider({ basename: "/", navigator: { createHref: () => "" } })]);

    expect(detectReact().frameworks.get("react-router")?.modes).toEqual(["Declarative mode"]);
  });
});

describe("TanStack", () => {
  const routerValue = { routeTree: {}, routesById: { __root__: {}, "/": {}, "/about": {} } };

  it("reports TanStack Router with its route count", () => {
    renderTree([provider(routerValue)]);

    const collector = detectReact();

    expect(collector.frameworks.get("tanstack-router")?.modes).toEqual(["3 routes"]);
    expect(collector.has("tanstack-start")).toBe(false);
  });

  it("reports TanStack Start instead of the router it wraps", () => {
    vi.stubGlobal("__TSS_START_OPTIONS__", {});
    vi.stubGlobal("$_TSR", {});
    renderTree([provider(routerValue)]);

    const collector = detectReact();

    expect(collector.frameworks.get("tanstack-start")?.modes).toEqual(["SSR", "3 routes"]);
    expect(collector.has("tanstack-router")).toBe(false);
  });
});

describe("TanStack Redact", () => {
  const redactRenderer = { rendererPackageName: "@tanstack/redact", version: "19.2.3" };
  const reactRenderer = { rendererPackageName: "react-dom", version: "19.1.0" };

  const stubRedact = (...renderers: object[]) => {
    vi.stubGlobal(Symbol.for("@tanstack/redact.ReactSharedInternals"), { H: null });
    vi.stubGlobal("__REACT_DEVTOOLS_GLOBAL_HOOK__", { renderers: new Map(renderers.entries()) });
  };

  it("is reported instead of React, even when it registers with React DevTools", () => {
    stubRedact(redactRenderer);

    const collector = detectReact();

    expect(collector.frameworks.get("tanstack-redact")).toMatchObject({
      role: "runtime",
      confidence: "certain",
    });
    expect(collector.has("react")).toBe(false);
  });

  it("is reported next to a native React root with React's own version", () => {
    stubRedact(redactRenderer, reactRenderer);
    renderTree([]);

    const collector = detectReact();

    expect(collector.has("tanstack-redact")).toBe(true);
    expect(collector.frameworks.get("react")?.version).toBe("19.1.0");
  });
});

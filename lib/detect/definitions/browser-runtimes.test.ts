import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { hostRoot, mountRoot } from "@/test/react-fiber";
import { browserRuntimeDefinitions } from "./browser-runtimes";

const detect = () => runAll(browserRuntimeDefinitions);

function loadScript(src: string): void {
  const script = document.createElement("script");
  script.src = src;
  document.head.append(script);
}

describe("Elm and Mithril.js", () => {
  it("recognizes the exported initializers of nested Elm modules", () => {
    const init = vi.fn();
    vi.stubGlobal("Elm", { App: { View: { init } } });

    expect(detect().frameworks.get("elm")).toMatchObject({
      role: "runtime",
      confidence: "certain",
    });
    expect(init).not.toHaveBeenCalled();
  });

  it("recognizes an Elm embed from the legacy exports", () => {
    vi.stubGlobal("Elm", { Main: { embed: vi.fn(), fullscreen: vi.fn() } });

    expect(detect().has("elm")).toBe(true);
  });

  it("reads the string version of Mithril 1.x", () => {
    vi.stubGlobal(
      "m",
      Object.assign(vi.fn(), {
        mount: vi.fn(),
        route: vi.fn(),
        render: vi.fn(),
        redraw: vi.fn(),
        version: "1.1.7",
      }),
    );
    expect(detect().frameworks.get("mithril")?.version).toBe("1.1.7");
  });

  it("recognizes the Mithril UMD API without calling a version method", () => {
    const version = vi.fn(() => "0.2.5");
    const m = Object.assign(vi.fn(), {
      mount: vi.fn(),
      route: vi.fn(),
      render: vi.fn(),
      redraw: vi.fn(),
      version,
    });
    vi.stubGlobal("m", m);

    expect(detect().frameworks.get("mithril")).toMatchObject({
      role: "runtime",
      confidence: "certain",
    });
    expect(detect().frameworks.get("mithril")?.version).toBeUndefined();
    expect(version).not.toHaveBeenCalled();
  });
});

describe("Ajax.NET Professional", () => {
  it("matches the AjaxPro browser API", () => {
    vi.stubGlobal("AjaxPro", { AjaxClass: vi.fn(), Request: vi.fn() });

    expect(detect().libraries.get("ajaxpro")).toMatchObject({
      category: "other",
      confidence: "certain",
    });
  });

  it("matches the core and prototype scripts only when they share a prefix", () => {
    loadScript("/first/ajaxpro/core.ashx");
    loadScript("/app/ajaxpro/(S(session))/prototype.ashx?cache=1");
    expect(detect().has("ajaxpro")).toBe(false);

    loadScript("/app/ajaxpro/(S(session))/core.ashx");
    expect(detect().libraries.get("ajaxpro")?.confidence).toBe("likely");
  });
});

describe("Datastar", () => {
  it("reads the release version from the official alias bundle", () => {
    loadScript("https://cdn.jsdelivr.net/gh/starfederation/datastar@main/bundles/datastar.js");
    loadScript(
      "https://cdn.jsdelivr.net/gh/starfederation/datastar@v1.0.4/bundles/datastar-aliased.js",
    );

    expect(detect().frameworks.get("datastar")).toMatchObject({
      version: "1.0.4",
      confidence: "certain",
    });
  });

  it.each([
    ["data-signals", "data-on:click"],
    ["data-signals", "data-on-click"],
    ["data-star-signals", "data-star-on:click"],
  ])("marks %s and %s with a Datastar action as likely", (signals, event) => {
    document.body.innerHTML = `<div ${signals}="{busy: false}"><button ${event}="@post('/save')">Save</button></div>`;

    expect(detect().frameworks.get("datastar")).toMatchObject({
      role: "runtime",
      confidence: "likely",
    });
  });

  it("reads the version from the npm bundle and accepts any action attribute", () => {
    loadScript("https://unpkg.com/@starfederation/datastar@1.0.0/dist/datastar.js");
    expect(detect().frameworks.get("datastar")).toMatchObject({
      version: "1.0.0",
      confidence: "certain",
    });

    document.head.innerHTML = "";
    document.body.innerHTML = `<div data-signals="{a: 1}" data-init="@get('/feed')"></div>`;
    expect(detect().frameworks.get("datastar")?.confidence).toBe("likely");
  });

  it("ignores generic attributes, code samples and lookalike bundle hosts", () => {
    loadScript(
      "https://cdn.jsdelivr.net.example.com/gh/starfederation/datastar@v1.0.4/bundles/datastar.js",
    );
    document.body.innerHTML = `
      <input data-bind="title" data-text="title" data-signals="title">
      <pre><code data-on:click="@post('/save')">sample</code></pre>
      <button data-on-click="save()">Save</button>`;

    expect(detect().has("datastar")).toBe(false);
  });
});

describe("Frontity and RedwoodJS", () => {
  it("recognizes Frontity's default generator marker", () => {
    document.head.innerHTML = '<meta name="generator" content="Frontity">';

    expect(detect().frameworks.get("frontity")).toMatchObject({
      role: "meta",
      confidence: "certain",
    });
  });

  it("recognizes Frontity's server-rendered state script and public path", () => {
    document.body.innerHTML =
      '<script id="__FRONTITY_CONNECT_STATE__" type="application/json">{}</script>';
    expect(detect().has("frontity")).toBe(true);

    document.body.innerHTML = "";
    expect(detect().has("frontity")).toBe(false);
    vi.stubGlobal("__FRONTITY_PUBLIC_PATH__", "/static/");
    expect(detect().has("frontity")).toBe(true);
  });

  it("recognizes a prerendered Redwood page by its Apollo state", () => {
    vi.stubGlobal("__REDWOOD__APOLLO_STATE", {});
    expect(detect().frameworks.get("redwood")).toMatchObject({ confidence: "certain" });
  });

  it("recognizes Frontity's client store without a generator marker", () => {
    vi.stubGlobal("frontity", { state: { frontity: { platform: "client" } }, actions: {} });

    expect(detect().has("frontity")).toBe(true);
  });

  it("requires a React root on the Redwood container itself", () => {
    const redwood = document.createElement("div");
    redwood.id = "redwood-app";
    const widget = document.createElement("div");
    document.body.append(redwood, widget);
    mountRoot(widget, hostRoot([], { containerInfo: widget }));
    expect(detect().has("redwood")).toBe(false);

    mountRoot(redwood, hostRoot([], { containerInfo: redwood }));
    expect(detect().frameworks.get("redwood")).toMatchObject({
      role: "meta",
      confidence: "likely",
    });
  });
});

describe("Versioned browser runtimes", () => {
  it.each([
    {
      id: "ef",
      name: "ef",
      global: { create: vi.fn(), t: vi.fn(), version: "0.17.4+debug" },
      version: "0.17.4+debug",
    },
    {
      id: "moon",
      name: "Moon",
      global: {
        use: vi.fn(),
        run: vi.fn(),
        view: { driver: vi.fn(), m: {} },
        route: { driver: {}, router: {} },
        version: "1.0.0-beta.7",
      },
      version: "1.0.0-beta.7",
    },
    {
      id: "moon",
      name: "Moon",
      global: Object.assign(function moon() {}, {
        compile: vi.fn(),
        prototype: { mount: vi.fn() },
        version: "0.11.0",
      }),
      version: "0.11.0",
    },
    {
      id: "enyo",
      name: "enyo",
      global: { kind: vi.fn(), version: { enyo: "2.5.1" } },
      version: "2.5.1",
    },
    {
      id: "inferno",
      name: "Inferno",
      global: { createVNode: vi.fn(), render: vi.fn(), version: "9.1.0" },
      version: "9.1.0",
    },
    {
      id: "rightjs",
      name: "RightJS",
      global: Object.assign(vi.fn(), { modules: ["core"], version: "2.3.0" }),
      version: "2.3.0",
    },
  ])("reads $id version $version from the browser API", ({ id, name, global, version }) => {
    vi.stubGlobal(name, global);

    expect(detect().frameworks.get(id)).toMatchObject({
      role: "runtime",
      version,
      confidence: "certain",
    });
  });

  it("reads Unpoly's string version when its navigation API is present", () => {
    vi.stubGlobal("up", { render: vi.fn(), on: vi.fn(), version: "3.12.1" });

    expect(detect().frameworks.get("unpoly")).toMatchObject({ role: "router", version: "3.12.1" });
  });

  it("distinguishes Sencha Touch from Ext JS and shared Ext Core", () => {
    vi.stubGlobal("Ext", {
      versions: { extjs: { version: "4.2.1.883" }, core: { version: "4.2.1" } },
    });
    expect(detect().has("sencha-touch")).toBe(false);

    vi.stubGlobal("Ext", { versions: { touch: { version: "2.1.0" } } });
    expect(detect().frameworks.get("sencha-touch")).toMatchObject({
      role: "runtime",
      version: "2.1.0",
    });
  });

  it("ignores ambiguous globals and unrelated DOM markers", () => {
    vi.stubGlobal("Elm", { init: vi.fn() });
    vi.stubGlobal("m", Object.assign(vi.fn(), { render: vi.fn(), version: "2.0.0" }));
    vi.stubGlobal("ef", { version: "0.17.4" });
    vi.stubGlobal("Moon", { version: "1.0.0" });
    vi.stubGlobal("enyo", { version: { enyo: "2.5.1" } });
    vi.stubGlobal("up", { version: "3.12.1" });
    vi.stubGlobal("Inferno", { version: "9.1.0" });
    vi.stubGlobal("RightJS", { version: "2.3.0" });
    document.head.innerHTML = '<meta name="generator" content="Frontity-independent project">';
    document.body.innerHTML = '<div id="root"></div><div id="redwood-app"></div>';

    expect(detect().frameworks.size).toBe(0);
    expect(detect().libraries.size).toBe(0);
  });
});

describe("Strapdown.js", () => {
  it("reads the release from the upstream script URL", () => {
    loadScript("https://strapdownjs.com/v/0.2/strapdown.js");

    expect(detect().libraries.get("strapdown")).toMatchObject({
      version: "0.2",
      confidence: "certain",
    });
  });

  it("recognizes the rendered layout with the self-hosted script", () => {
    loadScript("/assets/strapdown.js");
    document.body.innerHTML = '<div id="content" class="container"></div>';
    expect(detect().has("strapdown")).toBe(false);

    document.body.insertAdjacentHTML(
      "beforeend",
      '<div class="navbar"><div id="headline"></div></div>',
    );
    expect(detect().libraries.get("strapdown")?.confidence).toBe("likely");
  });
});

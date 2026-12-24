// biome-ignore-all lint/suspicious/noExplicitAny: DOM expandos are untyped by nature

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { frameworkDefinitions } from "./frameworks";

const detectFrameworks = (headers?: Headers) =>
  runAll(frameworkDefinitions, { headers: headers ?? null });

describe("Svelte", () => {
  it("joins every runtime version Svelte registers", () => {
    vi.stubGlobal("__svelte", { v: new Set(["5"]) });

    expect(detectFrameworks().frameworks.get("svelte")).toMatchObject({
      version: "5",
      confidence: "certain",
    });
  });

  it("is likely from scoped class names alone", () => {
    document.body.innerHTML = '<p class="svelte-1x2y3z">Hi</p>';

    expect(detectFrameworks().frameworks.get("svelte")?.confidence).toBe("likely");
  });

  it("reports SvelteKit from its router attributes", () => {
    document.body.setAttribute("data-sveltekit-preload-data", "hover");

    expect(detectFrameworks().frameworks.get("sveltekit")?.role).toBe("meta");
  });
});

describe("Astro", () => {
  it("counts islands and reads the generator version", () => {
    document.head.innerHTML = '<meta name="generator" content="Astro v5.2.0">';
    document.body.innerHTML =
      "<astro-island></astro-island><astro-island></astro-island><a data-astro-transition-scope>x</a>";

    expect(detectFrameworks().frameworks.get("astro")).toMatchObject({
      version: "5.2.0",
      modes: ["2 islands", "View Transitions"],
    });
  });

  it("calls out a page without islands", () => {
    document.body.innerHTML = "<main data-astro-cid-abc123></main>";

    expect(detectFrameworks().frameworks.get("astro")?.modes).toEqual(["No islands"]);
  });
});

describe("Angular", () => {
  it.each([
    ["ssg", "SSG"],
    ["ssr", "SSR"],
    ["custom", "custom"],
  ])("reports the %s server context, hydration and Zone.js", (context, mode) => {
    vi.stubGlobal("Zone", {});
    document.body.innerHTML = `<app-root ng-version="19.1.0" ng-server-context="${context}"><div ngh="0"></div></app-root>`;

    expect(detectFrameworks().frameworks.get("angular")).toMatchObject({
      version: "19.1.0",
      modes: [mode, "Hydration", "Zone.js"],
    });
  });

  it("reports a zoneless client-only app", () => {
    document.body.innerHTML = '<app-root ng-version="20.0.0"></app-root>';

    expect(detectFrameworks().frameworks.get("angular")?.modes).toEqual(["Zoneless"]);
  });
});

describe("Preact and Fresh", () => {
  it("reports Preact 10 from vnode expandos and Fresh on top of it", () => {
    const element = document.createElement("div");
    (element as any).__k = { __e: element, __k: [] };
    document.body.append(element);
    document.body.insertAdjacentHTML("beforeend", '<script id="__FRSH_STATE_abc"></script>');

    const collector = detectFrameworks();

    expect(collector.frameworks.get("preact")?.version).toBe("10+");
    expect(collector.has("fresh")).toBe(true);
  });

  it("ignores Fresh markup without Preact", () => {
    document.body.innerHTML = '<script id="__FRSH_STATE_abc"></script>';

    expect(detectFrameworks().has("fresh")).toBe(false);
  });

  it("labels Preact detected only inside Civic Cookie Control", () => {
    document.body.innerHTML = '<div id="ccc"></div>';
    const element = document.getElementById("ccc");
    (element as any).__k = { __e: element, __k: [] };
    vi.stubGlobal("CookieControl", { load: () => {} });

    expect(detectFrameworks().frameworks.get("preact")?.modes).toEqual(["Widget"]);
  });

  it.each(["hs-banner-parent", "transcend-consent-manager", "fides-overlay"])(
    "labels Preact detected only inside #%s",
    (id) => {
      document.body.innerHTML = `<div id="${id}"><div></div></div>`;
      const element = document.querySelector(`#${id} > div`);
      (element as any).__k = { __e: element, __k: [] };

      expect(detectFrameworks().frameworks.get("preact")?.modes).toEqual(["Widget"]);
    },
  );
});

describe("HubSpot CMS", () => {
  it("needs the exact generator meta", () => {
    document.head.innerHTML = '<meta name="generator" content="HubSpot">';
    expect(detectFrameworks().frameworks.get("hubspot-cms")?.confidence).toBe("certain");

    document.head.innerHTML = '<meta name="generator" content="HubSpot Theme Builder">';
    expect(detectFrameworks().has("hubspot-cms")).toBe(false);
  });
});

describe("Solid", () => {
  afterEach(() => {
    delete (document as any)._$DX_DELEGATE;
  });

  it("is likely from the event registry DOM Expressions keeps on document", () => {
    (document as any)._$DX_DELEGATE = new Set(["click", "input"]);

    expect(detectFrameworks().frameworks.get("solid")).toMatchObject({
      confidence: "likely",
      evidence: [{ kind: "check", label: "DOM Expressions event registry on document" }],
    });
  });

  it("is certain once hydration state confirms it", () => {
    (document as any)._$DX_DELEGATE = new Set(["click"]);
    vi.stubGlobal("_$HY", { events: [], completed: new WeakSet(), r: {} });

    expect(detectFrameworks().frameworks.get("solid")?.confidence).toBe("certain");
  });

  it("ignores a lookalike key that is not a Set", () => {
    (document as any)._$DX_DELEGATE = ["click"];

    expect(detectFrameworks().has("solid")).toBe(false);
  });

  it("is likely from hydration keys alone", () => {
    document.body.innerHTML = '<div data-hk="0-0-0"></div>';

    expect(detectFrameworks().frameworks.get("solid")?.confidence).toBe("likely");
  });
});

describe("Lit", () => {
  it("reports the highest lit-html version, comparing numerically", () => {
    vi.stubGlobal("litHtmlVersions", ["3.1.0", "3.2.1", "3.10.0"]);

    expect(detectFrameworks().frameworks.get("lit")?.version).toBe("3.10.0");
  });

  it("ignores lit-element and reactive-element versions, which lag one major behind Lit", () => {
    vi.stubGlobal("litElementVersions", ["4.1.1"]);
    vi.stubGlobal("reactiveElementVersions", ["2.0.4"]);

    const lit = detectFrameworks().frameworks.get("lit");
    expect(lit).toBeDefined();
    expect(lit?.version).toBeUndefined();
  });
});

describe("Marko", () => {
  it("needs the runtime and its resume comments for Marko 6", () => {
    vi.stubGlobal(
      "M",
      Object.assign(() => {}, { _: {} }),
    );
    document.body.innerHTML = "<div><!--M_#0--></div>";

    expect(detectFrameworks().frameworks.get("marko")).toMatchObject({
      version: "6",
      confidence: "certain",
    });
  });

  it("does not trust a bare window.M", () => {
    vi.stubGlobal(
      "M",
      Object.assign(() => {}, { _: {} }),
    );

    expect(detectFrameworks().has("marko")).toBe(false);
  });
});

describe("WordPress", () => {
  it("reads the version and the plugins it can see", () => {
    document.head.innerHTML =
      '<meta name="generator" content="WordPress 6.7.1"><link rel="https://api.w.org/" href="/wp-json/">';
    vi.stubGlobal("woocommerce_params", {});
    vi.stubGlobal("elementorFrontendConfig", {});

    expect(detectFrameworks().frameworks.get("wordpress")).toMatchObject({
      version: "6.7.1",
      modes: ["WooCommerce", "Elementor"],
    });
  });
});

describe("Fumadocs", () => {
  it.each([
    "nd-docs-layout",
    "nd-home-layout",
    "nd-notebook-layout",
    "nd-flux-layout",
    "nd-subnav",
    "nd-tocnav",
  ])("is certain from the #%s element of its layouts", (id) => {
    document.body.innerHTML = `<div id="${id}"></div>`;

    expect(detectFrameworks().frameworks.get("fumadocs")).toMatchObject({
      role: "meta",
      confidence: "certain",
    });
  });

  it("is certain from its theme on a page with a custom layout", () => {
    document.documentElement.style.setProperty("--color-fd-background", "#fff");

    expect(detectFrameworks().frameworks.get("fumadocs")?.confidence).toBe("certain");
  });

  it("ignores #nd-nav, which v0.dev uses without Fumadocs", () => {
    document.body.innerHTML = '<header id="nd-nav"></header>';

    expect(detectFrameworks().has("fumadocs")).toBe(false);
  });
});

describe("Drupal", () => {
  it("reports older versions with settings nested on the Drupal runtime", () => {
    vi.stubGlobal("Drupal", { attachBehaviors: () => {}, settings: {} });

    expect(detectFrameworks().frameworks.get("drupal")?.confidence).toBe("certain");
  });
});

describe("MediaWiki", () => {
  const stubMediaWiki = (get: (key: string) => unknown) =>
    vi.stubGlobal("mw", { config: { get }, loader: { using: () => {} } });

  beforeEach(() => {
    document.body.className = "mediawiki skin-vector";
  });

  it("reads the version from mw.config", () => {
    stubMediaWiki((key) => (key === "wgVersion" ? "1.48.0-wmf.8" : null));

    const finding = detectFrameworks().frameworks.get("mediawiki");
    expect(finding).toMatchObject({ version: "1.48.0-wmf.8", confidence: "certain" });
    expect(finding?.evidence).toContainEqual(
      expect.objectContaining({ kind: "check", label: "mw.config wgVersion" }),
    );
  });

  it("reads the version from the generator meta without the mw global", () => {
    document.head.innerHTML = '<meta name="generator" content="MediaWiki 1.39.10">';

    const finding = detectFrameworks().frameworks.get("mediawiki");
    expect(finding?.version).toBe("1.39.10");
    expect(finding?.evidence).toContainEqual(
      expect.objectContaining({ kind: "meta", name: "generator" }),
    );
  });

  it("matches a generator meta without a version", () => {
    document.head.innerHTML = '<meta name="generator" content="MediaWiki">';

    expect(detectFrameworks().has("mediawiki")).toBe(true);
  });

  it("falls back to the generator meta when mw.config throws", () => {
    stubMediaWiki(() => {
      throw new Error("blocked");
    });
    document.head.innerHTML = '<meta name="generator" content="MediaWiki 1.39.10">';

    expect(detectFrameworks().frameworks.get("mediawiki")?.version).toBe("1.39.10");
  });

  it("ignores an mw global without the MediaWiki loader", () => {
    vi.stubGlobal("mw", { config: { get: () => "1.2.3" } });

    expect(detectFrameworks().has("mediawiki")).toBe(false);
  });

  it("ignores a MediaWiki loader on a page without a MediaWiki skin", () => {
    document.body.className = "";
    stubMediaWiki(() => "1.48.0-wmf.8");

    expect(detectFrameworks().has("mediawiki")).toBe(false);
  });
});

describe("Adobe Experience Manager", () => {
  it.each([
    ["CQ", { CoreComponents: {} }],
    ["Granite", { Sling: {} }],
  ])("requires an AEM runtime (%s) and a same-origin client library", (name, runtime) => {
    document.head.innerHTML = '<script src="/etc.clientlibs/site/clientlib-base.min.js"></script>';
    expect(detectFrameworks().has("adobe-experience-manager")).toBe(false);

    vi.stubGlobal(name, runtime);
    expect(detectFrameworks().frameworks.get("adobe-experience-manager")?.confidence).toBe(
      "certain",
    );

    document.head.innerHTML =
      '<script src="https://example.org/etc.clientlibs/site/clientlib-base.min.js"></script>';
    expect(detectFrameworks().has("adobe-experience-manager")).toBe(false);
  });
});

it("detects Salesforce B2C Commerce only from first-party Demandware assets", () => {
  const path = "/on/demandware.static/Sites-patagonia-us-Site/-/en_US/js/main.js";
  document.head.innerHTML = `<script src="https://example.org${path}"></script>`;
  expect(detectFrameworks().has("salesforce-commerce-cloud")).toBe(false);

  document.head.innerHTML = `<script src="${path}"></script>`;
  expect(detectFrameworks().frameworks.get("salesforce-commerce-cloud")?.confidence).toBe(
    "certain",
  );
});

it("recognizes the Shopify header without assuming a Liquid theme", () => {
  const storefront = detectFrameworks(new Headers({ "powered-by": "Shopify" }));
  expect(storefront.frameworks.get("shopify")).toMatchObject({ modes: [], confidence: "certain" });
  expect(
    detectFrameworks(new Headers({ "powered-by": "Shopify, Oxygen, Hydrogen" })).has("shopify"),
  ).toBe(false);
});

describe("Shopify Hydrogen", () => {
  it("is certain from the powered-by header and notes Oxygen hosting", () => {
    const headers = new Headers({ "powered-by": "Shopify, Oxygen, Hydrogen" });

    expect(detectFrameworks(headers).frameworks.get("hydrogen")).toMatchObject({
      modes: ["Oxygen"],
      confidence: "certain",
    });
  });

  it("is not reported for an Oxygen asset without a Remix or React Router app", () => {
    document.head.innerHTML =
      '<link rel="stylesheet" href="https://cdn.shopify.com/oxygen/app.css">';

    expect(detectFrameworks().has("hydrogen")).toBe(false);
  });
});

it("recognizes a Forem page from both of its metadata properties", () => {
  document.head.innerHTML = '<meta property="forem:name" content="DEV Community">';
  expect(detectFrameworks().has("forem")).toBe(false);

  document.head.innerHTML += '<meta property="forem:domain" content="dev.to">';
  expect(detectFrameworks().frameworks.get("forem")?.confidence).toBe("certain");
});

it("detects the Preact API that Forem exposes even before it mounts", () => {
  vi.stubGlobal("__foremPreact", { preact: { h: () => {}, render: () => {} } });
  expect(detectFrameworks().frameworks.get("preact")?.confidence).toBe("certain");
});

it("retains the WordPress prerelease identifier", () => {
  document.head.innerHTML = '<meta name="generator" content="WordPress 7.3-alpha-65979">';
  expect(detectFrameworks().frameworks.get("wordpress")?.version).toBe("7.3-alpha-65979");
});

it("detects Wix from its request id header without keeping the id", () => {
  const { frameworks } = detectFrameworks(new Headers({ "x-wix-request-id": "1796915266.83" }));

  expect(frameworks.get("wix")?.evidence).toEqual([{ kind: "header", name: "x-wix-request-id" }]);
});

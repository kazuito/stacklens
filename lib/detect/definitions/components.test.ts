import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { component, renderTree } from "@/test/react-fiber";
import { definitions } from ".";
import { componentDefinitions } from "./components";

function detectMonaco() {
  return runAll(componentDefinitions).libraries.get("monaco");
}

describe("Monaco Editor", () => {
  it("is found from the global API before an editor mounts", () => {
    vi.stubGlobal("monaco", { editor: { create: vi.fn(), createModel: vi.fn() } });
    expect(detectMonaco()).toMatchObject({ confidence: "certain" });
  });

  it("is found from a mounted editor when it is bundled without a global", () => {
    document.body.innerHTML =
      '<div class="monaco-editor vs-dark" role="code"><div class="view-lines"></div></div>';
    expect(detectMonaco()).toMatchObject({ confidence: "certain" });
  });

  it("is only likely when just its worker setup is present", () => {
    vi.stubGlobal("MonacoEnvironment", { getWorker: vi.fn() });
    expect(detectMonaco()).toMatchObject({ confidence: "likely" });
  });

  it.each([
    ["https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/loader.js", "0.52.2"],
    ["https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs/loader.min.js", "0.44.0"],
    ["https://unpkg.com/monaco-editor@0.53.0-dev-20250901/min/vs/loader.js", "0.53.0-dev-20250901"],
  ])("reads the version from %s", (src, version) => {
    document.head.innerHTML = `<script src="${src}"></script>`;
    expect(detectMonaco()).toMatchObject({ confidence: "certain", version });
  });

  it("does not take the TypeScript playground's CDN path for a Monaco version", () => {
    vi.stubGlobal("monaco", { editor: { create: vi.fn(), createModel: vi.fn() } });
    document.head.innerHTML =
      '<script src="https://playgroundcdn.typescriptlang.org/cdn/6.0.3/monaco/min/vs/editor/editor.main.js"></script>';
    expect(detectMonaco()?.version).toBeUndefined();
  });

  it("ignores an unrelated monaco global, leftover containers and the React wrapper's version", () => {
    vi.stubGlobal("monaco", { city: "Monte Carlo" });
    document.body.innerHTML =
      '<div class="monaco-aria-container"></div><div class="monaco-editor rename-box"></div>';
    document.head.innerHTML =
      '<script src="https://cdn.jsdelivr.net/npm/@monaco-editor/loader@1.5.0/lib/umd/monaco-loader.min.js"></script>';
    expect(detectMonaco()).toBeUndefined();
  });
});

describe("Sonner and Vaul", () => {
  it.each([
    ["sonner", "[data-sonner-toaster][dir=ltr],html[dir=ltr]{--toast-icon-margin-start:-3px}"],
    ["vaul", "[data-vaul-drawer]{touch-action:none;will-change:transform}"],
  ])("finds %s from the stylesheet it injects before anything opens", (id, css) => {
    document.head.innerHTML = `<style>${css}</style>`;

    expect(runAll(componentDefinitions).libraries.get(id)).toMatchObject({
      confidence: "certain",
    });
  });

  it("ignores the selectors inside a bundled stylesheet", () => {
    document.head.innerHTML =
      "<style>.btn{color:red}[data-sonner-toaster]{}[data-vaul-drawer]{}</style>";

    const collector = runAll(componentDefinitions);

    expect(collector.has("sonner")).toBe(false);
    expect(collector.has("vaul")).toBe(false);
  });

  it("finds an open toaster and drawer", () => {
    document.body.innerHTML =
      '<section><ol data-sonner-toaster="true"></ol></section><div data-vaul-drawer=""></div>';

    const collector = runAll(componentDefinitions);

    expect(collector.has("sonner")).toBe(true);
    expect(collector.has("vaul")).toBe(true);
  });
});

describe("React Aria", () => {
  const sonnerSection = (toaster = "") =>
    `<section aria-label="Notifications alt+T" tabindex="-1" aria-live="polite" aria-relevant="additions text" aria-atomic="false" data-react-aria-top-layer="">${toaster}</section>`;

  it.each([
    ["empty", ""],
    ["with toasts", '<ol data-sonner-toaster="true"></ol>'],
  ])("ignores the top-layer marker on Sonner's toast region (%s)", (_, toaster) => {
    document.body.innerHTML = sonnerSection(toaster);

    expect(runAll(componentDefinitions).has("react-aria")).toBe(false);
  });

  it("still finds its own top layer and attributes", () => {
    document.body.innerHTML = `${sonnerSection()}<div data-react-aria-top-layer="true" role="dialog"></div>`;
    expect(runAll(componentDefinitions).has("react-aria")).toBe(true);

    document.body.innerHTML = `${sonnerSection()}<button data-rac="">Save</button>`;
    expect(runAll(componentDefinitions).has("react-aria")).toBe(true);
  });
});

describe("HeroUI", () => {
  const detectHeroUi = () => runAll(componentDefinitions).libraries.get("heroui");
  const setVariables = (...names: string[]) => {
    for (const name of names) document.documentElement.style.setProperty(name, "red");
  };

  it("is version 3 from its unprefixed theme variables", () => {
    setVariables("--snow", "--eclipse", "--cursor-interactive");
    expect(detectHeroUi()).toBeUndefined();
    setVariables("--cursor-disabled");
    expect(detectHeroUi()).toMatchObject({ confidence: "certain", version: "3.x" });
  });

  it.each(["heroui", "nextui"])("is version 2 from both --%s color variables", (prefix) => {
    setVariables(`--${prefix}-primary`);
    expect(detectHeroUi()).toBeUndefined();
    setVariables(`--${prefix}-background`);
    expect(detectHeroUi()).toMatchObject({ confidence: "certain", version: "2.x" });
  });

  it.each(["HeroUI.Button", "HeroUI.Card.Header", "NextUI.Navbar"])(
    "is found without a version from the component name %s",
    (name) => {
      renderTree([component({ displayName: name })]);
      const heroui = detectHeroUi();
      expect(heroui).toMatchObject({ confidence: "certain" });
      expect(heroui?.version).toBeUndefined();
    },
  );

  it.each(["HeroUIProvider", "HeroUI - CodeBlock", "MyHeroUI.Button"])(
    "is not found from the component name %s",
    (name) => {
      renderTree([component({ displayName: name })]);
      expect(detectHeroUi()).toBeUndefined();
    },
  );
});

describe("shadcn/ui", () => {
  const detectShadcn = () =>
    runAll(definitions, {
      styles: { tailwindHeader: "4.1.11", tailwindV4Rules: true },
    }).libraries.get("shadcn");

  it.each([
    ["Radix", '<button data-slot="button" id="radix-:r1:">Open</button>'],
    ["Base UI", '<button data-slot="button" data-base-ui-click-trigger="">Open</button>'],
    ["React Aria", '<button data-slot="button" data-rac="">Open</button>'],
  ])("is likely from data-slot elements built on %s with Tailwind", (_, html) => {
    document.body.innerHTML = html;
    expect(detectShadcn()).toMatchObject({ confidence: "likely" });
  });

  describe("on a HeroUI page", () => {
    const setHeroUiTheme = () => {
      for (const name of ["--snow", "--eclipse", "--cursor-interactive", "--cursor-disabled"])
        document.documentElement.style.setProperty(name, "red");
    };
    const heroUiCard =
      '<div data-slot="card"><button data-slot="button" data-rac=""></button></div>';

    it("is not reported for the slots HeroUI writes itself", () => {
      setHeroUiTheme();
      document.body.innerHTML = heroUiCard;
      expect(detectShadcn()).toBeUndefined();
    });

    it.each([
      "card-action",
      "dialog-trigger",
      "dropdown-menu-trigger",
      "input-group-addon",
      "sidebar-wrapper",
    ])("is likely from its %s", (slot) => {
      setHeroUiTheme();
      document.body.innerHTML = `${heroUiCard}<div data-slot="${slot}"></div>`;
      expect(detectShadcn()).toMatchObject({ confidence: "likely" });
    });

    it("needs a slot neither library ships when UI SDK is there too", () => {
      setHeroUiTheme();
      vi.stubGlobal(Symbol.for("ui-sdk.layers@2"), {});
      document.body.innerHTML = heroUiCard;
      expect(detectShadcn()).toBeUndefined();
      document.body.innerHTML = `${heroUiCard}<div data-slot="input-group-addon"></div>`;
      expect(detectShadcn()).toMatchObject({ confidence: "likely" });
    });
  });

  it("is not reported for data-slot elements without a known primitive library", () => {
    document.body.innerHTML = '<button data-slot="button">Open</button>';
    expect(detectShadcn()).toBeUndefined();
  });

  it.each(["card", "badge", "alert", "skeleton", "kbd", "input-group-addon"])(
    "is likely from its %s on UI SDK",
    (slot) => {
      vi.stubGlobal(Symbol.for("ui-sdk.layers@2"), {});
      document.body.innerHTML = `<div data-slot="${slot}"></div>`;
      expect(detectShadcn()).toMatchObject({ confidence: "likely" });
      expect(runAll(definitions).libraries.get("shadcn")).toBeUndefined();
    },
  );

  it("stays likely on Radix when only an id resembles UI SDK's", () => {
    document.body.innerHTML =
      '<h2 id="ui-sdk-overview">UI SDK</h2><button data-slot="button" id="radix-:r1:">Open</button>';
    expect(detectShadcn()).toMatchObject({ confidence: "likely" });
  });

  it("is not reported for the data-slot attributes UI SDK writes itself", () => {
    vi.stubGlobal(Symbol.for("ui-sdk.layers@2"), {});
    document.body.innerHTML =
      '<button data-slot="button">Open</button><div data-slot="alert-dialog-content" data-base-ui-portal=""></div>';
    expect(detectShadcn()).toBeUndefined();
  });
});

describe("UI SDK", () => {
  const detectUiSdk = () => runAll(componentDefinitions).libraries.get("ui-sdk");

  it.each(["ui-sdk.layers@2", "ui-sdk.label-ids@1", "ui-sdk.future-state@9"])(
    "is certain from its shared state under %s",
    (key) => {
      vi.stubGlobal(Symbol.for(key), {});
      expect(detectUiSdk()).toMatchObject({
        confidence: "certain",
        evidence: [{ kind: "check", label: "UI SDK's shared state on window" }],
      });
    },
  );

  it.each([
    '<button id="ui-sdk-_R_96db_-trigger">Open</button>',
    '<div role="progressbar" aria-labelledby="ui-sdk-_R_0_-label"></div>',
  ])("is likely from its id prefix alone in %s", (html) => {
    document.body.innerHTML = html;
    expect(detectUiSdk()).toMatchObject({ confidence: "likely" });
  });

  it.each(["ui-sdk.devtools@1", "ui-sdk.devtools@2", "ui-sdk.settings"])(
    "is not reported for %s, which UI SDK doesn't set itself",
    (key) => {
      vi.stubGlobal(Symbol.for(key), { emit: vi.fn() });
      expect(detectUiSdk()).toBeUndefined();
    },
  );

  it("is certain when its state sits beside the devtools hook", () => {
    vi.stubGlobal(Symbol.for("ui-sdk.devtools@1"), { emit: vi.fn() });
    vi.stubGlobal(Symbol.for("ui-sdk.devtools.history@1"), {});
    expect(detectUiSdk()).toMatchObject({ confidence: "certain" });
  });

  it("is not reported for an unregistered symbol", () => {
    vi.stubGlobal(Symbol("ui-sdk.layers@2"), {});
    expect(detectUiSdk()).toBeUndefined();
  });

  it("is not reported for the cascade layer shadcn/ui's stylesheet declares", () => {
    document.head.innerHTML = "<style>@layer ui-sdk;</style>";
    expect(detectUiSdk()).toBeUndefined();
  });
});

describe("Popper", () => {
  const detectPopper = () => runAll(componentDefinitions).libraries.get("popper");

  it("finds Popper 2 from its UMD global", () => {
    vi.stubGlobal("Popper", { createPopper: vi.fn(), popperGenerator: vi.fn() });
    expect(detectPopper()).toMatchObject({ confidence: "certain", version: "2.x" });
  });

  it("finds Popper 1 from its constructor", () => {
    const Popper = Object.assign(vi.fn(), { placements: ["top"], Defaults: {} });
    vi.stubGlobal("Popper", Popper);
    expect(detectPopper()).toMatchObject({ confidence: "certain", version: "1.x" });
  });

  it("finds a bundled Popper 2 from the attributes it writes on a positioned element", () => {
    document.body.innerHTML = '<div class="tooltip" data-popper-placement="top"></div>';
    expect(detectPopper()).toMatchObject({ confidence: "certain", version: "2.x" });
  });

  it("is only likely, without a version, from the x-placement attribute", () => {
    document.body.innerHTML = '<div role="tooltip" x-placement="bottom"></div>';
    const popper = detectPopper();
    expect(popper).toMatchObject({ confidence: "likely" });
    expect(popper?.version).toBeUndefined();
  });

  it("keeps the first matching generation's fallback version", () => {
    vi.stubGlobal("Popper", Object.assign(vi.fn(), { placements: ["top"], Defaults: {} }));
    document.body.innerHTML = '<div data-popper-placement="top"></div>';
    expect(detectPopper()?.version).toBe("1.x");
  });

  it("prefers the exact version from the script URL over the global's fallback", () => {
    vi.stubGlobal("Popper", { createPopper: vi.fn(), popperGenerator: vi.fn() });
    document.head.innerHTML =
      '<script src="https://unpkg.com/@popperjs/core@2.11.8/dist/umd/popper.min.js"></script>';
    expect(detectPopper()?.version).toBe("2.11.8");
  });

  it.each([
    ["https://cdn.jsdelivr.net/npm/popper.js@1.16.1/dist/umd/popper.min.js", "1.16.1"],
    ["https://unpkg.com/@popperjs/core@2.11.8/dist/umd/popper.min.js", "2.11.8"],
    ["https://cdnjs.cloudflare.com/ajax/libs/popper.js/2.11.8/umd/popper-lite.min.js", "2.11.8"],
    ["https://cdn.jsdelivr.net/npm/@popperjs/core@2.11.8/dist/umd/popper-base.min.js", "2.11.8"],
    ["https://cdn.jsdelivr.net/npm/@popperjs/core@2.11.8/dist/esm/index.js", "2.11.8"],
  ])("reads the version from %s", (src, version) => {
    document.head.innerHTML = `<script src="${src}"></script>`;
    expect(detectPopper()).toMatchObject({ confidence: "certain", version });
  });

  it("ignores an unrelated Popper global and Bootstrap's own data-bs-popper", () => {
    vi.stubGlobal("Popper", { name: "popper" });
    document.body.innerHTML = '<ul class="dropdown-menu" data-bs-popper="static"></ul>';
    expect(detectPopper()).toBeUndefined();
  });
});

describe("Element component families", () => {
  it.each([
    ["2.5.21", "element-ui"],
    ["3.5.1", "element-plus"],
  ])("uses Vue %s with Element classes", (version, id) => {
    document.body.innerHTML = '<button class="el-button el-button--primary"></button>';
    vi.stubGlobal("Vue", { version });
    const { libraries } = runAll(componentDefinitions);
    expect([...libraries.keys()]).toEqual([id]);
    expect(libraries.get(id)?.confidence).toBe("likely");
  });
  it("does not pick a family from a shared class alone", () => {
    document.body.innerHTML = '<button class="el-button"></button>';
    expect(runAll(componentDefinitions).libraries.size).toBe(0);
    document.documentElement.style.setProperty("--el-color-primary", "blue");
    expect(runAll(componentDefinitions).has("element-plus")).toBe(true);
  });
  it("accepts a version from the Element UI plugin", () => {
    vi.stubGlobal("ELEMENT", { install: vi.fn(), version: "2.15.14" });
    expect(runAll(componentDefinitions).libraries.get("element-ui")?.version).toBe("2.15.14");
  });
});

describe("Radix UI", () => {
  it.each([
    ["Primitives", '<button id="radix-:r1:"></button>'],
    ["Themes", '<div class="radix-themes"><button id="radix-:r1:"></button></div>'],
  ])("tells %s apart", (mode, html) => {
    document.body.innerHTML = html;
    expect(runAll(componentDefinitions).libraries.get("radix")?.modes).toEqual([mode]);
  });
});

describe("design systems", () => {
  it.each(["data-astryx-theme", "data-astryx-pressable"])(
    "recognizes %s without a class name",
    (name) => {
      document.body.innerHTML = `<div ${name}="custom"></div>`;
      expect(runAll(componentDefinitions).libraries.get("astryx")).toMatchObject({
        confidence: "certain",
        evidence: [{ kind: "attribute", name }],
      });
    },
  );

  it.each([
    ["astryx", "astryx-avatar astryx-badge"],
    ["carbon", "bx--header bx--header__global"],
    ["patternfly", "pf-c-page pf-c-button"],
    ["carbon", "cds--btn cds--btn--ghost"],
    ["patternfly", "pf-v6-c-button pf-v6-c-button__text"],
  ])("treats multiple distinct %s classes as heuristic evidence", (id, classes) => {
    document.body.innerHTML = `<div class="${classes}"></div>`;
    expect(runAll(componentDefinitions).libraries.get(id)).toMatchObject({ confidence: "likely" });
  });

  it.each([
    ["carbon", "cds--btn", "--cds-button-primary", "--cds-support-error"],
    [
      "patternfly",
      "pf-v6-c-button",
      "--pf-t--global--color--brand--default",
      "--pf-t--global--background--color--primary--default",
    ],
    [
      "patternfly",
      "pf-v5-c-button",
      "--pf-v5-global--primary-color--100",
      "--pf-v5-global--BackgroundColor--100",
    ],
    [
      "patternfly",
      "pf-c-button",
      "--pf-global--primary-color--100",
      "--pf-global--BackgroundColor--100",
    ],
  ])(
    "requires both theme variables on a matching %s component for certainty",
    (id, token, first, second) => {
      const element = document.createElement("button");
      document.body.append(element);
      element.style.setProperty(first, "red");
      element.style.setProperty(second, "blue");
      expect(runAll(componentDefinitions).libraries.has(id)).toBe(false);
      element.className = token;
      expect(runAll(componentDefinitions).libraries.get(id)?.confidence).toBe("certain");
      element.style.removeProperty(second);
      expect(runAll(componentDefinitions).libraries.has(id)).toBe(false);
    },
  );

  it("checks later instances of the same class inside a scoped theme", () => {
    document.body.innerHTML = `
      <button class="cds--btn"></button>
      <section>
        <button class="cds--btn" style="--cds-button-primary: red; --cds-support-error: blue"></button>
      </section>`;
    expect(runAll(componentDefinitions).libraries.get("carbon")?.confidence).toBe("certain");
  });

  it("ignores unrelated attributes and repeated single classes", () => {
    document.body.innerHTML =
      '<div data-astryx-demo class="astryx-avatar cds--btn pf-v6-c-button"></div>'.repeat(2);
    const { libraries } = runAll(componentDefinitions);
    for (const id of ["astryx", "carbon", "patternfly"]) expect(libraries.has(id)).toBe(false);
  });
});

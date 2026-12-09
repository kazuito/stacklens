import type { Definition, DetectContext } from "../definition";
import { globalVersion, hasMethods, readProp, scriptMatch, versionString, win } from "../page";

const AJAXPRO_CORE =
  /^(https?:\/\/[^/?#]+\/(?:[^/?#]+\/)*ajaxpro\/(?:[^/?#]+\/)?)core\.ashx(?:[?#]|$)/i;
const DATASTAR_BUNDLE =
  /^https:\/\/cdn\.jsdelivr\.net\/gh\/starfederation\/datastar(?:@v?([^/?#]+))?\/bundles\/datastar(?:-aliased)?(?:\.min)?\.js(?:[?#]|$)/;
const DATASTAR_PACKAGE =
  /^https:\/\/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com)\/@starfederation\/datastar(?:@v?([^/?#]+))?\/dist\/datastar(?:-aliased)?(?:\.min)?\.js(?:[?#]|$)/;
const DATASTAR_SIGNALS = /^data-(?:star-)?signals(?:[:-]|__|$)/;
const DATASTAR_REQUEST = /(?:^|[\s;])@(?:get|post|put|patch|delete)\s*\(/;
const STRAPDOWN_RELEASE =
  /^https?:\/\/(?:www\.)?strapdownjs\.com\/v\/(\d+(?:\.\d+)+)\/strapdown\.js(?:[?#]|$)/i;

function hasElmModules(): boolean {
  const exports = readProp(win, "Elm");
  if (!exports || typeof exports !== "object") return false;

  const modules: object[] = [exports];
  for (const module of modules) {
    if (
      module !== exports &&
      (hasMethods(module, "init") || hasMethods(module, "embed", "fullscreen"))
    ) {
      return true;
    }
    for (const name of Object.keys(module)) {
      if (modules.length >= 64) break;
      if (!/^[A-Z][\w]*$/.test(name)) continue;
      const child = readProp(module, name);
      if (child && typeof child === "object" && !modules.includes(child)) modules.push(child);
    }
  }
  return false;
}

function hasAjaxProScripts({ snapshot }: DetectContext): boolean {
  const paths = new Set(snapshot.scripts.map((url) => url.split(/[?#]/)[0]));
  return snapshot.scripts.some((url) => {
    const core = url.match(AJAXPRO_CORE);
    return core && paths.has(`${core[1]}prototype.ashx`);
  });
}

function hasDatastarAttributes({ snapshot }: DetectContext): boolean {
  const names = [...snapshot.attributeNames];
  if (!names.some((name) => DATASTAR_SIGNALS.test(name))) return false;
  const actions = names.filter((name) => name.startsWith("data-") && !DATASTAR_SIGNALS.test(name));
  if (!actions.length) return false;

  return snapshot.elements.some(
    (element) =>
      actions.some((name) => DATASTAR_REQUEST.test(element.getAttribute(name) ?? "")) &&
      !element.closest("pre, code"),
  );
}

function datastarVersion({ snapshot }: DetectContext): string | undefined {
  for (const url of snapshot.scripts) {
    const version = versionString((url.match(DATASTAR_BUNDLE) ?? url.match(DATASTAR_PACKAGE))?.[1]);
    if (version) return version;
  }
  return undefined;
}

function hasRedwoodRoot({ tree }: DetectContext): boolean {
  const container = document.querySelector("div#redwood-app");
  return (
    !!container &&
    !!tree?.roots.some((root) => readProp(root, "stateNode.containerInfo") === container)
  );
}

export const browserRuntimeDefinitions: Definition[] = [
  {
    id: "elm",
    name: "Elm",
    role: "runtime",
    signals: [{ when: hasElmModules, label: "Elm modules with init or embed (window.Elm)" }],
  },
  {
    id: "mithril",
    name: "Mithril.js",
    role: "runtime",
    when: () =>
      typeof readProp(win, "m") === "function" &&
      hasMethods(win, "m.mount", "m.route", "m.render", "m.redraw"),
    signals: [{ global: "m.mount" }],
    version: [globalVersion("m.version")],
  },
  {
    id: "ajaxpro",
    name: "Ajax.NET Professional",
    category: "other",
    signals: [
      {
        when: () => hasMethods(win, "AjaxPro.AjaxClass", "AjaxPro.Request"),
        label: "window.AjaxPro API",
      },
      {
        when: hasAjaxProScripts,
        label: "AjaxPro core.ashx and prototype.ashx scripts",
        likely: true,
      },
    ],
  },
  {
    id: "datastar",
    name: "Datastar",
    role: "runtime",
    signals: [
      { script: DATASTAR_BUNDLE },
      { script: DATASTAR_PACKAGE },
      {
        when: hasDatastarAttributes,
        label: "Datastar data-* signal and action attributes",
        likely: true,
      },
    ],
    version: [{ label: "Datastar script URL", read: datastarVersion }],
  },
  {
    id: "ef",
    name: "ef.js",
    role: "runtime",
    when: () => hasMethods(win, "ef.create", "ef.t"),
    version: [globalVersion("ef.version")],
  },
  {
    id: "frontity",
    name: "Frontity",
    role: "meta",
    signals: [
      { meta: "generator", pattern: /^Frontity$/i },
      {
        when: () =>
          readProp(win, "frontity.state.frontity.platform") === "client" &&
          !!readProp(win, "frontity.actions"),
        label: "Frontity client state (window.frontity)",
      },
      { selector: "script#__FRONTITY_CONNECT_STATE__" },
      { global: "__FRONTITY_PUBLIC_PATH__" },
    ],
  },
  {
    id: "moon",
    name: "Moon",
    role: "runtime",
    when: () => {
      const moon = readProp(win, "Moon");
      return typeof moon === "function"
        ? hasMethods(moon, "compile", "prototype.mount")
        : hasMethods(moon, "use", "run", "view.driver") && !!readProp(moon, "view.m");
    },
    version: [globalVersion("Moon.version")],
  },
  {
    id: "enyo",
    name: "Enyo",
    role: "runtime",
    signals: [
      { when: () => hasMethods(win, "enyo.kind"), label: "window.enyo.kind" },
      { script: /\/enyo(?:\.min)?\.js(?:[?#]|$)/i, likely: true },
    ],
    version: [
      {
        label: "window.enyo.version",
        read: () =>
          hasMethods(win, "enyo.kind")
            ? versionString(readProp(win, "enyo.version.enyo"))
            : undefined,
      },
    ],
  },
  {
    id: "redwood",
    name: "RedwoodJS",
    role: "meta",
    signals: [
      { global: "__REDWOOD__APOLLO_STATE" },
      { when: hasRedwoodRoot, label: "React root in div#redwood-app", likely: true },
    ],
  },
  {
    id: "unpoly",
    name: "Unpoly",
    role: "router",
    when: () => hasMethods(win, "up.render", "up.on"),
    version: [globalVersion("up.version")],
  },
  {
    id: "sencha-touch",
    name: "Sencha Touch",
    role: "runtime",
    signals: [
      {
        script: /\/sencha-touch(?:-all)?(?:-(?:debug|dev))?(?:\.min)?\.js(?:[?#]|$)/i,
        likely: true,
      },
    ],
    version: [globalVersion("Ext.versions.touch.version")],
  },
  {
    id: "inferno",
    name: "InfernoJS",
    role: "runtime",
    when: () => hasMethods(win, "Inferno.createVNode", "Inferno.render"),
    version: [globalVersion("Inferno.version")],
  },
  {
    id: "rightjs",
    name: "RightJS",
    role: "runtime",
    when: () =>
      typeof readProp(win, "RightJS") === "function" &&
      Array.isArray(readProp(win, "RightJS.modules")),
    version: [globalVersion("RightJS.version")],
  },
  {
    id: "strapdown",
    name: "Strapdown.js",
    category: "other",
    signals: [
      { script: STRAPDOWN_RELEASE },
      {
        when: ({ snapshot }) =>
          scriptMatch(snapshot, /\/strapdown(?:\.min)?\.js(?:[?#]|$)/i) &&
          (document.querySelector("xmp[theme], textarea[theme]") ||
            (document.querySelector(".navbar #headline") &&
              document.querySelector("#content.container"))),
        label: "Strapdown script with its markup",
        likely: true,
      },
    ],
    version: [
      {
        label: "Strapdown release script URL",
        read: (ctx) => versionString(scriptMatch(ctx.snapshot, STRAPDOWN_RELEASE)?.[1]),
      },
    ],
  },
];

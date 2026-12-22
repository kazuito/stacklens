import type { Definition } from "../definition";
import { apiVersion, globalVersion, hasMethods, readProp, win } from "../page";

function dojoVersion() {
  const version = readProp(win, "dojo.version");
  const parts = ["major", "minor", "patch"].map((key) => readProp(version, key));
  return parts.every((v) => Number.isSafeInteger(v) && v >= 0) ? parts.join(".") : undefined;
}

export const runtimeDefinitions: Definition[] = [
  {
    id: "flutter",
    name: "Flutter",
    role: "runtime",
    signals: [
      {
        when: () =>
          hasMethods(win, "_flutter.loader.load") ||
          hasMethods(win, "_flutter.loader.loadEntrypoint"),
        label: "Flutter web loader (window._flutter.loader)",
      },
      { selector: "flutter-view flt-glass-pane" },
    ],
  },
  {
    id: "blazor",
    name: "Blazor",
    role: "runtime",
    signals: [
      { when: () => hasMethods(win, "Blazor.start"), label: "Blazor.start" },
      {
        script: /^https?:\/\/[^?#]+\/_framework\/blazor\.webassembly(?:\.[a-z\d]+)?\.js(?:[?#]|$)/,
        mode: "WebAssembly",
      },
      {
        script: /^https?:\/\/[^?#]+\/_framework\/blazor\.server(?:\.[a-z\d]+)?\.js(?:[?#]|$)/,
        mode: "Server",
      },
      {
        script: /^https?:\/\/[^?#]+\/_framework\/blazor\.web(?:\.[a-z\d]+)?\.js(?:[?#]|$)/,
        mode: "Web",
      },
    ],
  },
  {
    id: "gwt",
    name: "Google Web Toolkit",
    role: "runtime",
    signals: [
      {
        when: () =>
          hasMethods(win, "__gwt_getMetaProperty") || hasMethods(win, "__gwt_isKnownPropertyValue"),
        label: "GWT module property API",
      },
      {
        when: () => {
          const modules = readProp(win, "__gwt_activeModules");
          return (
            modules &&
            typeof modules === "object" &&
            !(modules instanceof Element) &&
            Object.keys(modules).length > 0
          );
        },
        label: "Active GWT modules (window.__gwt_activeModules)",
      },
    ],
  },
  {
    id: "turbolinks",
    name: "Turbolinks",
    role: "router",
    when: () => hasMethods(win, "Turbolinks.visit", "Turbolinks.start"),
    signals: [{ global: "Turbolinks" }],
  },
  {
    id: "vaadin",
    name: "Vaadin",
    role: "runtime",
    signals: [
      { global: "Vaadin.Flow" },
      { script: /^https?:\/\/[^?#]+\/vaadinBootstrap\.js(?:[?#]|$)/, likely: true },
    ],
  },
  {
    id: "vaadin-components",
    name: "Vaadin components",
    category: "components",
    when: (ctx) => !ctx.has("vaadin"),
    signals: [
      {
        when: () => Array.isArray(readProp(win, "Vaadin.registrations")),
        label: "Vaadin component registrations",
      },
    ],
  },
  {
    id: "stencil",
    name: "Stencil",
    role: "runtime",
    signals: [
      { selector: "html[data-stencil-build].hydrated" },
      { when: () => hasMethods(win, "stencil.inspect"), label: "stencil.inspect" },
    ],
  },
  {
    id: "sapper",
    name: "Sapper",
    role: "meta",
    when: () => {
      const sapper = readProp(win, "__SAPPER__");
      return sapper && typeof sapper === "object" && !(sapper instanceof Element);
    },
    signals: [{ global: "__SAPPER__" }],
  },
  {
    id: "scully",
    name: "Scully",
    role: "meta",
    signals: [{ meta: "generator", pattern: /^Scully(?:$|\s+v?\d)/i }],
    version: [{ meta: "generator", pattern: /^Scully\s+v?(\d+(?:\.\d+)+)$/i }],
  },
  {
    id: "leptos",
    name: "Leptos",
    role: "runtime",
    signals: [
      {
        when: () => Array.isArray(readProp(win, "__LEPTOS_PENDING_RESOURCES")),
        label: "Leptos pending resource list",
      },
      {
        when: () =>
          readProp(win, "__LEPTOS_RESOLVED_RESOURCES") &&
          readProp(win, "__LEPTOS_RESOURCE_RESOLVERS"),
        label: "Leptos resolved resources and resolvers",
      },
      {
        when: () =>
          ["__PENDING_RESOURCES", "__RESOLVED_RESOURCES", "__RESOURCE_RESOLVERS"].every((key) => {
            const value = readProp(win, key);
            return value && typeof value === "object" && !(value instanceof Element);
          }),
        label: "Leptos pending and resolved resources and resolvers",
      },
    ],
  },
  {
    id: "rune",
    name: "Rune",
    role: "runtime",
    signals: [
      { selector: "canvas[data-rune-canvas]" },
      { selector: "[data-rune-a11y]" },
      { selector: "[data-rune-static]" },
    ],
  },
  {
    id: "storybook",
    name: "Storybook",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(win, "__STORYBOOK_ADDONS_CHANNEL__.emit", "__STORYBOOK_ADDONS_CHANNEL__.on"),
        label: "Storybook addons channel",
      },
      { global: "__STORYBOOK_PREVIEW__.storyStore" },
    ],
  },
  {
    id: "react-native-web",
    name: "React Native for Web",
    category: "components",
    signals: [{ selector: "style#react-native-stylesheet" }],
  },
  {
    id: "shiny",
    name: "Shiny",
    role: "runtime",
    when: () => hasMethods(win, "Shiny.addCustomMessageHandler", "Shiny.setInputValue"),
    signals: [{ global: "Shiny" }],
    version: [globalVersion("Shiny.version")],
  },
  {
    id: "zone-js",
    name: "Zone.js",
    category: "other",
    // Angular reports it as a mode
    when: (ctx) => !ctx.has("angular") && hasMethods(win, "Zone.root.fork", "Zone.current.run"),
    signals: [{ global: "Zone.root" }],
  },
  {
    id: "framework7",
    name: "Framework7",
    role: "runtime",
    signals: [
      {
        when: () => hasMethods(win, "Framework7", "Framework7.Component"),
        label: "Framework7 component constructor",
      },
      { selector: ".framework7-root .view.view-main", likely: true },
    ],
  },
  {
    id: "dojo",
    name: "Dojo",
    role: "runtime",
    version: [{ label: "dojo.version", read: dojoVersion }],
  },
  {
    id: "ractive",
    name: "Ractive.js",
    role: "runtime",
    when: () => hasMethods(win, "Ractive", "Ractive.extend", "Ractive.parse"),
    signals: [{ global: "Ractive" }],
    version: [globalVersion("Ractive.VERSION")],
  },
  {
    id: "jquery-mobile",
    name: "jQuery Mobile",
    category: "components",
    version: [globalVersion("jQuery.mobile.version")],
  },
  {
    id: "jquery-pjax",
    name: "jQuery PJAX",
    role: "router",
    when: () => hasMethods(win, "jQuery.pjax", "jQuery.fn.pjax"),
    signals: [{ global: "jQuery.pjax" }],
  },
  {
    id: "hyperscript",
    name: "_hyperscript",
    role: "runtime",
    when: () => hasMethods(win, "_hyperscript.processNode", "_hyperscript.evaluate"),
    signals: [{ global: "_hyperscript" }],
    version: [globalVersion("_hyperscript.version")],
  },
  {
    id: "streamlit",
    name: "Streamlit",
    role: "meta",
    signals: [
      { selector: '.stApp[data-testid="stApp"]' },
      { selector: '.stApp [data-testid="stAppViewContainer"]' },
      { windowKey: "webpackChunkstreamlit_" },
      {
        when: () => Array.isArray(readProp(win, "webpackChunk_streamlit_app")),
        label: "Streamlit webpack chunks",
      },
    ],
  },
  {
    id: "blitz",
    name: "Blitz.js",
    role: "meta",
    signals: [
      { header: "x-powered-by", pattern: /^Blitz\.js(?=$|[ ,])/i },
      {
        when: () => Array.isArray(readProp(win, "__BLITZ_MIDDLEWARE_HOOKS")),
        label: "Blitz middleware hooks",
      },
    ],
  },
  {
    id: "reflex",
    name: "Reflex",
    role: "meta",
    signals: [
      {
        when: () => hasMethods(win, "__reflex.react.createElement"),
        label: "Reflex React runtime (window.__reflex.react)",
      },
    ],
  },
  {
    id: "frappe",
    name: "Frappe",
    role: "meta",
    signals: [
      { meta: "generator", pattern: /^frappe$/i },
      {
        when: () => hasMethods(win, "frappe.call", "frappe.msgprint"),
        label: "Frappe request and messaging API",
      },
    ],
  },
  {
    id: "swagger-ui",
    name: "Swagger UI",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(win, "SwaggerUIBundle") && readProp(win, "SwaggerUIBundle.presets.apis"),
        label: "Swagger UI bundle with API presets",
      },
    ],
    version: [
      globalVersion("versions.swaggerUI.version"),
      globalVersion("versions.swaggerUi.version"),
    ],
  },
  {
    id: "redoc",
    name: "ReDoc",
    category: "components",
    signals: [
      { when: () => hasMethods(win, "Redoc.init"), label: "Redoc.init API" },
      {
        script: /^https?:\/\/cdn\.redoc\.ly\/redoc\/[^?#]+\/redoc\.standalone\.js(?:[?#]|$)/i,
      },
    ],
    version: [apiVersion("Redoc.version", "Redoc.init")],
  },
];

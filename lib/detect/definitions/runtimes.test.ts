import { expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { runtimeDefinitions } from "./runtimes";

const detect = () => runAll(runtimeDefinitions);
const fn = vi.fn();

it.each([
  ["flutter", "_flutter", { loader: { load: fn } }],
  ["flutter", "_flutter", { loader: { loadEntrypoint: fn } }],
  ["blazor", "Blazor", { start: fn }],
  ["gwt", "__gwt_activeModules", { app: {} }],
  ["turbolinks", "Turbolinks", { visit: fn, start: fn }],
  ["vaadin", "Vaadin", { Flow: {} }],
  ["vaadin-components", "Vaadin", { registrations: [] }],
  ["stencil", "stencil", { inspect: fn }],
  ["sapper", "__SAPPER__", { baseUrl: "" }],
  ["leptos", "__LEPTOS_PENDING_RESOURCES", []],
  ["storybook", "__STORYBOOK_ADDONS_CHANNEL__", { emit: fn, on: fn }],
  ["shiny", "Shiny", { addCustomMessageHandler: fn, setInputValue: fn }],
  ["zone-js", "Zone", { root: { fork: fn }, current: { run: fn } }],
  ["framework7", "Framework7", Object.assign(vi.fn(), { Component: fn })],
  ["ractive", "Ractive", Object.assign(vi.fn(), { extend: fn, parse: fn })],
  ["jquery-mobile", "jQuery", { mobile: { version: "1.4.5" } }],
  ["jquery-pjax", "jQuery", { pjax: fn, fn: { pjax: fn } }],
  ["hyperscript", "_hyperscript", { evaluate: fn, processNode: fn }],
  ["streamlit", "webpackChunk_streamlit_app", []],
  ["blitz", "__BLITZ_MIDDLEWARE_HOOKS", []],
  ["reflex", "__reflex", { react: { createElement: fn } }],
  ["frappe", "frappe", { call: fn, msgprint: fn }],
  ["swagger-ui", "SwaggerUIBundle", Object.assign(vi.fn(), { presets: { apis: fn } })],
  ["redoc", "Redoc", { init: fn }],
] as const)("recognizes %s from window.%s without invoking it", (id, key, value) => {
  vi.stubGlobal(key, value);
  const result = detect();
  expect([...result.frameworks.keys(), ...result.libraries.keys()]).toEqual([id]);
  expect(fn).not.toHaveBeenCalled();
});

it.each([
  ["webassembly", "WebAssembly"],
  ["web", "Web"],
  ["server", "Server"],
])("reports the Blazor %s boot script without its query", (file, mode) => {
  document.head.innerHTML = `<script src="/demo/_framework/blazor.${file}.js?private=1"></script>`;
  expect(detect().frameworks.get("blazor")).toMatchObject({
    role: "runtime",
    modes: [mode],
    evidence: [{ kind: "script", url: `/demo/_framework/blazor.${file}.js` }],
  });
});

it("recognizes fingerprinted Blazor scripts and ReDoc's module build", () => {
  document.head.innerHTML = `<script src="/_framework/blazor.web.a1b2c3d4e5.js"></script>
    <script type="module" src="https://cdn.redoc.ly/redoc/latest/redoc.standalone.js"></script>`;
  const result = detect();
  expect(result.frameworks.get("blazor")?.modes).toEqual(["Web"]);
  expect(result.has("redoc")).toBe(true);
});

it("reports Vaadin once when Flow runs the page", () => {
  vi.stubGlobal("Vaadin", { Flow: {}, registrations: [] });
  const result = detect();
  expect([...result.frameworks.keys(), ...result.libraries.keys()]).toEqual(["vaadin"]);
});

it("leaves Zone.js to Angular's own mode", () => {
  document.body.setAttribute("ng-version", "18.1.2");
  vi.stubGlobal("Zone", { root: { fork: fn }, current: { run: fn } });
  const result = runAll();
  expect(result.frameworks.get("angular")?.modes).toContain("Zone.js");
  expect(result.has("zone-js")).toBe(false);
});

it("recognizes the unprefixed Leptos resource globals only together", () => {
  vi.stubGlobal("__PENDING_RESOURCES", []);
  vi.stubGlobal("__RESOLVED_RESOURCES", {});
  expect(detect().has("leptos")).toBe(false);
  vi.stubGlobal("__RESOURCE_RESOLVERS", []);
  expect(detect().has("leptos")).toBe(true);
});

it.each([
  ["running canvas", '<canvas data-rune-canvas=""></canvas>'],
  ["accessibility mirror", '<div data-rune-a11y="" role="document"></div>'],
  ["static first frame", "<main data-rune-static></main>"],
])("recognizes Rune from its %s", (_, html) => {
  document.body.innerHTML = html;
  expect(detect().frameworks.get("rune")).toMatchObject({
    name: "Rune",
    role: "runtime",
    confidence: "certain",
  });
});

it("ignores canvases and attributes that aren't Rune's", () => {
  document.body.innerHTML = '<canvas data-engine="three.js"></canvas><div data-rune="x"></div>';
  expect(detect().has("rune")).toBe(false);
});

it.each(["swaggerUI", "swaggerUi"])("reads the Swagger UI version from versions.%s", (key) => {
  vi.stubGlobal("versions", { [key]: { version: "5.30.2" } });
  expect(detect().libraries.get("swagger-ui")?.version).toBe("5.30.2");
});

it("reads exact versions from Scully, Dojo and ReDoc", () => {
  document.head.innerHTML = '<meta name="generator" content="Scully 2.1.3">';
  vi.stubGlobal("dojo", { version: { major: 1, minor: 17, patch: 0 } });
  vi.stubGlobal("Redoc", { init: fn, version: "2.0.0-rc.65" });
  const result = detect();
  expect(result.frameworks.get("scully")?.version).toBe("2.1.3");
  expect(result.frameworks.get("dojo")?.version).toBe("1.17.0");
  expect(result.libraries.get("redoc")?.version).toBe("2.0.0-rc.65");
});

it("recognizes React Native for Web styles and Stencil's hydrated build marker", () => {
  document.head.innerHTML = '<style id="react-native-stylesheet"></style>';
  document.documentElement.classList.add("hydrated");
  expect(detect().has("stencil")).toBe(false);
  document.documentElement.setAttribute("data-stencil-build", "abcd");
  const result = detect();
  expect(result.has("react-native-web")).toBe(true);
  expect(result.has("stencil")).toBe(true);
});

it("ignores partial APIs, named elements, malformed versions and script names inside queries", () => {
  document.body.innerHTML =
    '<div id="__SAPPER__"></div><div id="react-native-stylesheet"></div><script src="/redirect?path=/_framework/blazor.web.js"></script><script src="/_framework/blazor.server.js.map"></script>';
  vi.stubGlobal("Blazor", {});
  vi.stubGlobal("_flutter", { loader: {} });
  vi.stubGlobal("dojo", { version: { major: 1, minor: 5, patch: "7debug" } });
  vi.stubGlobal("jQuery", { mobile: { version: "build-1.4" }, pjax: fn });
  vi.stubGlobal("Zone", { root: {} });
  vi.stubGlobal("Redoc", { version: "3.1.0" });
  vi.stubGlobal("Ractive", { VERSION: "0.9.0" });
  vi.stubGlobal("Shiny", { version: "1.1.1" });
  vi.stubGlobal("Turbolinks", { visit: fn });
  const result = detect();
  expect(result.frameworks.size + result.libraries.size).toBe(0);
});

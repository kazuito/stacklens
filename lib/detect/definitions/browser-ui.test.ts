import { expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { browserUiDefinitions } from "./browser-ui";

function scan() {
  return runAll(browserUiDefinitions);
}

function addScript(src: string) {
  const script = document.createElement("script");
  script.src = src;
  document.head.append(script);
  return script;
}

const method = vi.fn();

it.each([
  { id: "wink", global: "wink", value: { byId: method, version: "1.4.4" }, version: "1.4.4" },
  {
    id: "alertifyjs",
    global: "alertify",
    value: { notify: method, dialog: method, defaults: { autoReset: false } },
  },
  {
    id: "polymer",
    global: "Polymer",
    value: { dom: method, version: "1.11.3" },
    version: "1.11.3",
  },
  {
    id: "phaser",
    global: "Phaser",
    value: { Game: method, VERSION: "3.90.0" },
    version: "3.90.0",
  },
  { id: "gridster", global: "jQuery", value: { fn: { gridster: method } } },
  {
    id: "riot",
    global: "riot",
    value: { mount: method, unmount: method, register: method, version: "v10.1.7" },
    version: "10.1.7",
  },
  {
    id: "riot",
    global: "riot",
    value: { mount: method, observable: method, tag2: method, version: "v3.13.2" },
    version: "3.13.2",
  },
  {
    id: "twitter-flight",
    global: "flight",
    value: { component: method, compose: { mixin: method } },
  },
  {
    id: "transifex",
    global: "Transifex",
    value: { live: { translateNode: method, translateText: method } },
  },
])("finds $id from its browser API", ({ id, global, value, version }) => {
  vi.stubGlobal(global, value);
  const findings = scan();
  const finding = findings.frameworks.get(id) ?? findings.libraries.get(id);
  expect(finding?.confidence).toBe("certain");
  expect(finding?.version).toBe(version);
});

it.each([
  {
    id: "alertifyjs",
    url: "https://cdn.jsdelivr.net/npm/alertifyjs@1.14.0/build/alertify.min.js",
    version: "1.14.0",
  },
  {
    id: "openui5",
    url: "https://sdk.openui5.org/1.148.9/resources/sap-ui-core.js?cache",
    version: "1.148.9",
  },
  {
    id: "alloyui",
    url: "https://cdn.alloyui.com/3.0.0/aui/aui-min.js",
    version: "3.0.0",
  },
  {
    id: "polymer",
    url: "https://unpkg.com/@polymer/polymer@3.5.2/polymer-element.js",
    version: "3.5.2",
  },
  {
    id: "twitter-flight",
    url: "https://flightjs.github.io/release/latest/flight.min.js",
  },
  { id: "transifex", url: "https://cdn.transifex.com/live.js" },
  { id: "weblocks", url: "https://weblocks.io/library.js" },
  {
    id: "essential-js-2",
    url: "https://cdn.syncfusion.com/ej2/21.2.3/ej2-buttons/dist/global/ej2-buttons.min.js",
    version: "21.2.3",
  },
  {
    id: "essential-js-2",
    url: "https://cdn.syncfusion.com/ej2/34.1.29/dist/ej2.min.js",
    version: "34.1.29",
  },
])("finds $id from $url and rejects a different host", ({ id, url, version }) => {
  const script = addScript(url);
  const findings = scan();
  const finding = findings.frameworks.get(id) ?? findings.libraries.get(id);
  expect(finding?.confidence).toBe("certain");
  expect(finding?.version).toBe(version);

  const source = new URL(url);
  source.hostname += ".example.test";
  script.src = source.href;
  expect(scan().has(id)).toBe(false);
});

it("distinguishes SAPUI5 from an OpenUI5 evergreen release", () => {
  vi.stubGlobal("sap", { ui: { version: "1.136.12" } });
  const script = addScript("https://ui5.sap.com/1.136/resources/sap-ui-core.js");
  expect(scan().has("openui5")).toBe(false);

  script.src = "https://sdk.openui5.org/1.136/resources/sap-ui-core.js";
  expect(scan().frameworks.get("openui5")).toMatchObject({
    role: "runtime",
    confidence: "certain",
    version: "1.136.12",
  });
});

it("leaves the version unset for an unpinned OpenUI5 script", () => {
  addScript("https://openui5.hana.ondemand.com/1.136/resources/sap-ui-core.js");
  expect(scan().frameworks.get("openui5")?.version).toBeUndefined();
  expect(scan().has("openui5")).toBe(true);
});

it.each([
  ["alertifyjs", "https://cdn.jsdelivr.net/npm/alertifyjs@1.14/build/alertify.min.js"],
  ["polymer", "https://unpkg.com/@polymer/polymer@3.5/polymer-element.js"],
])("finds %s without reporting a CDN range as its version", (id, url) => {
  addScript(url);
  const findings = scan();
  const finding = findings.frameworks.get(id) ?? findings.libraries.get(id);
  expect(finding?.confidence).toBe("certain");
  expect(finding?.version).toBeUndefined();
});

it("distinguishes AlloyUI from YUI", () => {
  vi.stubGlobal("YUI", { version: "3.18.1" });
  expect(scan().has("alloyui")).toBe(false);

  vi.stubGlobal("AUI", method);
  vi.stubGlobal("YUI", { Env: { mods: { "aui-base": {} } } });
  expect(scan().libraries.get("alloyui")).toMatchObject({
    category: "components",
    confidence: "certain",
  });
  expect(scan().libraries.get("alloyui")?.version).toBeUndefined();

  vi.stubGlobal("AUI", undefined);
  vi.stubGlobal("YUI", { Env: { mods: { aui: {}, "aui-base-core": {} } } });
  expect(scan().has("alloyui")).toBe(true);
});

it("finds the runtime-only Hogan build", () => {
  class Template {
    render() {
      return "";
    }
  }

  vi.stubGlobal("Hogan", { Template });
  expect(scan().libraries.get("hogan-js")).toMatchObject({
    category: "other",
    confidence: "certain",
  });
});

it("finds Riot even when its component is bundled without a browser global", () => {
  const host = document.createElement("div");
  host.setAttribute("is", "custom-component");
  document.body.append(host);
  expect(scan().has("riot")).toBe(false);

  Object.defineProperty(host, Symbol("riot-component"), { value: { unmount: method } });
  expect(scan().frameworks.get("riot")).toMatchObject({ role: "runtime", confidence: "certain" });
});

it("finds a Meteor release and keeps a source checkout versionless", () => {
  vi.stubGlobal("Meteor", { isClient: true, startup: method, release: "METEOR@3.1.1" });
  expect(scan().frameworks.get("meteor")).toMatchObject({
    role: "meta",
    confidence: "certain",
    version: "3.1.1",
  });

  vi.stubGlobal("Meteor", undefined);
  vi.stubGlobal("__meteor_runtime_config__", { meteorRelease: "none" });
  expect(scan().frameworks.get("meteor")?.confidence).toBe("certain");
  expect(scan().frameworks.get("meteor")?.version).toBeUndefined();
});

it("treats Polymer markup as heuristic", () => {
  document.body.innerHTML = "<dom-module></dom-module><dom-bind></dom-bind>";
  expect(scan().frameworks.get("polymer")?.confidence).toBe("likely");
});

it("finds Stitches rules inserted through the CSSOM", () => {
  const style = document.createElement("style");
  document.head.append(style);
  style.sheet?.insertRule("--sxs { --sxs: 2 c-test; }", 0);
  style.sheet?.insertRule("@media { .c-test { color: red; } }", 1);
  expect(style.textContent).toBe("");
  expect(scan().libraries.get("stitches")).toMatchObject({
    category: "styling",
    confidence: "certain",
  });
});

it("finds Stitches SSR CSS and ignores a generic style ID", () => {
  document.head.innerHTML = '<style id="stitches">.c-test { color: red; }</style>';
  expect(scan().has("stitches")).toBe(false);

  document.head.innerHTML = "<style>--sxs{--sxs:2 c-test}@layer styled{.c-test{color:red}}</style>";
  expect(scan().libraries.get("stitches")?.confidence).toBe("certain");
});

it("reads the Webix version only next to its UI factory", () => {
  vi.stubGlobal("webix", { version: "5.0.0" });
  expect(scan().has("webix")).toBe(false);

  vi.stubGlobal("webix", { ui: method, version: "5.0.0" });
  expect(scan().libraries.get("webix")?.version).toBe("5.0.0");
});

it("recognizes both Aurelia host shapes and treats an app attribute as heuristic", () => {
  const host = document.createElement("div");
  host.setAttribute("aurelia-app", "");
  document.body.append(host);
  expect(scan().frameworks.get("aurelia")?.confidence).toBe("likely");

  Object.assign(host, { aurelia: { start: method, setRoot: method } });
  expect(scan().frameworks.get("aurelia")).toMatchObject({ confidence: "certain", version: "1" });

  Object.assign(host, { $aurelia: { start: method, stop: method } });
  expect(scan().frameworks.get("aurelia")).toMatchObject({ confidence: "certain", version: "2" });
});

it("treats Essential JS 2 class names as heuristic until an instance is present", () => {
  const host = document.createElement("div");
  host.className = "e-control e-lib";
  document.body.append(host);
  expect(scan().libraries.get("essential-js-2")?.confidence).toBe("likely");

  Object.assign(host, { ej2_instances: [{ element: host }] });
  expect(scan().libraries.get("essential-js-2")?.confidence).toBe("certain");

  const draggable = document.createElement("div");
  draggable.className = "e-lib";
  Object.assign(draggable, { ej2_instances: [{}] });
  document.body.replaceChildren(draggable);
  expect(scan().libraries.get("essential-js-2")?.confidence).toBe("certain");
});

it("does not detect from bare product names or an old Alertify API", () => {
  vi.stubGlobal("alertify", { success: method, log: method });
  vi.stubGlobal("flight", { component: method });
  vi.stubGlobal("Polymer", { version: "1.11.3" });
  vi.stubGlobal("Phaser", { VERSION: "3.90.0" });
  vi.stubGlobal("ej", {});
  vi.stubGlobal("wink", { version: "1.4.4" });

  const findings = scan();
  expect(findings.frameworks.size).toBe(0);
  expect(findings.libraries.size).toBe(0);
});

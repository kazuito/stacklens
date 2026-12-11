import { expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { browserLibraryDefinitions } from "./browser-libraries";

const method = () => {};

function finding(id: string) {
  const report = runAll(browserLibraryDefinitions);
  return report.libraries.get(id) ?? report.frameworks.get(id);
}

it("identifies the RequireJS loader rather than any AMD implementation", () => {
  vi.stubGlobal(
    "define",
    Object.assign(() => {}, { amd: {} }),
  );
  vi.stubGlobal("require", method);
  vi.stubGlobal(
    "requirejs",
    Object.assign(() => {}, { config: method, version: "2.3.8" }),
  );
  expect(finding("requirejs")).toBeUndefined();

  vi.stubGlobal(
    "requirejs",
    Object.assign(() => {}, { config: method, s: { contexts: {} }, version: "2.3.8" }),
  );
  expect(finding("requirejs")).toMatchObject({ category: "build", version: "2.3.8" });
});

it("detects standalone and Backbone releases of Marionette.js", () => {
  vi.stubGlobal("Backbone", { VERSION: "1.6.1" });
  vi.stubGlobal("Marionette", { VERSION: "5.2.0" });
  expect(finding("marionette")).toBeUndefined();

  const applicationApi = { Application: method, Region: method };
  vi.stubGlobal("Backbone", { Marionette: { ...applicationApi, VERSION: "2.4.7" } });
  expect(finding("marionette")).toMatchObject({ role: "runtime", version: "2.4.7" });

  vi.stubGlobal("Backbone", undefined);
  vi.stubGlobal("Mn", { ...applicationApi, VERSION: "3.5.1" });
  expect(finding("marionette")).toMatchObject({ version: "3.5.1" });

  vi.stubGlobal("Mn", undefined);
  vi.stubGlobal("Marionette", { ...applicationApi, VERSION: "5.2.0" });
  expect(finding("marionette")).toMatchObject({ role: "runtime", version: "5.2.0" });
});

it.each([
  {
    id: "handlebars",
    global: "Handlebars",
    api: { VERSION: "4.7.10", template: method, registerHelper: method },
    finding: { category: "other", version: "4.7.10" },
  },
  {
    id: "mustache",
    global: "Mustache",
    api: { name: "mustache.js", version: "4.2.0", render: method, parse: method },
    finding: { category: "other", version: "4.2.0" },
  },
  {
    id: "toastr",
    global: "toastr",
    api: { version: "2.1.4", success: method, error: method, clear: method },
    finding: { category: "components", version: "2.1.4" },
  },
  {
    id: "knockout",
    global: "ko",
    api: { version: "3.5.3", observable: method, applyBindings: method },
    finding: { role: "runtime", version: "3.5.3" },
  },
  {
    id: "mootools",
    global: "MooTools",
    api: { version: "1.5.2", build: "e7c467a8b4" },
    finding: { category: "other", version: "1.5.2" },
  },
])("detects $id with its runtime signature and version", (example) => {
  vi.stubGlobal(example.global, { version: "1.0.0", VERSION: "1.0.0" });
  expect(finding(example.id)).toBeUndefined();

  vi.stubGlobal(example.global, example.api);
  expect(finding(example.id)).toMatchObject({ confidence: "certain", ...example.finding });
});

it("requires Prototype's API as well as its release string", () => {
  vi.stubGlobal("Prototype", { Version: "1.7.3" });
  vi.stubGlobal("Class", { create: method });
  expect(finding("prototype")).toBeUndefined();

  vi.stubGlobal("Ajax", { Request: method });
  expect(finding("prototype")).toMatchObject({ category: "other", version: "1.7.3" });
});

it.each(["Rx", "rxjs"])("recognizes the RxJS browser build under %s", (namespace) => {
  vi.stubGlobal(namespace, { Observable: method });
  expect(finding("rxjs")).toBeUndefined();

  vi.stubGlobal(namespace, { Observable: method, Subject: method });
  expect(finding("rxjs")).toMatchObject({ confidence: "certain", category: "other" });
  expect(finding("rxjs")?.version).toBeUndefined();
});

it("tells Lodash apart from Underscore and other functions named _", () => {
  const gettext = Object.assign(() => "", { VERSION: "1.0.0" });
  vi.stubGlobal("_", gettext);
  expect(finding("lodash")).toBeUndefined();

  const underscore = Object.assign(() => {}, {
    VERSION: "1.13.7",
    noConflict: method,
    clone: method,
  });
  vi.stubGlobal("_", underscore);
  expect(finding("lodash")).toBeUndefined();

  const lodashApi = { runInContext: method, cloneDeep: method, noConflict: method };
  vi.stubGlobal(
    "_",
    Object.assign(() => {}, lodashApi, { VERSION: "4.18.1" }),
  );
  expect(finding("lodash")).toMatchObject({
    category: "other",
    version: "4.18.1",
    confidence: "certain",
  });

  vi.stubGlobal("_", underscore);
  vi.stubGlobal(
    "lodash",
    Object.assign(() => {}, lodashApi, { VERSION: "4.17.21" }),
  );
  expect(finding("lodash")).toMatchObject({ version: "4.17.21" });
});

it("reads the RxJS release from its exact package URL", () => {
  document.head.innerHTML =
    '<script src="https://example.test/proxy?src=https://unpkg.com/rxjs@7.8.2/dist/bundles/rxjs.umd.min.js"></script>';
  expect(finding("rxjs")).toBeUndefined();

  document.head.innerHTML =
    '<script src="https://unpkg.com/rxjs@7.8.2/dist/bundles/rxjs.umd.min.js"></script>';
  expect(finding("rxjs")).toMatchObject({ version: "7.8.2", confidence: "certain" });
});

it("detects the Socket.IO client without opening a connection or using its protocol as the version", () => {
  const io = vi.fn();
  vi.stubGlobal("io", io);
  expect(finding("socket-io")).toBeUndefined();

  Object.assign(io, { Manager: method, Socket: method, connect: io, protocol: 4 });
  expect(finding("socket-io")).toMatchObject({ category: "other", confidence: "certain" });
  expect(finding("socket-io")?.version).toBeUndefined();
  expect(io).not.toHaveBeenCalled();
});

it("distinguishes the Socket.IO server asset path from a versioned CDN asset", () => {
  document.head.innerHTML = '<script src="https://example.test/socket.io/socket.io.js"></script>';
  expect(finding("socket-io")).toMatchObject({ confidence: "likely" });
  expect(finding("socket-io")?.version).toBeUndefined();

  document.head.innerHTML = '<script src="https://cdn.socket.io/4.8.4/socket.io.min.js"></script>';
  expect(finding("socket-io")).toMatchObject({ version: "4.8.4", confidence: "certain" });
});

it("detects JSS from an injected stylesheet or its browser namespace", () => {
  document.body.innerHTML = "<div data-jss></div>";
  expect(finding("jss")).toBeUndefined();

  document.head.innerHTML = "<style data-jss></style>";
  expect(finding("jss")).toMatchObject({ category: "styling", confidence: "certain" });

  document.head.replaceChildren();
  vi.stubGlobal("jss", { create: method, default: { createStyleSheet: method } });
  expect(finding("jss")).toMatchObject({ category: "styling", confidence: "certain" });
});

it("reads Ext JS package versions without matching shared Sencha Touch or Ext Core markers", () => {
  vi.stubGlobal("Ext", { versions: { core: { version: "2.4.2" }, touch: { version: "2.4.2" } } });
  expect(finding("extjs")).toBeUndefined();

  vi.stubGlobal("Ext", { versions: { extjs: { version: "4.2.1" } } });
  expect(finding("extjs")).toMatchObject({ role: "runtime", version: "4.2.1", modes: [] });

  vi.stubGlobal("Ext", { versions: { ext: { version: "7.9.0" } }, toolkit: "modern" });
  expect(finding("extjs")).toMatchObject({ role: "runtime", version: "7.9.0", modes: ["Modern"] });

  vi.stubGlobal("Ext", { version: "3.4.1.1", onReady: method, grid: { GridPanel: method } });
  expect(finding("extjs")).toMatchObject({ role: "runtime", version: "3.4.1.1" });
});

it("detects an initialized Adobe Client Data Layer without reading its state", () => {
  vi.stubGlobal("adobeDataLayer", Object.assign([], { version: "3.0.1" }));
  expect(finding("adobe-client-data-layer")).toBeUndefined();

  const getState = vi.fn();
  vi.stubGlobal(
    "adobeDataLayer",
    Object.assign([], { version: "3.0.1", getState, addEventListener: method }),
  );
  expect(finding("adobe-client-data-layer")).toMatchObject({
    category: "analytics",
    version: "3.0.1",
  });
  expect(getState).not.toHaveBeenCalled();
});

it("uses Umi's generated version marker rather than the generic bundle filename", () => {
  document.head.innerHTML = '<script src="/umi.js"></script>';
  vi.stubGlobal("g_umi", { version: "release4" });
  expect(finding("umi")).toBeUndefined();

  vi.stubGlobal("g_umi", { version: "4.7.45" });
  expect(finding("umi")).toMatchObject({ role: "meta", version: "4.7.45" });
});

it("marks Reveal.js slide markup as likely and verifies the browser runtime before reading a version", () => {
  vi.stubGlobal("Reveal", { VERSION: "5.2.1" });
  document.body.innerHTML = '<div class="reveal"></div>';
  expect(finding("reveal")).toBeUndefined();

  document.body.innerHTML =
    '<div class="reveal"><div class="slides"><section></section></div></div>';
  expect(finding("reveal")).toMatchObject({ role: "runtime", confidence: "likely" });
  expect(finding("reveal")?.version).toBeUndefined();

  vi.stubGlobal("Reveal", { initialize: method, slide: method, VERSION: "3.9.2" });
  expect(finding("reveal")).toMatchObject({ confidence: "certain", version: "3.9.2" });

  document.body.replaceChildren();
  vi.stubGlobal(
    "Reveal",
    Object.assign(() => {}, {
      initialize: method,
      configure: method,
      registerPlugin: method,
      isReady: method,
      VERSION: "5.2.1",
    }),
  );
  expect(finding("reveal")).toMatchObject({ confidence: "certain", version: "5.2.1" });
});

it("recognizes legacy and modern CanJS APIs", () => {
  vi.stubGlobal("can", { VERSION: "2.3.34" });
  expect(finding("canjs")).toBeUndefined();

  vi.stubGlobal("can", { Component: method, Map: method, VERSION: "2.3.34" });
  expect(finding("canjs")).toMatchObject({ role: "runtime", version: "2.3.34" });

  vi.stubGlobal("can", { stache: method, StacheElement: method });
  expect(finding("canjs")).toMatchObject({ role: "runtime", confidence: "certain" });
  expect(finding("canjs")?.version).toBeUndefined();
});

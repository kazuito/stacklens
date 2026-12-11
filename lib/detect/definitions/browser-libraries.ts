import { type Definition, derive } from "../definition";
import { globalVersion, hasMethods, readProp, versionString, win } from "../page";

const marionette = derive(() =>
  ["Marionette", "Backbone.Marionette", "Mn"].find((path) =>
    hasMethods(readProp(win, path), "Application", "Region"),
  ),
);

const lodash = derive(() =>
  ["_", "lodash"].find((path) => {
    const candidate = readProp(win, path);
    return (
      typeof candidate === "function" &&
      hasMethods(candidate, "runInContext", "cloneDeep", "noConflict") &&
      versionString(readProp(candidate, "VERSION")) !== undefined
    );
  }),
);

const canLegacy = () => hasMethods(readProp(win, "can"), "Component", "Map");

const hasReveal = () => {
  const reveal = readProp(win, "Reveal");
  return (
    hasMethods(reveal, "initialize") &&
    (hasMethods(reveal, "slide") ||
      (typeof reveal === "function" &&
        hasMethods(reveal, "configure", "registerPlugin", "isReady")))
  );
};

const extVersion = () =>
  versionString(readProp(win, "Ext.versions.ext.version")) ??
  versionString(readProp(win, "Ext.versions.extjs.version")) ??
  (hasMethods(win, "Ext.grid.GridPanel", "Ext.onReady")
    ? versionString(readProp(win, "Ext.version"))
    : undefined);

const rxjsCdn =
  /^https?:\/\/(?:unpkg\.com\/|cdn\.jsdelivr\.net\/npm\/)rxjs@(\d+\.\d+\.\d+)\/(?:dist\/)?bundles\/(?:Rx|rxjs\.umd)(?:\.min)?\.js(?:[?#]|$)/;
const socketIoCdn =
  /^https?:\/\/cdn\.socket\.io\/(\d+\.\d+\.\d+)\/socket\.io(?:\.(?:esm|msgpack))?(?:\.min)?\.js(?:[?#]|$)/;
const socketIoPackageCdn =
  /^https?:\/\/(?:unpkg\.com\/|cdn\.jsdelivr\.net\/npm\/)socket\.io-client@(\d+\.\d+\.\d+)\/dist\/socket\.io(?:\.(?:esm|msgpack))?(?:\.min)?\.js(?:[?#]|$)/;

export const browserLibraryDefinitions: Definition[] = [
  {
    id: "requirejs",
    name: "RequireJS",
    category: "build",
    when: () => {
      const contexts = readProp(win, "requirejs.s.contexts");
      return (
        hasMethods(win, "requirejs", "requirejs.config") &&
        !!contexts &&
        typeof contexts === "object"
      );
    },
    signals: [{ global: "requirejs" }],
    version: [globalVersion("requirejs.version")],
  },
  {
    id: "marionette",
    name: "Marionette.js",
    role: "runtime",
    signals: [{ when: marionette, label: "Marionette Application and Region classes" }],
    version: [
      {
        label: "Marionette.VERSION",
        read: (ctx) => {
          const path = marionette(ctx);
          return path ? versionString(readProp(win, `${path}.VERSION`)) : undefined;
        },
      },
    ],
  },
  {
    id: "handlebars",
    name: "Handlebars",
    category: "other",
    when: () => hasMethods(readProp(win, "Handlebars"), "template", "registerHelper"),
    signals: [{ global: "Handlebars" }],
    version: [globalVersion("Handlebars.VERSION")],
  },
  {
    id: "lodash",
    name: "Lodash",
    category: "other",
    signals: [
      { when: lodash, label: "Lodash runInContext and cloneDeep (window._ or window.lodash)" },
    ],
    version: [
      {
        label: "Lodash VERSION",
        read: (ctx) => {
          const path = lodash(ctx);
          return path ? versionString(readProp(win, `${path}.VERSION`)) : undefined;
        },
      },
    ],
  },
  {
    id: "prototype",
    name: "Prototype",
    category: "other",
    when: () => hasMethods(win, "Class.create", "Ajax.Request"),
    version: [globalVersion("Prototype.Version")],
  },
  {
    id: "mustache",
    name: "Mustache",
    category: "other",
    when: () =>
      readProp(win, "Mustache.name") === "mustache.js" &&
      hasMethods(readProp(win, "Mustache"), "render", "parse"),
    signals: [{ global: "Mustache" }],
    version: [globalVersion("Mustache.version")],
  },
  {
    id: "toastr",
    name: "toastr",
    category: "components",
    when: () => hasMethods(readProp(win, "toastr"), "success", "error", "clear"),
    signals: [{ global: "toastr" }],
    version: [globalVersion("toastr.version")],
  },
  {
    id: "knockout",
    name: "Knockout.js",
    role: "runtime",
    when: () => hasMethods(readProp(win, "ko"), "observable", "applyBindings"),
    signals: [{ global: "ko" }],
    version: [globalVersion("ko.version")],
  },
  {
    id: "mootools",
    name: "MooTools",
    category: "other",
    when: () => typeof readProp(win, "MooTools.build") === "string",
    version: [globalVersion("MooTools.version")],
  },
  {
    id: "rxjs",
    name: "RxJS",
    category: "other",
    signals: [
      {
        when: () =>
          ["rxjs", "Rx"].some((path) => hasMethods(readProp(win, path), "Observable", "Subject")),
        label: "RxJS Observable and Subject (window.rxjs)",
      },
    ],
    version: [{ script: rxjsCdn }],
  },
  {
    id: "socket-io",
    name: "Socket.IO",
    category: "other",
    signals: [
      {
        when: () => {
          const io = readProp(win, "io");
          return (
            typeof io === "function" &&
            readProp(io, "connect") === io &&
            hasMethods(io, "Manager", "Socket")
          );
        },
        label: "Socket.IO client (window.io)",
      },
      {
        script: /^https?:\/\/[^/?#]+\/socket\.io\/socket\.io(?:\.min)?\.js(?:[?#]|$)/,
        likely: true,
      },
    ],
    version: [{ script: socketIoCdn }, { script: socketIoPackageCdn }],
  },
  {
    id: "jss",
    name: "JSS",
    category: "styling",
    signals: [
      { selector: "style[data-jss]" },
      {
        when: () =>
          hasMethods(win, "jss.create", "jss.default.createStyleSheet") ||
          hasMethods(readProp(win, "jss"), "createStyleSheet", "setup"),
        label: "JSS API (window.jss)",
      },
    ],
  },
  {
    id: "extjs",
    name: "Ext JS",
    role: "runtime",
    signals: [],
    version: [{ label: "window.Ext version", read: extVersion }],
    modes: () => {
      const toolkit = readProp(win, "Ext.toolkit");
      return [toolkit === "classic" && "Classic", toolkit === "modern" && "Modern"];
    },
  },
  {
    id: "adobe-client-data-layer",
    name: "Adobe Client Data Layer",
    category: "analytics",
    when: () => {
      const layer = readProp(win, "adobeDataLayer");
      return Array.isArray(layer) && hasMethods(layer, "getState", "addEventListener");
    },
    signals: [{ global: "adobeDataLayer" }],
    version: [globalVersion("adobeDataLayer.version")],
  },
  {
    id: "umi",
    name: "UmiJS",
    role: "meta",
    version: [globalVersion("g_umi.version")],
  },
  {
    id: "reveal",
    name: "Reveal.js",
    role: "runtime",
    signals: [
      { when: hasReveal, label: "Reveal.js API (window.Reveal)" },
      { selector: ".reveal > .slides > section", likely: true },
    ],
    version: [
      {
        label: "window.Reveal.VERSION",
        read: () => (hasReveal() ? versionString(readProp(win, "Reveal.VERSION")) : undefined),
      },
    ],
  },
  {
    id: "canjs",
    name: "CanJS",
    role: "runtime",
    signals: [
      { when: canLegacy, label: "CanJS Component and Map (window.can)" },
      {
        when: () => hasMethods(readProp(win, "can"), "stache", "StacheElement"),
        label: "CanJS stache and StacheElement (window.can)",
      },
    ],
    version: [
      {
        label: "window.can.VERSION",
        read: () => (canLegacy() ? versionString(readProp(win, "can.VERSION")) : undefined),
      },
    ],
  },
];

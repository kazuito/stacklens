import { type Definition, derive } from "../definition";
import { hasMethods, readProp, scriptMatch, versionString, win } from "../page";

const ALERTIFY_SCRIPT =
  /^https?:\/\/cdn\.jsdelivr\.net\/npm\/alertifyjs@([^/?#]+)\/build\/alertify(?:\.min)?\.js(?:[?#]|$)/i;
const OPENUI5_SCRIPT =
  /^https?:\/\/(?:sdk\.openui5\.org|openui5\.hana\.ondemand\.com)\/(?:(\d+\.\d+(?:\.\d+)?)\/)?resources\/sap-ui-core(?:-dbg)?\.js(?:[?#]|$)/i;
const ALLOYUI_SCRIPT =
  /^https?:\/\/cdn\.alloyui\.com\/(\d+\.\d+\.\d+)\/aui\/aui(?:-min|-debug)?\.js(?:[?#]|$)/i;
const POLYMER_SCRIPT =
  /^https?:\/\/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com)\/@polymer\/polymer(?:@([^/?#]+))?\/polymer(?:-element)?\.js(?:[?#]|$)/i;
const EJ2_SCRIPT =
  /^https?:\/\/cdn\.syncfusion\.com\/ej2\/(?:(\d+\.\d+\.\d+)\/)?(?:dist\/ej2(?:\.min)?\.js|(ej2-[a-z-]+)\/dist\/global\/\2(?:\.min)?\.js)(?:[?#]|$)/i;
const STITCHES_MARKER = /^\s*\d+(?:\s|$)/;
const STITCHES_GROUP = /^@(?:media|layer)\b/;
const STITCHES_INLINE = /--sxs\s*\{\s*--sxs:\s*\d+(?:\s+[^{};]*)?;?\s*\}\s*@(?:media|layer)\b/;

const openUi5Script = derive((ctx) => scriptMatch(ctx.snapshot, OPENUI5_SCRIPT));

function pinnedVersion(value: string | undefined): string | undefined {
  return value && /^\d+\.\d+\.\d+(?:[-+]|$)/.test(value) ? versionString(value) : undefined;
}

function hasStitchesCssRules(): boolean {
  for (const sheet of document.styleSheets) {
    try {
      const rules = sheet.cssRules;
      for (let index = 0; index + 1 < rules.length; index++) {
        const rule = rules[index];
        if (
          rule instanceof CSSStyleRule &&
          rule.selectorText === "--sxs" &&
          STITCHES_MARKER.test(rule.style.getPropertyValue("--sxs")) &&
          STITCHES_GROUP.test(rules[index + 1]?.cssText ?? "")
        ) {
          return true;
        }
      }
    } catch {
      // Cross-origin CSSOM access can throw.
    }
  }
  return false;
}

function hasRiotComponent(element: Element): boolean {
  return Object.getOwnPropertySymbols(element).some(
    (key) =>
      key.description === "riot-component" &&
      hasMethods(Object.getOwnPropertyDescriptor(element, key)?.value, "unmount"),
  );
}

function meteorVersion(value: unknown): string | undefined {
  return typeof value === "string" ? versionString(value.replace(/^METEOR@/, "")) : undefined;
}

export const browserUiDefinitions: Definition[] = [
  {
    id: "wink",
    name: "Wink",
    category: "components",
    version: [
      {
        label: "window.wink.version",
        read: () =>
          hasMethods(win, "wink.byId") ? versionString(readProp(win, "wink.version")) : undefined,
      },
    ],
  },
  {
    id: "alertifyjs",
    name: "AlertifyJS",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(win, "alertify.notify", "alertify.dialog") &&
          typeof readProp(win, "alertify.defaults.autoReset") === "boolean",
        label: "window.alertify API",
      },
      { script: ALERTIFY_SCRIPT },
    ],
    version: [
      {
        label: "AlertifyJS script URL",
        read: (ctx) => pinnedVersion(scriptMatch(ctx.snapshot, ALERTIFY_SCRIPT)?.[1]),
      },
    ],
  },
  {
    id: "openui5",
    name: "OpenUI5",
    role: "runtime",
    signals: [{ when: openUi5Script, label: "OpenUI5 core script from its CDN" }],
    version: [
      {
        label: "OpenUI5 script URL or sap.ui.version",
        read: (ctx) => {
          const script = openUi5Script(ctx);
          return script
            ? (pinnedVersion(script[1]) ?? versionString(readProp(win, "sap.ui.version")))
            : undefined;
        },
      },
    ],
  },
  {
    id: "hogan-js",
    name: "Hogan.js",
    category: "other",
    signals: [
      {
        when: () => hasMethods(win, "Hogan.Template", "Hogan.Template.prototype.render"),
        label: "window.Hogan.Template",
      },
    ],
  },
  {
    id: "alloyui",
    name: "AlloyUI",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(win, "AUI") &&
          (readProp(win, "YUI.AUI") || readProp(win, "YUI.Env.mods.aui-base")),
        label: "window.AUI with YUI",
      },
      {
        when: () =>
          !!readProp(win, "YUI.Env.mods.aui") && !!readProp(win, "YUI.Env.mods.aui-base-core"),
        label: "AlloyUI modules in YUI.Env.mods",
      },
    ],
    version: [{ script: ALLOYUI_SCRIPT }],
  },
  {
    id: "riot",
    name: "Riot.js",
    role: "runtime",
    signals: [
      {
        when: () =>
          hasMethods(win, "riot.mount", "riot.unmount", "riot.register") ||
          hasMethods(win, "riot.mount", "riot.observable", "riot.tag2"),
        label: "window.riot API",
      },
      {
        when: (ctx) => ctx.snapshot.elements.some(hasRiotComponent),
        label: "Riot component on a DOM element",
      },
    ],
    version: [
      {
        label: "window.riot.version",
        read: () =>
          hasMethods(win, "riot.mount")
            ? versionString(String(readProp(win, "riot.version")).replace(/^v/, ""))
            : undefined,
      },
    ],
  },
  {
    id: "meteor",
    name: "Meteor",
    role: "meta",
    signals: [
      {
        when: () => readProp(win, "Meteor.isClient") === true && hasMethods(win, "Meteor.startup"),
        label: "window.Meteor client API",
      },
      {
        when: () => readProp(win, "__meteor_runtime_config__.meteorRelease") === "none",
        label: "__meteor_runtime_config__ with meteorRelease: none",
      },
    ],
    version: [
      {
        label: "Meteor.release",
        read: () =>
          readProp(win, "Meteor.isClient") === true && hasMethods(win, "Meteor.startup")
            ? meteorVersion(readProp(win, "Meteor.release"))
            : undefined,
      },
      {
        label: "__meteor_runtime_config__.meteorRelease",
        read: () => meteorVersion(readProp(win, "__meteor_runtime_config__.meteorRelease")),
      },
    ],
  },
  {
    id: "twitter-flight",
    name: "Twitter Flight",
    role: "runtime",
    signals: [
      {
        when: () => hasMethods(win, "flight.component", "flight.compose.mixin"),
        label: "window.flight API",
      },
      {
        script:
          /^https?:\/\/flightjs\.github\.io\/release\/latest\/flight(?:\.min)?\.js(?:[?#]|$)/i,
      },
    ],
  },
  {
    id: "polymer",
    name: "Polymer",
    role: "runtime",
    signals: [
      { script: POLYMER_SCRIPT },
      {
        when: () => document.querySelector("dom-module") && document.querySelector("dom-bind"),
        label: "dom-module and dom-bind elements",
        likely: true,
      },
    ],
    version: [
      {
        label: "window.Polymer.version",
        read: () =>
          hasMethods(win, "Polymer.dom")
            ? versionString(readProp(win, "Polymer.version"))
            : undefined,
      },
      {
        label: "Polymer script URL",
        read: (ctx) => pinnedVersion(scriptMatch(ctx.snapshot, POLYMER_SCRIPT)?.[1]),
      },
    ],
  },
  {
    id: "phaser",
    name: "Phaser",
    category: "graphics",
    version: [
      {
        label: "window.Phaser.VERSION",
        read: () =>
          hasMethods(win, "Phaser.Game")
            ? versionString(readProp(win, "Phaser.VERSION"))
            : undefined,
      },
    ],
  },
  {
    id: "gridster",
    name: "Gridster",
    category: "components",
    signals: [
      { when: () => hasMethods(win, "jQuery.fn.gridster"), label: "Gridster jQuery plugin" },
    ],
  },
  {
    id: "stitches",
    name: "Stitches",
    category: "styling",
    signals: [
      {
        when: () =>
          hasStitchesCssRules() ||
          Array.from(document.querySelectorAll("style")).some((style) =>
            STITCHES_INLINE.test(style.textContent ?? ""),
          ),
        label: "Stitches style rules",
      },
    ],
  },
  {
    id: "webix",
    name: "Webix",
    category: "components",
    signals: [
      { when: () => hasMethods(win, "webix.ui", "webix.protoUI"), label: "window.webix API" },
      { script: /^https?:\/\/cdn\.webix\.com\/[^/?#]+\/webix(?:\.min)?\.js(?:[?#]|$)/i },
    ],
    version: [
      {
        label: "window.webix.version",
        read: () =>
          hasMethods(win, "webix.ui") ? versionString(readProp(win, "webix.version")) : undefined,
      },
    ],
  },
  {
    id: "aurelia",
    name: "Aurelia",
    role: "runtime",
    signals: [
      {
        when: (ctx) =>
          ctx.snapshot.expandos.has("$") &&
          ctx.snapshot.elements.some((element) =>
            hasMethods(readProp(element, "$aurelia"), "start", "stop"),
          ),
        label: "Aurelia 2 app on a DOM element",
        version: "2",
      },
      {
        when: (ctx) =>
          ctx.snapshot.expandos.has("aurelia") &&
          ctx.snapshot.elements.some((element) =>
            hasMethods(readProp(element, "aurelia"), "start", "setRoot"),
          ),
        label: "Aurelia 1 app on a DOM element",
        version: "1",
      },
      { attribute: /^(?:data-)?aurelia-app$/, likely: true },
    ],
  },
  {
    id: "transifex",
    name: "Transifex Live",
    category: "other",
    signals: [
      {
        when: () => hasMethods(win, "Transifex.live.translateNode", "Transifex.live.translateText"),
        label: "Transifex Live API",
      },
      { script: /^https?:\/\/cdn\.transifex\.com\/live\.js(?:[?#]|$)/i },
    ],
  },
  {
    id: "weblocks",
    name: "WeBlocks",
    category: "other",
    signals: [{ script: /^https?:\/\/weblocks\.io\/library\.js(?:[?#]|$)/i }],
  },
  {
    id: "essential-js-2",
    name: "Essential JS 2",
    category: "components",
    signals: [
      {
        when: () => hasMethods(win, "ej.base.enableRipple", "ej.base.getComponent"),
        label: "Syncfusion ej.base API",
      },
      {
        when: (ctx) =>
          ctx.snapshot.expandos.has("ej2_instances") &&
          ctx.snapshot.elements.some((element) => {
            const instances: unknown = readProp(element, "ej2_instances");
            return (
              Array.isArray(instances) &&
              instances.length > 0 &&
              element.classList.contains("e-lib")
            );
          }),
        label: "Syncfusion component instances on DOM elements",
      },
      { selector: ".e-control.e-lib", likely: true },
      { script: EJ2_SCRIPT },
    ],
    version: [{ script: EJ2_SCRIPT }],
  },
];

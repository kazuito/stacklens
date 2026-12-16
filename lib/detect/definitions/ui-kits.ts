import { type Definition, type DetectContext, derive } from "../definition";
import {
  apiVersion,
  cssVar,
  globalVersion,
  hasMethods,
  readProp,
  versionString,
  win,
} from "../page";

const stylesheetUrls = derive(() => [
  ...[...document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"][href]')]
    .filter((link) => !link.disabled)
    .map((link) => link.href),
  // `@import` inside a stylesheet leaves no link element
  ...(performance.getEntriesByType("resource") as PerformanceResourceTiming[])
    .filter((entry) => entry.initiatorType === "css")
    .map((entry) => entry.name),
]);

function stylesheet(label: string, pattern: RegExp) {
  return {
    label,
    when: (ctx: DetectContext) => stylesheetUrls(ctx).some((url) => pattern.test(url)),
  };
}

export const uiKitDefinitions: Definition[] = [
  {
    id: "google-fonts",
    name: "Google Fonts",
    category: "styling",
    signals: [
      stylesheet(
        "Google Fonts stylesheet",
        /^https?:\/\/fonts\.googleapis\.com\/(?:css2?|icon)(?:[?#]|$)/i,
      ),
    ],
  },
  {
    id: "adobe-fonts",
    name: "Adobe Fonts",
    category: "styling",
    signals: [
      stylesheet(
        "Adobe Fonts kit stylesheet",
        /^https?:\/\/use\.typekit\.net\/[a-z0-9]+\.css(?:[?#]|$)/i,
      ),
      { script: /^https?:\/\/use\.typekit\.net\/[a-z0-9]+\.js(?:[?#]|$)/i },
      { when: () => hasMethods(win, "Typekit.load"), label: "Typekit.load API" },
    ],
  },
  {
    id: "bunny-fonts",
    name: "Bunny Fonts",
    category: "styling",
    signals: [
      stylesheet("Bunny Fonts stylesheet", /^https?:\/\/fonts\.bunny\.net\/css2?(?:[?#]|$)/i),
    ],
  },
  {
    id: "animate-css",
    name: "Animate.css",
    category: "animation",
    when: ({ snapshot }) => snapshot.classTokens.has("animate__animated"),
    signals: [{ className: /^animate__/, min: 2, likely: true }],
  },
  {
    id: "bootstrap-icons",
    name: "Bootstrap Icons",
    category: "styling",
    signals: [
      { selector: '.bi[class*="bi-"]', likely: true },
      stylesheet(
        "Bootstrap Icons stylesheet",
        /^https?:\/\/(?:cdn\.jsdelivr\.net\/npm\/bootstrap-icons(?:@[\d.]+)?|cdnjs\.cloudflare\.com\/ajax\/libs\/bootstrap-icons\/[\d.]+)\/font\/bootstrap-icons(?:\.min)?\.css(?:[?#]|$)/,
      ),
    ],
  },
  {
    id: "ionicons",
    name: "Ionicons",
    category: "styling",
    signals: [
      { selector: "ion-icon[name], ion-icon[icon]", likely: true },
      { when: () => !!customElements.get("ion-icon"), label: "Registered ion-icon element" },
    ],
  },
  {
    id: "material-design-lite",
    name: "Material Design Lite",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(win, "componentHandler.upgradeDom", "componentHandler.upgradeElement"),
        label: "Material Design Lite componentHandler API",
      },
    ],
  },
  { id: "uikit", name: "UIkit", category: "components", version: [globalVersion("UIkit.version")] },
  {
    id: "kendo-ui",
    name: "Kendo UI",
    category: "components",
    version: [globalVersion("kendo.version")],
  },
  { id: "layui", name: "Layui", category: "components", version: [globalVersion("layui.v")] },
  {
    id: "materialize",
    name: "Materialize",
    category: "components",
    signals: [
      {
        when: () => hasMethods(win, "M.AutoInit", "M.Modal.init"),
        label: "M.AutoInit and M.Modal",
      },
      {
        when: () => hasMethods(win, "Materialize.toast", "Materialize.updateTextFields"),
        label: "Materialize.toast and updateTextFields",
      },
    ],
    version: [apiVersion("M.version", "M.AutoInit", "M.Modal.init")],
  },
  {
    id: "angular-material",
    name: "Angular Material",
    category: "components",
    when: (ctx) => ctx.has("angular"),
    signals: [
      { className: /^mat-mdc-/, min: 2, likely: true },
      { selector: "mat-form-field.mat-mdc-form-field, mat-icon.mat-icon" },
    ],
  },
  {
    id: "naive-ui",
    name: "Naive UI",
    category: "components",
    signals: [{ selector: 'style[cssr-id^="n-"]', likely: true }],
    version: [apiVersion("naive.version", "naive.create", "naive.useMessage")],
  },
  { id: "vant", name: "Vant", category: "components", version: [globalVersion("vant.version")] },
  {
    id: "arco-design",
    name: "Arco Design",
    category: "components",
    signals: [
      { selector: "body[arco-theme]" },
      { className: /^arco-(?:btn|input|table|menu|form|icon)(?:-|$)/, min: 2, likely: true },
    ],
  },
  {
    id: "heroui",
    name: "HeroUI",
    category: "components",
    signals: [
      {
        when: () =>
          ["--heroui-", "--nextui-"].some((prefix) =>
            ["primary", "background"].every(
              (key) => cssVar(prefix + key) || cssVar(prefix + key, document.body),
            ),
          ),
        label: "HeroUI or NextUI primary and background CSS variables",
      },
    ],
  },
  {
    id: "flowbite",
    name: "Flowbite",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(win, "FlowbiteInstances.getInstances", "FlowbiteInstances.getInstance"),
        label: "Flowbite instance manager",
      },
      { when: () => hasMethods(win, "initFlowbite"), label: "window.initFlowbite" },
    ],
  },
  {
    id: "preline",
    name: "Preline UI",
    category: "components",
    signals: [
      {
        when: () => hasMethods(win, "HSStaticMethods.autoInit"),
        label: "HSStaticMethods.autoInit API",
      },
    ],
  },
  {
    id: "shoelace",
    name: "Shoelace",
    category: "components",
    signals: [{ selector: "sl-button, sl-dialog, sl-icon", likely: true }],
    version: [
      {
        label: "Version of the registered Shoelace elements",
        read: () =>
          ["sl-button", "sl-icon", "sl-dialog"]
            .map((tag) => versionString(readProp(customElements.get(tag), "version")))
            .find(Boolean),
      },
    ],
  },
  {
    id: "web-awesome",
    name: "Web Awesome",
    category: "components",
    signals: [{ selector: "wa-button, wa-dialog, wa-icon", likely: true }],
  },
  {
    id: "govuk-frontend",
    name: "GOV.UK Frontend",
    category: "components",
    signals: [
      { when: () => hasMethods(win, "GOVUKFrontend.initAll"), label: "GOVUKFrontend.initAll API" },
      { className: /^govuk-frontend-supported$/ },
    ],
    version: [apiVersion("GOVUKFrontend.version", "GOVUKFrontend.initAll")],
  },
  {
    id: "uswds",
    name: "USWDS",
    category: "components",
    signals: [{ when: () => readProp(win, "uswdsPresent") === true, label: "uswdsPresent flag" }],
  },
  {
    id: "devextreme",
    name: "DevExtreme",
    category: "components",
    signals: [
      {
        when: () => readProp(win, "DevExpress._DEVEXTREME_BUNDLE_INITIALIZED") === true,
        label: "DevExpress DevExtreme bundle flag",
      },
    ],
    version: [
      {
        label: "window.DevExpress.VERSION",
        read: () =>
          readProp(win, "DevExpress._DEVEXTREME_BUNDLE_INITIALIZED") === true
            ? versionString(readProp(win, "DevExpress.VERSION"))
            : undefined,
      },
    ],
  },
  {
    id: "mudblazor",
    name: "MudBlazor",
    category: "components",
    signals: [
      {
        script:
          /^https?:\/\/[^?#]+\/_content\/MudBlazor\/MudBlazor(?:\.min)?(?:\.[a-z\d]{10})?\.js(?:[?#]|$)/i,
      },
    ],
  },
];

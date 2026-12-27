import { PRIMITIVES_MODE } from "@/lib/types";
import { type Definition, type DetectContext, derive } from "../definition";
import { cssVar, globalVersion, hasMethods, readProp, versionString, win } from "../page";
import { vueMajor } from "./vue";

const carbonClass = /^(?:cds|bx)--[a-z][a-z0-9_-]*$/;
const patternFlyClass = /^pf-(?:v\d+-)?c-[a-z][a-z0-9_-]*$/;

function themedComponent(pattern: RegExp, ...pairs: [string, string][]) {
  return ({ snapshot }: DetectContext) => {
    if (![...snapshot.classTokens].some((token) => pattern.test(token))) return false;
    let sampled = 0;
    for (const element of snapshot.elements) {
      const classes = Element.prototype.getAttribute.call(element, "class");
      if (!classes?.split(/[\t\n\f\r ]+/).some((token) => pattern.test(token))) continue;
      const style = getComputedStyle(element);
      if (
        pairs.some(([a, b]) => style.getPropertyValue(a).trim() && style.getPropertyValue(b).trim())
      )
        return true;
      if (++sampled === 4) break;
    }
    return false;
  };
}

const elementFamily = derive((ctx) => {
  if (
    ![...ctx.snapshot.classTokens].some((name) =>
      /^el-(button|input|select|table|dialog|menu|form)(?:[-_]|$)/.test(name),
    )
  )
    return;
  if (cssVar("--el-color-primary")) return "plus";
  const major = vueMajor(ctx);
  return major === "2" ? "ui" : major === "3" ? "plus" : undefined;
});

const injectedStyle = (selector: string) => () =>
  [...document.querySelectorAll("style")].some((style) =>
    style.textContent?.trimStart().startsWith(selector),
  );

/** Sonner marks its toast region with data-react-aria-top-layer so React Aria modals leave it interactive */
const isSonnerSection = (element: Element) =>
  element.matches("section[aria-live]") &&
  [...element.children].every((child) => child.matches("[data-sonner-toaster]"));

const UI_SDK_STATE_KEY = /^ui-sdk\.(?!devtools@)[a-z.-]+@\d+$/;

/** UI SDK keeps the state its copies share on `window` under registered symbols; inspectors set the devtools hook */
const hasUiSdkState = () =>
  Object.getOwnPropertySymbols(win).some((symbol) =>
    UI_SDK_STATE_KEY.test(Symbol.keyFor(symbol) ?? ""),
  );

const slotSelector = (slots: string[]) => slots.map((slot) => `[data-slot="${slot}"]`).join();

/** UI SDK writes data-slot too, but ships no part with these names; an app can still define one */
const SHADCN_STYLED_SLOTS = ["card", "badge", "alert", "skeleton", "kbd", "input-group-addon"];

/** data-slot names of shadcn/ui parts that HeroUI, which also writes data-slot, names differently */
const SHADCN_SLOTS_OUTSIDE_HEROUI = [
  "card-action",
  "dialog-trigger",
  "dropdown-menu-trigger",
  "input-group-addon",
  "sidebar-wrapper",
];

const HEROUI_3_TOKENS = ["--snow", "--eclipse", "--cursor-interactive", "--cursor-disabled"];

export const componentDefinitions: Definition[] = [
  {
    id: "radix",
    name: "Radix UI",
    category: "components",
    signals: [{ idPrefix: "radix-" }, { attribute: /^data-radix-/ }],
    modes: () => [document.querySelector(".radix-themes") ? "Themes" : PRIMITIVES_MODE],
  },
  {
    id: "base-ui",
    name: "Base UI",
    category: "components",
    signals: [{ idPrefix: "base-ui-" }, { attribute: /^data-base-ui-/ }],
  },
  {
    id: "ui-sdk",
    name: "UI SDK",
    category: "components",
    signals: [
      { when: hasUiSdkState, label: "UI SDK's shared state on window" },
      { idPrefix: "ui-sdk-", likely: true },
    ],
  },
  {
    id: "reka-ui",
    name: "Reka UI",
    category: "components",
    signals: [{ attribute: /^data-reka-/ }],
  },
  {
    id: "headlessui",
    name: "Headless UI",
    category: "components",
    signals: [{ attribute: /^data-headlessui-state$/ }, { idPrefix: "headlessui-" }],
  },
  {
    id: "react-aria",
    name: "React Aria",
    category: "components",
    signals: [
      { attribute: /^data-rac$|^data-react-aria-(?!top-layer$)/ },
      { idPrefix: "react-aria" },
      {
        when: () =>
          [...document.querySelectorAll("[data-react-aria-top-layer]")].some(
            (element) => !isSonnerSection(element),
          ),
        label: "Attribute data-react-aria-top-layer",
      },
    ],
  },
  {
    id: "ark",
    name: "Ark UI / Zag",
    category: "components",
    signals: [{ selector: "[data-scope][data-part]" }],
  },
  {
    id: "mui",
    name: "MUI",
    category: "components",
    signals: [{ className: /^Mui[A-Z]\w*-root$/ }],
  },
  { id: "chakra", name: "Chakra UI", category: "components", signals: [{ className: /^chakra-/ }] },
  {
    id: "mantine",
    name: "Mantine",
    category: "components",
    signals: [{ className: /^mantine-/ }, { selector: ":root[data-mantine-color-scheme]" }],
  },
  {
    id: "antd",
    name: "Ant Design",
    category: "components",
    signals: [
      {
        className:
          /^ant-(btn|layout|menu|input|table|select|card|modal|form|row|col|space|dropdown|typography)/,
      },
    ],
  },
  {
    id: "element-plus",
    name: "Element Plus",
    category: "components",
    signals: [
      {
        when: (ctx) => elementFamily(ctx) === "plus",
        label: "Element classes with Vue 3 or Element Plus CSS variables",
        likely: true,
      },
    ],
    version: [globalVersion("ElementPlus.version")],
  },
  {
    id: "element-ui",
    name: "Element UI",
    category: "components",
    signals: [
      {
        when: (ctx) => elementFamily(ctx) === "ui",
        label: "Element classes with Vue 2",
        likely: true,
      },
    ],
    version: [
      {
        label: "ELEMENT.install and ELEMENT.version",
        read: () =>
          hasMethods(win, "ELEMENT.install")
            ? versionString(readProp(win, "ELEMENT.version"))
            : undefined,
      },
    ],
  },
  {
    id: "prime",
    name: "PrimeReact / PrimeVue",
    category: "components",
    signals: [{ className: /^p-component$/ }],
  },
  {
    id: "astryx",
    name: "Astryx",
    category: "components",
    signals: [
      {
        attribute:
          /^data-astryx-(?:theme|theme-colors|pressable|layer-root|field-frame|focus-owner)$/,
      },
      { className: /^astryx-[a-z][a-z0-9-]*$/, min: 2, likely: true },
    ],
  },
  {
    id: "carbon",
    name: "Carbon Design System",
    category: "components",
    signals: [
      { className: carbonClass, min: 2, likely: true },
      {
        when: themedComponent(carbonClass, ["--cds-button-primary", "--cds-support-error"]),
        label: "Carbon class with --cds-button-primary and --cds-support-error",
      },
    ],
  },
  {
    id: "patternfly",
    name: "PatternFly",
    category: "components",
    signals: [
      { className: patternFlyClass, min: 2, likely: true },
      {
        when: themedComponent(
          patternFlyClass,
          [
            "--pf-t--global--color--brand--default",
            "--pf-t--global--background--color--primary--default",
          ],
          ["--pf-v5-global--primary-color--100", "--pf-v5-global--BackgroundColor--100"],
          ["--pf-global--primary-color--100", "--pf-global--BackgroundColor--100"],
        ),
        label: "PatternFly component class with PatternFly theme variables",
      },
    ],
  },
  {
    id: "fluent",
    name: "Fluent UI",
    category: "components",
    signals: [{ className: /^fui-[A-Z]/ }],
  },
  {
    id: "ionic",
    name: "Ionic",
    category: "components",
    signals: [{ selector: "ion-app" }, { global: "Ionic" }],
  },
  {
    id: "heroui",
    name: "HeroUI",
    category: "components",
    signals: [
      {
        when: () => HEROUI_3_TOKENS.every((name) => cssVar(name)),
        label: "HeroUI 3 theme variables (--snow, --eclipse, --cursor-*)",
        version: "3.x",
      },
      {
        when: () =>
          ["--heroui-", "--nextui-"].some((prefix) =>
            ["primary", "background"].every(
              (key) => cssVar(prefix + key) || cssVar(prefix + key, document.body),
            ),
          ),
        label: "HeroUI or NextUI primary and background CSS variables",
        version: "2.x",
      },
      {
        when: (ctx) =>
          [...(ctx.tree?.componentNames ?? [])].some((name) =>
            /^(?:HeroUI|NextUI)\.[A-Z]/.test(name),
          ),
        label: "React components named HeroUI.* or NextUI.*",
      },
    ],
  },
  {
    id: "shadcn",
    name: "shadcn/ui",
    category: "components",
    signals: [
      {
        when: (ctx) =>
          !hasUiSdkState() &&
          (ctx.has("radix") || ctx.has("base-ui") || ctx.has("react-aria")) &&
          ctx.has("tailwind") &&
          document.querySelector(
            ctx.has("heroui") ? slotSelector(SHADCN_SLOTS_OUTSIDE_HEROUI) : "[data-slot]",
          ),
        label: "data-slot attributes with Radix, Base UI or React Aria and Tailwind",
        likely: true,
      },
      {
        when: (ctx) =>
          ctx.has("ui-sdk") &&
          ctx.has("tailwind") &&
          document.querySelector(
            slotSelector(
              ctx.has("heroui")
                ? SHADCN_STYLED_SLOTS.filter((slot) => SHADCN_SLOTS_OUTSIDE_HEROUI.includes(slot))
                : SHADCN_STYLED_SLOTS,
            ),
          ),
        label: "shadcn/ui data-slot names with UI SDK and Tailwind",
        likely: true,
      },
    ],
  },
  {
    id: "sonner",
    name: "Sonner",
    category: "components",
    signals: [
      { selector: "[data-sonner-toaster]" },
      {
        when: injectedStyle("[data-sonner-toaster]"),
        label: "Sonner's injected toaster stylesheet",
      },
    ],
  },
  {
    id: "vaul",
    name: "Vaul",
    category: "components",
    signals: [
      { selector: "[data-vaul-drawer]" },
      { selector: "[data-vaul-drawer-wrapper]" },
      {
        when: injectedStyle("[data-vaul-drawer]"),
        label: "Vaul's injected drawer stylesheet",
      },
    ],
  },
  {
    id: "jquery-ui",
    name: "jQuery UI",
    category: "components",
    version: [{ global: "jQuery.ui.version" }, { global: "$.ui.version" }],
  },
  {
    id: "monaco",
    name: "Monaco Editor",
    category: "components",
    signals: [
      {
        when: () => hasMethods(win, "monaco.editor.create", "monaco.editor.createModel"),
        label: "window.monaco editor API",
      },
      { selector: ".monaco-editor .view-lines" },
      { global: "MonacoEnvironment", likely: true },
    ],
    version: [{ script: /\/monaco-editor[@/](\d+\.\d+\.\d+(?:-[\w.-]+)?)\/(?:dev|esm|min)\/vs\// }],
  },
  {
    id: "popper",
    name: "Popper",
    category: "components",
    signals: [
      {
        when: () => hasMethods(win, "Popper.createPopper", "Popper.popperGenerator"),
        label: "window.Popper with createPopper",
        version: "2.x",
      },
      {
        when: () =>
          typeof readProp(win, "Popper") === "function" &&
          Array.isArray(readProp(win, "Popper.placements")) &&
          typeof readProp(win, "Popper.Defaults") === "object",
        label: "window.Popper constructor with placements",
        version: "1.x",
      },
      { attribute: /^data-popper-(?:placement|reference-hidden|escaped)$/, version: "2.x" },
      { attribute: /^x-placement$/, likely: true },
    ],
    version: [
      {
        script:
          /^https?:\/\/(?:unpkg\.com|cdn\.jsdelivr\.net\/npm)\/(?:popper\.js|@popperjs\/core)@(\d+\.\d+\.\d+(?:-[\w.-]+)?)\/dist\/(?:esm\/index|(?:(?:umd|esm|cjs)\/)?popper(?:-lite|-base)?(?:\.min)?)\.js(?:[?#]|$)/,
      },
      {
        script:
          /^https?:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/popper\.js\/(\d+\.\d+\.\d+(?:-[\w.-]+)?)\/(?:(?:umd|esm|cjs)\/)?popper(?:-lite|-base)?(?:\.min)?\.js(?:[?#]|$)/,
      },
    ],
  },
];

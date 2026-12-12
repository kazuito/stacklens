import type { Definition } from "../definition";
import { hasMethods, readProp, win } from "../page";

const injectedStyle = (selector: string) => () =>
  [...document.querySelectorAll("style")].some((style) =>
    style.textContent?.trimStart().startsWith(selector),
  );

/** Sonner marks its toast region with data-react-aria-top-layer so React Aria modals leave it interactive */
const isSonnerSection = (element: Element) =>
  element.matches("section[aria-live]") &&
  [...element.children].every((child) => child.matches("[data-sonner-toaster]"));

export const componentDefinitions: Definition[] = [
  {
    id: "radix",
    name: "Radix UI",
    category: "components",
    signals: [{ idPrefix: "radix-" }, { attribute: /^data-radix-/ }],
    modes: () => [document.querySelector(".radix-themes") ? "Radix Themes" : "Primitives"],
  },
  {
    id: "base-ui",
    name: "Base UI",
    category: "components",
    signals: [{ idPrefix: "base-ui-" }, { attribute: /^data-base-ui-/ }],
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
    signals: [{ className: /^el-(button|input|select|table|dialog|menu|form)/ }],
  },
  {
    id: "prime",
    name: "PrimeReact / PrimeVue",
    category: "components",
    signals: [{ className: /^p-component$/ }],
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
    id: "shadcn",
    name: "shadcn/ui",
    category: "components",
    signals: [
      {
        when: (ctx) =>
          (ctx.has("radix") || ctx.has("base-ui") || ctx.has("react-aria")) &&
          ctx.has("tailwind") &&
          document.querySelector("[data-slot]"),
        label: "data-slot attributes with Radix, Base UI or React Aria and Tailwind",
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

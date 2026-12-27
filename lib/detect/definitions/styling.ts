import type { Definition } from "../definition";
import { hasMethods, type PageSnapshot, readProp, win } from "../page";

const TAILWIND_UTILITY =
  /^(-?(m|p)[xytrblse]?-|gap-|space-[xy]-|w-|h-|min-[wh]-|max-[wh]-|size-|flex|grid|items-|justify-|self-|place-|text-|font-|leading-|tracking-|bg-|from-|to-|border|rounded|shadow|ring|opacity-|z-|inset-|top-|left-|right-|bottom-|overflow-|truncate$|hidden$|block$|inline-|absolute$|relative$|fixed$|sticky$|transition|duration-|ease-|translate-|scale-|rotate-|cursor-|select-|whitespace-|line-clamp-|aspect-)/;
const TAILWIND_VARIANT =
  /^(sm|md|lg|xl|2xl|hover|focus|focus-visible|active|disabled|dark|group-hover|peer-\w+|data-\[.+\]|aria-\w+|max-\w+|motion-\w+):/;

function looksLikeTailwindClasses(snapshot: PageSnapshot): boolean {
  let utilities = 0;
  let variants = 0;
  for (const token of snapshot.classTokens) {
    if (TAILWIND_VARIANT.test(token)) variants++;
    else if (TAILWIND_UTILITY.test(token) || /^[\w-]+-\[[^\]]+\]$/.test(token)) utilities++;
  }
  return utilities >= 25 && variants >= 3;
}

export const stylingDefinitions: Definition[] = [
  {
    id: "font-awesome",
    name: "Font Awesome",
    category: "styling",
    signals: [{ script: /^https?:\/\/kit\.fontawesome\.com\/[a-f\d]+\.js(?:[?#]|$)/, mode: "Kit" }],
    version: [
      {
        label: "Font Awesome stylesheet URL",
        read: () => {
          for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')) {
            const version = link.href.match(
              /^https?:\/\/(?:maxcdn\.bootstrapcdn\.com\/font-awesome\/|cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome\/|use\.fontawesome\.com\/releases\/v)(\d+\.\d+\.\d+)\/css\/(?:font-awesome|all)(?:\.min)?\.css(?:[?#]|$)/,
            )?.[1];
            if (version) return version;
          }
        },
      },
    ],
  },
  {
    id: "lucide",
    name: "Lucide",
    category: "styling",
    signals: [
      {
        label: "lucide.createIcons and lucide.createElement",
        when: () => hasMethods(win, "lucide.createIcons", "lucide.createElement"),
      },
      {
        label: "SVG with lucide and lucide-{name} classes",
        when: () => {
          for (const svg of document.querySelectorAll("svg.lucide")) {
            for (const token of svg.classList) {
              if (token !== "lucide-icon" && /^lucide-[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(token))
                return true;
            }
          }
          return false;
        },
      },
      { selector: 'svg.lucide[viewBox="0 0 24 24"]', likely: true },
    ],
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    category: "styling",
    signals: [
      { cssVar: "--tw-border-style", on: "body", version: "4.x" },
      { cssVar: "--default-font-family", version: "4.x" },
      {
        when: (ctx) => ctx.styles.tailwindV4Rules,
        label: "Tailwind v4 @property and @layer rules",
        version: "4.x",
      },
      { cssVar: "--tw-ring-offset-shadow", on: "body", version: "3.x" },
      { cssVar: "--tw-border-spacing-x", on: "body", version: "3.x" },
      { cssVar: "--tw-pan-x", on: "body", version: "3.x" },
      {
        when: (ctx) => looksLikeTailwindClasses(ctx.snapshot),
        label: "Tailwind-style utility classes",
        likely: true,
      },
    ],
    version: [
      {
        label: "Tailwind header comment in the stylesheet",
        read: (ctx) => ctx.styles.tailwindHeader,
      },
    ],
  },
  {
    id: "styled-components",
    name: "styled-components",
    category: "styling",
    signals: [
      { selector: "style[data-styled]" },
      {
        when: (ctx) => ctx.tree?.typeMarkers.has("styledComponentId"),
        label: "styled-components on React component types",
      },
    ],
    version: [{ selector: "style[data-styled]", attribute: "data-styled-version" }],
  },
  {
    id: "emotion",
    name: "Emotion",
    category: "styling",
    signals: [
      { selector: "style[data-emotion]" },
      {
        when: (ctx) => ctx.tree?.typeMarkers.has("emotion"),
        label: "Emotion on React component types",
      },
    ],
  },
  {
    id: "css-modules",
    name: "CSS Modules",
    category: "styling",
    signals: [
      {
        className: /^[A-Za-z][\w-]*_[\w-]+__(?![a-z]+[-_]\d+$)(?=[\w-]*[A-Z0-9])[\w-]{5}$/,
        min: 2,
        likely: true,
      },
      { className: /^_[\w-]+_[a-z0-9]{5}_\d+$/, min: 2, likely: true },
    ],
  },
  {
    id: "stylex",
    name: "StyleX",
    category: "styling",
    signals: [{ className: /^x[a-z0-9]{5,8}$/, min: 40, likely: true }],
  },
  {
    id: "panda",
    name: "Panda CSS",
    category: "styling",
    signals: [{ cssVar: "--made-with-panda" }],
  },
  {
    id: "unocss",
    name: "UnoCSS",
    category: "styling",
    signals: [
      { cssVar: "--un-rotate", on: "body" },
      { cssVar: "--un-ring-offset-shadow", on: "body" },
    ],
  },
  {
    id: "bootstrap",
    name: "Bootstrap",
    category: "styling",
    signals: [{ cssVar: "--bs-body-font-family", version: "5.x" }],
    version: [
      { global: "bootstrap.Tooltip.VERSION" },
      {
        label: "Bootstrap header comment in the stylesheet",
        read: (ctx) => ctx.styles.bootstrapHeader,
      },
      {
        label: "Bootstrap jQuery plugin VERSION",
        read: () => {
          for (const jquery of [readProp(win, "jQuery"), readProp(win, "$")]) {
            for (const plugin of ["modal", "tooltip", "collapse", "carousel"]) {
              const implementation = readProp(jquery, `fn.${plugin}`);
              if (
                typeof implementation !== "function" ||
                typeof readProp(implementation, "noConflict") !== "function"
              )
                continue;
              const version = readProp(implementation, "Constructor.VERSION");
              if (typeof version === "string" && /^[34]\.\d+\.\d+(?:-[\w.]+)?$/.test(version)) {
                return version;
              }
            }
          }
        },
      },
    ],
  },
  {
    id: "bulma",
    name: "Bulma",
    category: "styling",
    signals: [{ cssVar: "--bulma-scheme-main", version: "1.x" }],
  },
  {
    id: "foundation",
    name: "Foundation",
    category: "styling",
    when: () =>
      typeof readProp(win, "jQuery.fn.foundation") === "function" ||
      typeof readProp(win, "$.fn.foundation") === "function",
    version: [{ global: "Foundation.version" }],
  },
];

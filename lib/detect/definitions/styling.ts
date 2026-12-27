import { type Definition, derive, type Signal } from "../definition";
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

const loadedFonts = derive(() => {
  const families = new Set<string>();
  for (const face of document.fonts ?? []) {
    if (face.status === "loaded") families.add(face.family.replace(/^["']|["']$/g, ""));
  }
  return [...families];
});

function iconFont(family: string, pattern?: RegExp): Signal {
  return {
    label: `Loaded ${family} font`,
    when: (ctx) =>
      loadedFonts(ctx).some((name) => (pattern ? pattern.test(name) : name === family)),
  };
}

function hasClassToken(selector: string, pattern: RegExp) {
  for (const element of document.querySelectorAll(selector)) {
    for (const token of element.classList) {
      if (pattern.test(token)) return true;
    }
  }
  return false;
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
        when: () => hasClassToken("svg.lucide", /^lucide-(?!icon$)[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/),
      },
      { selector: 'svg.lucide[viewBox="0 0 24 24"]', likely: true },
    ],
  },
  {
    id: "hugeicons",
    name: "Hugeicons",
    category: "styling",
    signals: [
      {
        label: "HugeiconsIcon React component",
        when: (ctx) => ctx.tree?.componentNames.has("HugeiconsIcon"),
      },
      iconFont("Hugeicons stroke-rounded", /^(?:hgi|hugeicons)-stroke-rounded$/),
    ],
  },
  {
    id: "tabler-icons",
    name: "Tabler Icons",
    category: "styling",
    signals: [
      {
        label: "SVG with tabler-icon and tabler-icon-{name} classes",
        when: () => hasClassToken("svg.tabler-icon", /^tabler-icon-[a-z0-9]+(?:-[a-z0-9]+)*$/),
      },
      {
        label: "SVG with icon-tabler and icon-tabler-{name} classes",
        when: () =>
          hasClassToken(
            "svg.icon-tabler",
            /^icon-tabler-(?!(?:outline|filled)$)[a-z0-9]+(?:-[a-z0-9]+)*$/,
          ),
      },
      iconFont("tabler-icons", /^tabler-icons(?:-filled|(?:-[23]00)?(?:-outline)?)$/),
    ],
  },
  {
    id: "iconify",
    name: "Iconify",
    category: "styling",
    signals: [
      { label: "Registered iconify-icon element", when: () => customElements.get("iconify-icon") },
      {
        label: "Iconify SVG or styled span with iconify--{prefix} class",
        when: () =>
          hasClassToken(
            'svg.iconify, span.iconify[style*="--svg:"]',
            /^iconify--[a-z0-9]+(?:-[a-z0-9]+)*$/,
          ),
      },
    ],
  },
  {
    id: "phosphor-icons",
    name: "Phosphor Icons",
    category: "styling",
    signals: [
      {
        label: "React IconBase with all six Phosphor weights",
        when: (ctx) => ctx.tree?.typeMarkers.has("phosphorWeights"),
      },
      iconFont("Phosphor icon", /^Phosphor(?:-(?:Thin|Light|Bold|Fill|Duotone))?$/),
    ],
  },
  {
    id: "feather-icons",
    name: "Feather",
    category: "styling",
    signals: [
      {
        label: "feather.replace and feather.toSvg",
        when: () => hasMethods(win, "feather.replace", "feather.toSvg"),
      },
      {
        label: "SVG with feather and feather-{name} classes",
        when: () => hasClassToken("svg.feather", /^feather-[a-z0-9]+(?:-[a-z0-9]+)*$/),
      },
    ],
  },
  {
    id: "octicons",
    name: "Octicons",
    category: "styling",
    signals: [
      {
        label: "SVG with octicon and octicon-{name} classes",
        when: () => hasClassToken("svg.octicon", /^octicon-[a-z0-9]+(?:-[a-z0-9]+)*$/),
      },
    ],
  },
  {
    id: "remix-icon",
    name: "Remix Icon",
    category: "styling",
    signals: [
      iconFont("remixicon"),
      { selector: 'svg.remixicon[viewBox="0 0 24 24"]', likely: true },
    ],
  },
  {
    id: "boxicons",
    name: "Boxicons",
    category: "styling",
    signals: [
      iconFont("boxicons", /^boxicons(?:-filled|-brands)?$/),
      {
        label: "Registered box-icon element with getIconSvg",
        when: () => hasMethods(customElements.get("box-icon"), "getIconSvg"),
      },
    ],
  },
  {
    id: "material-icons",
    name: "Material Icons",
    category: "styling",
    signals: [iconFont("Material Icons", /^Material Icons(?: Outlined| Round| Sharp| Two Tone)?$/)],
  },
  {
    id: "material-symbols",
    name: "Material Symbols",
    category: "styling",
    signals: [iconFont("Material Symbols", /^Material Symbols (?:Outlined|Rounded|Sharp)$/)],
  },
  {
    id: "material-design-icons",
    name: "Material Design Icons",
    category: "styling",
    signals: [iconFont("Material Design Icons")],
  },
  {
    id: "primeicons",
    name: "PrimeIcons",
    category: "styling",
    signals: [iconFont("primeicons")],
  },
  {
    id: "devicon",
    name: "Devicon",
    category: "styling",
    signals: [iconFont("devicon")],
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

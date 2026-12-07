// biome-ignore-all lint/suspicious/noExplicitAny: page globals are untyped by nature

import type { Collector } from "./collector";
import {
  cssVar,
  hasAttributeMatching,
  hasClassMatching,
  meta,
  type PageSnapshot,
  readProp,
  win,
} from "./page";
import type { ReactTree } from "./react";
import type { StyleSources } from "./styles";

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

function detectTailwind(collector: Collector, snapshot: PageSnapshot, styles: StyleSources) {
  const body = document.body;
  const v4 =
    !!cssVar("--tw-border-style", body) ||
    !!cssVar("--default-font-family") ||
    styles.tailwindV4Rules;
  const v3 =
    !!cssVar("--tw-ring-offset-shadow", body) ||
    !!cssVar("--tw-border-spacing-x", body) ||
    cssVar("--tw-pan-x", body) !== "";

  const hasCssProof = !!styles.tailwindHeader || v4 || v3;
  if (!hasCssProof && !looksLikeTailwindClasses(snapshot)) return;

  const version = styles.tailwindHeader ?? (v4 ? "4.x" : v3 ? "3.x" : undefined);
  collector.library("tailwind", "Tailwind CSS", "styling", {
    version,
    confidence: hasCssProof ? "certain" : "likely",
  });
}

function detectCssInJs(collector: Collector, snapshot: PageSnapshot, tree: ReactTree | null) {
  const styled = document.querySelector("style[data-styled]");
  if (styled || tree?.typeMarkers.has("styledComponentId")) {
    collector.library("styled-components", "styled-components", "styling", {
      version: styled?.getAttribute("data-styled-version"),
    });
  }

  if (document.querySelector("style[data-emotion]") || tree?.typeMarkers.has("emotion")) {
    collector.library("emotion", "Emotion", "styling");
  }

  const nextModule = hasClassMatching(snapshot, /^[A-Za-z][\w-]*_[\w-]+__[\w-]{5}$/);
  const viteModule = hasClassMatching(snapshot, /^_[\w-]+_[a-z0-9]{5}_\d+$/);
  if (nextModule || viteModule) {
    collector.library("css-modules", "CSS Modules", "styling", { confidence: "likely" });
  }

  let atomic = 0;
  for (const token of snapshot.classTokens) if (/^x[a-z0-9]{5,8}$/.test(token)) atomic++;
  if (atomic >= 40) collector.library("stylex", "StyleX", "styling", { confidence: "likely" });

  if (cssVar("--made-with-panda")) collector.library("panda", "Panda CSS", "styling");
  if (cssVar("--un-rotate", document.body) || cssVar("--un-ring-offset-shadow", document.body)) {
    collector.library("unocss", "UnoCSS", "styling");
  }

  const bootstrapVersion: string | undefined = readProp(win, "bootstrap.Tooltip.VERSION");
  if (bootstrapVersion || cssVar("--bs-body-font-family")) {
    collector.library("bootstrap", "Bootstrap", "styling", { version: bootstrapVersion ?? "5.x" });
  }
  if (cssVar("--bulma-scheme-main")) {
    collector.library("bulma", "Bulma", "styling", { version: "1.x" });
  }
}

function hasIdPrefix(prefix: string): boolean {
  return !!document.querySelector(
    `[id^="${prefix}"], [aria-controls^="${prefix}"], [aria-labelledby^="${prefix}"], [aria-describedby^="${prefix}"]`,
  );
}

function detectComponentLibraries(collector: Collector, snapshot: PageSnapshot) {
  if (hasIdPrefix("radix-") || hasAttributeMatching(snapshot, /^data-radix-/)) {
    collector.library("radix", "Radix UI", "components", {
      modes: [document.querySelector(".radix-themes") ? "Radix Themes" : "Primitives"],
    });
  }
  if (hasIdPrefix("base-ui-") || hasAttributeMatching(snapshot, /^data-base-ui-/)) {
    collector.library("base-ui", "Base UI", "components");
  }
  if (hasAttributeMatching(snapshot, /^data-headlessui-state$/) || hasIdPrefix("headlessui-")) {
    collector.library("headlessui", "Headless UI", "components");
  }
  if (hasAttributeMatching(snapshot, /^data-rac$|^data-react-aria-/) || hasIdPrefix("react-aria")) {
    collector.library("react-aria", "React Aria", "components");
  }
  if (document.querySelector("[data-scope][data-part]")) {
    collector.library("ark", "Ark UI / Zag", "components");
  }

  const classLibraries: [string, string, RegExp][] = [
    ["mui", "MUI", /^Mui[A-Z]\w*-root$/],
    ["chakra", "Chakra UI", /^chakra-/],
    ["mantine", "Mantine", /^mantine-/],
    [
      "antd",
      "Ant Design",
      /^ant-(btn|layout|menu|input|table|select|card|modal|form|row|col|space|dropdown|typography)/,
    ],
    ["element-plus", "Element Plus", /^el-(button|input|select|table|dialog|menu|form)/],
    ["vuetify", "Vuetify", /^v-application$/],
    ["prime", "PrimeReact / PrimeVue", /^p-component$/],
    ["fluent", "Fluent UI", /^fui-[A-Z]/],
  ];
  for (const [id, name, pattern] of classLibraries) {
    if (hasClassMatching(snapshot, pattern)) collector.library(id, name, "components");
  }
  if (document.documentElement.hasAttribute("data-mantine-color-scheme")) {
    collector.library("mantine", "Mantine", "components");
  }
  if (document.querySelector("ion-app") || win.Ionic) {
    collector.library("ionic", "Ionic", "components");
  }

  const primitives = collector.has("radix") || collector.has("base-ui");
  if (document.querySelector("[data-slot]") && primitives && collector.has("tailwind")) {
    collector.library("shadcn", "shadcn/ui", "components", { confidence: "likely" });
  }
}

function hasMotionContext(tree: ReactTree | null): boolean {
  return (
    tree?.contextValues.some((value: any) => {
      const visualElement = value?.visualElement;
      return (
        !!visualElement && typeof visualElement === "object" && "latestValues" in visualElement
      );
    }) ?? false
  );
}

function detectAnimation(collector: Collector, snapshot: PageSnapshot, tree: ReactTree | null) {
  const motionContext = hasMotionContext(tree);
  const motionProps = ["whileHover", "whileInView", "whileTap", "layoutId"].filter((prop) =>
    tree?.propNames.has(prop),
  );
  const handoff = typeof win.MotionHandoffAnimation === "function";
  const projection = hasAttributeMatching(snapshot, /^data-projection-id$/);
  if (motionContext || handoff || projection || motionProps.length >= 2) {
    collector.library("motion", "Motion (Framer Motion)", "animation", {
      confidence: motionContext || handoff || projection ? "certain" : "likely",
    });
  }

  const gsap: string | undefined = readProp(win, "gsap.version");
  if (gsap) {
    collector.library("gsap", "GSAP", "animation", {
      version: gsap,
      modes: [win.ScrollTrigger ? "ScrollTrigger" : null],
    });
  }
  if (typeof win.__THREE__ === "string") {
    collector.library("three", "three.js", "animation", { version: `r${win.__THREE__}` });
  }
  if (document.documentElement.classList.contains("lenis") || win.lenis) {
    collector.library("lenis", "Lenis", "animation");
  }
  if (win.lottie || document.querySelector("lottie-player, dotlottie-player, dotlottie-wc")) {
    collector.library("lottie", "Lottie", "animation");
  }
  if (win.AOS || document.querySelector("[data-aos]")) {
    collector.library("aos", "AOS", "animation");
  }
}

function detectState(collector: Collector, tree: ReactTree | null) {
  for (const value of tree?.contextValues ?? []) {
    const candidate = value as any;
    if (!candidate || typeof candidate !== "object") continue;
    if (
      typeof candidate.getQueryCache === "function" &&
      typeof candidate.getMutationCache === "function"
    ) {
      collector.library("tanstack-query", "TanStack Query", "state");
    }
    const store = candidate.store;
    if (
      store &&
      typeof store.getState === "function" &&
      typeof store.dispatch === "function" &&
      "subscription" in candidate
    ) {
      collector.library("redux", "Redux", "state");
    }
    if (candidate.environment && typeof candidate.environment.getStore === "function") {
      collector.library("relay", "Relay", "state");
    }
    if (candidate.client && typeof candidate.client.watchQuery === "function") {
      collector.library("apollo", "Apollo Client", "state");
    }
  }
  if (win.__TANSTACK_QUERY_CLIENT__) collector.library("tanstack-query", "TanStack Query", "state");
  if (win.__APOLLO_CLIENT__) {
    collector.library("apollo", "Apollo Client", "state", {
      version: win.__APOLLO_CLIENT__.version,
    });
  }
  if (win.__mobxGlobals || win.__mobxInstanceCount) collector.library("mobx", "MobX", "state");
}

function scriptUrl(element: HTMLScriptElement | HTMLLinkElement): string {
  return element instanceof HTMLScriptElement ? element.src : element.href;
}

function detectBuildTools(collector: Collector, snapshot: PageSnapshot) {
  if (document.querySelector('script[src*="/@vite/client"]')) {
    collector.library("vite", "Vite", "build", { modes: ["Dev server"] });
  }
  const modules = [
    ...document.querySelectorAll<HTMLScriptElement>("script[type=module][src]"),
    ...document.querySelectorAll<HTMLLinkElement>("link[rel=modulepreload]"),
  ];
  if (modules.some((element) => /rolldown-runtime/.test(scriptUrl(element)))) {
    collector.library("vite", "Vite", "build", {
      modes: ["Rolldown (Vite 8+)"],
      confidence: "likely",
    });
  } else if (
    !collector.has("vite") &&
    modules.some((element) => /\/assets\/[\w.-]+-[\w-]{8}\.js$/.test(scriptUrl(element)))
  ) {
    collector.library("vite", "Vite", "build", { confidence: "likely" });
  }

  if (win.TURBOPACK) collector.library("turbopack", "Turbopack", "build");
  if (snapshot.windowKeys.some((key) => key.startsWith("webpackChunk"))) {
    collector.library("webpack", "webpack / Rspack", "build");
  }
  if (snapshot.windowKeys.some((key) => key.startsWith("parcelRequire"))) {
    collector.library("parcel", "Parcel", "build");
  }
  if (win.__FEDERATION__) {
    collector.library("module-federation", "Module Federation", "build");
  }
}

function detectGenerator(collector: Collector) {
  const generator = meta("generator");
  if (!generator) return;
  const detected = [...collector.frameworks.values()].map((finding) => finding.name.toLowerCase());
  if (detected.some((name) => generator.toLowerCase().startsWith(name))) return;
  collector.library("generator", generator.replace(/\s+v?[\d.]+.*$/, ""), "other", {
    version: generator.match(/v?(\d+(\.\d+)+)/)?.[1],
  });
}

export function detectLibraries(
  collector: Collector,
  snapshot: PageSnapshot,
  tree: ReactTree | null,
  styles: StyleSources,
) {
  detectTailwind(collector, snapshot, styles);
  detectCssInJs(collector, snapshot, tree);
  detectComponentLibraries(collector, snapshot);
  detectAnimation(collector, snapshot, tree);
  detectState(collector, tree);
  detectBuildTools(collector, snapshot);
  detectGenerator(collector);
}

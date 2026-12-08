// biome-ignore-all lint/suspicious/noExplicitAny: page globals and DOM expandos are untyped by nature

import type { Definition, DetectContext } from "../definition";
import { hasAttributeMatching, readProp, win } from "../page";

function isOxygen(ctx: DetectContext): boolean {
  return (
    /\bOxygen\b/.test(ctx.headers?.get("powered-by") ?? "") ||
    !!document.querySelector(
      'link[href*="cdn.shopify.com/oxygen"], script[src*="cdn.shopify.com/oxygen"]',
    )
  );
}

function angularModes(): string[] {
  const modes: string[] = [];
  const serverContext = document
    .querySelector("[ng-server-context]")
    ?.getAttribute("ng-server-context");
  if (serverContext) {
    modes.push(serverContext === "ssg" ? "SSG" : serverContext === "ssr" ? "SSR" : serverContext);
  }
  if (document.querySelector("[ngh]")) modes.push("Hydration");
  modes.push(win.Zone ? "Zone.js" : "Zoneless");
  return modes;
}

function astroIslands(): string {
  const count = document.querySelectorAll("astro-island").length;
  return count ? `${count} islands` : "No islands (static HTML)";
}

export const frameworkDefinitions: Definition[] = [
  {
    id: "svelte",
    name: "Svelte",
    role: "runtime",
    signals: [{ className: /^svelte-[a-z0-9]{4,}$/, likely: true }],
    version: [
      () => {
        const versions: Set<string> | undefined = win.__svelte?.v;
        return versions?.size ? [...versions].join(", ") : undefined;
      },
    ],
  },
  {
    id: "sveltekit",
    name: "SvelteKit",
    role: "meta",
    signals: [{ windowKey: "__sveltekit_" }, { attribute: /^data-sveltekit-/ }],
  },
  {
    id: "astro",
    name: "Astro",
    role: "meta",
    signals: [{ selector: "astro-island" }, { attribute: /^data-astro-cid-/ }],
    version: [{ meta: "generator", pattern: /^Astro v?([\d.]+)/ }],
    modes: (ctx) => [
      astroIslands(),
      !!hasAttributeMatching(ctx.snapshot, /^data-astro-transition/) && "View Transitions",
    ],
  },
  {
    id: "angular",
    name: "Angular",
    role: "runtime",
    signals: [{ selector: "[ng-version]" }],
    version: [{ selector: "[ng-version]", attribute: "ng-version" }],
    modes: angularModes,
  },
  {
    id: "angularjs",
    name: "AngularJS",
    role: "runtime",
    version: [{ global: "angular.version.full" }],
  },
  {
    id: "solid",
    name: "Solid",
    role: "runtime",
    signals: [
      { global: "_$HY", mode: "SSR + hydration" },
      { selector: "[data-hk]", likely: true, mode: "SSR + hydration" },
    ],
  },
  {
    id: "preact",
    name: "Preact",
    role: "runtime",
    signals: [
      {
        when: (ctx) =>
          ctx.snapshot.elements.some((element) => {
            const vnode = (element as any).__k;
            return vnode && typeof vnode === "object" && ("__e" in vnode || "__k" in vnode);
          }),
      },
      { global: "__PREACT_DEVTOOLS__", likely: true },
    ],
    version: [{ global: "preact.version" }],
  },
  {
    id: "fresh",
    name: "Fresh",
    role: "meta",
    when: (ctx) => ctx.has("preact"),
    signals: [{ selector: 'script[id^="__FRSH_STATE"]' }, { global: "__FRSH_STATE" }],
  },
  {
    id: "qwik",
    name: "Qwik",
    role: "runtime",
    signals: [{ selector: "[q\\:container]" }],
    version: [{ selector: "[q\\:container]", attribute: "q:version" }],
    modes: () => [document.querySelector("[q\\:container]")?.getAttribute("q:render")],
  },
  {
    id: "ember",
    name: "Ember",
    role: "runtime",
    signals: [{ className: /^ember-view$/, likely: true }],
    version: [{ global: "Ember.VERSION" }],
  },
  {
    id: "lit",
    name: "Lit",
    role: "runtime",
    version: [
      () => {
        const versions = win.litElementVersions ?? win.reactiveElementVersions;
        return Array.isArray(versions) ? versions[0] : undefined;
      },
    ],
  },
  { id: "alpine", name: "Alpine.js", role: "runtime", version: [{ global: "Alpine.version" }] },
  { id: "htmx", name: "htmx", role: "runtime", version: [{ global: "htmx.version" }] },
  { id: "jquery", name: "jQuery", role: "runtime", version: [{ global: "jQuery.fn.jquery" }] },
  { id: "backbone", name: "Backbone", role: "runtime", version: [{ global: "Backbone.VERSION" }] },
  {
    id: "hotwire",
    name: "Hotwire Turbo",
    role: "router",
    signals: [{ global: "Turbo" }, { selector: "turbo-frame" }],
  },
  { id: "stimulus", name: "Stimulus", role: "runtime", signals: [{ global: "Stimulus" }] },
  { id: "livewire", name: "Livewire", role: "meta", signals: [{ global: "Livewire" }] },
  {
    id: "inertia",
    name: "Inertia.js",
    role: "meta",
    signals: [
      {
        when: () =>
          document.querySelector("[data-page]")?.getAttribute("data-page")?.includes('"component"'),
      },
    ],
  },
  {
    id: "shopify",
    name: "Shopify",
    role: "meta",
    signals: [{ when: () => typeof readProp(win, "Shopify.shop") === "string" }],
    modes: () => {
      const theme = readProp(win, "Shopify.theme");
      const name = theme?.schema_name ?? theme?.name;
      return ["Liquid theme", typeof name === "string" && name];
    },
  },
  {
    id: "hydrogen",
    name: "Hydrogen",
    role: "meta",
    signals: [
      { when: (ctx) => /\bHydrogen\b/.test(ctx.headers?.get("powered-by") ?? "") },
      {
        when: (ctx) => isOxygen(ctx) && (ctx.has("remix") || ctx.has("react-router")),
        likely: true,
      },
    ],
    modes: (ctx) => [isOxygen(ctx) && "Oxygen"],
  },
  {
    id: "vitepress",
    name: "VitePress",
    role: "meta",
    signals: [{ global: "__VP_SITE_DATA__" }, { global: "__VP_HASH_MAP__" }],
    version: [{ meta: "generator", pattern: /^VitePress v?([\d.]+)/ }],
  },
  {
    id: "docusaurus",
    name: "Docusaurus",
    role: "meta",
    signals: [{ global: "docusaurus" }],
    version: [{ meta: "generator", pattern: /^Docusaurus v?([\d.]+)/ }],
  },
];

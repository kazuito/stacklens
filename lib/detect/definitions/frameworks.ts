// biome-ignore-all lint/suspicious/noExplicitAny: page globals and DOM expandos are untyped by nature

import { WIDGET_MODE } from "../../types";
import { type Definition, type DetectContext, derive } from "../definition";
import {
  hasAttributeMatching,
  hasComment,
  hasMethods,
  readProp,
  sameOriginScriptPath,
  versionString,
  win,
} from "../page";
import { isWidgetRoot } from "../widgets";

const preactRoots = derive(({ snapshot }) =>
  snapshot.elements.filter((element) => {
    const vnode = readProp(element, "__k");
    return vnode && typeof vnode === "object" && ("__e" in vnode || "__k" in vnode);
  }),
);

function isOxygen(ctx: DetectContext): boolean {
  return (
    /\bOxygen\b/.test(ctx.headers?.get("powered-by") ?? "") ||
    !!document.querySelector(
      'link[href*="cdn.shopify.com/oxygen"], script[src*="cdn.shopify.com/oxygen"]',
    )
  );
}

function hasMediaWikiApi(): boolean {
  return (
    hasMethods(win, "mw.config.get", "mw.loader.using") &&
    !!document.body?.classList.contains("mediawiki")
  );
}

function highestVersion(versions: unknown): string | undefined {
  if (!Array.isArray(versions) || !versions.length) return undefined;
  return [...versions]
    .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }))
    .at(-1);
}

function wordpressModes(): string[] {
  return [
    (win.woocommerce_params || win.wc_add_to_cart_params) && "WooCommerce",
    win.elementorFrontendConfig && "Elementor",
  ].filter((mode): mode is string => !!mode);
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
  return count ? `${count} ${count === 1 ? "island" : "islands"}` : "No islands";
}

export const frameworkDefinitions: Definition[] = [
  {
    id: "svelte",
    name: "Svelte",
    role: "runtime",
    signals: [{ className: /^svelte-[a-z0-9]{4,}$/, likely: true }],
    version: [
      {
        label: "Svelte runtime versions (window.__svelte.v)",
        read: () => {
          const versions: Set<string> | undefined = win.__svelte?.v;
          return versions?.size ? [...versions].join(", ") : undefined;
        },
      },
    ],
  },
  {
    id: "sveltekit",
    name: "SvelteKit",
    role: "meta",
    signals: [
      { windowKey: "__sveltekit_" },
      { attribute: /^data-sveltekit-/ },
      { selector: "#svelte-announcer" },
    ],
  },
  {
    id: "astro",
    name: "Astro",
    role: "meta",
    signals: [
      { selector: "astro-island" },
      { attribute: /^data-astro-cid-/ },
      { selector: 'link[href*="/_astro/"], script[src*="/_astro/"]', likely: true },
    ],
    version: [{ meta: "generator", pattern: /^Astro v?([\d.]+(?:-[\w.]+)?)/ }],
    modes: (ctx) => [
      astroIslands(),
      !!hasAttributeMatching(ctx.snapshot, /^data-astro-transition/) && "View Transitions",
    ],
  },
  {
    id: "angular",
    name: "Angular",
    role: "runtime",
    signals: [{ selector: "[ng-version]" }, { global: "getAllAngularRootElements" }],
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
      {
        when: () => readProp(document, "_$DX_DELEGATE") instanceof Set,
        label: "DOM Expressions event registry on document",
        likely: true,
      },
    ],
  },
  {
    id: "preact",
    name: "Preact",
    role: "runtime",
    signals: [
      {
        when: (ctx) => preactRoots(ctx).length > 0,
        label: "Preact VNodes on DOM elements",
        version: "10+",
      },
      { global: "__PREACT_DEVTOOLS__", likely: true },
      {
        when: () =>
          typeof readProp(win, "__foremPreact.preact.h") === "function" &&
          typeof readProp(win, "__foremPreact.preact.render") === "function",
        label: "Preact runtime exposed by Forem",
      },
    ],
    version: [{ global: "preact.version" }],
    modes: (ctx) => [
      preactRoots(ctx).length > 0 && preactRoots(ctx).every(isWidgetRoot) && WIDGET_MODE,
    ],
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
    signals: [{ global: "litElementVersions" }, { global: "reactiveElementVersions" }],
    version: [
      {
        label: "lit-html versions (window.litHtmlVersions)",
        read: () => highestVersion(win.litHtmlVersions),
      },
    ],
  },
  { id: "alpine", name: "Alpine.js", role: "runtime", version: [{ global: "Alpine.version" }] },
  { id: "htmx", name: "htmx", role: "runtime", version: [{ global: "htmx.version" }] },
  {
    id: "jquery",
    name: "jQuery",
    role: "runtime",
    signals: [{ global: "jQuery.fn.jquery" }],
    version: [{ global: "jQuery.fn.jquery" }],
  },
  { id: "backbone", name: "Backbone", role: "runtime", version: [{ global: "Backbone.VERSION" }] },
  {
    id: "hotwire",
    name: "Hotwire Turbo",
    role: "router",
    signals: [{ global: "Turbo" }, { selector: "turbo-frame" }],
  },
  {
    id: "stimulus",
    name: "Stimulus",
    role: "runtime",
    signals: [
      { global: "Stimulus" },
      {
        when: () =>
          !!document.querySelector("[data-controller]") &&
          [...document.querySelectorAll("[data-action]")].some((element) =>
            /^(?:[\w:.-]+->)?[\w-]+(?:--[\w-]+)*#\w+/.test(
              element.getAttribute("data-action") ?? "",
            ),
          ),
        label: "Stimulus data-controller and data-action attributes",
        likely: true,
      },
    ],
  },
  { id: "livewire", name: "Livewire", role: "meta", signals: [{ global: "Livewire" }] },
  {
    id: "inertia",
    name: "Inertia.js",
    role: "meta",
    signals: [
      {
        when: () => {
          const page = document.querySelector("[data-page]");
          const json =
            page?.tagName === "SCRIPT" ? page.textContent : page?.getAttribute("data-page");
          return !!json?.includes('"component"');
        },
        label: "Inertia page object in data-page",
      },
    ],
  },
  {
    id: "shopify",
    name: "Shopify",
    role: "meta",
    signals: [
      {
        when: () => typeof readProp(win, "Shopify.shop") === "string",
        label: "window.Shopify.shop",
      },
      { header: "powered-by", pattern: /^Shopify$/i },
    ],
    modes: () => {
      if (typeof readProp(win, "Shopify.shop") !== "string") return [];
      const theme = readProp(win, "Shopify.theme");
      const name = theme?.schema_name ?? theme?.name;
      return ["Liquid theme", typeof name === "string" && name];
    },
  },
  {
    id: "salesforce-commerce-cloud",
    name: "Salesforce B2C Commerce",
    role: "meta",
    signals: [
      {
        when: ({ snapshot }) =>
          sameOriginScriptPath(snapshot, /^\/on\/demandware\.static\/Sites-[\w-]+-Site\/-\//),
        label: "Scripts under /on/demandware.static/",
      },
    ],
  },
  {
    id: "hydrogen",
    name: "Hydrogen",
    role: "meta",
    signals: [
      { header: "powered-by", pattern: /\bHydrogen\b/ },
      {
        when: (ctx) => isOxygen(ctx) && (ctx.has("remix") || ctx.has("react-router")),
        label: "Served by Shopify Oxygen with React Router",
        likely: true,
      },
    ],
    modes: (ctx) => [isOxygen(ctx) && "Oxygen"],
  },
  {
    id: "marko",
    name: "Marko",
    role: "runtime",
    signals: [
      {
        when: () => typeof win.M === "function" && "_" in win.M && hasComment(/^M_[$#]/),
        label: "Marko runtime (window.M) and <!--M_ comments",
        version: "6",
      },
      { selector: "[data-marko-key], [data-marko]", likely: true },
    ],
  },
  {
    id: "vike",
    name: "Vike",
    role: "meta",
    signals: [{ selector: "script#vike_pageContext" }, { windowKey: "_vike" }],
  },
  {
    id: "phoenix-liveview",
    name: "Phoenix LiveView",
    role: "meta",
    signals: [{ selector: "[data-phx-session]" }, { global: "liveSocket.socket" }],
  },
  {
    id: "amp",
    name: "AMP",
    role: "runtime",
    signals: [{ selector: "html[amp]" }],
    version: [{ selector: "html[amp-version]", attribute: "amp-version" }],
  },
  {
    id: "wordpress",
    name: "WordPress",
    role: "meta",
    signals: [
      { meta: "generator", pattern: /^WordPress(?:\s|$)/i },
      { selector: 'link[rel="https://api.w.org/"]' },
      {
        selector:
          'link[href*="/wp-content/"], script[src*="/wp-content/"], link[href*="/wp-includes/"], script[src*="/wp-includes/"]',
      },
    ],
    version: [{ meta: "generator", pattern: /^WordPress (\d+(?:\.\d+)+(?:-[\w.-]+)?)(?:\s|$)/ }],
    modes: wordpressModes,
  },
  {
    id: "forem",
    name: "Forem",
    role: "meta",
    signals: [
      {
        selector:
          'head:has(meta[property="forem:name"][content]) meta[property="forem:domain"][content]',
      },
    ],
  },
  {
    id: "adobe-experience-manager",
    name: "Adobe Experience Manager",
    role: "meta",
    signals: [
      {
        when: ({ snapshot }) =>
          !!(readProp(win, "CQ.CoreComponents") || readProp(win, "Granite.Sling")) &&
          sameOriginScriptPath(snapshot, /^\/etc\.clientlibs\//),
        label: "AEM client libraries under /etc.clientlibs/",
      },
    ],
  },
  {
    id: "drupal",
    name: "Drupal",
    role: "meta",
    signals: [
      {
        when: () =>
          typeof readProp(win, "Drupal.attachBehaviors") === "function" &&
          (!!readProp(win, "drupalSettings") || !!readProp(win, "Drupal.settings")),
        label: "Drupal.attachBehaviors and drupalSettings",
      },
    ],
    version: [{ meta: "generator", pattern: /^Drupal (\d+(?:\.\d+)*)(?:\s|$)/i }],
  },
  {
    id: "liferay",
    name: "Liferay",
    role: "meta",
    signals: [
      {
        when: () =>
          typeof readProp(win, "Liferay.ThemeDisplay.getLayoutId") === "function" &&
          typeof readProp(win, "Liferay.Portlet.ready") === "function",
        label: "Liferay.ThemeDisplay and Liferay.Portlet APIs",
      },
    ],
    version: [{ meta: "generator", pattern: /^Liferay (?:Portal |DXP )?(\d+(?:\.\d+)*)(?:\s|$)/i }],
  },
  {
    id: "mediawiki",
    name: "MediaWiki",
    role: "meta",
    signals: [
      {
        when: hasMediaWikiApi,
        label: "mw.config and mw.loader APIs on a MediaWiki skin",
      },
      { meta: "generator", pattern: /^MediaWiki\b/i },
    ],
    version: [
      {
        label: "mw.config wgVersion",
        read: () => {
          if (!hasMediaWikiApi()) return undefined;
          try {
            return versionString(readProp(win, "mw").config.get("wgVersion"));
          } catch {
            return undefined;
          }
        },
      },
      { meta: "generator", pattern: /^MediaWiki (\d+(?:\.\d+)+(?:-[\w.-]+)?)(?:\s|$)/i },
    ],
  },
  {
    id: "hubspot-cms",
    name: "HubSpot CMS",
    role: "meta",
    signals: [{ meta: "generator", pattern: /^HubSpot$/ }],
  },
  {
    id: "webflow",
    name: "Webflow",
    role: "meta",
    signals: [
      { selector: "html[data-wf-site]" },
      {
        when: () => win.Webflow?.require || win.Webflow?.push,
        label: "Webflow runtime (window.Webflow)",
      },
    ],
  },
  {
    id: "framer",
    name: "Framer",
    role: "meta",
    signals: [
      { global: "__framer_importFromPackage" },
      { selector: 'script[src*="framerusercontent.com"]', likely: true },
    ],
  },
  {
    id: "wix",
    name: "Wix",
    role: "meta",
    signals: [
      { meta: "generator", pattern: /^Wix\.com/ },
      { header: "x-wix-request-id" },
      { windowKey: "webpackJsonp__wix_thunderbolt" },
    ],
  },
  {
    id: "squarespace",
    name: "Squarespace",
    role: "meta",
    signals: [{ global: "Static.SQUARESPACE_CONTEXT" }],
    version: [{ global: "Static.SQUARESPACE_CONTEXT.templateVersion" }],
  },
  {
    id: "starlight",
    name: "Starlight",
    role: "meta",
    when: (ctx) => ctx.has("astro"),
    signals: [
      { selector: 'meta[name="generator"][content^="Starlight"]' },
      { selector: "starlight-theme-select, starlight-menu-button" },
    ],
    version: [
      {
        label: "Starlight generator meta tag",
        read: () =>
          document
            .querySelector('meta[name="generator"][content^="Starlight"]')
            ?.getAttribute("content")
            ?.match(/^Starlight v?([\d.]+)/)?.[1],
      },
    ],
  },
  {
    id: "nextra",
    name: "Nextra",
    role: "meta",
    when: (ctx) => ctx.has("next"),
    signals: [{ className: /^nextra-/ }, { global: "__nextra_pageContext__" }],
  },
  {
    id: "fumadocs",
    name: "Fumadocs",
    role: "meta",
    signals: [
      { selector: "#nd-docs-layout" },
      { selector: "#nd-home-layout" },
      { selector: "#nd-notebook-layout" },
      { selector: "#nd-flux-layout" },
      { selector: "#nd-subnav" },
      { selector: "#nd-tocnav" },
      { cssVar: "--color-fd-background" },
    ],
  },
  {
    id: "vuepress",
    name: "VuePress",
    role: "meta",
    when: (ctx) => ctx.has("vue"),
    signals: [{ global: "__VUEPRESS__" }, { meta: "generator", pattern: /^VuePress/ }],
    version: [{ meta: "generator", pattern: /^VuePress v?([\d.]+(?:-[\w.]+)?)/ }],
  },
  {
    id: "vitepress",
    name: "VitePress",
    role: "meta",
    signals: [{ global: "__VP_SITE_DATA__" }, { global: "__VP_HASH_MAP__" }],
    version: [{ meta: "generator", pattern: /^VitePress v?([\d.]+(?:-[\w.]+)?)/ }],
  },
  {
    id: "docusaurus",
    name: "Docusaurus",
    role: "meta",
    signals: [{ global: "docusaurus" }],
    version: [{ meta: "generator", pattern: /^Docusaurus v?([\d.]+(?:-[\w.]+)?)/ }],
  },
];

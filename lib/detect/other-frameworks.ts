// biome-ignore-all lint/suspicious/noExplicitAny: page globals and DOM expandos are untyped by nature

import type { Collector } from "./collector";
import { hasClassMatching, meta, type PageSnapshot, readProp, win } from "./page";

function vueApps(snapshot: PageSnapshot): any[] {
  const apps = new Set<any>();
  for (const element of document.querySelectorAll("[data-v-app]")) {
    const app = (element as any).__vue_app__;
    if (app) apps.add(app);
  }
  if (apps.size === 0) {
    for (const element of snapshot.elements) {
      const app = (element as any).__vue_app__;
      if (app) {
        apps.add(app);
        break;
      }
    }
  }
  return [...apps];
}

function vue2Instance(snapshot: PageSnapshot): any {
  for (const element of snapshot.elements) {
    const instance = (element as any).__vue__;
    if (instance) return instance.$root ?? instance;
  }
  return null;
}

function vue2Version(instance: any): string | undefined {
  let ctor = instance?.constructor;
  for (let i = 0; ctor && i < 10; i++) {
    if (typeof ctor.version === "string") return ctor.version;
    ctor = ctor.super;
  }
  return undefined;
}

function detectVue(collector: Collector, snapshot: PageSnapshot) {
  const app = vueApps(snapshot)[0];
  const legacy = app ? null : vue2Instance(snapshot);
  const globalVersion: string | undefined = readProp(win, "Vue.version");
  if (!app && !legacy && !globalVersion) {
    const scoped = [...snapshot.attributeNames].some((name) => /^data-v-[0-9a-f]{8}$/.test(name));
    if (scoped) collector.framework("vue", "Vue", "runtime", { confidence: "likely" });
    return;
  }

  const globals = app?.config?.globalProperties ?? legacy;
  const version: string | undefined = app?.version ?? vue2Version(legacy) ?? globalVersion;
  collector.framework("vue", "Vue", "runtime", {
    version,
    modes: [document.querySelector("[data-server-rendered]") ? "SSR (Vue 2)" : null],
  });

  const router = globals?.$router;
  if (router) {
    const base: string = router.options?.history?.base ?? "";
    const legacyMode: string | undefined = router.mode;
    const mode = legacyMode ?? (base.includes("#") ? "hash" : "history");
    collector.framework("vue-router", "Vue Router", "router", {
      modes: [mode === "hash" ? "Hash mode" : mode === "abstract" ? "Memory mode" : "History mode"],
    });
  }
  if (globals?.$pinia) collector.library("pinia", "Pinia", "state");
  if (globals?.$store?.commit) collector.library("vuex", "Vuex", "state");
  if (globals?.$vuetify) collector.library("vuetify", "Vuetify", "components");
  if (globals?.$q?.version || win.Quasar) {
    collector.library("quasar", "Quasar", "components", { version: globals?.$q?.version });
  }
  if (globals?.$i18n) collector.library("vue-i18n", "Vue I18n", "other");

  detectNuxt(collector, globals);
}

function detectNuxt(collector: Collector, globals: any) {
  const nuxtApp = globals?.$nuxt;
  const payloadScript = document.getElementById("__NUXT_DATA__");
  const legacy = win.$nuxt && !nuxtApp?.versions;
  if (!nuxtApp && !payloadScript && !win.__NUXT__ && !win.$nuxt) return;

  const modes: string[] = [];
  const version: string | undefined = nuxtApp?.versions?.nuxt;
  if (payloadScript) {
    modes.push(payloadScript.getAttribute("data-ssr") === "true" ? "SSR" : "SPA (ssr: false)");
  } else if (win.__NUXT__) {
    const serverRendered = win.__NUXT__.serverRendered ?? nuxtApp?.payload?.serverRendered;
    if (serverRendered !== undefined) modes.push(serverRendered ? "SSR" : "SPA");
  }

  collector.framework("nuxt", "Nuxt", "meta", {
    modes,
    version: version ?? (legacy ? "2" : undefined),
  });
}

function detectSvelte(collector: Collector, snapshot: PageSnapshot) {
  const versions: Set<string> | undefined = win.__svelte?.v;
  const scopedClass = hasClassMatching(snapshot, /^svelte-[a-z0-9]{4,}$/);
  const kitKey = snapshot.windowKeys.some((key) => key.startsWith("__sveltekit_"));
  const kitAttribute = [...snapshot.attributeNames].some((name) =>
    name.startsWith("data-sveltekit-"),
  );

  if (versions?.size || scopedClass) {
    const major = versions?.size ? [...versions].join(", ") : undefined;
    collector.framework("svelte", "Svelte", "runtime", {
      version: major,
      confidence: major ? "certain" : "likely",
    });
  }
  if (kitKey || kitAttribute) {
    collector.framework("sveltekit", "SvelteKit", "meta");
  }
}

function detectAstro(collector: Collector, snapshot: PageSnapshot) {
  const versionMatch = meta("generator")?.match(/^Astro v?([\d.]+)/);
  const islands = document.querySelectorAll("astro-island");
  const scopedAttribute = [...snapshot.attributeNames].some((name) =>
    name.startsWith("data-astro-cid-"),
  );
  const transitions = [...snapshot.attributeNames].some((name) =>
    name.startsWith("data-astro-transition"),
  );
  if (!versionMatch && islands.length === 0 && !scopedAttribute) return;

  collector.framework("astro", "Astro", "meta", {
    version: versionMatch?.[1],
    modes: [
      islands.length ? `${islands.length} islands` : "No islands (static HTML)",
      transitions ? "View Transitions" : null,
    ],
  });
}

function detectAngular(collector: Collector) {
  const root = document.querySelector("[ng-version]");
  if (root) {
    const modes: string[] = [];
    const serverContext = document
      .querySelector("[ng-server-context]")
      ?.getAttribute("ng-server-context");
    if (serverContext) {
      modes.push(serverContext === "ssg" ? "SSG" : serverContext === "ssr" ? "SSR" : serverContext);
    }
    if (document.querySelector("[ngh]")) modes.push("Hydration");
    modes.push(win.Zone ? "Zone.js" : "Zoneless");
    collector.framework("angular", "Angular", "runtime", {
      version: root.getAttribute("ng-version") ?? undefined,
      modes,
    });
  }
  const angularJs: string | undefined = readProp(win, "angular.version.full");
  if (angularJs) {
    collector.framework("angularjs", "AngularJS", "runtime", { version: angularJs });
  }
}

function detectSolid(collector: Collector) {
  const hydration = win._$HY;
  const hydrationKeys = document.querySelector("[data-hk]");
  if (!hydration && !hydrationKeys) return;
  collector.framework("solid", "Solid", "runtime", {
    modes: ["SSR + hydration"],
    confidence: hydration ? "certain" : "likely",
  });
}

function detectPreact(collector: Collector, snapshot: PageSnapshot) {
  const container = snapshot.elements.some((element) => {
    const vnode = (element as any).__k;
    return vnode && typeof vnode === "object" && ("__e" in vnode || "__k" in vnode);
  });
  const globalVersion: string | undefined = readProp(win, "preact.version");
  if (!container && !globalVersion && !win.__PREACT_DEVTOOLS__) return;
  collector.framework("preact", "Preact", "runtime", {
    version: globalVersion,
    confidence: container || globalVersion ? "certain" : "likely",
  });
  if (document.querySelector('script[id^="__FRSH_STATE"]') || win.__FRSH_STATE) {
    collector.framework("fresh", "Fresh", "meta");
  }
}

function detectQwik(collector: Collector) {
  const container = document.querySelector("[q\\:container]");
  if (!container) return;
  const version = container.getAttribute("q:version") ?? undefined;
  collector.framework("qwik", "Qwik", "runtime", {
    version,
    modes: [container.getAttribute("q:render") ?? null],
  });
}

function detectClassic(collector: Collector, snapshot: PageSnapshot) {
  const ember: string | undefined = readProp(win, "Ember.VERSION");
  if (ember || hasClassMatching(snapshot, /^ember-view$/)) {
    collector.framework("ember", "Ember", "runtime", {
      version: ember,
      confidence: ember ? "certain" : "likely",
    });
  }

  const lit: string[] | undefined = win.litElementVersions ?? win.reactiveElementVersions;
  if (Array.isArray(lit) && lit.length) {
    collector.framework("lit", "Lit", "runtime", { version: lit[0] });
  }

  const simple: [string, string, string][] = [
    ["alpine", "Alpine.js", "Alpine.version"],
    ["htmx", "htmx", "htmx.version"],
    ["jquery", "jQuery", "jQuery.fn.jquery"],
    ["backbone", "Backbone", "Backbone.VERSION"],
  ];
  for (const [id, name, path] of simple) {
    const version: string | undefined = readProp(win, path);
    if (version) collector.framework(id, name, "runtime", { version });
  }

  if (win.Turbo || document.querySelector("turbo-frame")) {
    collector.framework("hotwire", "Hotwire Turbo", "router");
  }
  if (win.Stimulus) collector.framework("stimulus", "Stimulus", "runtime");
  if (win.Livewire) collector.framework("livewire", "Livewire", "meta");

  const inertiaPage = document.querySelector("[data-page]")?.getAttribute("data-page");
  if (inertiaPage?.includes('"component"')) collector.framework("inertia", "Inertia.js", "meta");
}

function detectSiteGenerators(collector: Collector) {
  const generator = meta("generator");
  if (win.__VP_SITE_DATA__ || win.__VP_HASH_MAP__) {
    collector.framework("vitepress", "VitePress", "meta", {
      version: generator?.match(/^VitePress v?([\d.]+)/)?.[1],
    });
  }
  const docusaurus = generator?.match(/^Docusaurus v?([\d.]+)/);
  if (docusaurus || win.docusaurus) {
    collector.framework("docusaurus", "Docusaurus", "meta", { version: docusaurus?.[1] });
  }
}

export function detectOtherFrameworks(collector: Collector, snapshot: PageSnapshot) {
  detectVue(collector, snapshot);
  detectSvelte(collector, snapshot);
  detectAstro(collector, snapshot);
  detectAngular(collector);
  detectSolid(collector);
  detectPreact(collector, snapshot);
  detectQwik(collector);
  detectClassic(collector, snapshot);
  detectSiteGenerators(collector);
}

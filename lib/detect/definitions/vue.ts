// biome-ignore-all lint/suspicious/noExplicitAny: page globals and Vue internals are untyped by nature

import { type Definition, type DetectContext, derive } from "../definition";
import type { PageSnapshot } from "../page";
import { readProp, win } from "../page";

function vueApp(snapshot: PageSnapshot): any {
  for (const element of document.querySelectorAll("[data-v-app]")) {
    const app = (element as any).__vue_app__;
    if (app) return app;
  }
  for (const element of snapshot.elements) {
    const app = (element as any).__vue_app__;
    if (app) return app;
  }
  return null;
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

/** A running Vue app (2 or 3) or a global Vue build; null when Vue is only guessed from markup */
const vueRuntime = derive((ctx) => {
  const app = vueApp(ctx.snapshot);
  const legacy = app ? null : vue2Instance(ctx.snapshot);
  const globalVersion: string | undefined = readProp(win, "Vue.version");
  if (!app && !legacy && !globalVersion) return null;
  return {
    version: (app?.version ?? vue2Version(legacy) ?? globalVersion) as string | undefined,
    globals: (app?.config?.globalProperties ?? legacy) as any,
  };
});

const globals = (ctx: DetectContext) => vueRuntime(ctx)?.globals;
const hasVueRuntime = (ctx: DetectContext) => !!vueRuntime(ctx);

function routerMode(ctx: DetectContext): string {
  const router = globals(ctx).$router;
  const base: string = router.options?.history?.base ?? "";
  const mode: string = router.mode ?? (base.includes("#") ? "hash" : "history");
  return mode === "hash" ? "Hash mode" : mode === "abstract" ? "Memory mode" : "History mode";
}

function nuxtModes(ctx: DetectContext): string[] {
  const payloadScript = document.getElementById("__NUXT_DATA__");
  if (payloadScript) {
    return [payloadScript.getAttribute("data-ssr") === "true" ? "SSR" : "SPA (ssr: false)"];
  }
  if (win.__NUXT__) {
    const serverRendered =
      win.__NUXT__.serverRendered ?? globals(ctx)?.$nuxt?.payload?.serverRendered;
    if (serverRendered !== undefined) return [serverRendered ? "SSR" : "SPA"];
  }
  return [];
}

export const vueDefinitions: Definition[] = [
  {
    id: "vue",
    name: "Vue",
    role: "runtime",
    signals: [{ when: hasVueRuntime }, { attribute: /^data-v-[0-9a-f]{8}$/, likely: true }],
    version: [(ctx) => vueRuntime(ctx)?.version],
    modes: (ctx) => [
      hasVueRuntime(ctx) && !!document.querySelector("[data-server-rendered]") && "SSR (Vue 2)",
    ],
  },
  {
    id: "vue-router",
    name: "Vue Router",
    role: "router",
    signals: [{ when: (ctx) => globals(ctx)?.$router }],
    modes: (ctx) => [routerMode(ctx)],
  },
  {
    id: "nuxt",
    name: "Nuxt",
    role: "meta",
    when: hasVueRuntime,
    signals: [
      { when: (ctx) => globals(ctx)?.$nuxt },
      { selector: "#__NUXT_DATA__" },
      { selector: "#__nuxt" },
      { global: "__NUXT__" },
      { when: (ctx) => win.$nuxt && !globals(ctx)?.$nuxt?.versions, version: "2" },
    ],
    version: [(ctx) => globals(ctx)?.$nuxt?.versions?.nuxt],
    modes: nuxtModes,
  },
  {
    id: "pinia",
    name: "Pinia",
    category: "state",
    signals: [{ when: (ctx) => globals(ctx)?.$pinia }],
  },
  {
    id: "vuex",
    name: "Vuex",
    category: "state",
    signals: [{ when: (ctx) => globals(ctx)?.$store?.commit }],
  },
  {
    id: "vuetify",
    name: "Vuetify",
    category: "components",
    signals: [{ when: (ctx) => globals(ctx)?.$vuetify }, { className: /^v-application$/ }],
  },
  {
    id: "quasar",
    name: "Quasar",
    category: "components",
    when: hasVueRuntime,
    signals: [{ global: "Quasar" }],
    version: [(ctx) => globals(ctx)?.$q?.version],
  },
  {
    id: "vue-i18n",
    name: "Vue I18n",
    category: "other",
    signals: [{ when: (ctx) => globals(ctx)?.$i18n }],
  },
];

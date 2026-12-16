// biome-ignore-all lint/suspicious/noExplicitAny: page globals and Vue internals are untyped by nature

import { WIDGET_MODE } from "../../types";
import { type Definition, type DetectContext, derive } from "../definition";
import { readProp, win } from "../page";
import { isWidgetRoot } from "../widgets";

function vue2Version(instance: any): string | undefined {
  let ctor = instance?.constructor;
  for (let i = 0; ctor && i < 10; i++) {
    if (typeof ctor.version === "string") return ctor.version;
    ctor = ctor.super;
  }
  return undefined;
}

interface VueRuntime {
  version?: string;
  globals?: unknown;
  widget: boolean;
}

const vueRuntimes = derive(({ snapshot }) => {
  const detected = new Map<unknown, VueRuntime>();
  for (const element of snapshot.elements) {
    const app = readProp(element, "__vue_app__");
    const instance = readProp(element, "__vue__");
    const root = readProp(instance, "$root") ?? instance;
    const runtime = app ?? root;
    if (!runtime || detected.has(runtime)) continue;

    const target = readProp(root, "$el");
    detected.set(runtime, {
      version: readProp(app, "version") ?? vue2Version(root),
      globals: app ? readProp(app, "config.globalProperties") : root,
      widget: isWidgetRoot(target instanceof Element ? target : element),
    });
  }
  return [...detected.values()].sort((a, b) => Number(a.widget) - Number(b.widget));
});

export function vueMajor(ctx: DetectContext): string | undefined {
  const versions = vueRuntimes(ctx)
    .filter((runtime) => !runtime.widget)
    .map((runtime) => runtime.version);
  if (!versions.length) versions.push(readProp(win, "Vue.version"));
  const majors = new Set(
    versions.map((version) =>
      typeof version === "string" ? version.match(/^([23])\./)?.[1] : undefined,
    ),
  );
  return majors.size === 1 ? majors.values().next().value : undefined;
}

const hasVueRuntime = (ctx: DetectContext) =>
  vueRuntimes(ctx).length > 0 || !!readProp(win, "Vue.version");
const pluginRuntime = (ctx: DetectContext, path: string) =>
  vueRuntimes(ctx).find(({ globals }) => readProp(globals, path));
const widgetMode = (runtime?: VueRuntime) => runtime?.widget && WIDGET_MODE;

function routerMode(ctx: DetectContext): string {
  const router = readProp(pluginRuntime(ctx, "$router")?.globals, "$router");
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
      win.__NUXT__.serverRendered ??
      readProp(pluginRuntime(ctx, "$nuxt")?.globals, "$nuxt.payload.serverRendered");
    if (serverRendered !== undefined) return [serverRendered ? "SSR" : "SPA"];
  }
  return [];
}

export const vueDefinitions: Definition[] = [
  {
    id: "vue",
    name: "Vue",
    role: "runtime",
    signals: [
      {
        when: (ctx) => vueRuntimes(ctx).length > 0,
        label: "Vue app instance on a DOM element",
      },
      { global: "Vue.version" },
      { attribute: /^data-v-[0-9a-f]{8}$/, likely: true },
    ],
    version: [
      { label: "Vue app instance", read: (ctx) => vueRuntimes(ctx)[0]?.version },
      { global: "Vue.version" },
    ],
    modes: (ctx) => [
      widgetMode(vueRuntimes(ctx)[0]),
      hasVueRuntime(ctx) && !!document.querySelector("[data-server-rendered]") && "SSR (Vue 2)",
    ],
  },
  {
    id: "vue-router",
    name: "Vue Router",
    role: "router",
    signals: [{ when: (ctx) => pluginRuntime(ctx, "$router"), label: "$router on the Vue app" }],
    modes: (ctx) => [widgetMode(pluginRuntime(ctx, "$router")), routerMode(ctx)],
  },
  {
    id: "nuxt",
    name: "Nuxt",
    role: "meta",
    when: hasVueRuntime,
    signals: [
      { when: (ctx) => pluginRuntime(ctx, "$nuxt"), label: "$nuxt on the Vue app" },
      { selector: "#__NUXT_DATA__" },
      { selector: "#__nuxt" },
      { global: "__NUXT__" },
      {
        when: (ctx) =>
          win.$nuxt && !readProp(pluginRuntime(ctx, "$nuxt")?.globals, "$nuxt.versions"),
        label: "window.$nuxt without $nuxt.versions",
        version: "2",
      },
    ],
    version: [
      {
        label: "$nuxt.versions on the Vue app",
        read: (ctx) => readProp(pluginRuntime(ctx, "$nuxt")?.globals, "$nuxt.versions.nuxt"),
      },
    ],
    modes: nuxtModes,
  },
  {
    id: "pinia",
    name: "Pinia",
    category: "state",
    signals: [{ when: (ctx) => pluginRuntime(ctx, "$pinia"), label: "$pinia on the Vue app" }],
    modes: (ctx) => [widgetMode(pluginRuntime(ctx, "$pinia"))],
  },
  {
    id: "vuex",
    name: "Vuex",
    category: "state",
    signals: [
      { when: (ctx) => pluginRuntime(ctx, "$store.commit"), label: "$store on the Vue app" },
    ],
    modes: (ctx) => [widgetMode(pluginRuntime(ctx, "$store.commit"))],
  },
  {
    id: "vuetify",
    name: "Vuetify",
    category: "components",
    signals: [
      { when: (ctx) => pluginRuntime(ctx, "$vuetify"), label: "$vuetify on the Vue app" },
      { className: /^v-application$/ },
    ],
    modes: (ctx) => [widgetMode(pluginRuntime(ctx, "$vuetify"))],
  },
  {
    id: "quasar",
    name: "Quasar",
    category: "components",
    when: hasVueRuntime,
    signals: [{ global: "Quasar" }],
    version: [
      {
        label: "$q on the Vue app",
        read: (ctx) => readProp(pluginRuntime(ctx, "$q")?.globals, "$q.version"),
      },
    ],
    modes: (ctx) => [widgetMode(pluginRuntime(ctx, "$q"))],
  },
  {
    id: "vue-i18n",
    name: "Vue I18n",
    category: "other",
    signals: [{ when: (ctx) => pluginRuntime(ctx, "$i18n"), label: "$i18n on the Vue app" }],
    modes: (ctx) => [widgetMode(pluginRuntime(ctx, "$i18n"))],
  },
];

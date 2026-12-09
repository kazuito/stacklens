// biome-ignore-all lint/suspicious/noExplicitAny: Vue internals are untyped by nature

import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { vueDefinitions } from "./vue";

function mountVue3(globalProperties: Record<string, unknown> = {}, version = "3.5.13") {
  const element = document.createElement("div");
  element.setAttribute("data-v-app", "");
  (element as any).__vue_app__ = { version, config: { globalProperties } };
  document.body.append(element);
  return element;
}

function mountVue2(root: Record<string, unknown>, version = "2.7.16") {
  const Base = { version };
  const element = document.createElement("div");
  (element as any).__vue__ = { $root: { constructor: { super: Base }, ...root } };
  document.body.append(element);
  return element;
}

const detectVue = () => runAll(vueDefinitions);

describe("Vue", () => {
  it("reads the version of a Vue 3 app", () => {
    mountVue3();

    expect(detectVue().frameworks.get("vue")).toMatchObject({
      version: "3.5.13",
      confidence: "certain",
    });
  });

  it("walks the constructor chain for the Vue 2 version", () => {
    mountVue2({});

    expect(detectVue().frameworks.get("vue")?.version).toBe("2.7.16");
  });

  it("names the global as the evidence when no app is mounted", () => {
    vi.stubGlobal("Vue", { version: "2.7.16" });

    expect(detectVue().frameworks.get("vue")).toMatchObject({
      version: "2.7.16",
      confidence: "certain",
      evidence: [{ kind: "global", path: "Vue.version", version: "2.7.16" }],
    });
  });

  it("is likely from scoped style attributes alone", () => {
    document.body.innerHTML = "<div data-v-1a2b3c4d></div>";

    const collector = detectVue();

    expect(collector.frameworks.get("vue")?.confidence).toBe("likely");
    expect(collector.has("nuxt")).toBe(false);
  });

  it("finds plugins on the app's global properties", () => {
    mountVue3({
      $router: { options: { history: { base: "/#" } } },
      $pinia: {},
      $i18n: {},
      $vuetify: {},
    });

    const collector = detectVue();

    expect(collector.frameworks.get("vue-router")?.modes).toEqual(["Hash mode"]);
    expect([...collector.libraries.keys()]).toEqual(["pinia", "vuetify", "vue-i18n"]);
  });

  it("labels Viafoura's Vue and plugins as widget technologies", () => {
    const container = document.createElement("vf-widget");
    document.body.append(container);
    container.append(mountVue3({ $pinia: {}, $store: { commit: () => {} }, $i18n: {} }));

    const collector = detectVue();
    expect(collector.frameworks.get("vue")?.modes).toEqual(["Widget"]);
    for (const id of ["pinia", "vuex", "vue-i18n"]) {
      expect(collector.libraries.get(id)?.modes).toEqual(["Widget"]);
    }
  });

  it("prefers page roots and still reports a plugin used only in a Rebuy widget", () => {
    mountVue2({ $store: { commit: () => {} } }).id = "rebuy-cart";
    mountVue3({ $pinia: {} });

    const collector = detectVue();
    expect(collector.frameworks.get("vue")).toMatchObject({ version: "3.5.13", modes: [] });
    expect(collector.libraries.get("pinia")?.modes).toEqual([]);
    expect(collector.libraries.get("vuex")?.modes).toEqual(["Widget"]);
  });

  it.each([
    ["history", "History mode"],
    ["abstract", "Memory mode"],
  ])("reads Vue Router 3 %s mode", (mode, label) => {
    mountVue2({ $router: { mode }, $store: { commit: () => {} } });

    const collector = detectVue();

    expect(collector.frameworks.get("vue-router")?.modes).toEqual([label]);
    expect(collector.has("vuex")).toBe(true);
  });
});

describe("Nuxt", () => {
  it.each([
    ["true", "SSR"],
    ["false", "SPA (ssr: false)"],
  ])("reads data-ssr=%s from the payload script", (ssr, mode) => {
    mountVue3({ $nuxt: { versions: { nuxt: "3.15.0" } } });
    document.body.insertAdjacentHTML(
      "beforeend",
      `<script type="application/json" id="__NUXT_DATA__" data-ssr="${ssr}"></script>`,
    );

    expect(detectVue().frameworks.get("nuxt")).toMatchObject({ version: "3.15.0", modes: [mode] });
  });

  it("reports Nuxt 2 from window.$nuxt", () => {
    mountVue2({});
    vi.stubGlobal("$nuxt", {});
    vi.stubGlobal("__NUXT__", { serverRendered: true });

    expect(detectVue().frameworks.get("nuxt")).toMatchObject({ version: "2", modes: ["SSR"] });
  });

  it("needs a running Vue app", () => {
    document.body.innerHTML = '<div id="__nuxt"></div>';

    expect(detectVue().has("nuxt")).toBe(false);
  });
});

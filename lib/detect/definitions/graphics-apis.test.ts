import { expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { graphicsApiDefinitions } from "./graphics-apis";

const fn = () => {};
const findings = () => runAll(graphicsApiDefinitions).libraries;
it.each([
  ["isotope", "Isotope", { prototype: { arrange: fn, getFilteredItemElements: fn } }],
  ["masonry", "Masonry", { prototype: { measureColumns: fn, layout: fn } }],
  ["animejs", "anime", { timeline: fn, random: fn, version: "3.2.1" }, "3.2.1"],
  ["animejs", "AnimeJS", [{ version: "4.0.2" }], "4.0.2"],
  ["animejs", "anime", { animate: fn, createTimeline: fn }],
  ["swup", "Swup", { prototype: { enable: fn, destroy: fn } }],
  ["scrollmagic", "ScrollMagic", { Scene: fn, Controller: fn, version: "2.0.8" }, "2.0.8"],
  ["glide", "Glide", { prototype: { mount: fn, go: fn } }],
  ["scrollreveal", "ScrollReveal", Object.assign(() => {}, { isSupported: fn })],
  ["scrollreveal", "ScrollReveal", { prototype: { isSupported: fn } }],
  ["apexcharts", "ApexCharts", { prototype: { render: fn, updateSeries: fn } }],
  ["amcharts", "AmCharts", { makeChart: fn, addInitHandler: fn }],
  ["amcharts", "am4core", { create: fn, useTheme: fn }],
  ["amcharts", "am5", { Root: { new: fn }, Chart: fn, registry: { version: "5.10.1" } }, "5.10.1"],
  ["google-charts", "google", { charts: { load: fn, setOnLoadCallback: fn } }],
  ["google-charts", "google", { visualization: { DataTable: fn, ChartWrapper: fn } }],
  ["raphael", "Raphael", { getPointAtLength: fn, getTotalLength: fn, version: "2.3.0" }, "2.3.0"],
  ["openlayers", "ol", { Map: fn, View: fn, util: { VERSION: "10.2.1" } }, "10.2.1"],
  ["openlayers", "OpenLayers", { Map: fn, Layer: fn, VERSION_NUMBER: "Release 2.13.1" }, "2.13.1"],
  ["mapkit", "mapkit", { init: fn, version: "5.70.1" }, "5.70.1"],
  ["konva", "Konva", { Stage: fn, Layer: fn, version: "9.2.0" }, "9.2.0"],
  ["p5", "p5", { prototype: { createCanvas: fn, createVector: fn }, VERSION: "1.9.1" }, "1.9.1"],
  ["p5", "p5", { prototype: { createCanvas: fn, createVector: fn, VERSION: "1.4.0" } }, "1.4.0"],
  [
    "matter",
    "Matter",
    { Engine: { create: fn }, Bodies: { rectangle: fn }, version: "0.20.0" },
    "0.20.0",
  ],
  ["plotly", "Plotly", { newPlot: fn, relayout: fn, version: "3.0.1" }, "3.0.1"],
  [
    "babylon",
    "BABYLON",
    { Scene: fn, Engine: Object.assign(() => {}, { Version: "8.0.1" }) },
    "8.0.1",
  ],
  ["mermaid", "mermaid", { initialize: fn, render: fn }],
  ["aframe", "AFRAME", { registerComponent: fn, registerSystem: fn, version: "1.7.0" }, "1.7.0"],
  ["paper", "paper", { Path: fn, Project: fn, setup: fn, version: "0.12.18" }, "0.12.18"],
  [
    "canvasjs",
    "CanvasJS",
    { Chart: Object.assign(() => {}, { version: "v3.18.3 GA" }), addColorSet: fn },
    "3.18.3",
  ],
  ["bokeh", "Bokeh", { embed: { embed_item: fn, embed_items: fn }, version: "3.7.2" }, "3.7.2"],
  [
    "fusioncharts",
    "FusionCharts",
    { ready: fn, addEventListener: fn, version: ["3", "18", "0"] },
    "3.18.0",
  ],
] satisfies [string, string, unknown, string?][])(
  "recognizes %s through %s",
  (id, key, api, version?: string) => {
    vi.stubGlobal(key, api);
    const libraries = findings();
    expect([...libraries.keys()]).toEqual([id]);
    expect(libraries.get(id)?.version).toBe(version);
  },
);

it("requires initialized slider markup and the matching global", () => {
  document.body.innerHTML =
    '<div class="keen-slider"><div class="keen-slider__slide"></div></div><div class="tns-outer"><div class="tns-slider"></div></div>';
  expect(findings().size).toBe(0);
  vi.stubGlobal("tns", fn);
  vi.stubGlobal("KeenSlider", fn);
  expect([...findings().keys()]).toEqual(["keen-slider", "tiny-slider"]);
  expect(findings().get("keen-slider")?.confidence).toBe("certain");
  document.body.innerHTML = "";
  expect(findings().size).toBe(0);
});

it("matches particles.js only with a particle registry and not for tsParticles", () => {
  vi.stubGlobal(
    "particlesJS",
    Object.assign(() => {}, { load: fn }),
  );
  expect(findings().size).toBe(0);
  vi.stubGlobal("pJSDom", []);
  expect(findings().has("particlesjs")).toBe(true);
  vi.stubGlobal(
    "particlesJS",
    Object.assign(() => {}, { load: fn, setOnClickHandler: fn }),
  );
  expect(findings().size).toBe(0);
});

it("ignores other Google products, generic graphics APIs and unrelated versions", () => {
  vi.stubGlobal("google", { maps: { Map: fn }, charts: { load: fn } });
  vi.stubGlobal("paper", { version: "1.0.0", setup: fn });
  vi.stubGlobal("ol", { Map: fn, util: { VERSION: "10.2.1" } });
  vi.stubGlobal("OpenLayers", { VERSION_NUMBER: "Release 2.13.1" });
  vi.stubGlobal("am5", { registry: { version: "5.10.1" } });
  vi.stubGlobal("anime", { version: "3.0.0" });
  vi.stubGlobal("BABYLON", { Engine: { Version: "8.0.1" } });
  expect(findings().size).toBe(0);
  vi.stubGlobal("Plotly", { newPlot: fn, relayout: fn, version: "3.0.1 (other data)" });
  expect(findings().get("plotly")?.version).toBeUndefined();
});

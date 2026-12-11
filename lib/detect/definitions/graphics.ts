// biome-ignore-all lint/suspicious/noExplicitAny: page globals and DOM expandos are untyped by nature

import type { Definition } from "../definition";
import { readProp, win } from "../page";
import { isRechartsStore } from "./state";

export const graphicsDefinitions: Definition[] = [
  {
    id: "three",
    name: "three.js",
    category: "graphics",
    version: [{ global: "__THREE__", prefix: "r" }],
  },
  {
    id: "pixi",
    name: "PixiJS",
    category: "graphics",
    version: [{ global: "PIXI.VERSION" }],
  },
  {
    id: "d3",
    name: "D3",
    category: "graphics",
    signals: [
      {
        when: (ctx) =>
          ["__data__", "__on", "__zoom", "__brush"].some((key) => ctx.snapshot.expandos.has(key)),
        label: "D3 data bound to DOM elements",
        likely: true,
      },
    ],
    version: [
      {
        label: "window.d3.version",
        read: () => (typeof win.d3?.select === "function" ? win.d3.version : undefined),
      },
    ],
  },
  {
    id: "chartjs",
    name: "Chart.js",
    category: "graphics",
    signals: [
      {
        when: () =>
          [...document.querySelectorAll("canvas")].some((canvas) => (canvas as any).$chartjs),
        label: "Chart.js instance on a canvas",
      },
    ],
    version: [
      {
        label: "window.Chart.version",
        read: () => (win.Chart?.registry ? win.Chart.version : undefined),
      },
    ],
  },
  {
    id: "echarts",
    name: "ECharts",
    category: "graphics",
    signals: [{ selector: "[_echarts_instance_]" }],
    version: [
      {
        label: "window.echarts.version",
        read: () =>
          typeof win.echarts?.getInstanceByDom === "function" ? win.echarts.version : undefined,
      },
    ],
  },
  {
    id: "recharts",
    name: "Recharts",
    category: "graphics",
    signals: [
      { selector: ".recharts-wrapper" },
      {
        context: (value) =>
          typeof value.store?.getState === "function" && isRechartsStore(value.store),
        label: "React context holding a Recharts chart store",
      },
    ],
  },
  {
    id: "highcharts",
    name: "Highcharts",
    category: "graphics",
    signals: [{ selector: "svg.highcharts-root" }],
    version: [
      {
        label: "window.Highcharts.version",
        read: () =>
          typeof win.Highcharts?.chart === "function" ? win.Highcharts.version : undefined,
      },
    ],
  },
  {
    id: "google-maps",
    name: "Google Maps",
    category: "graphics",
    signals: [{ selector: ".gm-style" }],
    version: [{ global: "google.maps.version" }],
  },
  {
    id: "leaflet",
    name: "Leaflet",
    category: "graphics",
    signals: [{ selector: ".leaflet-container" }],
    version: [
      {
        label: "window.L.version",
        read: () => {
          const leaflet = win.L;
          if (!leaflet?.GeoJSON || !(leaflet.marker || leaflet.Marker)) return undefined;
          return leaflet.version ?? leaflet.VERSION;
        },
      },
    ],
  },
  {
    id: "mapbox",
    name: "Mapbox GL JS",
    category: "graphics",
    signals: [{ selector: ".mapboxgl-map" }],
    version: [{ global: "mapboxgl.version" }],
  },
  {
    id: "maplibre",
    name: "MapLibre GL JS",
    category: "graphics",
    signals: [{ selector: ".maplibregl-map" }],
    version: [
      {
        label: "maplibregl.getVersion()",
        read: () => {
          const getVersion = readProp(win, "maplibregl.getVersion");
          return typeof getVersion === "function"
            ? getVersion()
            : readProp(win, "maplibregl.version");
        },
      },
    ],
  },
];

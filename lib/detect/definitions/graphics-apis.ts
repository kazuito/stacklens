import type { Definition } from "../definition";
import {
  apiVersion,
  embeddedVersion,
  globalVersion,
  hasMethods,
  readProp,
  versionString,
  win,
} from "../page";
import { browserApi } from "./library-apis";

export const graphicsApiDefinitions: Definition[] = [
  browserApi("isotope", "Isotope", "animation", "Isotope", [
    "prototype.arrange",
    "prototype.getFilteredItemElements",
  ]),
  browserApi("masonry", "Masonry", "components", "Masonry", [
    "prototype.measureColumns",
    "prototype.layout",
  ]),
  {
    id: "animejs",
    name: "anime.js",
    category: "animation",
    signals: [
      {
        when: () =>
          hasMethods(win, "anime.timeline", "anime.random") ||
          hasMethods(win, "anime.animate", "anime.createTimeline"),
        label: "anime timeline API",
      },
    ],
    version: [
      // Version 4 registers itself here even when it is bundled
      globalVersion("AnimeJS.0.version"),
      apiVersion("anime.version", "anime.timeline", "anime.random"),
    ],
  },
  {
    id: "particlesjs",
    name: "particles.js",
    category: "animation",
    when: () =>
      hasMethods(win, "particlesJS", "particlesJS.load") &&
      Array.isArray(readProp(win, "pJSDom")) &&
      // tsParticles offers the same API for compatibility and adds this method
      !hasMethods(win, "particlesJS.setOnClickHandler"),
    signals: [{ global: "particlesJS.load" }, { global: "pJSDom" }],
  },
  browserApi("swup", "Swup", "animation", "Swup", ["prototype.enable", "prototype.destroy"]),
  browserApi(
    "scrollmagic",
    "ScrollMagic",
    "animation",
    "ScrollMagic",
    ["Scene", "Controller"],
    "version",
  ),
  browserApi("glide", "Glide.js", "animation", "Glide", ["prototype.mount", "prototype.go"]),
  {
    id: "keen-slider",
    name: "Keen Slider",
    category: "components",
    when: () => hasMethods(win, "KeenSlider"),
    signals: [{ selector: ".keen-slider .keen-slider__slide" }],
  },
  {
    id: "tiny-slider",
    name: "Tiny Slider",
    category: "components",
    when: () => hasMethods(win, "tns"),
    signals: [{ selector: ".tns-outer .tns-slider" }],
  },
  {
    id: "scrollreveal",
    name: "ScrollReveal",
    category: "animation",
    when: () =>
      hasMethods(win, "ScrollReveal.isSupported") ||
      hasMethods(win, "ScrollReveal.prototype.isSupported"),
    signals: [{ global: "ScrollReveal" }],
  },
  browserApi("apexcharts", "ApexCharts", "graphics", "ApexCharts", [
    "prototype.render",
    "prototype.updateSeries",
  ]),
  {
    id: "amcharts",
    name: "amCharts",
    category: "graphics",
    signals: [
      {
        label: "AmCharts.makeChart and addInitHandler",
        when: () => hasMethods(win, "AmCharts.makeChart", "AmCharts.addInitHandler"),
      },
      {
        label: "am4core.create and useTheme",
        when: () => hasMethods(win, "am4core.create", "am4core.useTheme"),
      },
      {
        label: "am5.Root.new and am5.Chart",
        when: () => hasMethods(win, "am5.Root.new", "am5.Chart"),
      },
    ],
    version: [apiVersion("am5.registry.version", "am5.Root.new")],
  },
  {
    id: "google-charts",
    name: "Google Charts",
    category: "graphics",
    signals: [
      {
        label: "Google Charts loader",
        when: () => hasMethods(win, "google.charts.load", "google.charts.setOnLoadCallback"),
      },
      {
        label: "Google Visualization DataTable and ChartWrapper",
        when: () =>
          hasMethods(win, "google.visualization.DataTable", "google.visualization.ChartWrapper"),
      },
    ],
  },
  browserApi(
    "raphael",
    "Raphaël",
    "graphics",
    "Raphael",
    ["getPointAtLength", "getTotalLength"],
    "version",
  ),
  {
    id: "openlayers",
    name: "OpenLayers",
    category: "graphics",
    signals: [
      { label: "ol.Map and ol.View", when: () => hasMethods(win, "ol.Map", "ol.View") },
      {
        label: "OpenLayers.Map and OpenLayers.Layer",
        when: () => hasMethods(win, "OpenLayers.Map", "OpenLayers.Layer"),
      },
    ],
    version: [
      apiVersion("ol.util.VERSION", "ol.Map", "ol.View"),
      embeddedVersion("OpenLayers.VERSION_NUMBER", "OpenLayers.Map", "OpenLayers.Layer"),
    ],
  },
  browserApi("mapkit", "MapKit JS", "graphics", "mapkit", ["init"], "version"),
  browserApi("konva", "Konva", "graphics", "Konva", ["Stage", "Layer"], "version"),
  {
    ...browserApi("p5", "p5.js", "graphics", "p5", [
      "prototype.createCanvas",
      "prototype.createVector",
    ]),
    version: [globalVersion("p5.VERSION"), globalVersion("p5.prototype.VERSION")],
  },
  browserApi(
    "matter",
    "Matter.js",
    "graphics",
    "Matter",
    ["Engine.create", "Bodies.rectangle"],
    "version",
  ),
  browserApi("plotly", "Plotly.js", "graphics", "Plotly", ["newPlot", "relayout"], "version"),
  browserApi("babylon", "Babylon.js", "graphics", "BABYLON", ["Engine", "Scene"], "Engine.Version"),
  browserApi("mermaid", "Mermaid", "graphics", "mermaid", ["initialize", "render"]),
  browserApi(
    "aframe",
    "A-Frame",
    "graphics",
    "AFRAME",
    ["registerComponent", "registerSystem"],
    "version",
  ),
  browserApi("paper", "Paper.js", "graphics", "paper", ["Path", "Project", "setup"], "version"),
  {
    ...browserApi("canvasjs", "CanvasJS", "graphics", "CanvasJS", ["Chart", "addColorSet"]),
    version: [embeddedVersion("CanvasJS.Chart.version")],
  },
  browserApi(
    "bokeh",
    "Bokeh",
    "graphics",
    "Bokeh",
    ["embed.embed_item", "embed.embed_items"],
    "version",
  ),
  {
    ...browserApi("fusioncharts", "FusionCharts", "graphics", "FusionCharts", [
      "ready",
      "addEventListener",
    ]),
    version: [
      {
        label: "window.FusionCharts.version",
        read: () => {
          const parts = readProp(win, "FusionCharts.version");
          return Array.isArray(parts) ? versionString(parts.join(".")) : undefined;
        },
      },
    ],
  },
];

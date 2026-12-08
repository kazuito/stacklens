import type { Definition } from "../definition";
import { win } from "../page";

const MOTION_PROPS = ["whileHover", "whileInView", "whileTap", "layoutId"];

const NUMBER_FLOW_ELEMENTS = [
  ["number-flow-react", "React"],
  ["number-flow-vue", "Vue"],
  ["number-flow-svelte", "Svelte"],
  ["number-flow", "Web Component"],
] as const;

export const animationDefinitions: Definition[] = [
  {
    id: "motion",
    name: "Motion",
    category: "animation",
    signals: [
      {
        context: (value) =>
          value.visualElement &&
          typeof value.visualElement === "object" &&
          "latestValues" in value.visualElement,
      },
      { global: "MotionHandoffAnimation" },
      { attribute: /^data-projection-id$/ },
      {
        when: (ctx) => MOTION_PROPS.filter((prop) => ctx.tree?.propNames.has(prop)).length >= 2,
        likely: true,
      },
    ],
  },
  {
    id: "gsap",
    name: "GSAP",
    category: "animation",
    signals: [{ when: (ctx) => ctx.snapshot.expandos.has("_gsap") }],
    version: [{ global: "gsap.version" }, { global: "gsapVersions.0" }],
    modes: () => [(win.ScrollTrigger || document.querySelector(".pin-spacer")) && "ScrollTrigger"],
  },
  {
    id: "lenis",
    name: "Lenis",
    category: "animation",
    signals: [{ selector: ":root.lenis" }, { global: "lenis" }],
  },
  {
    id: "locomotive-scroll",
    name: "Locomotive Scroll",
    category: "animation",
    signals: [{ selector: ":root.has-scroll-smooth" }, { global: "LocomotiveScroll" }],
    version: [{ global: "locomotiveScrollVersion" }],
  },
  {
    id: "swiper",
    name: "Swiper",
    category: "animation",
    signals: [
      { when: (ctx) => ctx.snapshot.expandos.has("swiper") },
      { selector: ".swiper-initialized, swiper-container" },
    ],
  },
  { id: "barba", name: "Barba.js", category: "animation", version: [{ global: "barba.version" }] },
  {
    id: "lottie",
    name: "Lottie",
    category: "animation",
    signals: [{ global: "lottie" }, { selector: "lottie-player, dotlottie-player, dotlottie-wc" }],
  },
  {
    id: "aos",
    name: "AOS",
    category: "animation",
    signals: [{ global: "AOS" }, { selector: "[data-aos]" }],
  },
  {
    id: "number-flow",
    name: "NumberFlow",
    category: "animation",
    modes: () =>
      NUMBER_FLOW_ELEMENTS.filter(([tag]) => customElements.get(tag)).map(([, mode]) => mode),
    signals: [{ when: () => NUMBER_FLOW_ELEMENTS.some(([tag]) => customElements.get(tag)) }],
  },
];

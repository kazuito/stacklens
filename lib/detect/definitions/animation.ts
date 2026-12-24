import type { Definition } from "../definition";
import { readProp, win } from "../page";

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
        label: "Motion context with a visual element",
      },
      { global: "MotionIsMounted" },
      { global: "MotionHandoffAnimation" },
      { attribute: /^data-projection-id$/ },
      {
        when: (ctx) => MOTION_PROPS.filter((prop) => ctx.tree?.propNames.has(prop)).length >= 2,
        label: "Motion props such as whileHover and layoutId",
        likely: true,
      },
    ],
  },
  {
    id: "gsap",
    name: "GSAP",
    category: "animation",
    signals: [
      {
        when: (ctx) => ctx.snapshot.expandos.has("_gsap"),
        label: "GSAP state on DOM elements (_gsap)",
      },
    ],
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
      {
        when: (ctx) => ctx.snapshot.expandos.has("swiper"),
        label: "Swiper instance on a DOM element",
      },
      { selector: ".swiper-initialized, swiper-container" },
    ],
  },
  {
    id: "slick",
    name: "Slick",
    category: "animation",
    signals: [
      {
        when: ({ snapshot }) => {
          const element = snapshot.expandos.get("slick");
          return (
            element?.classList.contains("slick-initialized") &&
            typeof readProp(element, "slick.slickNext") === "function"
          );
        },
        label: "Slick instance on an initialized carousel",
      },
    ],
  },
  {
    id: "flickity",
    name: "Flickity",
    category: "animation",
    signals: [
      {
        when: ({ snapshot }) =>
          snapshot.elements.some(
            (element) =>
              element.classList.contains("flickity-enabled") &&
              typeof readProp(element, "flickityGUID") === "number" &&
              !!element.querySelector(":scope > .flickity-viewport > .flickity-slider"),
          ),
        label: "Flickity instance on an enabled carousel",
      },
      {
        when: () =>
          typeof readProp(win, "Flickity.data") === "function" &&
          typeof readProp(win, "Flickity.prototype.select") === "function",
        label: "Flickity constructor (window.Flickity)",
      },
    ],
  },
  {
    id: "splide",
    name: "Splide",
    category: "animation",
    signals: [
      {
        selector:
          '.splide.is-initialized[aria-roledescription="carousel"] .splide__track > .splide__list',
      },
      {
        when: () =>
          typeof readProp(win, "Splide.prototype.mount") === "function" &&
          typeof readProp(win, "Splide.prototype.go") === "function",
        label: "Splide constructor (window.Splide)",
      },
    ],
  },
  {
    id: "owl-carousel",
    name: "Owl Carousel",
    category: "animation",
    signals: [
      {
        when: () =>
          (typeof readProp(win, "jQuery.fn.owlCarousel") === "function" ||
            typeof readProp(win, "$.fn.owlCarousel") === "function") &&
          !!document.querySelector(".owl-carousel.owl-loaded .owl-stage-outer > .owl-stage"),
        label: "Owl Carousel jQuery plugin on a loaded carousel",
      },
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
    signals: [
      {
        when: () => NUMBER_FLOW_ELEMENTS.some(([tag]) => customElements.get(tag)),
        label: "NumberFlow custom elements are registered",
      },
    ],
  },
];

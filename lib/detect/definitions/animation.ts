import type { Definition } from "../definition";
import { win } from "../page";

const MOTION_PROPS = ["whileHover", "whileInView", "whileTap", "layoutId"];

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
    version: [{ global: "gsap.version" }],
    modes: () => [win.ScrollTrigger && "ScrollTrigger"],
  },
  {
    id: "three",
    name: "three.js",
    category: "animation",
    version: [{ global: "__THREE__", prefix: "r" }],
  },
  {
    id: "lenis",
    name: "Lenis",
    category: "animation",
    signals: [{ selector: ":root.lenis" }, { global: "lenis" }],
  },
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
];

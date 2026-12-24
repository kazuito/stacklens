import {
  type FrameworkFinding,
  type LibraryCategory,
  type LibraryFinding,
  WIDGET_MODE,
} from "@/lib/types";

const ROLE_ORDER = { meta: 0, router: 1, runtime: 2 } as const;

const CATEGORY_ORDER: Record<LibraryCategory, number> = {
  styling: 0,
  components: 1,
  animation: 2,
  graphics: 3,
  state: 4,
  build: 5,
  analytics: 6,
  other: 7,
};

/** The runtime each framework ships with, placed first among layers of the same role */
const BUILT_ON: Record<string, string> = {
  next: "react",
  remix: "react",
  "tanstack-start": "react",
  gatsby: "react",
  hydrogen: "react",
  redwood: "react",
  frontity: "react",
  umi: "react",
  nextra: "react",
  fumadocs: "react",
  docusaurus: "react",
  framer: "react",
  "react-router": "react",
  "tanstack-router": "react",
  nuxt: "vue",
  vitepress: "vue",
  vuepress: "vue",
  "vue-router": "vue",
  sveltekit: "svelte",
  fresh: "preact",
  livewire: "alpine",
  drupal: "jquery",
  wordpress: "jquery",
  webflow: "jquery",
};

const isWidget = (finding: FrameworkFinding) => finding.modes.includes(WIDGET_MODE);

export function sortFrameworks(frameworks: FrameworkFinding[]) {
  const bases = new Set(
    frameworks.filter((finding) => !isWidget(finding)).map((finding) => BUILT_ON[finding.id]),
  );
  return frameworks.toSorted(
    (a, b) =>
      Number(isWidget(a)) - Number(isWidget(b)) ||
      ROLE_ORDER[a.role] - ROLE_ORDER[b.role] ||
      Number(!bases.has(a.id)) - Number(!bases.has(b.id)),
  );
}

export function sortLibraries(libraries: LibraryFinding[]) {
  return libraries.toSorted((a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category]);
}

const BRAND_COLORS: Record<string, string> = {
  react: "#149eca",
  next: "#808080",
  "react-router": "#f44250",
  remix: "#3992ff",
  "tanstack-router": "#e2a53a",
  "tanstack-start": "#e2a53a",
  gatsby: "#663399",
  vue: "#42b883",
  "vue-router": "#42b883",
  nuxt: "#00dc82",
  vitepress: "#5672cd",
  svelte: "#ff3e00",
  sveltekit: "#ff3e00",
  astro: "#bc52ee",
  angular: "#dd0031",
  angularjs: "#b52e31",
  solid: "#446b9e",
  preact: "#673ab8",
  fresh: "#f7df1e",
  qwik: "#ac7ef4",
  ember: "#e04e39",
  lit: "#324fff",
  alpine: "#77c1d2",
  htmx: "#3d72d7",
  jquery: "#0769ad",
  docusaurus: "#3ecc5f",
  inertia: "#9553e9",
};

export function brandColor(id: string): string {
  return BRAND_COLORS[id] ?? "#8a8f98";
}

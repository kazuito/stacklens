localStorage.setItem("theme", "dark");

const report = {
  url: "https://ui.shadcn.com/",
  title: "shadcn/ui",
  scannedAt: "2026-12-09T00:00:00.000Z",
  frameworks: [
    {
      id: "next",
      name: "Next.js",
      role: "meta",
      version: "16.4.5",
      modes: ["App Router", "Prerendered"],
      confidence: "certain",
      evidence: [
        { kind: "check", label: "App Router flight data (self.__next_f)" },
        { kind: "global", path: "next.version", version: "16.4.5" },
      ],
    },
    {
      id: "react",
      name: "React",
      role: "runtime",
      version: "19+",
      modes: [],
      confidence: "certain",
      evidence: [
        { kind: "check", label: "React fibers on DOM elements (__reactFiber$)" },
        { kind: "check", label: "React root container" },
        { kind: "check", label: "Shape of the React root", version: "19+" },
      ],
    },
  ],
  libraries: [
    {
      id: "tailwind",
      name: "Tailwind CSS",
      category: "styling",
      version: "4.x",
      modes: [],
      confidence: "certain",
      evidence: [
        { kind: "cssVar", name: "--tw-border-style", on: "body" },
        { kind: "cssVar", name: "--default-font-family" },
        { kind: "check", label: "Tailwind v4 @property and @layer rules" },
        { kind: "cssVar", name: "--tw-ring-offset-shadow", on: "body" },
        { kind: "check", label: "Tailwind-style utility classes", likely: true },
      ],
    },
    {
      id: "radix",
      name: "Radix UI",
      category: "components",
      modes: ["Primitives"],
      confidence: "certain",
      evidence: [{ kind: "idPrefix", prefix: "radix-" }],
    },
    {
      id: "base-ui",
      name: "Base UI",
      category: "components",
      modes: [],
      confidence: "certain",
      evidence: [
        { kind: "idPrefix", prefix: "base-ui-" },
        { kind: "attribute", name: "data-base-ui-click-trigger" },
      ],
    },
    {
      id: "shadcn",
      name: "shadcn/ui",
      category: "components",
      modes: [],
      confidence: "likely",
      evidence: [
        {
          kind: "check",
          label: "data-slot attributes with Radix or Base UI and Tailwind",
          likely: true,
        },
      ],
    },
    {
      id: "sonner",
      name: "Sonner",
      category: "components",
      modes: [],
      confidence: "certain",
      evidence: [{ kind: "check", label: "Sonner's injected toaster stylesheet" }],
    },
    {
      id: "nuqs",
      name: "nuqs",
      category: "state",
      version: "2.8.9",
      modes: [],
      confidence: "certain",
      evidence: [
        { kind: "global", path: "history.nuqs.adapters" },
        { kind: "check", label: "React context holding a nuqs adapter" },
        { kind: "check", label: "history.nuqs.version", version: "2.8.9" },
      ],
    },
    {
      id: "turbopack",
      name: "Turbopack",
      category: "build",
      modes: [],
      confidence: "certain",
      evidence: [{ kind: "global", path: "TURBOPACK" }],
    },
    {
      id: "vercel-analytics",
      name: "Vercel Analytics",
      category: "analytics",
      version: "1.5.0",
      modes: [],
      confidence: "certain",
      evidence: [
        { kind: "script", url: "/_vercel/insights/script.js" },
        { kind: "selector", selector: "script[data-sdkn^='@vercel/analytics']", version: "1.5.0" },
      ],
    },
  ],
  servers: [
    {
      id: "vercel",
      name: "Vercel",
      tier: "platform",
      modes: [],
      confidence: "certain",
      evidence: [
        { kind: "header", name: "x-vercel-id" },
        { kind: "header", name: "server", value: "Vercel" },
      ],
    },
  ],
  protocol: "HTTP/2",
  rendering: {
    verdict: "server",
    timing: "build",
    signals: [
      {
        type: "framework",
        framework: "Next.js",
        mode: "build",
        source: "x-nextjs-prerender",
        mayRevalidate: true,
      },
      { type: "markers", framework: "React" },
      { type: "content", matched: 5400, visible: 5412 },
    ],
  },
  durationMs: 27,
  timings: [
    { phase: "css-rules", start: 1.8, end: 3.9 },
    { phase: "html-response", start: 0.1, end: 4.4 },
    { phase: "html-download", start: 4.4, end: 5.6 },
    { phase: "rendering", start: 5.6, end: 14.2 },
    { phase: "stylesheets", start: 4.1, end: 15.4 },
    { phase: "dom", start: 15.9, end: 18.6 },
    { phase: "react", start: 18.6, end: 19.5 },
    { phase: "detectors", start: 19.5, end: 26.7 },
  ],
  preview: {
    image:
      "https://ui.shadcn.com/og?title=The%20Foundation%20for%20your%20Design%20System&description=Composable%2C%20accessible%20components%20with%20thoughtful%20defaults.%20Build%20your%20own%20component%20library%20with%20code%20you%20can%20customize%2C%20extend%2C%20and%20make%20your%20own.",
    icons: [
      { url: "https://ui.shadcn.com/apple-touch-icon.png", kind: "touch" },
      { url: "https://ui.shadcn.com/favicon-16x16.png", kind: "favicon" },
    ],
    title: "shadcn/ui - The Foundation for your Design System",
    description:
      "Composable, accessible components with thoughtful defaults. Build your own component library with code you can customize, extend, and make your own.",
  },
};

globalThis.chrome = {
  runtime: { id: "hero", getManifest: () => ({ version: "0.0.0" }) },
  tabs: { query: async () => [{ id: 1, url: report.url }], create: async () => {} },
  scripting: { executeScript: async () => [{ result: report }] },
  storage: { local: { get: async () => ({}), set: async () => {} } },
};

addEventListener("DOMContentLoaded", () => {
  const still = document.createElement("style");
  still.textContent =
    "*, ::before, ::after { transition: none !important; animation: none !important; }";
  document.head.append(still);
});

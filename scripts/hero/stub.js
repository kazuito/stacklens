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
    },
    {
      id: "react",
      name: "React",
      role: "runtime",
      version: "19+",
      modes: [],
      confidence: "certain",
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
    },
    {
      id: "radix",
      name: "Radix UI",
      category: "components",
      modes: ["Primitives"],
      confidence: "certain",
    },
    { id: "base-ui", name: "Base UI", category: "components", modes: [], confidence: "certain" },
    { id: "shadcn", name: "shadcn/ui", category: "components", modes: [], confidence: "likely" },
    { id: "turbopack", name: "Turbopack", category: "build", modes: [], confidence: "certain" },
    {
      id: "vercel-analytics",
      name: "Vercel Analytics",
      category: "analytics",
      version: "1.5.0",
      modes: [],
      confidence: "certain",
    },
  ],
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
};

globalThis.chrome = {
  runtime: { id: "hero", getManifest: () => ({ version: "0.0.0" }) },
  tabs: { query: async () => [{ id: 1, url: report.url }], create: async () => {} },
  scripting: { executeScript: async () => [{ result: report }] },
  storage: { local: { get: async () => ({}), set: async () => {} } },
};

const expandAnalytics = () => {
  const toggle = [...document.querySelectorAll("button")].find((button) =>
    /Show/.test(button.textContent),
  );
  if (!toggle) return setTimeout(expandAnalytics, 50);
  toggle.click();
};
addEventListener("DOMContentLoaded", () => {
  const still = document.createElement("style");
  still.textContent =
    "*, ::before, ::after { transition: none !important; animation: none !important; }";
  document.head.append(still);
  expandAnalytics();
});

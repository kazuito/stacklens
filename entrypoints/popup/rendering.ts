import type { Rendering, RenderingSignal } from "@/lib/types";

export function renderingBadge({ verdict, timing }: Rendering): string {
  if (verdict === "unknown") return "Unknown";
  if (verdict === "client") return "CSR";
  return timing === "request" ? "SSR" : timing === "build" ? "SSG" : "SSR / SSG";
}

const mayRevalidate = (signals: RenderingSignal[]) =>
  signals.some((signal) => signal.type === "framework" && signal.mayRevalidate);

export function renderingTitle({ verdict, timing, signals }: Rendering): string {
  if (verdict === "unknown") return "Unknown";
  if (verdict === "client") return "Client-rendered";
  if (timing === "request") return "Server-rendered on each request";
  if (timing === "build")
    return mayRevalidate(signals) ? "Prerendered" : "Prerendered at build time";
  return "Server-rendered";
}

const FRAMEWORK_MODE = {
  spa: "serves this page as a single-page app",
  request: "renders this page on each request",
  build: "prerendered this page at build time",
  server: "rendered this page on the server",
} as const;

export function signalText(signal: RenderingSignal): string {
  switch (signal.type) {
    case "framework":
      if (signal.mayRevalidate) {
        const action =
          signal.mode === "build" ? "prerendered this page" : FRAMEWORK_MODE[signal.mode];
        return `${signal.framework} ${action} (${signal.source}). It may be ISR.`;
      }
      return `${signal.framework} ${FRAMEWORK_MODE[signal.mode]} (${signal.source}).`;
    case "markers":
      return `The initial HTML has ${signal.framework} hydration markers.`;
    case "content": {
      const share = Math.floor((signal.matched / signal.visible) * 100);
      return `${share}% of the visible text (${signal.matched.toLocaleString("en")} of ${signal.visible.toLocaleString("en")} characters) was already in the initial HTML.`;
    }
    case "initial-text":
      return `The page shows too little text to compare. The initial HTML has ${signal.length.toLocaleString("en")} characters of text.`;
    case "generator":
      return `Built with ${signal.name}, a static site generator.`;
  }
}

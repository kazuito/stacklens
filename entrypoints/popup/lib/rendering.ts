import { logoFor } from "@/lib/logos";
import type { Rendering, RenderingSignal } from "@/lib/types";

export function renderingLabels({ verdict, timing }: Rendering): string[] {
  if (verdict === "unknown") return ["Unknown"];
  if (verdict === "client") return ["CSR"];
  return timing === "request" ? ["SSR"] : timing === "build" ? ["SSG"] : ["SSR", "SSG"];
}

export const renderingBadge = (rendering: Rendering) => renderingLabels(rendering).join(" / ");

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

export interface SignalPart {
  text: string;
  strong?: true;
  logo?: string;
  /** 0 to 1, colors the text from red to green */
  share?: number;
}

const FRAMEWORK_ID: Record<string, string> = {
  "next.js": "next",
  "react router": "react-router",
};

function frameworkParts(name: string, rest = ""): SignalPart[] {
  return name
    .split(/( or )/)
    .flatMap((text, index): SignalPart[] => {
      if (index % 2) return [{ text, strong: true }];
      const lower = text.toLowerCase();
      const id = FRAMEWORK_ID[lower] ?? lower;
      return [{ text, strong: true, ...(logoFor(id) && { logo: id }) }];
    })
    .concat(rest ? [{ text: rest, strong: true }] : []);
}

const count = (value: number) => value.toLocaleString("en");

export function signalParts(signal: RenderingSignal): SignalPart[] {
  switch (signal.type) {
    case "framework": {
      const action =
        signal.mayRevalidate && signal.mode === "build"
          ? "prerendered this page"
          : FRAMEWORK_MODE[signal.mode];
      const tail = signal.mayRevalidate ? " It may be ISR." : "";
      return [
        ...frameworkParts(signal.framework),
        { text: ` ${action} (${signal.source}).${tail}` },
      ];
    }
    case "markers":
      return [
        ...frameworkParts(signal.framework, " hydration markers"),
        { text: " are in the initial HTML." },
      ];
    case "content": {
      const share = signal.matched / signal.visible;
      return [
        { text: `${Math.floor(share * 100)}%`, strong: true, share },
        {
          text: ` of the visible text (${count(signal.matched)} of ${count(signal.visible)} characters) was already in the initial HTML.`,
        },
      ];
    }
    case "initial-text":
      return [
        { text: "The page shows too little text to compare. The initial HTML has " },
        { text: `${count(signal.length)} characters`, strong: true },
        { text: " of text." },
      ];
    case "generator":
      return [
        { text: "Built with " },
        ...frameworkParts(signal.name),
        { text: ", a static site generator." },
      ];
  }
}

export function signalText(signal: RenderingSignal): string {
  return signalParts(signal)
    .map(({ text }) => text)
    .join("");
}

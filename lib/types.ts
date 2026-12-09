export type Confidence = "certain" | "likely";
export const WIDGET_MODE = "Widget";

export type FrameworkRole = "meta" | "router" | "runtime";

export type LibraryCategory =
  | "styling"
  | "components"
  | "animation"
  | "graphics"
  | "state"
  | "build"
  | "analytics"
  | "other";

interface BaseFinding {
  id: string;
  name: string;
  version?: string;
  /** Short facts about how it is used, e.g. "App Router", "SPA mode" */
  modes: string[];
  confidence: Confidence;
}

export interface FrameworkFinding extends BaseFinding {
  role: FrameworkRole;
}

export interface LibraryFinding extends BaseFinding {
  category: LibraryCategory;
}

export type RenderingVerdict = "server" | "client" | "unknown";

/** When the server rendered the HTML: per request (SSR) or at build time (SSG) */
export type RenderingTiming = "request" | "build";

export type FrameworkRenderMode = "spa" | "request" | "build" | "server";

export type RenderingSignal =
  /** The framework's own config or payload, e.g. React Router `isSpaMode`, Next.js `gssp` */
  | {
      type: "framework";
      framework: string;
      mode: FrameworkRenderMode;
      source: string;
      /** The framework can regenerate this page in the background (ISR) */
      mayRevalidate?: true;
    }
  /** Hydration markers a framework only emits when it renders on the server */
  | { type: "markers"; framework: string }
  /** How much of the text visible now was already in the initial HTML response */
  | { type: "content"; matched: number; visible: number }
  /** Fallback when the page shows too little text to compare */
  | { type: "initial-text"; length: number }
  | { type: "generator"; name: string };

export interface Rendering {
  verdict: RenderingVerdict;
  timing?: RenderingTiming;
  signals: RenderingSignal[];
}

export interface Report {
  url: string;
  title: string;
  scannedAt: string;
  frameworks: FrameworkFinding[];
  libraries: LibraryFinding[];
  rendering: Rendering;
  durationMs: number;
  pageLoading?: boolean;
}

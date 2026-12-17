export type Confidence = "certain" | "likely";
export const WIDGET_MODE = "Widget";
export const PRIMITIVES_MODE = "Primitives";

export type FrameworkRole = "meta" | "router" | "runtime";

export type LibraryCategory =
  "styling" | "components" | "animation" | "graphics" | "state" | "build" | "analytics" | "other";

/** What the server does for the page. Headers don't prove the order a response passed through them. */
export type ServerTier = "cdn" | "proxy" | "platform" | "server" | "app";

/** What on the page matched a detector, shown when hovering a finding */
export type Evidence = (
  | { kind: "global"; path: string }
  | { kind: "selector"; selector: string }
  | { kind: "attribute"; name: string }
  | { kind: "className"; tokens: string[] }
  | { kind: "idPrefix"; prefix: string }
  | { kind: "cssVar"; name: string; on?: "body" }
  | { kind: "meta"; name: string; content: string }
  | { kind: "windowKey"; key: string }
  | { kind: "script"; url: string }
  /** `value` is only the part that matched; the rest can hold request ids and edge locations */
  | { kind: "header"; name: string; value?: string }
  | { kind: "check"; label: string }
) & {
  likely?: true;
  /** The version this evidence revealed */
  version?: string;
};

interface BaseFinding {
  id: string;
  name: string;
  version?: string;
  /** Short facts about how it is used, e.g. "App Router", "SPA mode" */
  modes: string[];
  confidence: Confidence;
  evidence: Evidence[];
}

export interface FrameworkFinding extends BaseFinding {
  role: FrameworkRole;
}

export interface LibraryFinding extends BaseFinding {
  category: LibraryCategory;
}

export interface ServerFinding extends BaseFinding {
  tier: ServerTier;
}

export type Finding = FrameworkFinding | LibraryFinding | ServerFinding;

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

export type ScanPhase =
  | "html-response"
  | "html-download"
  | "stylesheets"
  | "css-rules"
  | "rendering"
  | "dom"
  | "react"
  | "detectors";

/** Milliseconds since the scan started */
export interface ScanTiming {
  phase: ScanPhase;
  start: number;
  end: number;
}

/** `touch` is an apple-touch-icon, drawn edge to edge; a `favicon` gets padding */
export interface PageIcon {
  url: string;
  kind: "touch" | "favicon";
  /** Set when the page links the icon for one color scheme only */
  scheme?: "light" | "dark";
}

/** The page's share image and the icons to show beside it, best first */
export interface PagePreview {
  image: string;
  icons: PageIcon[];
  /** `og:title`, else the document title */
  title?: string;
  /** `og:description`, else the meta description */
  description?: string;
}

export type HttpVersion = "HTTP/1.0" | "HTTP/1.1" | "HTTP/2" | "HTTP/3";

export interface Report {
  url: string;
  title: string;
  scannedAt: string;
  frameworks: FrameworkFinding[];
  libraries: LibraryFinding[];
  /** CDNs, hosting platforms and web servers named by the response headers; empty when unknown */
  servers: ServerFinding[];
  /** What the page was loaded over between the browser and the nearest server */
  protocol?: HttpVersion;
  rendering: Rendering;
  durationMs: number;
  /** Only the phases that ran; the page and its stylesheets are fetched in parallel */
  timings: ScanTiming[];
  pageLoading?: boolean;
  preview?: PagePreview;
}

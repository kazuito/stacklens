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

export interface Rendering {
  verdict: RenderingVerdict;
  /** Visible text length inside the app container of the initial HTML response */
  initialTextLength: number | null;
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

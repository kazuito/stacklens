import type { Report, ScanPhase } from "@/lib/types";

const GROUPS = [
  {
    id: "network",
    label: "Network",
    phases: [
      ["html-response", "HTML response"],
      ["html-download", "HTML download"],
      ["stylesheets", "Stylesheets"],
    ],
  },
  {
    id: "analysis",
    label: "Analysis",
    phases: [
      ["css-rules", "CSS rules"],
      ["rendering", "Rendering"],
      ["dom", "DOM snapshot"],
      ["react", "React tree"],
      ["detectors", "Detectors"],
    ],
  },
] as const satisfies {
  id: string;
  label: string;
  phases: (readonly [ScanPhase, string])[];
}[];

export interface TimelineRow {
  label: string;
  duration: string;
  /** Shares of the whole scan, 0 to 1 */
  offset: number;
  width: number;
}

export interface TimelineGroup {
  id: (typeof GROUPS)[number]["id"];
  label: string;
  rows: TimelineRow[];
}

export function formatMs(ms: number): string {
  return `${ms < 100 ? ms.toFixed(1) : Math.round(ms)}ms`;
}

export function timelineGroups({
  timings,
  durationMs,
}: Pick<Report, "timings" | "durationMs">): TimelineGroup[] {
  const total = Math.max(durationMs, ...timings.map(({ end }) => end)) || 1;
  return GROUPS.map(({ id, label, phases }) => ({
    id,
    label,
    rows: phases.flatMap(([phase, label]) => {
      const timing = timings.find((timing) => timing.phase === phase);
      if (!timing) return [];
      const { start, end } = timing;
      return {
        label,
        duration: formatMs(end - start),
        offset: start / total,
        width: (end - start) / total,
      };
    }),
  })).filter(({ rows }) => rows.length > 0);
}

import type { Report, ScanPhase } from "@/lib/types";

type PhaseKind = "network" | "analysis";

const PHASES: Record<ScanPhase, { label: string; kind: PhaseKind }> = {
  "html-response": { label: "HTML response", kind: "network" },
  "html-download": { label: "HTML download", kind: "network" },
  stylesheets: { label: "Stylesheets", kind: "network" },
  "css-rules": { label: "CSS rules", kind: "analysis" },
  rendering: { label: "Rendering", kind: "analysis" },
  dom: { label: "DOM snapshot", kind: "analysis" },
  react: { label: "React tree", kind: "analysis" },
  detectors: { label: "Detectors", kind: "analysis" },
};

const MAX_INTERVALS = 4;

/** Offsets and widths are shares of the whole scan, 0 to 1 */
export interface Timeline {
  rows: { label: string; kind: PhaseKind; duration: string; offset: number; width: number }[];
  ticks: { label: string; offset: number }[];
}

export function formatMs(ms: number): string {
  return `${ms < 100 ? ms.toFixed(1) : Math.round(ms)}ms`;
}

function tickStep(total: number): number {
  const smallest = total / MAX_INTERVALS;
  const magnitude = 10 ** Math.floor(Math.log10(smallest));
  const factor = [1, 2, 5].find((factor) => factor * magnitude >= smallest) ?? 10;
  return Math.max(1, factor * magnitude);
}

export function scanTimeline({
  timings,
  durationMs,
}: Pick<Report, "timings" | "durationMs">): Timeline {
  const total = Math.max(durationMs, ...timings.map(({ end }) => end)) || 1;
  const step = tickStep(total);
  return {
    rows: timings
      .toSorted((a, b) => a.start - b.start || a.end - b.end)
      .map(({ phase, start, end }) => ({
        ...PHASES[phase],
        duration: formatMs(end - start),
        offset: start / total,
        width: (end - start) / total,
      })),
    ticks: Array.from({ length: Math.floor(total / step) + 1 }, (_, index) => ({
      label: String(index * step),
      offset: (index * step) / total,
    })),
  };
}

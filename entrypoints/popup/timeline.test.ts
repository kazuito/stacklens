import { describe, expect, it } from "vitest";
import { formatMs, timelineGroups } from "./timeline";

describe("formatMs", () => {
  it("keeps a decimal only for short durations", () => {
    expect(formatMs(0)).toBe("0.0ms");
    expect(formatMs(5.4)).toBe("5.4ms");
    expect(formatMs(352.7)).toBe("353ms");
  });
});

describe("timelineGroups", () => {
  it("places overlapping phases on the same time axis", () => {
    const groups = timelineGroups({
      durationMs: 100,
      timings: [
        { phase: "css-rules", start: 0, end: 10 },
        { phase: "stylesheets", start: 10, end: 60 },
        { phase: "html-response", start: 0, end: 50 },
      ],
    });

    expect(groups).toEqual([
      {
        id: "network",
        label: "Network",
        rows: [
          { label: "HTML response", duration: "50.0ms", offset: 0, width: 0.5 },
          { label: "Stylesheets", duration: "50.0ms", offset: 0.1, width: 0.5 },
        ],
      },
      {
        id: "analysis",
        label: "Analysis",
        rows: [{ label: "CSS rules", duration: "10.0ms", offset: 0, width: 0.1 }],
      },
    ]);
  });

  it("leaves out groups with no phases", () => {
    const groups = timelineGroups({
      durationMs: 5,
      timings: [{ phase: "dom", start: 0, end: 5 }],
    });

    expect(groups.map(({ id }) => id)).toEqual(["analysis"]);
  });

  it("keeps bars inside the axis when the rounded total is shorter than the last phase", () => {
    const [group] = timelineGroups({
      durationMs: 10,
      timings: [{ phase: "detectors", start: 5.2, end: 10.4 }],
    });

    expect(group?.rows[0]).toMatchObject({ offset: 0.5, width: 0.5 });
  });
});

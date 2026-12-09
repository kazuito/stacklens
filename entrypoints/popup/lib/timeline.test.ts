import { describe, expect, it } from "vitest";
import { formatMs, scanTimeline } from "./timeline";

describe("formatMs", () => {
  it("keeps a decimal only for short durations", () => {
    expect(formatMs(0)).toBe("0.0ms");
    expect(formatMs(5.4)).toBe("5.4ms");
    expect(formatMs(352.7)).toBe("353ms");
  });
});

describe("scanTimeline", () => {
  it("lists phases in the order they started on one time axis", () => {
    const { rows } = scanTimeline({
      durationMs: 100,
      timings: [
        { phase: "css-rules", start: 5, end: 10 },
        { phase: "stylesheets", start: 10, end: 60 },
        { phase: "html-response", start: 0, end: 50 },
      ],
    });

    expect(rows).toEqual([
      { label: "HTML response", kind: "network", duration: "50.0ms", offset: 0, width: 0.5 },
      { label: "CSS rules", kind: "analysis", duration: "5.0ms", offset: 0.05, width: 0.05 },
      { label: "Stylesheets", kind: "network", duration: "50.0ms", offset: 0.1, width: 0.5 },
    ]);
  });

  it("keeps bars inside the axis when the rounded total is shorter than the last phase", () => {
    const { rows } = scanTimeline({
      durationMs: 10,
      timings: [{ phase: "detectors", start: 5.2, end: 10.4 }],
    });

    expect(rows[0]).toMatchObject({ offset: 0.5, width: 0.5 });
  });

  it.each([
    [0, ["0", "1"]],
    [3, ["0", "1", "2", "3"]],
    [27, ["0", "10", "20"]],
    [40, ["0", "10", "20", "30", "40"]],
    [242, ["0", "100", "200"]],
    [2534, ["0", "1000", "2000"]],
  ])("marks round times on a %dms axis", (durationMs, labels) => {
    const { ticks } = scanTimeline({ durationMs, timings: [] });

    expect(ticks.map(({ label }) => label)).toEqual(labels);
  });
});

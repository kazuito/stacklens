import { describe, expect, it } from "vitest";
import { standingPose } from "./share-pose";

const scaleOf = (transform: string) => Number(transform.match(/scale\((.+)\)/)?.[1]);

describe("standingPose", () => {
  it("shows a wide image uncropped across the popup", () => {
    const { height, image } = standingPose(48, { width: 1200, height: 600 });

    expect(scaleOf(image.transform) * 600).toBeCloseTo(328);
    expect(image.height).toBeCloseTo(300);
    expect(height).toBe(16 + 48 + 14 + 164 + 58);
  });

  it("narrows a tall image so that the section fits the popup", () => {
    const { height, image } = standingPose(32, { width: 600, height: 1200 });

    expect(height).toBe(600);
    expect(image.height).toBeCloseTo(1200);
    expect(scaleOf(image.transform) * 600).toBeCloseTo(240);
  });

  it("keeps the image visible under very long text", () => {
    const { height } = standingPose(500, { width: 1200, height: 630 });

    expect(height).toBe(16 + 500 + 14 + 120 + 58);
  });
});

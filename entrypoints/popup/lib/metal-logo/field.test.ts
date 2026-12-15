import { describe, expect, it } from "vitest";
import { logoField, opaqueBox } from "./field";

const SIZE = 64;

function disc(radius: number, rgb: [number, number, number]) {
  const pixels = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const alpha = Math.min(1, Math.max(0, radius + 0.5 - Math.hypot(x - 32, y - 32)));
      if (alpha) pixels.set([...rgb, alpha * 255], (y * SIZE + x) * 4);
    }
  }
  return pixels;
}

const at = (x: number, y: number) => y * SIZE + x;

describe("logoField", () => {
  it("measures the distance to the outline, negative inside", () => {
    const { distance } = logoField(disc(12, [255, 0, 0]), SIZE);
    expect(distance[at(32, 32)]).toBeCloseTo(-12, 0);
    expect(distance[at(44, 32)]).toBeCloseTo(0, 0);
    expect(distance[at(62, 32)]).toBeCloseTo(18, 0);
  });

  it("continues the logo's colors past its outline", () => {
    const { color } = logoField(disc(12, [10, 120, 230]), SIZE);
    for (const index of [at(32, 32), at(0, 0), at(63, 40)]) {
      expect([...color.subarray(index * 4, index * 4 + 4)]).toEqual([10, 120, 230, 255]);
    }
  });
});

describe("opaqueBox", () => {
  it("finds the visible part", () => {
    expect(opaqueBox(disc(12, [0, 0, 0]), SIZE)).toEqual({ x: 20, y: 20, width: 25, height: 25 });
  });

  it("returns null for an empty image", () => {
    expect(opaqueBox(new Uint8ClampedArray(SIZE * SIZE * 4), SIZE)).toBeNull();
  });
});

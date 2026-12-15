import { describe, expect, it } from "vitest";
import { LogoMotion } from "./motion";

/** How directly the front of the logo faces the viewer: 1 is head-on, -1 shows the back */
const facing = (motion: LogoMotion) => motion.rotation[8];

describe("LogoMotion", () => {
  it("starts head-on and at rest", () => {
    const motion = new LogoMotion();
    expect(facing(motion)).toBe(1);
    motion.advance(1);
    expect(motion.moving).toBe(false);
    expect(facing(motion)).toBe(1);
  });

  it("turns with the pointer and stays where it is held", () => {
    const motion = new LogoMotion();
    motion.grab();
    motion.drag(Math.PI / 0.014, 0, 0.2);
    const held = motion.rotation;
    motion.advance(1);
    expect(motion.rotation).toEqual(held);
    expect(facing(motion)).toBeLessThan(-0.9);
  });

  it("keeps spinning when thrown, then comes back to rest", () => {
    const motion = new LogoMotion();
    motion.grab();
    for (let i = 0; i < 6; i++) motion.drag(16, 0, 0.016);
    motion.release(0.01);
    let lowest = 1;
    for (let i = 0; i < 30; i++) {
      motion.advance(0.016);
      lowest = Math.min(lowest, facing(motion));
    }
    expect(lowest).toBeLessThan(-0.5);
    motion.advance(10);
    expect(motion.moving).toBe(false);
    expect(facing(motion)).toBeCloseTo(1, 2);
  });

  it("doesn't throw when the pointer rested before letting go", () => {
    const motion = new LogoMotion();
    motion.grab();
    motion.drag(30, 0, 0.016);
    const held = facing(motion);
    motion.release(0.5);
    motion.advance(0.016);
    expect(facing(motion)).toBeCloseTo(held, 1);
  });

  it("leans toward the pointer", () => {
    const motion = new LogoMotion();
    motion.hover(1, 0);
    motion.advance(5);
    expect(motion.rotation[6]).toBeGreaterThan(0.2);
  });
});

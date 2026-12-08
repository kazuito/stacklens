import { describe, expect, it, vi } from "vitest";
import { createContext } from "@/test/context";
import { derive } from "./definition";

describe("derive", () => {
  it("computes once per context", () => {
    const compute = vi.fn(() => ({ value: 1 }));
    const shared = derive(compute);
    const ctx = createContext();

    const first = shared(ctx);
    const second = shared(ctx);

    expect(compute).toHaveBeenCalledOnce();
    expect(second).toBe(first);
  });

  it("recomputes for a new context", () => {
    const compute = vi.fn(() => ({}));
    const shared = derive(compute);

    const first = shared(createContext());
    const second = shared(createContext());

    expect(compute).toHaveBeenCalledTimes(2);
    expect(second).not.toBe(first);
  });

  it("caches falsy results too", () => {
    const compute = vi.fn(() => null);
    const shared = derive(compute);
    const ctx = createContext();

    shared(ctx);
    shared(ctx);

    expect(compute).toHaveBeenCalledOnce();
  });
});

import { describe, expect, it } from "vitest";
import { signalParts, signalText } from "./rendering";

describe("signalParts", () => {
  it("emphasizes the framework with its logo", () => {
    const signal = {
      type: "framework",
      framework: "Next.js",
      mode: "build",
      source: "x-nextjs-prerender",
      mayRevalidate: true,
    } as const;
    expect(signalParts(signal)).toEqual([
      { text: "Next.js", strong: true, logo: "next" },
      { text: " prerendered this page (x-nextjs-prerender). It may be ISR." },
    ]);
    expect(signalText(signal)).toBe(
      "Next.js prerendered this page (x-nextjs-prerender). It may be ISR.",
    );
  });

  it("emphasizes hydration markers and splits combined frameworks", () => {
    expect(signalParts({ type: "markers", framework: "Vue or Svelte" })).toEqual([
      { text: "Vue", strong: true, logo: "vue" },
      { text: " or ", strong: true },
      { text: "Svelte", strong: true, logo: "svelte" },
      { text: " hydration markers", strong: true },
      { text: " are in the initial HTML." },
    ]);
  });

  it("emphasizes the share of visible text", () => {
    expect(signalParts({ type: "content", matched: 868, visible: 868 })[0]).toEqual({
      text: "100%",
      strong: true,
      share: 1,
    });
  });

  it("links a recognized generator to its logo", () => {
    expect(signalParts({ type: "generator", name: "Hugo" })[1]).toEqual({
      text: "Hugo",
      strong: true,
      logo: "hugo",
    });
  });

  it("leaves out logos that do not exist", () => {
    expect(signalParts({ type: "generator", name: "ExampleGen" })[1]).toEqual({
      text: "ExampleGen",
      strong: true,
    });
  });
});

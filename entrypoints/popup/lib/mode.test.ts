import { describe, expect, it } from "vitest";
import { splitMode } from "./mode";

describe("splitMode", () => {
  it.each([
    ["SPA (ssr: false)", "SPA", "ssr: false"],
    ["239 routes (235 lazy)", "239 routes", "235 lazy"],
    ["getServerSideProps (SSR)", "getServerSideProps", "SSR"],
  ])("splits %s into its name and qualifier", (mode, label, detail) => {
    expect(splitMode(mode)).toEqual({ label, detail });
  });

  it.each(["Framework mode", "Widget", "(SSR)", "Rolldown(Vite 8+)"])("leaves %s whole", (mode) => {
    expect(splitMode(mode)).toEqual({ label: mode, detail: null });
  });
});

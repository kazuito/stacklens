import { describe, expect, it } from "vitest";
import { definitions } from "./detect/definitions";
import { homepageFor } from "./links";
import { logoFor } from "./logos";

const ids = definitions.map((definition) => definition.id);

describe("detector registry", () => {
  it("uses unique ids", () => {
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it("links every detector to an https homepage", () => {
    const missing = ids.filter((id) => !homepageFor(id)?.startsWith("https://"));

    expect(missing).toEqual([]);
  });

  it("gives every logo a light and a dark SVG data URI", () => {
    const logos = ids.map(logoFor).filter((logo) => logo !== null);

    expect(logos.length).toBeGreaterThan(0);
    for (const uri of logos.flatMap((logo) => [logo.light, logo.dark])) {
      const prefix = "data:image/svg+xml;charset=utf-8,";
      expect(uri.startsWith(prefix)).toBe(true);
      expect(decodeURIComponent(uri.slice(prefix.length))).toMatch(/<svg[\s>]/);
    }
  });

  it("returns no logo or homepage for unknown ids", () => {
    expect(logoFor("not-a-detector")).toBeNull();
    expect(homepageFor("not-a-detector")).toBeUndefined();
  });
});

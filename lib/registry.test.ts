import { describe, expect, it } from "vitest";
import { definitions } from "./detect/definitions";
import { homepageFor } from "./links";
import { logoFor, logoIds } from "./logos";

const ids = definitions.map((definition) => definition.id);

describe("detector registry", () => {
  it("uses unique ids", () => {
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it("links every detector to an https homepage", () => {
    const missing = ids.filter((id) => !homepageFor(id)?.startsWith("https://"));

    expect(missing).toEqual([]);
  });

  it("gives every logo a light and a dark SVG or PNG data URI", () => {
    const logos = ids.map(logoFor).filter((logo) => logo !== null);

    expect(logos.length).toBeGreaterThan(0);
    for (const uri of logos.flatMap((logo) => [logo.light, logo.dark])) {
      const svg = uri.match(/^data:image\/svg\+xml(?:;charset=utf-8)?,(.*)$/s);
      if (svg?.[1]) expect(decodeURIComponent(svg[1])).toMatch(/<svg[\s>]/);
      else expect(uri).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
    }
  });

  it("has a detector for every logo", () => {
    expect(logoIds.filter((id) => !ids.includes(id))).toEqual([]);
  });

  it("returns no logo or homepage for unknown ids", () => {
    expect(logoFor("not-a-detector")).toBeNull();
    expect(homepageFor("not-a-detector")).toBeUndefined();
  });
});

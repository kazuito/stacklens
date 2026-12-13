import { describe, expect, it } from "vitest";
import { cutoutStyle } from "./cutout";

const layerCount = (value: unknown) => String(value).split(/,(?![^(]*\))/).length;

describe("cutoutStyle", () => {
  it("gives every mask layer a position, a size and a composite", () => {
    const style = cutoutStyle({ light: "data:a", dark: "data:b", invertOnDark: false }, 10, 1.5);
    const layers = layerCount(style["--cutout-light" as keyof typeof style]);

    expect(layers).toBe(34);
    expect(layerCount(style.maskPosition)).toBe(layers);
    expect(layerCount(style.maskSize)).toBe(layers);
    expect(String(style.maskComposite).split(", ")[0]).toBe("subtract");
    expect(style["--cutout-src-dark" as keyof typeof style]).toBe('url("data:b")');
  });

  it("cuts out the whole box of a logo drawn as a monogram", () => {
    const style = cutoutStyle(null, 10, 1.5);

    expect(style["--cutout-src-light" as keyof typeof style]).toBe("linear-gradient(#000 0 0)");
  });
});

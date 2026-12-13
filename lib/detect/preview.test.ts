import { describe, expect, it } from "vitest";
import { readPreview } from "./preview";

const origin = location.origin;

describe("readPreview", () => {
  it("returns nothing without a share image", () => {
    document.head.innerHTML = '<link rel="apple-touch-icon" href="/apple.png">';

    expect(readPreview()).toBeUndefined();
  });

  it("resolves og:image against the page and puts apple-touch-icons before favicons", () => {
    document.head.innerHTML = `
      <meta name="twitter:image" content="https://cdn.example.com/twitter.png">
      <meta property="og:image" content="/og.png?title=Docs">
      <link rel="icon" href="/favicon-16.png" sizes="16x16">
      <link rel="icon" href="/favicon-32.png" sizes="32x32">
      <link rel="apple-touch-icon" href="/apple.png">`;

    expect(readPreview()).toEqual({
      image: `${origin}/og.png?title=Docs`,
      icons: [
        { url: `${origin}/apple.png`, kind: "touch" },
        { url: `${origin}/favicon-32.png`, kind: "favicon" },
        { url: `${origin}/favicon-16.png`, kind: "favicon" },
      ],
    });
  });

  it("falls back to twitter:image and the default icon paths", () => {
    document.head.innerHTML =
      '<meta name="twitter:image" content="https://cdn.example.com/card.png">';

    expect(readPreview()).toEqual({
      image: "https://cdn.example.com/card.png",
      icons: [
        { url: `${origin}/apple-touch-icon.png`, kind: "touch" },
        { url: `${origin}/favicon.ico`, kind: "favicon" },
      ],
    });
  });

  it("prefers SVG and larger favicons and keeps small data URLs", () => {
    const svg = "data:image/svg+xml,%3Csvg%3E%3C/svg%3E";
    document.head.innerHTML = `
      <meta property="og:image" content="https://example.com/og.png">
      <link rel="apple-touch-icon" href="/apple.png">
      <link rel="shortcut icon" href="/favicon.ico">
      <link rel="icon" href="${svg}" type="image/svg+xml">
      <link rel="mask-icon" href="/mask.svg">`;

    expect(readPreview()?.icons).toEqual([
      { url: `${origin}/apple.png`, kind: "touch" },
      { url: svg, kind: "favicon" },
      { url: `${origin}/favicon.ico`, kind: "favicon" },
    ]);
  });

  it("keeps the color scheme of scheme-specific icons and drops icons for other media", () => {
    document.head.innerHTML = `
      <meta property="og:image" content="https://example.com/og.png">
      <link rel="icon" href="/light.svg" media="(prefers-color-scheme: light)">
      <link rel="icon" href="/dark.svg" media="(prefers-color-scheme: dark)">
      <link rel="icon" href="/print.png" media="print">`;

    expect(readPreview()?.icons).toEqual([
      { url: `${origin}/apple-touch-icon.png`, kind: "touch" },
      { url: `${origin}/light.svg`, kind: "favicon", scheme: "light" },
      { url: `${origin}/dark.svg`, kind: "favicon", scheme: "dark" },
    ]);
  });

  it("reads the title and description, falling back to the document title and meta description", () => {
    document.head.innerHTML = `
      <meta property="og:image" content="https://example.com/og.png">
      <meta name="description" content="Build
        faster.">`;
    document.title = "  Docs   Home ";

    expect(readPreview()).toMatchObject({ title: "Docs Home", description: "Build faster." });

    document.head.innerHTML = `
      <meta property="og:image" content="https://example.com/og.png">
      <meta property="og:title" content="Example">
      <meta property="og:description" content="${"x".repeat(300)}">`;

    expect(readPreview()).toMatchObject({ title: "Example", description: "x".repeat(200) });
  });

  it("skips share images that are not http URLs", () => {
    document.head.innerHTML = `
      <meta property="og:image" content="javascript:alert(1)">
      <meta name="twitter:image" content="data:image/png;base64,AAAA">`;

    expect(readPreview()).toBeUndefined();
  });
});

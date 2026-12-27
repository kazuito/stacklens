import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { stylingDefinitions } from "./styling";

const UTILITIES = [
  "flex",
  "grid",
  "items-center",
  "justify-between",
  "gap-4",
  "px-4",
  "py-2",
  "mt-8",
  "w-full",
  "h-10",
  "text-sm",
  "font-medium",
  "leading-6",
  "bg-white",
  "border",
  "rounded-lg",
  "shadow-sm",
  "opacity-50",
  "z-10",
  "overflow-hidden",
  "truncate",
  "relative",
  "transition",
  "duration-200",
  "cursor-pointer",
  "w-[37px]",
];
const VARIANTS = ["hover:bg-gray-50", "md:flex", "dark:text-white"];

function renderClasses(classes: string[]) {
  document.body.innerHTML = `<div class="${classes.join(" ")}"></div>`;
}

describe("Tailwind CSS", () => {
  it("is likely from enough utilities and variants", () => {
    renderClasses([...UTILITIES, ...VARIANTS]);

    expect(runAll(stylingDefinitions).libraries.get("tailwind")).toMatchObject({
      confidence: "likely",
    });
  });

  it("needs variants as well as utilities", () => {
    renderClasses([...UTILITIES, VARIANTS[0] ?? ""]);

    expect(runAll(stylingDefinitions).has("tailwind")).toBe(false);
  });

  it("prefers the license header version over the CSS variable range", () => {
    document.body.style.setProperty("--tw-border-style", "solid");

    const finding = runAll(stylingDefinitions, {
      styles: { tailwindHeader: "4.1.11", tailwindV4Rules: true },
    }).libraries.get("tailwind");

    expect(finding).toMatchObject({ version: "4.1.11", confidence: "certain" });
  });

  it.each([
    ["--tw-border-style", "4.x"],
    ["--tw-ring-offset-shadow", "3.x"],
  ])("infers %s as version %s", (variable, version) => {
    document.body.style.setProperty(variable, "0");

    expect(runAll(stylingDefinitions).libraries.get("tailwind")?.version).toBe(version);
  });
});

describe("styled-components", () => {
  it("reads the version from its style tag", () => {
    document.head.innerHTML = '<style data-styled="active" data-styled-version="6.1.13"></style>';

    expect(runAll(stylingDefinitions).libraries.get("styled-components")?.version).toBe("6.1.13");
  });
});

describe("CSS Modules", () => {
  it("is likely from hashed class names", () => {
    renderClasses(["NewsArticles_gridOne__F8YYp", "NewsArticles_gridTwo__b9PQs"]);

    expect(runAll(stylingDefinitions).libraries.get("css-modules")?.confidence).toBe("likely");
  });

  it("ignores numbered BEM elements", () => {
    renderClasses(["homepage_top_stories__top_3", "homepage_top_stories__top_4_and_5"]);

    expect(runAll(stylingDefinitions).has("css-modules")).toBe(false);
  });

  it("ignores numbered SVG export classes", () => {
    renderClasses(["hashtag_landing_page_empty__cls-1", "hashtag_landing_page_error__cls-2"]);

    expect(runAll(stylingDefinitions).libraries.has("css-modules")).toBe(false);
  });

  it("ignores BEM names whose last element has five letters", () => {
    document.body.innerHTML =
      '<button class="splide__toggle__pause"></button><ul class="footer__sitemap__links"></ul>';

    expect(runAll(stylingDefinitions).libraries.has("css-modules")).toBe(false);
  });
});

it("reads Font Awesome's version from its CDN stylesheet", () => {
  document.head.innerHTML =
    '<link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/font-awesome/4.7.0/css/font-awesome.min.css">';
  expect(runAll(stylingDefinitions).libraries.get("font-awesome")).toMatchObject({
    version: "4.7.0",
    confidence: "certain",
  });
});

it("reads Font Awesome's version from the official release CDN", () => {
  document.head.innerHTML =
    '<link rel="stylesheet" href="https://use.fontawesome.com/releases/v5.15.4/css/all.css">';
  expect(runAll(stylingDefinitions).libraries.get("font-awesome")?.version).toBe("5.15.4");
});

it("reports a Font Awesome Kit", () => {
  document.head.innerHTML = '<script src="https://kit.fontawesome.com/0a1b2c3d4e.js"></script>';
  expect(runAll(stylingDefinitions).libraries.get("font-awesome")).toMatchObject({
    confidence: "certain",
    modes: ["Kit"],
  });
});

describe("Bootstrap", () => {
  it("reads Bootstrap 3 from the legacy jQuery plugin", () => {
    const modal = Object.assign(() => {}, {
      noConflict: () => {},
      Constructor: { VERSION: "3.4.1" },
    });
    vi.stubGlobal("jQuery", { fn: { modal } });

    expect(runAll(stylingDefinitions).libraries.get("bootstrap")).toMatchObject({
      version: "3.4.1",
      confidence: "certain",
    });
  });
});

describe("Lucide", () => {
  it.each([
    ["lucide lucide-arrow-right", "certain"],
    ["lucide lucide-ArrowRight", "certain"],
    ["lucide-3d-box lucide", "certain"],
    ["lucide search-icon", "likely"],
    ["lucide lucide-icon", "likely"],
    ["lucide my-lucide-heart", "likely"],
  ])("recognizes SVG classes %s as %s", (classes, confidence) => {
    document.body.innerHTML = `<svg class="${classes}" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>`;
    expect(runAll(stylingDefinitions).libraries.get("lucide")?.confidence).toBe(confidence);
  });

  it("requires both classes on the same SVG regardless of viewBox", () => {
    document.body.innerHTML = '<svg class="lucide"></svg><svg class="lucide-heart"></svg>';
    expect(runAll(stylingDefinitions).libraries.has("lucide")).toBe(false);
    document.querySelector("svg")?.classList.add("lucide-heart");
    expect(runAll(stylingDefinitions).libraries.get("lucide")?.confidence).toBe("certain");
  });

  it("recognizes the browser API before any icons render", () => {
    vi.stubGlobal("lucide", { createIcons: vi.fn(), createElement: vi.fn() });
    expect(runAll(stylingDefinitions).libraries.get("lucide")?.confidence).toBe("certain");
  });

  it("ignores placeholders, unrelated SVGs and incomplete globals", () => {
    vi.stubGlobal("lucide", { createIcons: vi.fn() });
    document.body.innerHTML = `
      <i data-lucide="heart" class="lucide"></i>
      <svg class="lucide" viewBox="0 0 16 16"></svg>
      <svg class="iconify iconify--lucide" viewBox="0 0 24 24"></svg>`;
    expect(runAll(stylingDefinitions).libraries.has("lucide")).toBe(false);
  });
});

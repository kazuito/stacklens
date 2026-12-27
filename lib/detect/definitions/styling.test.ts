import { describe, expect, it, onTestFinished, vi } from "vitest";
import { runAll } from "@/test/context";
import { component, renderTree } from "@/test/react-fiber";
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

describe("icon providers", () => {
  it("requires all six Phosphor weights on the same IconBase component", () => {
    const weights = new Map(
      ["bold", "duotone", "fill", "light", "regular", "thin"].map((key) => [key, {}]),
    );
    const partial = new Map(weights);
    partial.delete("duotone");
    renderTree([
      component({ displayName: "IconBase" }, { weights: partial }),
      component({ displayName: "Other" }, { weights }),
    ]);
    expect(runAll(stylingDefinitions).libraries.has("phosphor-icons")).toBe(false);
    partial.set("duotone", {});
    expect(runAll(stylingDefinitions).libraries.get("phosphor-icons")?.confidence).toBe("certain");
  });

  it("recognizes Hugeicons even with no SVG classes", () => {
    renderTree([component({ displayName: "HugeiconsIcon" })]);
    expect(runAll(stylingDefinitions).libraries.get("hugeicons")?.confidence).toBe("certain");
  });

  it.each([
    ["feather feather-arrow-up-right", "feather-icons"],
    ["octicon-mark-github octicon", "octicons"],
    ["tabler-icon tabler-icon-star-filled", "tabler-icons"],
    ["icon-tabler icon-tabler-outline icon-tabler-3d-cube-sphere", "tabler-icons"],
    ["iconify--hugeicons iconify", "iconify"],
    ["iconify iconify--lucide", "iconify"],
  ])("recognizes only the renderer for %s", (classes, id) => {
    document.body.innerHTML = `<svg class="${classes}" viewBox="0 0 24 24"></svg>`;
    expect([...runAll(stylingDefinitions).libraries.keys()]).toEqual([id]);
  });

  it("requires both Feather browser methods", () => {
    vi.stubGlobal("feather", { replace: vi.fn() });
    expect(runAll(stylingDefinitions).libraries.has("feather-icons")).toBe(false);
    vi.stubGlobal("feather", { replace: vi.fn(), toSvg: vi.fn() });
    expect(runAll(stylingDefinitions).libraries.get("feather-icons")?.confidence).toBe("certain");
  });

  it("treats Remix Icon SVG markup as likely", () => {
    document.body.innerHTML = '<svg class="remixicon" viewBox="0 0 24 24"></svg>';
    expect(runAll(stylingDefinitions).libraries.get("remix-icon")?.confidence).toBe("likely");
  });

  it("ignores split tokens, unrelated markup and unregistered Boxicons", () => {
    document.body.innerHTML = `
      <svg class="feather octicon"></svg><svg class="feather-heart octicon-star"></svg>
      <span class="feather feather-heart"></span><i class="ri-home-line"></i>
      <svg class="remixicon" viewBox="0 0 16 16"></svg><box-icon name="home"></box-icon>`;
    expect(runAll(stylingDefinitions).libraries.size).toBe(0);
    class BoxIcon extends HTMLElement {}
    vi.spyOn(customElements, "get").mockImplementation((name) =>
      name === "box-icon" ? BoxIcon : undefined,
    );
    expect(runAll(stylingDefinitions).libraries.has("boxicons")).toBe(false);
    Object.assign(BoxIcon, { getIconSvg: vi.fn() });
    expect(runAll(stylingDefinitions).libraries.get("boxicons")?.confidence).toBe("certain");
  });

  it("recognizes Iconify mask and background spans only after rendering", () => {
    document.body.innerHTML = '<span class="iconify iconify--mdi"></span>';
    expect(runAll(stylingDefinitions).libraries.has("iconify")).toBe(false);
    document
      .querySelector("span")
      ?.setAttribute("style", "--svg: url(data:image/svg+xml,...); mask-image: var(--svg)");
    expect(runAll(stylingDefinitions).libraries.has("iconify")).toBe(true);
  });

  it("recognizes the registered Iconify web component", () => {
    vi.spyOn(customElements, "get").mockImplementation((name) =>
      name === "iconify-icon" ? class extends HTMLElement {} : undefined,
    );
    expect(runAll(stylingDefinitions).libraries.has("iconify")).toBe(true);
  });

  it.each([
    ["remixicon", "remix-icon"],
    ["boxicons", "boxicons"],
    ["boxicons-filled", "boxicons"],
    ["boxicons-brands", "boxicons"],
    ["Material Icons", "material-icons"],
    ["Material Icons Outlined", "material-icons"],
    ["Material Icons Round", "material-icons"],
    ["Material Icons Sharp", "material-icons"],
    ["Material Icons Two Tone", "material-icons"],
    ["Material Symbols Outlined", "material-symbols"],
    ["Material Symbols Rounded", "material-symbols"],
    ["Material Symbols Sharp", "material-symbols"],
    ["Material Design Icons", "material-design-icons"],
    ["primeicons", "primeicons"],
    ["devicon", "devicon"],
    ["hgi-stroke-rounded", "hugeicons"],
    ["hugeicons-stroke-rounded", "hugeicons"],
    ["tabler-icons", "tabler-icons"],
    ["tabler-icons-filled", "tabler-icons"],
    ["tabler-icons-outline", "tabler-icons"],
    ["tabler-icons-200", "tabler-icons"],
    ["tabler-icons-200-outline", "tabler-icons"],
    ["tabler-icons-300", "tabler-icons"],
    ["tabler-icons-300-outline", "tabler-icons"],
    ['"Phosphor-Bold"', "phosphor-icons"],
    ["Phosphor", "phosphor-icons"],
  ])("requires the %s font to have loaded", (family, id) => {
    const face = { family, status: "unloaded" };
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: new Set([face, { family: `${family.replaceAll('"', "")}-other`, status: "loaded" }]),
    });
    onTestFinished(() => {
      Reflect.deleteProperty(document, "fonts");
    });
    expect(runAll(stylingDefinitions).libraries.has(id)).toBe(false);
    face.status = "loaded";
    expect([...runAll(stylingDefinitions).libraries.keys()]).toEqual([id]);
    expect(runAll(stylingDefinitions).libraries.get(id)?.confidence).toBe("certain");
  });

  it("ignores generic SVGs, unregistered tags, and split classes", () => {
    document.body.innerHTML = `
      <svg data-slot="icon" viewBox="0 0 24 24"></svg><svg viewBox="0 0 256 256"></svg>
      <svg class="tabler-icon iconify"></svg><svg class="tabler-icon-x iconify--mdi"></svg>
      <svg class="icon-tabler icon-tabler-filled"></svg><iconify-icon icon="mdi:home"></iconify-icon>
      <i class="ti ti-home"></i><i class="ph ph-heart"></i>`;
    renderTree([component({ displayName: "IconBase" })]);
    expect(runAll(stylingDefinitions).libraries.size).toBe(0);
  });
});

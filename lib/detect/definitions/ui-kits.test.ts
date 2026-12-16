import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { uiKitDefinitions } from "./ui-kits";

const detect = () => runAll(uiKitDefinitions).libraries;

describe("UI kits", () => {
  it.each([
    ["google-fonts", "https://fonts.googleapis.com/css2?family=Example"],
    ["google-fonts", "https://fonts.googleapis.com/icon?family=Material+Icons"],
    [
      "bootstrap-icons",
      "https://cdnjs.cloudflare.com/ajax/libs/bootstrap-icons/1.11.3/font/bootstrap-icons.min.css",
    ],
    ["bunny-fonts", "https://fonts.bunny.net/css?family=example"],
    ["adobe-fonts", "https://use.typekit.net/abc1234.css"],
    [
      "bootstrap-icons",
      "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.1/font/bootstrap-icons.min.css",
    ],
  ])("matches a %s stylesheet and keeps its parameters private", (id, url) => {
    document.head.innerHTML = `<link rel="stylesheet" href="${url}">`;
    expect(detect().get(id)).toMatchObject({
      confidence: "certain",
      evidence: [{ kind: "check" }],
    });
  });
  it("finds fonts imported by a stylesheet, but not those fetched by scripts", () => {
    const entry = (name: string, initiatorType: string) =>
      ({ name, initiatorType }) as PerformanceResourceTiming;
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      entry("https://fonts.googleapis.com/css2?family=Example", "css"),
      entry("https://fonts.bunny.net/css?family=example", "fetch"),
    ]);
    expect([...detect().keys()]).toEqual(["google-fonts"]);
  });
  it("reads the version from Shoelace's element classes", () => {
    vi.spyOn(customElements, "get").mockImplementation((tag) =>
      tag === "sl-icon"
        ? (Object.assign(() => {}, { version: "2.20.1" }) as unknown as CustomElementConstructor)
        : undefined,
    );
    expect(detect().get("shoelace")).toMatchObject({ version: "2.20.1", confidence: "certain" });
  });
  it("rejects preconnects, lookalike hosts and redirects", () => {
    document.head.innerHTML = `<link rel="preconnect" href="https://fonts.googleapis.com/css2">
    <link rel="stylesheet" href="https://fonts.bunny.net.evil.test/css">
    <link rel="stylesheet" href="https://example.org/?next=https://use.typekit.net/kit.css">`;
    expect(detect().size).toBe(0);
  });
  it.each([
    ["animate-css", '<div class="animate__animated animate__bounce"></div>'],
    ["ionicons", '<ion-icon name="heart"></ion-icon>'],
    ["naive-ui", '<style cssr-id="n-button"></style>'],
    ["arco-design", '<div class="arco-btn arco-btn-primary"></div>'],
    ["shoelace", "<sl-button></sl-button>"],
    ["web-awesome", "<wa-button></wa-button>"],
    ["govuk-frontend", '<div class="govuk-frontend-supported"></div>'],
    ["mudblazor", '<script src="/_content/MudBlazor/MudBlazor.min.js"></script>'],
    ["mudblazor", '<script src="/_content/MudBlazor/MudBlazor.min.a1b2c3d4e5.js"></script>'],
  ])("recognizes %s markup", (id, html) => {
    document.body.innerHTML = html;
    expect([...detect().keys()]).toEqual([id]);
  });
  it("requires Angular for Material class heuristics", () => {
    document.body.innerHTML = '<button class="mat-mdc-button mat-mdc-outlined-button"></button>';
    expect(detect().size).toBe(0);
    document.body.setAttribute("ng-version", "18.1.2");
    expect(runAll().libraries.get("angular-material")?.confidence).toBe("likely");
  });
  it("recognizes both HeroUI color tokens under the same prefix", () => {
    document.documentElement.style.setProperty("--heroui-primary", "blue");
    expect(detect().has("heroui")).toBe(false);
    document.documentElement.style.setProperty("--heroui-background", "white");
    expect(detect().has("heroui")).toBe(true);
  });
  it.each([
    ["material-design-lite", "componentHandler", { upgradeElement: vi.fn(), upgradeDom: vi.fn() }],
    ["flowbite", "FlowbiteInstances", { getInstances: vi.fn(), getInstance: vi.fn() }],
    ["flowbite", "initFlowbite", vi.fn()],
    ["materialize", "Materialize", { toast: vi.fn(), updateTextFields: vi.fn() }],
    ["preline", "HSStaticMethods", { autoInit: vi.fn() }],
    ["uswds", "uswdsPresent", true],
    ["devextreme", "DevExpress", { _DEVEXTREME_BUNDLE_INITIALIZED: true }],
  ] as const)("checks %s APIs", (id, key, value) => {
    vi.stubGlobal(key, value);
    expect([...detect().keys()]).toEqual([id]);
  });
  it.each([
    ["uikit", "UIkit", { version: "3.1.2" }],
    ["naive-ui", "naive", { version: "3.1.2", create: vi.fn(), useMessage: vi.fn() }],
    ["govuk-frontend", "GOVUKFrontend", { version: "3.1.2", initAll: vi.fn() }],
    ["devextreme", "DevExpress", { VERSION: "3.1.2", _DEVEXTREME_BUNDLE_INITIALIZED: true }],
    ["kendo-ui", "kendo", { version: "3.1.2" }],
    ["layui", "layui", { v: "3.1.2" }],
    ["materialize", "M", { version: "3.1.2", AutoInit: vi.fn(), Modal: { init: vi.fn() } }],
    ["vant", "vant", { version: "3.1.2" }],
  ] as const)("reads %s versions", (id, key, value) => {
    vi.stubGlobal(key, value);
    expect(detect().get(id)?.version).toBe("3.1.2");
  });
  it("ignores other M globals and malformed version numbers", () => {
    vi.stubGlobal("M", { version: "1.2.3" });
    vi.stubGlobal("UIkit", { version: "version 1" });
    vi.stubGlobal("DevExpress", { VERSION: "24.1.6" });
    vi.stubGlobal("GOVUKFrontend", { version: "5.7.1" });
    vi.stubGlobal("naive", { version: "2.41.0" });
    expect(detect().size).toBe(0);
  });
});

import { describe, expect, it, vi } from "vitest";
import { htmlResponse, stubFetch } from "@/test/fetch";
import { component, provider, react19FiberRoot, renderTree } from "@/test/react-fiber";
import { detect } from "./index";

const ssrHtml = `<body><div id="__next"><h1>${"Docs ".repeat(60)}</h1></div><script>(self.__next_f=self.__next_f||[]).push([0])</script></body>`;

describe("detect", () => {
  it("reports a Next.js App Router page with Tailwind 4", async () => {
    stubFetch({ [location.href]: () => htmlResponse(ssrHtml, { "x-nextjs-prerender": "1" }) });
    document.head.innerHTML = "<style>/*! tailwindcss v4.1.11 | MIT License */</style>";
    document.title = "Docs";
    vi.stubGlobal("__next_f", []);
    vi.stubGlobal("next", { version: "15.3.0", appDir: true });
    renderTree(
      [provider({ theme: "dark" }, [component({ displayName: "Layout" })])],
      react19FiberRoot,
    );

    const report = await detect();

    expect(report).toMatchObject({
      url: location.href,
      title: "Docs",
      rendering: { verdict: "server", timing: "build" },
    });
    expect(new Date(report.scannedAt).toISOString()).toBe(report.scannedAt);
    expect(report.durationMs).toBeGreaterThanOrEqual(0);
    expect(report.timings.map(({ phase }) => phase).sort()).toEqual([
      "css-rules",
      "detectors",
      "dom",
      "html-download",
      "html-response",
      "react",
      "rendering",
    ]);
    expect(report.frameworks).toEqual(
      expect.arrayContaining([
        {
          id: "react",
          name: "React",
          role: "runtime",
          version: "19+",
          modes: ["createRoot / hydrateRoot"],
          confidence: "certain",
          evidence: [
            { kind: "check", label: "React root container" },
            { kind: "check", label: "Shape of the React root", version: "19+" },
          ],
        },
        {
          id: "next",
          name: "Next.js",
          role: "meta",
          version: "15.3.0",
          modes: ["App Router", "Prerendered"],
          confidence: "certain",
          evidence: [
            { kind: "check", label: "App Router flight data (self.__next_f)" },
            { kind: "global", path: "next.version", version: "15.3.0" },
          ],
        },
      ]),
    );
    expect(report.libraries).toContainEqual({
      id: "tailwind",
      name: "Tailwind CSS",
      category: "styling",
      version: "4.1.11",
      modes: [],
      confidence: "certain",
      evidence: [
        {
          kind: "check",
          label: "Tailwind header comment in the stylesheet",
          version: "4.1.11",
        },
      ],
    });
  });

  it("returns a serializable report", async () => {
    stubFetch();
    renderTree([]);

    const report = await detect();

    expect(JSON.parse(JSON.stringify(report))).toEqual(report);
  });

  it("reports an empty stack when nothing is found", async () => {
    stubFetch();
    document.body.innerHTML = "<p>Plain page</p>";

    await expect(detect()).resolves.toMatchObject({
      frameworks: [],
      libraries: [],
      rendering: { verdict: "unknown", signals: [] },
    });
  });

  it("matches a later generator without reporting plugin metadata", async () => {
    stubFetch({ [location.href]: () => htmlResponse("<body></body>") });
    document.head.innerHTML =
      '<meta name="generator" content="speculation-rules 1.7.0"><meta name="Generator" content="WordPress 6.8.2">';
    const report = await detect();
    expect(report.frameworks).toContainEqual(
      expect.objectContaining({ id: "wordpress", version: "6.8.2" }),
    );
    expect(report.libraries).toEqual([]);
  });

  it("ignores plugin-only generator tags", async () => {
    stubFetch({ [location.href]: () => htmlResponse("<body></body>") });
    document.head.innerHTML = '<meta name="generator" content="speculation-rules 1.7.0">';
    expect((await detect()).libraries).toEqual([]);
  });

  it("ignores any other generator on a WordPress page", async () => {
    stubFetch({ [location.href]: () => htmlResponse("<body></body>") });
    document.head.innerHTML =
      '<meta name="generator" content="performance-lab 4.2.0; plugins: "><link rel="https://api.w.org/" href="/wp-json/">';
    const report = await detect();
    expect(report.frameworks.map(({ id }) => id)).toEqual(["wordpress"]);
    expect(report.libraries).toEqual([]);
  });

  it("keeps a generator whose name only starts like a detected library", async () => {
    stubFetch();
    vi.stubGlobal("Prism", { highlight: vi.fn(), highlightElement: vi.fn() });
    document.head.innerHTML =
      '<meta name="generator" content="Prismatic 1.2.3: https://example.org/">';
    expect((await detect()).libraries).toContainEqual(
      expect.objectContaining({ id: "generator", name: "Prismatic", version: "1.2.3" }),
    );
  });

  it("falls back to the generator meta tag", async () => {
    stubFetch();
    document.head.innerHTML = '<meta name="generator" content="ExampleGen 0.140.2">';

    const report = await detect();

    expect(report.libraries).toContainEqual({
      id: "generator",
      name: "ExampleGen",
      category: "other",
      version: "0.140.2",
      modes: [],
      confidence: "certain",
      evidence: [
        { kind: "meta", name: "generator", content: "ExampleGen 0.140.2", version: "0.140.2" },
      ],
    });
  });

  it("normalizes generator names that use a hyphen before their version", async () => {
    stubFetch();
    document.head.innerHTML = '<meta name="generator" content="zensical-0.0.67">';

    expect((await detect()).libraries).toContainEqual(
      expect.objectContaining({ id: "generator", name: "zensical", version: "0.0.67" }),
    );
  });

  it("skips the generator when a detected framework already names it", async () => {
    stubFetch();
    document.head.innerHTML = '<meta name="generator" content="Gatsby 5.13.7">';
    document.body.innerHTML = '<div id="___gatsby"></div>';

    const report = await detect();

    expect(report.frameworks).toContainEqual(
      expect.objectContaining({ id: "gatsby", version: "5.13.7" }),
    );
    expect(report.libraries.find((finding) => finding.id === "generator")).toBeUndefined();
  });

  it("skips the generator when a framework was found from it", async () => {
    stubFetch();
    document.head.innerHTML = '<meta name="generator" content="HubSpot">';

    const report = await detect();

    expect(report.frameworks.map(({ id }) => id)).toContain("hubspot-cms");
    expect(report.libraries.find((finding) => finding.id === "generator")).toBeUndefined();
  });

  it("names the servers even when the page is an error response", async () => {
    stubFetch({
      [location.href]: () =>
        new Response("", { status: 404, headers: { server: "Vercel", "x-vercel-id": "kix1::a" } }),
    });

    const report = await detect();

    expect(report.servers).toEqual([
      {
        id: "vercel",
        name: "Vercel",
        tier: "platform",
        version: undefined,
        modes: [],
        confidence: "certain",
        evidence: [
          { kind: "header", name: "x-vercel-id" },
          { kind: "header", name: "server", value: "Vercel" },
        ],
      },
    ]);
    expect(report.libraries).toEqual([]);
  });

  it("still detects the stack when the page's fetch returns a lookalike response", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: true, headers: { server: "nginx" } }));
    vi.stubGlobal("__next_f", []);
    vi.stubGlobal("next", { version: "15.3.0", appDir: true });

    const report = await detect();

    expect(report.frameworks.map(({ id }) => id)).toContain("next");
    expect(report.servers.map(({ id }) => id)).toEqual(["nginx"]);
  });

  it("reports the HTTP version of the page load only when the timing names one", async () => {
    stubFetch();
    const entries = vi.spyOn(performance, "getEntriesByType");
    entries.mockReturnValue([{ nextHopProtocol: "h2" } as PerformanceNavigationTiming]);
    expect((await detect()).protocol).toBe("HTTP/2");

    entries.mockReturnValue([{ nextHopProtocol: "" } as PerformanceNavigationTiming]);
    expect(await detect()).not.toHaveProperty("protocol");
  });
});

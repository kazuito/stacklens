import { describe, expect, it } from "vitest";
import { framework, library, report, server } from "@/test/report";
import { reportToMarkdown } from "./markdown";

describe("reportToMarkdown", () => {
  it("renders frameworks by role and libraries grouped by category", () => {
    const markdown = reportToMarkdown(
      report({
        frameworks: [
          framework({
            id: "react",
            name: "React",
            version: "19+",
            modes: ["createRoot / hydrateRoot"],
          }),
          framework({
            id: "next",
            name: "Next.js",
            role: "meta",
            version: "15.3.0",
            modes: ["App Router"],
            evidence: [
              { kind: "global", path: "__NEXT_DATA__" },
              { kind: "global", path: "next.version", version: "15.3.0" },
            ],
          }),
        ],
        libraries: [
          library({ id: "gtm", name: "Google Tag Manager", category: "analytics" }),
          library({ id: "tailwind", name: "Tailwind CSS", category: "styling", version: "4.1.11" }),
          library({
            id: "css-modules",
            name: "CSS Modules",
            category: "styling",
            confidence: "likely",
            evidence: [{ kind: "className", tokens: ["Button_root__a1B2c"], likely: true }],
          }),
        ],
      }),
    );

    expect(markdown).toBe(
      [
        "# Frontend stack of example.com",
        "",
        "- URL: https://example.com/docs",
        "- Title: Example Docs",
        "- Rendering: Server-rendered (SSR / SSG)",
        "  - 95% of the visible text (1,150 of 1,200 characters) was already in the initial HTML.",
        "- Scanned: 2026-01-01T00:00:00.000Z by StackLens",
        "",
        "## Frameworks",
        "",
        "- **Next.js** 15.3.0 (meta-framework, App Router)",
        "  - Global `window.__NEXT_DATA__`",
        "  - Global `window.next.version` (version 15.3.0)",
        "- **React** 19+ (runtime, createRoot / hydrateRoot)",
        "",
        "## Libraries",
        "",
        "### Styling",
        "",
        "- **Tailwind CSS** 4.1.11",
        "- **CSS Modules** (likely)",
        "  - Class `Button_root__a1B2c` (heuristic)",
        "",
        "### Analytics",
        "",
        "- **Google Tag Manager**",
        "",
        "Versions shown as ranges (e.g. `19+`, `5.x`) are inferred. Items marked likely come from heuristics.",
        "",
      ].join("\n"),
    );
  });

  it("says when nothing was detected and omits empty fields", () => {
    const markdown = reportToMarkdown(
      report({ title: "", rendering: { verdict: "unknown", signals: [] } }),
    );

    expect(markdown).toContain("## Frameworks\n\nNone detected\n");
    expect(markdown).toContain("- Rendering: Unknown\n");
    expect(markdown).not.toContain("- Title:");
    expect(markdown).not.toContain("## Libraries");
  });

  it("notes when the page may be ISR without claiming it was built at build time", () => {
    const markdown = reportToMarkdown(
      report({
        rendering: {
          verdict: "server",
          timing: "build",
          signals: [
            {
              type: "framework",
              framework: "Next.js",
              mode: "build",
              source: "getStaticProps",
              mayRevalidate: true,
            },
          ],
        },
      }),
    );

    expect(markdown).toContain(
      "- Rendering: Prerendered (SSG)\n  - Next.js prerendered this page (getStaticProps). It may be ISR.\n",
    );
  });

  it("lists servers apart from libraries and leaves the section out when there are none", () => {
    const markdown = reportToMarkdown(
      report({
        servers: [
          server({ id: "cloudflare", name: "Cloudflare", tier: "cdn", confidence: "likely" }),
          server({ id: "varnish", name: "Varnish", tier: "proxy" }),
          server({
            id: "nginx",
            name: "nginx",
            tier: "server",
            version: "1.31.8",
            evidence: [
              { kind: "header", name: "server", value: "nginx/1.31.8", version: "1.31.8" },
            ],
          }),
        ],
      }),
    );

    expect(markdown).toContain(
      "## Served by\n\n- **Cloudflare** (CDN, likely)\n- **Varnish** (proxy)\n- **nginx** 1.31.8 (web server)\n  - Response header `server: nginx/1.31.8` (version 1.31.8)\n",
    );
    expect(markdown).not.toContain("## Libraries");
    expect(reportToMarkdown(report())).not.toContain("## Served by");
  });

  it("names the HTTP version only when the page timing gave one", () => {
    expect(reportToMarkdown(report({ protocol: "HTTP/3" }))).toContain(
      "- HTTP version: HTTP/3\n- Scanned:",
    );
    expect(reportToMarkdown(report())).not.toContain("HTTP version");
  });
});

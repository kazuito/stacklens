import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { library, report } from "@/test/report";
import { feedbackUrl } from "./feedback";

function parse(url: string) {
  const parsed = new URL(url);
  return {
    base: `${parsed.origin}${parsed.pathname}`,
    title: parsed.searchParams.get("title"),
    body: parsed.searchParams.get("body") ?? "",
  };
}

describe("feedbackUrl", () => {
  beforeEach(() => {
    vi.spyOn(fakeBrowser.runtime, "getManifest").mockReturnValue({
      manifest_version: 3,
      name: "StackLens",
      version: "1.2.3",
    });
  });

  it("opens a blank issue with the environment when there is no report", () => {
    const { base, title, body } = parse(feedbackUrl());

    expect(base).toBe("https://github.com/kazuito/stacklens/issues/new");
    expect(title).toBeNull();
    expect(body).toContain("## What happened");
    expect(body).toContain("- StackLens 1.2.3");
    expect(body).toContain(`- ${navigator.userAgent}`);
  });

  it("prefills the title and the scan result", () => {
    const { title, body } = parse(feedbackUrl(report()));

    expect(title).toBe("Detection on example.com: ");
    expect(body).toContain("<details><summary>Scan result</summary>");
    expect(body).toContain("# Frontend stack of example.com");
  });

  it("leaves the scan result out when the URL would be too long", () => {
    const libraries = Array.from({ length: 300 }, (_, i) =>
      library({ id: `lib-${i}`, name: `Library number ${i}` }),
    );

    const url = feedbackUrl(report({ libraries }));
    const { title, body } = parse(url);

    expect(url.length).toBeLessThanOrEqual(7000);
    expect(title).toBe("Detection on example.com: ");
    expect(body).toContain("- Page: https://example.com/docs");
    expect(body).not.toContain("Scan result");
  });
});

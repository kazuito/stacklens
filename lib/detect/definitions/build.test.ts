import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { buildDefinitions } from "./build";

type Chunk = [string[], unknown, ((require: unknown) => void)?];

/** Mirrors webpack 5's JSONP callback, which runs a chunk's runtime only for ids it has not installed */
function chunkGlobal(require: { p?: string; ruid?: string }) {
  const installed = new Set<string>();
  const chunks: unknown[] = [];
  chunks.push = (...items: unknown[]) => {
    for (const [ids, , runtime] of items as Chunk[]) {
      if (ids.every((id) => installed.has(id))) continue;
      for (const id of ids) installed.add(id);
      runtime?.(require);
    }
    return Array.prototype.push.apply(chunks, items);
  };
  return chunks;
}

function detectBuild() {
  return runAll(buildDefinitions).libraries;
}

describe("webpack and Rspack", () => {
  it("ignores names with no installed chunk runtime", () => {
    vi.stubGlobal("webpackChunkPlaceholder", []);
    vi.stubGlobal("rspackChunkPlaceholder", { push: () => {} });

    expect(detectBuild().size).toBe(0);
  });

  it.each([
    "webpackChunkConcertAds",
    "webpackChunk_marfeel_marfeel_sdk",
    "webpackChunk:NRBA-1.314.0.PROD",
    "webpackChunk_osano_cmp_consent_manager",
    "webpackChunk_termly_web_resource_blocker",
    "webpackChunk_segment_analytics_next",
    "webpackJsonpPFJukebox",
  ])("marks the known third-party runtime %s as a widget", (key) => {
    vi.stubGlobal(key, chunkGlobal({ p: "" }));

    expect(detectBuild().get("webpack")).toMatchObject({ confidence: "likely", modes: ["Widget"] });
  });

  it("reads the Rspack version from a first-party runtime", () => {
    vi.stubGlobal("webpackChunkapp", chunkGlobal({ p: "/static/", ruid: "bundler=rspack@1.7.3" }));

    const libraries = detectBuild();
    expect(libraries.get("rspack")).toMatchObject({ version: "1.7.3", confidence: "certain" });
    expect(libraries.has("webpack")).toBe(false);
  });

  it("ignores widget runtimes from another site when the page has its own", () => {
    vi.stubGlobal("webpackChunkmain", chunkGlobal({ p: "/assets/" }));
    vi.stubGlobal(
      "webpackChunk_widget",
      chunkGlobal({ p: "https://static.widget-vendor.com/js/", ruid: "bundler=rspack@1.7.3" }),
    );

    const libraries = detectBuild();
    expect(libraries.get("webpack")?.confidence).toBe("certain");
    expect(libraries.has("rspack")).toBe(false);
  });

  it("gives the same answer on a rescan", () => {
    vi.stubGlobal("rspackChunk_checkout", chunkGlobal({ p: "https://static.widget-vendor.com/" }));

    detectBuild();
    expect(detectBuild().get("rspack")?.confidence).toBe("likely");
  });

  it("attributes a generically named destination runtime to Segment only on its CDN", () => {
    vi.stubGlobal(
      "webpackChunkDestination",
      chunkGlobal({ p: "https://cdn.segment.com/next-integrations/actions/" }),
    );
    expect(detectBuild().get("webpack")).toMatchObject({ confidence: "likely", modes: ["Widget"] });

    vi.stubGlobal("webpackChunkDestination", chunkGlobal({ p: "/assets/" }));
    expect(detectBuild().get("webpack")).toMatchObject({ confidence: "certain", modes: [] });
  });

  it("labels JW Player and Stripe runtimes as widgets even with a relative public path", () => {
    vi.stubGlobal("rspackChunkjwplayer", chunkGlobal({ p: "" }));
    vi.stubGlobal("webpackChunkStripeJSouter", chunkGlobal({ p: "" }));

    const libraries = detectBuild();
    expect(libraries.get("rspack")).toMatchObject({ confidence: "likely", modes: ["Widget"] });
    expect(libraries.get("webpack")).toMatchObject({ confidence: "likely", modes: ["Widget"] });
  });

  it("treats a sibling CDN subdomain as first-party", () => {
    (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
      "https://www.shop.co.uk/",
    );
    vi.stubGlobal("webpackChunkmain", chunkGlobal({ p: "https://static.shop.co.uk/" }));

    expect(detectBuild().get("webpack")?.confidence).toBe("certain");
  });

  it("keeps a separate CDN with an unattributed runtime as likely", () => {
    document.head.innerHTML = [1, 2, 3]
      .map((n) => `<script src="https://assets.guim.co.uk/${n}.js"></script>`)
      .join("");
    vi.stubGlobal("webpackChunkdcr", chunkGlobal({ p: "https://assets.guim.co.uk/assets/" }));

    expect(detectBuild().get("webpack")?.confidence).toBe("likely");
  });

  it("does not promote a widget that serves more scripts than the page", () => {
    document.head.innerHTML = [1, 2, 3]
      .map((n) => `<script src="https://static.klaviyo.com/onsite/js/${n}.js"></script>`)
      .join("");
    vi.stubGlobal("webpackChunkmoma_go", chunkGlobal({ p: "" }));
    vi.stubGlobal(
      "webpackChunk_klaviyo_onsite_modules",
      chunkGlobal({ p: "https://static.klaviyo.com/onsite/js/", ruid: "bundler=rspack@1.7.3" }),
    );

    const libraries = detectBuild();
    expect(libraries.get("webpack")?.confidence).toBe("certain");
    expect(libraries.has("rspack")).toBe(false);
  });

  it("does not take a widget for the CDN while the page serves more scripts itself", () => {
    document.head.innerHTML = [
      ...[1, 2, 3].map((n) => `<script src="/js/${n}.js"></script>`),
      ...[1, 2].map((n) => `<script src="https://static.klaviyo.com/onsite/${n}.js"></script>`),
    ].join("");
    vi.stubGlobal(
      "webpackChunk_klaviyo",
      chunkGlobal({ p: "https://static.klaviyo.com/onsite/js/", ruid: "bundler=rspack@1.7.3" }),
    );

    expect(detectBuild().get("rspack")?.confidence).toBe("likely");
  });

  it("only calls it likely when every runtime comes from another site", () => {
    vi.stubGlobal("rspackChunk_checkout", chunkGlobal({ p: "https://static.widget-vendor.com/" }));

    const rspack = detectBuild().get("rspack");
    expect(rspack?.confidence).toBe("likely");
    expect(rspack?.version).toBeUndefined();
  });
});

describe("Vite", () => {
  it("identifies the Vite build behind a verified VitePress site", () => {
    document.head.innerHTML = '<meta name="generator" content="VitePress v1.6.4">';
    expect(runAll().libraries.get("vite")?.confidence).toBe("certain");
  });

  it("does not mistake a hyphenated file name for a content hash", () => {
    document.head.innerHTML =
      '<script type="module" src="/cdn/shop/assets/standard-product-carousel.js"></script>';

    expect(detectBuild().has("vite")).toBe(false);
  });

  it("ignores module scripts from another site", () => {
    document.head.innerHTML = [
      '<script src="/cdn/shop/theme.js"></script>',
      '<script src="/cdn/shop/cart.js"></script>',
      '<script type="module" src="https://widget.azurefd.net/assets/index-Dtw1gOXs.js"></script>',
    ].join("");

    expect(detectBuild().has("vite")).toBe(false);
  });

  it("is likely from hashed module assets", () => {
    document.head.innerHTML = '<script type="module" src="/assets/index-C64GU6af.js"></script>';

    expect(detectBuild().get("vite")?.confidence).toBe("likely");
  });
});

it("labels the Qualified Rspack runtime as a widget", () => {
  vi.stubGlobal("rspackChunkfireball", chunkGlobal({ p: "" }));
  expect(detectBuild().get("rspack")).toMatchObject({ confidence: "likely", modes: ["Widget"] });
});

it("detects a Next.js deployment's named Turbopack runtime", () => {
  vi.stubGlobal("TURBOPACK_remote_chunk_loading_global_vercel-marketing", []);
  expect(detectBuild().get("turbopack")).toMatchObject({ confidence: "certain" });
});

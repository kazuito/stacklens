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
    "webpackJsonp_name_Integration",
    "webpackChunk_segment_analytics_signals",
    "webpackChunkvector_pixel",
    "webpackChunkom_api_js",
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

describe("embedded runtimes", () => {
  it("treats Segment destinations proxied through the page's own domain as a widget", () => {
    vi.stubGlobal(
      "webpackChunkDestination",
      chunkGlobal({ p: `${location.origin}/next-integrations/actions/hubspot-web/../` }),
    );

    expect(detectBuild().get("webpack")).toMatchObject({ confidence: "likely", modes: ["Widget"] });
  });

  it.each(["rspackChunk_clerk_clerk_js", "rspackChunk_clerk_ui"])(
    "marks Clerk's runtime %s as a widget",
    (key) => {
      vi.stubGlobal(key, chunkGlobal({ p: `${location.origin}/npm/` }));

      expect(detectBuild().get("rspack")).toMatchObject({
        confidence: "likely",
        modes: ["Widget"],
      });
    },
  );
});

describe("Parcel", () => {
  it.each([
    "https://marketo.clearbit.com/assets/v1/marketo/forms.js",
    "https://x.clearbitjs.com/v1/pk_a66b9ed76e62c713c06aab39/forms.js?page_path=%2F",
  ])("marks parcelRequire as a widget when %s is loaded", (src) => {
    document.head.innerHTML = `<script src="${src}"></script>`;
    vi.stubGlobal("parcelRequire", () => {});

    expect(detectBuild().get("parcel")).toMatchObject({ confidence: "likely", modes: ["Widget"] });
  });

  it("keeps parcelRequire on a page that only loads Clearbit's tags", () => {
    vi.stubGlobal("parcelRequire", () => {});
    vi.stubGlobal("ClearbitForms", {});

    expect(detectBuild().get("parcel")?.confidence).toBe("certain");
  });

  it.each([
    ["parcelRequirecb08", "UC_UI"],
    ["parcelRequireb775", "AdobeDX"],
  ])("marks %s as a widget when %s ships it", (key, owner) => {
    vi.stubGlobal(key, () => {});
    vi.stubGlobal(owner, {});

    expect(detectBuild().get("parcel")).toMatchObject({ confidence: "likely", modes: ["Widget"] });
  });

  it("keeps a named runtime of the page next to Clearbit's forms", () => {
    document.head.innerHTML =
      '<script src="https://marketo.clearbit.com/assets/v1/marketo/forms.js"></script>';
    vi.stubGlobal("parcelRequire", () => {});
    vi.stubGlobal("parcelRequire34b5", () => {});

    expect(detectBuild().get("parcel")).toMatchObject({ confidence: "certain", modes: [] });
  });

  it("keeps a runtime of the page next to a widget's", () => {
    vi.stubGlobal("parcelRequirecb08", () => {});
    vi.stubGlobal("UC_UI", {});
    vi.stubGlobal("parcelRequire34b5", () => {});

    expect(detectBuild().get("parcel")).toMatchObject({ confidence: "certain", modes: [] });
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

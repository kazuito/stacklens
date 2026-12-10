import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { analyticsDefinitions } from "./analytics";

const observedScriptSignatures = [
  ["marfeel", "https://sdk.mrf.io/statics/marfeel-sdk.es5.js"],
  [
    "qualtrics-website-feedback",
    "https://znz446m0pt6ct85k5-irsresearch.gov1.siteintercept.qualtrics.com/SIE/",
  ],
  [
    "medallia-digital",
    "https://resources.digital-cloud-gov.medallia.com/wdcgov/20103/onsite/embed.js",
  ],
  ["comscore", "https://sb.scorecardresearch.com/cs/7976662/beacon.js"],
  ["google-publisher-tag", "https://securepubads.g.doubleclick.net/tag/js/gpt.js"],
  ["amazon-publisher-services", "https://client.aps.amazon-adsystem.com/publisher.js"],
  [
    "permutive",
    "https://bd1cec50-00d1-4ce9-9572-785857419a1e.edge.permutive.app/1dfc40bb-d155-4f15-970e-99450dbfa0e2-web.js",
  ],
  ["piano", "https://cdn.tinypass.com/api/tinypass.min.js"],
  ["quantcast", "https://secure.quantserve.com/quant.js"],
  ["optimizely", "https://cdn.optimizely.com/js/125375509.js"],
  ["tealium-iq", "https://tags.tiqcdn.com/utag/rei/main/prod/utag.js"],
  ["quantum-metric", "https://cdn.quantummetric.com/qscripts/quantum-metmuseum.js"],
  [
    "adobe-analytics",
    "https://assets.adobedtm.com/extensions/EP31dbb9c60e404ba1aa6e746d49be6f29/AppMeasurement.min.js",
  ],
  ["adobe-tags", "https://assets.adobedtm.com/dac62e20b49/satelliteLib-6b47f831c184878d7338d4.js"],
  [
    "segment",
    "https://cdn.segment.com/next-integrations/integrations/google-tag-manager/2.5.3/google-tag-manager.dynamic.js.gz",
  ],
  ["6sense", "https://j.6sc.co/6si.min.js"],
  ["the-trade-desk", "https://js.adsrvr.org/up_loader.1.1.0.js"],
  ["zoominfo-tag", "https://js.zi-scripts.com/zi-tag.js"],
  ["demandbase", "https://tag.demandbase.com/960ab0a0f20fb102.min.js"],
  ["snowplow", "https://cdnjs.cloudflare.com/ajax/libs/snowplow/2.16.3/sp.min.js"],
] as const;

it.each(observedScriptSignatures)("reports %s from a verified script signature", (id, url) => {
  const script = document.createElement("script");
  script.src = url;
  document.head.append(script);
  expect(runAll(analyticsDefinitions).libraries.get(id)?.confidence).toBe("certain");

  script.src = `https://example.test/vendor/${url.slice("https://".length)}`;
  expect(runAll(analyticsDefinitions).has(id)).toBe(false);
});

it("identifies self-hosted Adobe Analytics from the AppMeasurement API", () => {
  vi.stubGlobal(
    "AppMeasurement",
    Object.assign(() => {}, { getInstance: () => {} }),
  );

  expect(runAll(analyticsDefinitions).libraries.get("adobe-analytics")).toMatchObject({
    confidence: "certain",
    modes: ["AppMeasurement"],
  });
});

it("identifies the live Optimizely API and ignores its pre-init queue", () => {
  vi.stubGlobal("optimizely", []);
  expect(runAll(analyticsDefinitions).has("optimizely")).toBe(false);

  vi.stubGlobal("optimizely", { get: () => {}, push: () => {} });
  expect(runAll(analyticsDefinitions).libraries.get("optimizely")?.confidence).toBe("certain");
});

describe("Google tags", () => {
  it("does not report Tag Manager for a gtag.js-only page", () => {
    vi.stubGlobal("google_tag_manager", { "G-ABC123": {} });

    const collector = runAll(analyticsDefinitions);

    expect(collector.libraries.get("google-analytics")?.modes).toEqual(["GA4"]);
    expect(collector.has("google-tag-manager")).toBe(false);
  });

  it("reports Tag Manager from a container id", () => {
    vi.stubGlobal("google_tag_manager", { "GTM-XYZ": {} });

    expect(runAll(analyticsDefinitions).has("google-tag-manager")).toBe(true);
  });
});

describe("Microsoft Clarity", () => {
  it("is only likely from the clarity() queue that UET also sets up", () => {
    vi.stubGlobal("clarity", () => {});

    expect(runAll(analyticsDefinitions).libraries.get("clarity")?.confidence).toBe("likely");
  });

  it("reads the version from the tag script", () => {
    document.head.innerHTML = '<script src="https://scripts.clarity.ms/0.8.9/clarity.js"></script>';

    expect(runAll(analyticsDefinitions).libraries.get("clarity")).toMatchObject({
      version: "0.8.9",
      confidence: "certain",
    });
  });
});

it("recognizes a self-hosted Snowplow collector independently of the tracker global", () => {
  const resources = vi.spyOn(performance, "getEntriesByType");
  resources.mockReturnValue([
    { name: "https://example.test/help/com.snowplowanalytics.snowplow/tp2" } as PerformanceEntry,
  ]);
  expect(runAll(analyticsDefinitions).has("snowplow")).toBe(false);

  resources.mockReturnValue([
    {
      name: "https://collector.example.test/com.snowplowanalytics.snowplow/tp2",
    } as PerformanceEntry,
  ]);
  expect(runAll(analyticsDefinitions).libraries.get("snowplow")?.confidence).toBe("certain");
});

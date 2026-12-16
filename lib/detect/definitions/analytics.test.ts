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
  ["openai-ads-pixel", "https://bzrcdn.openai.com/sdk/oaiq.min.js"],
  ["stackadapt", "https://tags.srv.stackadapt.com/events.js"],
  ["adroll", "https://s.adroll.com/j/PVWB4UDVGRDVJF4H5MGDJ5/roundtrip.js"],
  ["mntn", "https://dx.mountain.com/spx?dxver=4.0.0"],
  ["marketo-measure", "https://cdn.bizible.com/scripts/bizible.js"],
  ["clearbit", "https://x.clearbitjs.com/v2/pk_a66b9ed76e62c713c06aab39/tracking.min.js"],
  ["clearbit", "https://tag.clearbitscripts.com/v1/pk_a66b9ed76e62c713c06aab39/tags.js"],
  ["clearbit", "https://marketo.clearbit.com/assets/v1/marketo/forms.js"],
  ["clay", "https://static.claydar.com/init.v1.js"],
  ["clay", "https://cdn.claydar.com/releases/latest/radar.min.js"],
  ["vector", "https://cdn.vector.co/pixel.js"],
  [
    "common-room",
    "https://cdn.cr-relay.com/v1/site/1f0cf102-c592-4eb4-834f-e07f2fe68ef1/signals.js",
  ],
  [
    "common-room",
    "https://cdn.cr-proxy.com/v1/site/1f0cf102-c592-4eb4-834f-e07f2fe68ef1/signals.js",
  ],
  ["vwo", "https://dev.visualwebsiteoptimizer.com/tag/1198045.js"],
  ["vwo", "https://dev.visualwebsiteoptimizer.com/j.php?a=1"],
  ["intellimize", "https://cdn.intellimize.co/snippet/117964275.js"],
  [
    "segment",
    "https://cdn.segment.com/analytics-next/bundles/tsub-middleware.bundle.89bf07058b3d3b126984.js",
  ],
  ["logrocket", "https://cdn.lr-in-prod.com/logger-1.min.js"],
  ["logrocket", "https://cdn.logrocket.com/LogRocket.min.js"],
  ["logrocket", "https://cdn.lr-ingest.io/LogRocket.min.js"],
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

  it("reads a GA4 config queued in dataLayer before gtag.js loads", () => {
    const dataLayer: unknown[] = [];
    vi.stubGlobal("dataLayer", dataLayer);
    function gtag(..._args: unknown[]) {
      // biome-ignore lint/complexity/noArguments: gtag.js only reads `arguments` objects
      dataLayer.push(arguments);
    }
    gtag("js", new Date());
    gtag("config", "G-ABC123");

    expect(runAll(analyticsDefinitions).libraries.get("google-analytics")).toMatchObject({
      confidence: "certain",
      modes: ["GA4"],
    });
  });

  it("ignores dataLayer events that are not gtag config calls", () => {
    vi.stubGlobal("dataLayer", [{ event: "gtm.js" }, ["config", "AW-123"]]);

    expect(runAll(analyticsDefinitions).has("google-analytics")).toBe(false);
  });

  it("reports GA4 from a hit sent to the collect endpoint", () => {
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      {
        name: "https://region1.google-analytics.com/g/collect?v=2&tid=G-ABC123",
        initiatorType: "fetch",
      },
    ] as PerformanceResourceTiming[]);

    expect(runAll(analyticsDefinitions).libraries.get("google-analytics")).toMatchObject({
      confidence: "certain",
      modes: ["GA4"],
    });
  });

  it("finds a G- tag served through a first-party gateway", () => {
    document.head.innerHTML =
      '<script src="https://example.com/metrics/gtag/js?id=G-ABC123"></script>';

    expect(runAll(analyticsDefinitions).libraries.get("google-analytics")?.confidence).toBe(
      "certain",
    );
  });

  it("is only likely from a bare gtag.js or a _ga_ cookie", () => {
    document.head.innerHTML = '<script src="https://www.googletagmanager.com/gtag/js"></script>';
    expect(runAll(analyticsDefinitions).libraries.get("google-analytics")?.confidence).toBe(
      "likely",
    );

    document.head.innerHTML = "";
    vi.spyOn(document, "cookie", "get").mockReturnValue(
      "_gid=GA1.2.1; _ga_ABC123=GS1.1.1700000000.1.0.1700000000.0.0.0",
    );
    expect(runAll(analyticsDefinitions).libraries.get("google-analytics")).toMatchObject({
      confidence: "likely",
      modes: ["GA4"],
    });
  });

  it("lists gtag.js once when the bare loader and a G- tag share its URL", () => {
    document.head.innerHTML = [
      '<script src="https://www.googletagmanager.com/gtag/js"></script>',
      '<script src="https://www.googletagmanager.com/gtag/js?id=G-ABC123"></script>',
    ].join("");

    expect(runAll(analyticsDefinitions).libraries.get("google-analytics")?.evidence).toEqual([
      { kind: "script", url: "https://www.googletagmanager.com/gtag/js" },
    ]);
  });

  it("does not take a Google Ads gtag.js for Analytics", () => {
    document.head.innerHTML =
      '<script src="https://www.googletagmanager.com/gtag/js?id=AW-123"></script>';

    expect(runAll(analyticsDefinitions).has("google-analytics")).toBe(false);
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

it("reads the OpenAI Ads Pixel version from a loaded SDK but not from its queue stub", () => {
  const queue = Object.assign(() => {}, { q: [] });
  vi.stubGlobal("oaiq", queue);
  expect(runAll(analyticsDefinitions).has("openai-ads-pixel")).toBe(false);

  Object.assign(queue, { measure: () => {}, __oaiqInitialized: true, version: "0.1.105" });
  expect(runAll(analyticsDefinitions).libraries.get("openai-ads-pixel")?.version).toBe("0.1.105");
});

it("identifies VWO from its SmartCode when the library arrives outside a script element", () => {
  vi.stubGlobal("_vwo_code", { load: () => {} });
  expect(runAll(analyticsDefinitions).has("vwo")).toBe(false);

  vi.stubGlobal("_vwo_code", { load: () => {}, finish: () => {}, finished: () => {} });
  expect(runAll(analyticsDefinitions).libraries.get("vwo")?.confidence).toBe("certain");
});

describe("Google Ads", () => {
  it("recognizes registered AW tags and queued configs without exposing their IDs", () => {
    vi.stubGlobal("google_tag_manager", { "AW-128458": {} });
    vi.stubGlobal("dataLayer", [["config", "AW-123"]]);
    const findings = runAll(analyticsDefinitions).libraries;
    expect([...findings.keys()]).toEqual(["google-ads"]);
    expect(findings.get("google-ads")?.evidence).toEqual([
      { kind: "check", label: "AW- tag in google_tag_manager" },
      { kind: "check", label: "gtag config for an AW- tag" },
    ]);
  });

  it("recognizes the Ads loader without keeping its query", () => {
    document.head.innerHTML =
      '<script src="https://www.googletagmanager.com/gtag/js?l=custom&id=AW-123&x=1"></script>';
    expect(runAll(analyticsDefinitions).libraries.get("google-ads")?.evidence).toEqual([
      { kind: "script", url: "https://www.googletagmanager.com/gtag/js" },
    ]);
  });

  it("ignores Analytics, Tag Manager and unrelated AW prefixes", () => {
    vi.stubGlobal("google_tag_manager", { "G-1234": {}, "GTM-XYZ": {}, "AW-test": {} });
    vi.stubGlobal("dataLayer", [
      ["event", "AW-123"],
      ["config", "G-123"],
    ]);
    document.head.innerHTML = '<script src="https://example.com/gtag/js?id=AW-123"></script>';
    expect(runAll(analyticsDefinitions).has("google-ads")).toBe(false);
  });
});

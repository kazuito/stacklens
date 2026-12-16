import { describe, expect, it } from "vitest";
import { evidenceText } from "@/entrypoints/popup/lib/evidence";
import { runAll } from "@/test/context";
import { serverDefinitions } from "./servers";

function detect(headers: Record<string, string>) {
  return [...runAll(serverDefinitions, { headers: new Headers(headers) }).servers.values()];
}

const summary = (headers: Record<string, string>) =>
  detect(headers).map(({ id, version, confidence }) =>
    [id, version, confidence === "likely" && "likely"].filter(Boolean).join(" "),
  );

describe("server definitions", () => {
  it.each<[string, Record<string, string>, string[]]>([
    [
      "Render behind Cloudflare",
      {
        server: "cloudflare",
        "cf-ray": "a67d2966a88fd002-KIX",
        "x-render-origin-server": "Render",
      },
      ["cloudflare", "render"],
    ],
    [
      "Fly.io behind Fastly",
      {
        server: "Fly/713e6159e (2026-12-10)",
        via: "1.1 fly.io, 1.1 fly.io, 1.1 varnish",
        "fly-request-id": "01M9G7GC2M94P99B53JGE5Z7QE-nrt",
        "x-served-by": "cache-itm1220076-ITM",
      },
      ["fastly", "fly"],
    ],
    [
      "Envoy behind Fastly and Google Cloud",
      {
        server: "envoy",
        via: "HTTP/1.1 fringe, HTTP/2 edgeproxy, 1.1 google, 1.1 varnish",
        "x-served-by": "cache-itm1220027-ITM",
      },
      ["fastly", "envoy", "google-cloud"],
    ],
    [
      "nginx behind CloudFront",
      {
        server: "nginx",
        via: "1.1 46c6c5740bb268f5af647f69c59ddfec.cloudfront.net (CloudFront)",
        "x-amz-cf-id": "GL_lIIMqpaps71KXhLlUBz0isXI2eBbZ8m9-kCz77ht9A_fI80gfMQ==",
      },
      ["cloudfront", "nginx"],
    ],
    [
      "Heroku Private Spaces behind CloudFront",
      { via: "1.1 spaces-router (616cf2ff3f21), 1.1 cbbef4e20967.cloudfront.net (CloudFront)" },
      ["cloudfront", "heroku"],
    ],
    ["Heroku", { server: "Heroku", via: "2.0 heroku-router" }, ["heroku"]],
    [
      "Vercel passing a Cloudflare origin's cf-ray through",
      {
        server: "Vercel",
        "x-vercel-id": "kix1:kix1:iad1::iad1::kxcjl-1796915971515-3b3514b2e642",
        "cf-ray": "a67d3a764922d3ea-KIX",
      },
      ["cloudflare likely", "vercel"],
    ],
    [
      "GitHub Pages",
      { server: "GitHub.com", via: "1.1 varnish", "x-served-by": "cache-itm1220021-ITM" },
      ["fastly", "github-pages"],
    ],
    ["Azure Front Door", { "x-azure-ref": "20261210T151919Z-17596f4c9f98" }, ["azure-front-door"]],
    ["bunny.net", { server: "BunnyCDN-JP1-1148" }, ["bunny"]],
    [
      "Firebase Hosting",
      { vary: "x-fh-requested-host, accept-encoding" },
      ["firebase-hosting likely"],
    ],
    ["Google's own frontend", { server: "Google Frontend" }, ["google-cloud likely"]],
    ["nginx with a version", { server: "nginx/1.31.8" }, ["nginx 1.31.8"]],
    ["nginx with a distribution", { server: "nginx/1.18.0 (Ubuntu)" }, ["nginx 1.18.0"]],
    ["Apache with modules", { server: "Apache/2.4.62 (Unix) PHP/8.2.1" }, ["apache 2.4.62"]],
    ["IIS", { server: "Microsoft-IIS/10.0" }, ["iis 10.0"]],
    ["CloudFront server", { server: "CloudFront" }, ["cloudfront"]],
    ["Fastly request", { "x-fastly-request-id": "private" }, ["fastly"]],
    ["Fastly restarts", { "fastly-restarts": "0" }, ["fastly"]],
    ["Apache Traffic Server", { server: "ATS/9.2.16" }, ["traffic-server 9.2.16"]],
    ["OpenResty Edge", { server: "OpenResty Edge" }, ["openresty-edge"]],
    ["Granian", { server: "granian" }, ["granian"]],
    [
      "Varnish behind another proxy",
      { via: "1.1 varnish (Varnish/6.0), 1.1 proxy", "x-varnish": "123 456" },
      ["varnish 6.0"],
    ],
    ["Varnish request", { "x-varnish": "123" }, ["varnish likely"]],
    ["Read the Docs", { "x-rtd-project": "pytest" }, ["read-the-docs"]],
    ["Framer site", { "framer-site-id": "private" }, ["framer-hosting"]],
    [
      "Framer marketplace",
      { server: "Framer/4ef7f18", "x-vercel-id": "private" },
      ["vercel", "framer-hosting"],
    ],
    ["Squarespace", { server: "Squarespace" }, ["squarespace-hosting"]],
    [
      "Wix via Cloudflare",
      { server: "cloudflare", "x-wix-request-id": "private" },
      ["cloudflare", "wix-hosting"],
    ],
    ["Webflow page", { "x-wf-region": "region", "x-wf-page-id": "private" }, ["webflow-hosting"]],
    [
      "Webflow proxy",
      { "x-wf-region": "region", vary: "Accept-Encoding, X-WF-Forwarded-Proto" },
      ["webflow-hosting"],
    ],
    ["Envoy with a region", { server: "envoy-iad" }, ["envoy"]],
  ])("recognizes %s", (_, headers, expected) => {
    expect(summary(headers)).toEqual(expected);
  });

  it.each<[string, Record<string, string>]>([
    ["github.com itself", { server: "github.com", "x-github-request-id": "A22B:15B9B5" }],
    ["Wix's own x-served-by", { "x-served-by": "KIX" }],
    ["a plain Varnish", { via: "1.1 varnish", "x-cache": "HIT" }],
    ["unrelated Apache product", { server: "Apache-Other/1.1" }],
    ["unrelated OpenResty product", { server: "OpenResty EdgeX" }],
    ["unrelated ATS", { server: "ATS/preview" }],
    ["Framer lookalike", { server: "Framer/preview" }],
    ["Webflow region alone", { "x-wf-region": "region" }],
    ["Webflow page alone", { "x-wf-page-id": "id" }],
    ["similar Vary token", { "x-wf-region": "region", vary: "x-wf-forwarded-proto-extra" }],
    ["CloudFront lookalike", { server: "CloudFrontProxy" }],
    ["generic cache", { "x-cache": "HIT", "x-cache-hits": "2" }],
    ["custom server names", { server: "Artisanal bits" }],
    ["S3-style headers elsewhere", { server: "Server", "x-amz-id-1": "82A07BA949884740BE54" }],
  ])("ignores %s", (_, headers) => {
    expect(summary(headers)).toEqual([]);
  });

  it("keeps only the Webflow token from Vary", () => {
    expect(
      detect({ "x-wf-region": "region", vary: "Accept-Encoding, X-WF-Forwarded-Proto" })[0]
        ?.evidence,
    ).toEqual([{ kind: "header", name: "vary", value: "X-WF-Forwarded-Proto" }]);
  });

  it("separates proxies from the origin without exposing cache ids", () => {
    expect(detect({ server: "nginx", "x-varnish": "123 456" })).toMatchObject([
      {
        id: "varnish",
        tier: "proxy",
        confidence: "likely",
        evidence: [{ kind: "header", name: "x-varnish", likely: true }],
      },
      { id: "nginx", tier: "server" },
    ]);
  });

  it("omits the Framer deployment hash and site id", () => {
    expect(detect({ server: "Framer/4ef7f18", "framer-site-id": "private" })[0]?.evidence).toEqual([
      { kind: "header", name: "framer-site-id" },
      { kind: "header", name: "server", value: "Framer" },
    ]);
  });

  it("finds nothing when the response could not be read", () => {
    expect(runAll(serverDefinitions, { headers: null }).servers.size).toBe(0);
  });

  it("lists definitions from CDN to web server", () => {
    const order = ["cdn", "proxy", "platform", "server", "app"];
    const tiers = serverDefinitions.map((item) => ("tier" in item ? order.indexOf(item.tier) : -1));

    expect(tiers).toEqual(tiers.toSorted((a, b) => a - b));
    expect(tiers).not.toContain(-1);
  });

  it("merges the signal and the version into one piece of evidence", () => {
    expect(detect({ server: "nginx/1.31.8" })[0]?.evidence).toEqual([
      { kind: "header", name: "server", value: "nginx/1.31.8", version: "1.31.8" },
    ]);
  });

  it("keeps request ids, node names and edge locations out of the evidence", () => {
    const responses: Record<string, string>[] = [
      { server: "Fly/713e6159e (2026-12-10)", "fly-request-id": "01M9G7GC2M-nrt" },
      { server: "BunnyCDN-JP1-1148", "cdn-pullzone": "1148532" },
      { server: "railway-hikari", "x-railway-edge": "hnd1" },
      { server: "cloudflare", "cf-ray": "a67d2966a88fd002-KIX" },
      { server: "envoy-iad", "x-served-by": "cache-lga-kjfk8660069-LGA, cache-itm1220067-ITM" },
      { "x-vercel-id": "kix1::iad1::glsdf-1796915266830", "x-nf-request-id": "01M9G7Y46F4AGA5Z" },
      { "akamai-grn": "0.2e4bcc17.1796915274.24f8952", "x-azure-ref": "20261210T151919Z-17596f" },
      { "x-pantheon-styx-hostname": "styx-us-a-766cdc7884", "x-iinfo": "13-112233-0 NNNN" },
      {
        via: "1.1 spaces-router (616cf2ff3f21), 1.1 google, 1.1 cbbef4e20967.cloudfront.net (CloudFront)",
        "x-amz-cf-id": "cZmgxnaNjILrfdK6T9hBsYvFlmZ1kUl1d2GBJA==",
      },
    ];
    const evidence = responses
      .flatMap(detect)
      .flatMap((finding) => finding.evidence.map(evidenceText));

    expect(evidence).toEqual([
      "Response header `fly-request-id`",
      "Response header `server: Fly`",
      "Response header `server: BunnyCDN`",
      "Response header `cdn-pullzone`",
      "Response header `x-railway-edge`",
      "Response header `server: railway`",
      "Response header `server: cloudflare`",
      "Response header `cf-ray` (heuristic)",
      "Response header `x-served-by: cache-`",
      "Response header `server: envoy`",
      "Response header `x-vercel-id`",
      "Response header `x-nf-request-id`",
      "Response header `akamai-grn`",
      "Response header `x-azure-ref`",
      "Response header `x-iinfo`",
      "Response header `x-pantheon-styx-hostname`",
      "Response header `x-amz-cf-id`",
      "Response header `via: CloudFront`",
      "Response header `via: spaces-router`",
      "Response header `via: 1.1 google`",
    ]);
  });
});

describe("explicit server and platform markers", () => {
  it.each([
    ["hostinger-cdn", "server", "hcdn"],
    ["sucuri", "x-sucuri-id", "private"],
    ["ddos-guard", "server", "ddos-guard"],
    ["kong", "via", "1.1 kong/3.5.0, 1.1 edge"],
    ["kong", "via", "1.1 kong/3.14.0.0-enterprise-edition"],
    ["hypercorn", "server", "hypercorn-h11"],
    ["wordpress-vip", "x-powered-by", "WordPress VIP"],
    ["hostinger", "platform", "Hostinger"],
    ["flywheel", "x-fw-server", "Flywheel/4.1"],
    ["cloudways", "cache-provider", "CLOUDWAYS-CACHE-DE"],
    ["aspnet", "x-powered-by", "ASP.NET"],
    ["express", "x-powered-by", "Express"],
    ["koa", "x-powered-by", "koa"],
    ["hono", "x-powered-by", "Hono"],
    ["ktor", "x-engine", "Ktor"],
    ["tomcat", "server", "Apache-Coyote/1.1"],
    ["passenger", "x-powered-by", "Phusion Passenger(R) 6.0.22"],
    ["kestrel", "server", "Kestrel"],
    ["angie", "server", "Angie/1.7.0"],
    ["uvicorn", "server", "uvicorn"],
    ["lighttpd", "server", "lighttpd/1.4.76"],
    ["jetty", "server", "Jetty(9.4.55.v20240627)"],
    ["cowboy", "server", "Cowboy"],
    ["opengse", "server", "GSE"],
    ["gws", "server", "gws"],
    ["hypercorn", "server", "hypercorn-h2"],
    ["webrick", "server", "WEBrick/1.8.1 (Ruby/3.2.1)"],
    ["httpapi", "server", "Microsoft-HTTPAPI/2.0"],
  ])("identifies %s", (id, key, value) => {
    const result = detect({ [key]: value });
    expect(result.map((item) => item.id)).toEqual([id]);
    expect(JSON.stringify(result)).not.toContain("private");
  });
  it("requires corroborating Platform.sh headers and omits the cluster and router names", () => {
    const headers = { "x-platform-cluster": "private" };
    expect(detect(headers)).toEqual([]);
    const result = detect({ ...headers, "x-platform-router": "private" });
    expect(result[0]).toMatchObject({ id: "platform-sh", tier: "platform" });
    expect(JSON.stringify(result)).not.toContain("private");
  });
  it("keeps product versions separate from connector versions", () => {
    expect(summary({ server: "Apache-Coyote/1.1" })).toEqual(["tomcat likely"]);
    expect(summary({ "x-aspnet-version": "4.0.30319" })).toEqual(["aspnet 4.0.30319"]);
    expect(summary({ "x-powered-by": "Phusion Passenger(R) 6.0.22" })).toEqual([
      "passenger 6.0.22",
    ]);
    expect(summary({ via: "kong/3.1.0" })).toEqual(["kong 3.1.0"]);
  });
  it("keeps application runtimes apart from the web server in front of them", () => {
    const tiers = (headers: Record<string, string>) =>
      detect(headers).map(({ id, tier, confidence }) => [id, tier, confidence]);
    expect(tiers({ server: "Microsoft-IIS/10.0", "x-powered-by": "ASP.NET" })).toEqual([
      ["iis", "server", "certain"],
      ["aspnet", "app", "likely"],
    ]);
    expect(tiers({ "x-powered-by": "Express, ASP.NET" })).toEqual([
      ["aspnet", "app", "likely"],
      ["express", "app", "certain"],
    ]);
  });
  it("rejects partial tokens", () => {
    expect(
      detect({ server: "Kestrelish", "x-powered-by": "Expressway", via: "notkong/1.2" }),
    ).toEqual([]);
  });
  it("reports LiteSpeed Cache without inventing an origin", () => {
    const result = runAll(undefined, { headers: new Headers({ "x-litespeed-cache": "hit" }) });
    expect(result.libraries.has("litespeed-cache")).toBe(true);
    expect(result.servers.size).toBe(0);
  });
});

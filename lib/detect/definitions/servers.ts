import type { Definition } from "../definition";

/**
 * Evidence keeps exactly the text a pattern matches, so patterns must stop before request ids,
 * cache node names and edge locations. Header names alone are safe for headers that only hold an id.
 */
function webServer(id: string, name: string, pattern: RegExp): Definition {
  return {
    id,
    name,
    tier: "server",
    signals: [{ header: "server", pattern }],
    version: [{ header: "server", pattern }],
  };
}

/** Listed by tier, which is also the order of `Report.servers` */
export const serverDefinitions: Definition[] = [
  {
    id: "cloudflare",
    name: "Cloudflare",
    tier: "cdn",
    signals: [
      { header: "server", pattern: /^cloudflare$/i },
      // A host in front of a Cloudflare origin can pass this one through
      { header: "cf-ray", likely: true },
    ],
  },
  {
    id: "cloudfront",
    name: "Amazon CloudFront",
    tier: "cdn",
    signals: [{ header: "x-amz-cf-id" }, { header: "via", pattern: /\bCloudFront(?=\))/ }],
  },
  {
    id: "fastly",
    name: "Fastly",
    tier: "cdn",
    signals: [
      { header: "x-served-by", pattern: /(?<![^\s,])cache-(?=[a-z\d-]+-[A-Z]{3}(?:\s*,|$))/ },
    ],
  },
  {
    id: "akamai",
    name: "Akamai",
    tier: "cdn",
    signals: [
      { header: "akamai-grn" },
      { header: "x-akamai-transformed" },
      { header: "server", pattern: /^Akamai(?:GHost|NetStorage)\b/ },
    ],
  },
  {
    id: "azure-front-door",
    name: "Azure Front Door",
    tier: "cdn",
    signals: [{ header: "x-azure-ref" }],
  },
  {
    id: "bunny",
    name: "bunny.net",
    tier: "cdn",
    signals: [{ header: "server", pattern: /^BunnyCDN(?=-)/ }, { header: "cdn-pullzone" }],
  },
  {
    id: "imperva",
    name: "Imperva",
    tier: "cdn",
    signals: [{ header: "x-iinfo" }, { header: "x-cdn", pattern: /^Imperva$/i }],
  },
  {
    id: "vercel",
    name: "Vercel",
    tier: "platform",
    signals: [{ header: "x-vercel-id" }, { header: "server", pattern: /^Vercel$/ }],
  },
  {
    id: "netlify",
    name: "Netlify",
    tier: "platform",
    signals: [{ header: "x-nf-request-id" }, { header: "server", pattern: /^Netlify\b/ }],
  },
  {
    id: "render",
    name: "Render",
    tier: "platform",
    signals: [{ header: "x-render-origin-server" }, { header: "rndr-id" }],
  },
  {
    id: "railway",
    name: "Railway",
    tier: "platform",
    signals: [{ header: "x-railway-edge" }, { header: "server", pattern: /^railway(?=-)/ }],
  },
  {
    id: "fly",
    name: "Fly.io",
    tier: "platform",
    signals: [{ header: "fly-request-id" }, { header: "server", pattern: /^Fly(?=\/)/ }],
  },
  {
    id: "deno-deploy",
    name: "Deno Deploy",
    tier: "platform",
    signals: [{ header: "server", pattern: /^deployd$/ }],
  },
  {
    id: "github-pages",
    name: "GitHub Pages",
    tier: "platform",
    // github.com itself answers with a lowercase "github.com"
    signals: [{ header: "server", pattern: /^GitHub\.com$/ }],
  },
  {
    id: "firebase-hosting",
    name: "Firebase Hosting",
    tier: "platform",
    signals: [{ header: "vary", pattern: /\bx-fh-requested-host\b/i, likely: true }],
  },
  {
    id: "heroku",
    name: "Heroku",
    tier: "platform",
    signals: [
      { header: "via", pattern: /\b(?:heroku|spaces)-router\b/ },
      { header: "server", pattern: /^Heroku$/ },
    ],
  },
  {
    id: "google-cloud",
    name: "Google Cloud",
    tier: "platform",
    signals: [
      { header: "via", pattern: /(?<![^\s,])1\.1 google(?=\s*(?:,|$))/ },
      { header: "server", pattern: /^Google Frontend$/, likely: true },
    ],
  },
  {
    id: "amazon-s3",
    name: "Amazon S3",
    tier: "platform",
    signals: [{ header: "server", pattern: /^AmazonS3$/ }],
  },
  {
    id: "pantheon",
    name: "Pantheon",
    tier: "platform",
    signals: [{ header: "x-pantheon-styx-hostname" }],
  },
  {
    id: "wp-engine",
    name: "WP Engine",
    tier: "platform",
    signals: [{ header: "x-powered-by", pattern: /\bWP Engine\b/ }],
  },
  {
    id: "kinsta",
    name: "Kinsta",
    tier: "platform",
    signals: [{ header: "x-kinsta-cache" }],
  },
  webServer("nginx", "nginx", /^nginx(?:\/([\d.]+))?(?=\s|$)/i),
  webServer("openresty", "OpenResty", /^openresty(?:\/([\d.]+))?$/i),
  webServer("tengine", "Tengine", /^Tengine(?:\/([\d.]+))?$/i),
  webServer("apache", "Apache", /^Apache(?:\/([\d.]+))?(?=\s|$)/),
  webServer("iis", "Microsoft IIS", /^Microsoft-IIS\/([\d.]+)$/),
  webServer("litespeed", "LiteSpeed", /^LiteSpeed$/i),
  webServer("caddy", "Caddy", /^Caddy$/),
  webServer("envoy", "Envoy", /^envoy(?=-|$)/),
  webServer("gunicorn", "Gunicorn", /^gunicorn(?:\/([\d.]+))?$/),
];

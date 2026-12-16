import type { Definition } from "../definition";

/**
 * Evidence keeps exactly the text a pattern matches, so patterns must stop before request ids,
 * cache node names and edge locations. Header names alone are safe for headers that only hold an id.
 */
function serverHeader(
  tier: "server" | "proxy",
  id: string,
  name: string,
  pattern: RegExp,
): Definition {
  return {
    id,
    name,
    tier,
    signals: [{ header: "server", pattern }],
    version: [{ header: "server", pattern }],
  };
}

const kongVersion = /(?<![^,\s])kong\/(\d+(?:\.\d+)+)(?:-enterprise-edition)?(?=\s|,|$)/i;
const passengerVersion = /\bPhusion Passenger(?:\(R\))?(?:[ /](\d+(?:\.\d+)+))?(?=\s|,|$)/i;

const varnishVersion = /\bVarnish\/(\d+(?:\.\d+)+)(?=\))/;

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
    signals: [
      { header: "server", pattern: /^CloudFront$/i },
      { header: "x-amz-cf-id" },
      { header: "via", pattern: /\bCloudFront(?=\))/ },
    ],
  },
  {
    id: "fastly",
    name: "Fastly",
    tier: "cdn",
    signals: [
      { header: "x-fastly-request-id" },
      { header: "fastly-restarts" },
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
    id: "hostinger-cdn",
    name: "Hostinger CDN",
    tier: "cdn",
    signals: [{ header: "server", pattern: /^hcdn$/i }],
  },
  {
    id: "sucuri",
    name: "Sucuri",
    tier: "proxy",
    signals: [{ header: "x-sucuri-id" }, { header: "x-sucuri-cache" }],
  },
  serverHeader("proxy", "ddos-guard", "DDoS-Guard", /^ddos-guard$/i),
  {
    id: "kong",
    name: "Kong",
    tier: "proxy",
    signals: [{ header: "via", pattern: kongVersion }],
    version: [{ header: "via", pattern: kongVersion }],
  },
  {
    id: "varnish",
    name: "Varnish",
    tier: "proxy",
    signals: [
      { header: "x-varnish", likely: true },
      { header: "via", pattern: varnishVersion },
    ],
    version: [{ header: "via", pattern: varnishVersion }],
  },
  serverHeader("proxy", "traffic-server", "Apache Traffic Server", /^ATS\/(\d+\.\d+\.\d+)$/),
  serverHeader("proxy", "openresty-edge", "OpenResty Edge", /^OpenResty Edge$/),
  serverHeader("proxy", "envoy", "Envoy", /^envoy(?=-|$)/),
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
  {
    id: "read-the-docs",
    name: "Read the Docs",
    tier: "platform",
    signals: [{ header: "x-rtd-project" }],
  },
  {
    id: "framer-hosting",
    name: "Framer",
    tier: "platform",
    signals: [
      { header: "framer-site-id" },
      { header: "server", pattern: /^Framer(?=\/[a-f\d]+$)/ },
    ],
  },
  {
    id: "squarespace-hosting",
    name: "Squarespace",
    tier: "platform",
    signals: [{ header: "server", pattern: /^Squarespace$/i }],
  },
  {
    id: "wix-hosting",
    name: "Wix",
    tier: "platform",
    signals: [{ header: "x-wix-request-id" }],
  },
  {
    id: "webflow-hosting",
    name: "Webflow",
    tier: "platform",
    when: ({ headers }) => !!headers?.has("x-wf-region"),
    signals: [
      { header: "x-wf-page-id" },
      { header: "vary", pattern: /(?<=^|,\s*)x-wf-forwarded-proto(?=\s*(?:,|$))/i },
    ],
  },
  {
    id: "wordpress-vip",
    name: "WordPress VIP",
    tier: "platform",
    signals: [{ header: "x-powered-by", pattern: /^WordPress VIP(?=\s|,|$)/i }],
  },
  {
    id: "hostinger",
    name: "Hostinger",
    tier: "platform",
    signals: [{ header: "platform", pattern: /^hostinger$/i }],
  },
  {
    id: "platform-sh",
    name: "Platform.sh",
    tier: "platform",
    when: ({ headers }) => headers?.has("x-platform-cluster"),
    signals: [{ header: "x-platform-router" }, { header: "x-platform-processor" }],
  },
  {
    id: "flywheel",
    name: "Flywheel",
    tier: "platform",
    signals: [{ header: "x-fw-server", pattern: /^Flywheel(?=\/|$)/i }],
  },
  {
    id: "cloudways",
    name: "Cloudways",
    tier: "platform",
    signals: [{ header: "cache-provider", pattern: /^CLOUDWAYS-CACHE-DE$/i, likely: true }],
  },
  serverHeader("server", "kestrel", "Kestrel", /^Kestrel$/i),
  serverHeader("server", "angie", "Angie", /^Angie(?:\/(\d+(?:\.\d+)+))?$/i),
  serverHeader("server", "uvicorn", "Uvicorn", /^uvicorn(?:\/(\d+(?:\.\d+)+))?$/i),
  serverHeader("server", "lighttpd", "lighttpd", /^lighttpd(?:\/(\d+(?:\.\d+)+))?$/i),
  serverHeader("server", "jetty", "Jetty", /^Jetty(?:\((\d+(?:\.\d+)+)(?:\.v\d+)?\))?$/i),
  serverHeader("server", "cowboy", "Cowboy", /^Cowboy$/i),
  serverHeader("server", "opengse", "Google Servlet Engine", /^GSE$/),
  serverHeader("server", "gws", "Google Web Server", /^gws$/i),
  serverHeader("server", "hypercorn", "Hypercorn", /^Hypercorn(?:-h\d+)?$/i),
  serverHeader("server", "webrick", "WEBrick", /^WEBrick(?:\/(\d+(?:\.\d+)+))?(?=\s|$)/i),
  serverHeader(
    "server",
    "httpapi",
    "Microsoft HTTPAPI",
    /^Microsoft-HTTPAPI(?:\/(\d+(?:\.\d+)+))?$/i,
  ),
  serverHeader("server", "granian", "Granian", /^granian$/),
  serverHeader("server", "nginx", "nginx", /^nginx(?:\/([\d.]+))?(?=\s|$)/i),
  serverHeader("server", "openresty", "OpenResty", /^openresty(?:\/([\d.]+))?$/i),
  serverHeader("server", "tengine", "Tengine", /^Tengine(?:\/([\d.]+))?$/i),
  serverHeader("server", "apache", "Apache", /^Apache(?:\/([\d.]+))?(?=\s|$)/),
  serverHeader("server", "iis", "Microsoft IIS", /^Microsoft-IIS\/([\d.]+)$/),
  serverHeader("server", "litespeed", "LiteSpeed", /^LiteSpeed$/i),
  serverHeader("server", "caddy", "Caddy", /^Caddy$/),
  serverHeader("server", "gunicorn", "Gunicorn", /^gunicorn(?:\/([\d.]+))?$/),
  {
    id: "aspnet",
    name: "ASP.NET",
    tier: "app",
    // IIS adds x-powered-by to every response, whatever the application is written in
    signals: [{ header: "x-powered-by", pattern: /(?<![^,\s])ASP\.NET(?=,|$)/i, likely: true }],
    version: [{ header: "x-aspnet-version", pattern: /^(\d+(?:\.\d+)+)$/ }],
  },
  {
    id: "express",
    name: "Express",
    tier: "app",
    signals: [{ header: "x-powered-by", pattern: /(?<![^,\s])Express(?=,|$)/i }],
  },
  {
    id: "koa",
    name: "Koa",
    tier: "app",
    signals: [{ header: "x-powered-by", pattern: /^Koa$/i }],
  },
  {
    id: "hono",
    name: "Hono",
    tier: "app",
    signals: [{ header: "x-powered-by", pattern: /^Hono$/i }],
  },
  {
    id: "ktor",
    name: "Ktor",
    tier: "app",
    signals: [
      { header: "x-engine", pattern: /^Ktor$/i },
      { header: "server", pattern: /^Ktor\/debug$/i },
    ],
  },
  {
    id: "tomcat",
    name: "Apache Tomcat",
    tier: "app",
    signals: [
      { header: "server", pattern: /^Apache-Coyote(?=\/|$)/, likely: true },
      { header: "x-powered-by", pattern: /\bTomcat(?=-|,|$)/ },
    ],
  },
  {
    id: "passenger",
    name: "Phusion Passenger",
    tier: "app",
    signals: [
      { header: "server", pattern: passengerVersion },
      { header: "x-powered-by", pattern: passengerVersion },
    ],
    version: [
      { header: "server", pattern: passengerVersion },
      { header: "x-powered-by", pattern: passengerVersion },
    ],
  },
];

import { describe, expect, it } from "vitest";
import { server } from "@/test/report";
import { layoutRoute, machineHeight, type PlacedHop, ROUTE_WIDTH, routeHops, TILE } from "./route";

const varnish = server({ id: "varnish", tier: "proxy" });
const nginx = server({ id: "nginx", tier: "server" });
const vercel = server({ id: "vercel", tier: "platform" });
const cloudflare = server({ id: "cloudflare", tier: "cdn" });
const fastly = server({ id: "fastly", tier: "cdn", confidence: "likely" });

const kinds = (...servers: Parameters<typeof routeHops>[0]) =>
  routeHops(servers).map(({ kind }) => kind);

describe("routeHops", () => {
  it("runs from the origin to the browser whatever the report's order", () => {
    expect(kinds(cloudflare, vercel, nginx)).toEqual(["server", "platform", "cdn", "browser"]);
  });

  it("places a proxy between hosting and the CDN", () => {
    expect(kinds(varnish, vercel)).toEqual(["platform", "proxy", "browser"]);
    expect(kinds(varnish, nginx, cloudflare, vercel)).toEqual([
      "server",
      "platform",
      "proxy",
      "cdn",
      "browser",
    ]);
  });

  it("shows an unknown origin when only intermediaries are known", () => {
    expect(kinds(varnish)).toEqual(["unknown", "proxy", "browser"]);
    expect(kinds(varnish, cloudflare)).toEqual(["unknown", "proxy", "cdn", "browser"]);
    expect(kinds(cloudflare)).toEqual(["unknown", "cdn", "browser"]);
    expect(kinds(vercel)).toEqual(["platform", "browser"]);
  });

  it("shares a hop between servers of one tier, likely only when all of them are", () => {
    const shared = routeHops([cloudflare, fastly])[1];
    expect(shared?.servers.map(({ id }) => id)).toEqual(["cloudflare", "fastly"]);
    expect(shared?.likely).toBe(false);
    expect(routeHops([fastly])[1]?.likely).toBe(true);
  });
});

describe("layoutRoute", () => {
  const netlify = server({ id: "netlify", tier: "platform" });
  const akamai = server({ id: "akamai", tier: "cdn" });
  const layout = (...servers: Parameters<typeof routeHops>[0]) => layoutRoute(routeHops(servers));

  it.each([
    [[nginx]],
    [[nginx, vercel, varnish, cloudflare]],
    [[nginx, vercel, varnish, cloudflare, fastly]],
    [[cloudflare, vercel]],
    [[cloudflare, vercel, nginx]],
    [[cloudflare, fastly]],
    [[cloudflare, fastly, vercel, nginx]],
    [[cloudflare, fastly, akamai, vercel, netlify, nginx]],
    [[vercel, netlify]],
  ])("keeps every machine inside the panel", (servers) => {
    const { nodes, height } = layoutRoute(routeHops(servers));
    for (const { x, y, kind } of nodes) {
      expect(x - TILE.halfWidth).toBeGreaterThanOrEqual(16);
      expect(x + TILE.halfWidth).toBeLessThanOrEqual(ROUTE_WIDTH - 16);
      expect(y - machineHeight(kind) - TILE.halfHeight).toBeGreaterThan(0);
      expect(y + TILE.halfHeight).toBeLessThan(height);
    }
  });

  it("keeps a single line without a fork", () => {
    const { nodes, paths, fork } = layout(cloudflare, vercel, nginx);
    expect(nodes.map(({ column }) => column)).toEqual([0, 1, 2, 3]);
    expect(nodes.every(({ branch }) => branch === undefined)).toBe(true);
    expect(paths).toHaveLength(1);
    expect(fork).toBeUndefined();
  });

  it("splits a shared tier into a rhombus between its neighbors", () => {
    const { nodes, edges, paths, fork } = layout(cloudflare, fastly, vercel);
    const [before, upper, lower, after] = nodes as [PlacedHop, PlacedHop, PlacedHop, PlacedHop];
    expect(upper.servers.map(({ id }) => id)).toEqual(["cloudflare"]);
    expect(lower.servers.map(({ id }) => id)).toEqual(["fastly"]);
    expect([upper.raised, lower.raised]).toEqual([true, false]);
    expect(upper.x).toBe(lower.x);
    expect(before.y).toBe(after.y);
    expect(before.y - upper.y).toBe(lower.y - before.y);
    expect(upper.x - before.x).toBe(2 * (before.y - upper.y));
    expect(edges).toHaveLength(4);
    expect(paths.map((path) => path.map(({ servers }) => servers[0]?.id))).toEqual([
      ["vercel", "cloudflare", undefined],
      ["vercel", "fastly", undefined],
    ]);
    expect(fork).toMatchObject({ kind: "cdn", count: 2, x: upper.x });
    expect(fork?.y).toBeGreaterThan(upper.y + TILE.halfHeight);
    expect(fork?.y).toBeLessThan(lower.y - TILE.halfHeight - machineHeight("cdn"));
  });

  it("dashes each arm on its own", () => {
    const [, upper, lower] = layout(cloudflare, fastly, vercel).nodes;
    expect(upper?.likely).toBe(false);
    expect(lower?.likely).toBe(true);
  });

  it("puts every server after the first on the lower arm", () => {
    const [, upper, lower] = layout(cloudflare, fastly, akamai, vercel).nodes;
    expect(upper?.servers).toHaveLength(1);
    expect(lower?.servers.map(({ id }) => id)).toEqual(["fastly", "akamai"]);
  });

  it("forks only the shared tier nearest the browser", () => {
    const { nodes, fork } = layout(vercel, netlify, cloudflare, fastly);
    expect(nodes.filter(({ kind }) => kind === "platform")).toHaveLength(1);
    expect(nodes.filter(({ kind }) => kind === "cdn")).toHaveLength(2);
    expect(fork?.count).toBe(2);
  });

  it.each([
    [[vercel, netlify, cloudflare]],
    [[vercel, netlify, cloudflare, nginx]],
    [[cloudflare, fastly]],
  ])("ends a forked route on the upper level beside the upper arm", (servers) => {
    const { nodes } = layout(...servers);
    const upper = nodes.find(({ branch }) => branch === 0);
    const browser = nodes.at(-1);
    expect(browser?.raised).toBe(true);
    expect(browser?.y).toBeLessThan(nodes.find(({ branch }) => branch === 1)?.y ?? 0);
    expect(browser?.y).toBeGreaterThanOrEqual(upper?.y ?? 0);
  });

  it("joins two origins at the browser", () => {
    const { nodes, paths } = layout(vercel, netlify);
    expect(nodes.map(({ kind, branch }) => [kind, branch])).toEqual([
      ["platform", 0],
      ["platform", 1],
      ["browser", undefined],
    ]);
    expect(paths).toHaveLength(2);
  });
});

import { describe, expect, it } from "vitest";
import { server } from "@/test/report";
import { layoutRoute, machineHeight, ROUTE_WIDTH, routeHops, TILE } from "./route";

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

  it("puts an unknown origin behind a lone CDN only", () => {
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
  it.each([
    [[nginx]],
    [[cloudflare, vercel]],
    [[cloudflare, vercel, nginx]],
    [[cloudflare, fastly, vercel, nginx]],
  ])("keeps every machine inside the panel", (servers) => {
    const { nodes, height } = layoutRoute(routeHops(servers));
    for (const { x, y, kind } of nodes) {
      expect(x - TILE.halfWidth).toBeGreaterThanOrEqual(16);
      expect(x + TILE.halfWidth).toBeLessThanOrEqual(ROUTE_WIDTH - 16);
      expect(y - machineHeight(kind) - TILE.halfHeight).toBeGreaterThan(0);
      expect(y + TILE.halfHeight).toBeLessThan(height);
    }
  });

  it("makes room for a second name", () => {
    const one = layoutRoute(routeHops([cloudflare, vercel]));
    const two = layoutRoute(routeHops([cloudflare, fastly, vercel]));
    expect(two.height - one.height).toBe(16);
  });
});

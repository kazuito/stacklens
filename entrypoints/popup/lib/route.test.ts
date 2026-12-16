import { describe, expect, it } from "vitest";
import { server } from "@/test/report";
import {
  LABEL_GAP,
  layoutRoute,
  machineHeight,
  type PlacedHop,
  protocolSpot,
  ROUTE_WIDTH,
  routeHops,
  TILE,
} from "./route";

const varnish = server({ id: "varnish", tier: "proxy" });
const nginx = server({ id: "nginx", tier: "server" });
const express = server({ id: "express", tier: "app" });
const vercel = server({ id: "vercel", tier: "platform" });
const cloudflare = server({ id: "cloudflare", tier: "cdn" });
const fastly = server({ id: "fastly", tier: "cdn", confidence: "likely" });

const kinds = (...servers: Parameters<typeof routeHops>[0]) =>
  routeHops(servers).map(({ kind }) => kind);

describe("routeHops", () => {
  it("runs from the origin to the browser whatever the report's order", () => {
    expect(kinds(cloudflare, vercel, nginx)).toEqual(["server", "platform", "cdn", "browser"]);
  });

  it("puts the application behind the web server instead of forking", () => {
    expect(kinds(nginx, express)).toEqual(["app", "server", "browser"]);
    expect(layoutRoute(routeHops([nginx, express])).fork).toBeUndefined();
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

  it("connects an unknown origin straight to the browser when no server is known", () => {
    expect(kinds()).toEqual(["unknown", "browser"]);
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
    [[express, nginx, vercel, varnish, cloudflare]],
    [[express, nginx, vercel, varnish, cloudflare, fastly]],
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

  it("keeps the raised label of a six-hop route below the heading", () => {
    const [, second] = layout(express, nginx, vercel, varnish, cloudflare).nodes;
    const labelHeight = 30;
    const top =
      (second?.y ?? 0) - TILE.halfHeight - machineHeight("server") - LABEL_GAP - labelHeight;
    expect(second?.raised).toBe(true);
    expect(top).toBeGreaterThanOrEqual(34);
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

describe("protocolSpot", () => {
  const netlify = server({ id: "netlify", tier: "platform" });
  /** Lengths the popup passes for "HTTP/2" and "HTTP/1.1" */
  const LENGTHS = [33, 44];

  /** Outline of a machine on screen: its base extruded up to the top face */
  const silhouette = ({ x, y, kind }: PlacedHop) => {
    const { halfWidth: w, halfHeight: h } = TILE;
    const lift = machineHeight(kind);
    return [
      [x - w, y],
      [x, y + h],
      [x + w, y],
      [x + w, y - lift],
      [x, y - lift - h],
      [x - w, y - lift],
    ] as const;
  };
  const inside = (polygon: ReturnType<typeof silhouette>, [px, py]: [number, number]) =>
    polygon.every(([ax, ay], index) => {
      const [bx, by] = polygon[(index + 1) % polygon.length] as [number, number];
      return (bx - ax) * (py - ay) - (by - ay) * (px - ax) < 0;
    });

  it.each([
    [[]],
    [[nginx]],
    [[cloudflare]],
    [[nginx, cloudflare]],
    [[vercel, cloudflare]],
    [[nginx, vercel, cloudflare]],
    [[nginx, vercel, varnish, cloudflare]],
    [[nginx, cloudflare, fastly]],
    [[vercel, netlify, cloudflare]],
    [[nginx, vercel, varnish, cloudflare, fastly]],
  ])("keeps the text off every machine but for half a character at each end", (servers) => {
    const layout = layoutRoute(routeHops(servers));
    for (const length of LENGTHS) {
      const spot = protocolSpot(layout, length);
      if (!spot) throw new Error("no spot");
      const corners = [-1, 1].flatMap((a) =>
        [-1, 1].map((b): [number, number] => {
          const along = a * (length / 2 - 3);
          const across = b * 3.5;
          return spot.rising
            ? [spot.x + along + across, spot.y + (across - along) / 2]
            : [spot.x + along - across, spot.y + (along + across) / 2];
        }),
      );
      for (const corner of corners) {
        expect(corner[0]).toBeGreaterThan(0);
        expect(corner[0]).toBeLessThan(ROUTE_WIDTH);
        expect(corner[1]).toBeLessThan(layout.height);
        for (const node of layout.nodes) expect(inside(silhouette(node), corner)).toBe(false);
      }
    }
  });

  it("stays at the curb when the gap fits the text", () => {
    const layout = layoutRoute(routeHops([nginx, cloudflare, fastly]));
    const spot = protocolSpot(layout, 33);
    const [from, to] = layout.edges.at(-1) as [PlacedHop, PlacedHop];
    const dx = (spot?.x ?? 0) - from.x;
    const dy = (spot?.y ?? 0) - from.y;
    expect(spot?.rising).toBe(true);
    expect(spot?.from).toBe(from);
    expect(to.kind).toBe("browser");
    expect((dx + 2 * dy) / 2).toBe(13);
  });

  it("follows the lower arm when a fork meets the browser", () => {
    const layout = layoutRoute(routeHops([nginx, cloudflare, fastly]));
    expect(protocolSpot(layout, 33)?.from.branch).toBe(1);
  });

  it.each([[[nginx]], [[nginx, cloudflare]], [[nginx, vercel, varnish, cloudflare]]])(
    "centers the text halfway along the road",
    (servers) => {
      const layout = layoutRoute(routeHops(servers));
      const [from, to] = layout.edges.at(-1) as [PlacedHop, PlacedHop];
      for (const length of LENGTHS) {
        const spot = protocolSpot(layout, length);
        const dx = (spot?.x ?? 0) - from.x;
        const dy = (spot?.y ?? 0) - from.y;
        const u = spot?.rising ? (dx - 2 * dy) / 2 : (dx + 2 * dy) / 2;
        expect(u).toBeCloseTo((to.x - from.x) / 2);
      }
    },
  );
});

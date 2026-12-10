import type { ServerFinding, ServerTier } from "@/lib/types";

export type HopKind = ServerTier | "unknown" | "browser";

export interface Hop {
  kind: HopKind;
  servers: ServerFinding[];
  likely: boolean;
}

export interface PlacedHop extends Hop {
  /** Center of the machine's base */
  x: number;
  y: number;
  raised: boolean;
}

export const ROUTE_WIDTH = 360;
export const TILE = { halfWidth: 36, halfHeight: 18 };
export const SLAB = { height: 9, pitch: 11 };
export const LABEL_GAP = 6;

const STEP = { x: 84, y: 42 };
const NAME_LINE = 16;
const ROLE_LINE = 14;
const HEADING = 34;
const PADDING = { top: 12, bottom: 14 };

const SLABS: Record<HopKind, number> = { server: 3, platform: 2, cdn: 1, unknown: 1, browser: 1 };

/** Origin first. Servers of one tier share a hop because headers don't tell their order. */
export function routeHops(servers: ServerFinding[]): Hop[] {
  const hops = (["server", "platform", "cdn"] as const).flatMap((tier): Hop[] => {
    const found = servers.filter((server) => server.tier === tier);
    const likely = found.every(({ confidence }) => confidence === "likely");
    return found.length ? [{ kind: tier, servers: found, likely }] : [];
  });
  const origin: Hop[] =
    hops[0]?.kind === "cdn" ? [{ kind: "unknown", servers: [], likely: true }] : [];
  return [...origin, ...hops, { kind: "browser", servers: [], likely: false }];
}

export const slabCount = (kind: HopKind) => SLABS[kind];

/** Height of the top face above the ground */
export const machineHeight = (kind: HopKind) => (SLABS[kind] - 1) * SLAB.pitch + SLAB.height;

const labelHeight = ({ servers }: Hop) => Math.max(servers.length, 1) * NAME_LINE + ROLE_LINE;

/** Zigzags the hops along the two isometric axes, with labels on the outer side of each */
export function layoutRoute(hops: Hop[]): { nodes: PlacedHop[]; height: number } {
  const raised = hops.filter((_, index) => index % 2 === 1);
  const grounded = hops.filter((_, index) => index % 2 === 0);
  const raisedY = Math.max(
    ...raised.map(
      (hop) =>
        PADDING.top + labelHeight(hop) + LABEL_GAP + TILE.halfHeight + machineHeight(hop.kind),
    ),
    ...grounded.map((hop) => HEADING + TILE.halfHeight + machineHeight(hop.kind) - STEP.y),
  );
  const groundY = raisedY + STEP.y;
  const left = (ROUTE_WIDTH - STEP.x * (hops.length - 1)) / 2;
  return {
    nodes: hops.map((hop, index) => ({
      ...hop,
      x: left + index * STEP.x,
      y: index % 2 ? raisedY : groundY,
      raised: index % 2 === 1,
    })),
    height:
      groundY +
      TILE.halfHeight +
      LABEL_GAP +
      Math.max(...grounded.map(labelHeight)) +
      PADDING.bottom,
  };
}

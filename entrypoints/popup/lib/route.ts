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
  /** Label above the machine instead of below */
  raised: boolean;
  column: number;
  /** Set on the two machines of a fork: 0 on the upper arm, 1 on the lower */
  branch?: number;
}

export interface Fork {
  kind: HopKind;
  count: number;
  /** Middle of the gap between the two arms */
  x: number;
  y: number;
}

export interface RouteLayout {
  nodes: PlacedHop[];
  edges: [PlacedHop, PlacedHop][];
  /** Every way from the origin to the browser, one per arm of the fork */
  paths: PlacedHop[][];
  fork?: Fork;
  height: number;
}

export const ROUTE_WIDTH = 360;
export const TILE = { halfWidth: 36, halfHeight: 18 };
export const SLAB = { height: 9, pitch: 11 };
export const LABEL_GAP = 6;

const STEP = { x: 84, y: 42 };
/** The arms of a fork crowd the labels beside them, so short routes with one spread out */
const FORK_STEP = { x: 100, room: 120 };
const NAME_LINE = 16;
const ROLE_LINE = 14;
const HEADING = 34;
/** Raised labels centered left of this would run into the heading */
const HEADING_REACH = 132;
const PADDING = { top: 12, bottom: 14 };

const SLABS: Record<HopKind, number> = {
  app: 2,
  server: 3,
  platform: 2,
  proxy: 1,
  cdn: 1,
  unknown: 1,
  browser: 1,
};

/**
 * Origin first. Servers of one tier share a hop because headers don't tell their order.
 * An unknown origin stands in when no header names one.
 */
export function routeHops(servers: ServerFinding[]): Hop[] {
  const hops = (["app", "server", "platform", "proxy", "cdn"] as const).flatMap((tier): Hop[] => {
    const found = servers.filter((server) => server.tier === tier);
    return found.length ? [hopOf(tier, found)] : [];
  });
  const origin: Hop[] =
    !hops[0] || hops[0].kind === "cdn" || hops[0].kind === "proxy"
      ? [{ kind: "unknown", servers: [], likely: true }]
      : [];
  return [...origin, ...hops, { kind: "browser", servers: [], likely: false }];
}

function hopOf(kind: HopKind, servers: ServerFinding[]): Hop {
  return { kind, servers, likely: servers.every(({ confidence }) => confidence === "likely") };
}

export const slabCount = (kind: HopKind) => SLABS[kind];

/** Height of the top face above the ground */
export const machineHeight = (kind: HopKind) => (SLABS[kind] - 1) * SLAB.pitch + SLAB.height;

const labelHeight = ({ servers }: Hop) => Math.max(servers.length, 1) * NAME_LINE + ROLE_LINE;

/**
 * Zigzags the hops along the two isometric axes, with labels on the outer side of each.
 * The shared tier nearest the browser splits into two arms that run along both axes from the hop
 * before it and meet again at the hop after it; the second arm takes every server after the first.
 * Routes with a fork end on the upper level, so the browser fills the corner beside the upper arm.
 */
export function layoutRoute(hops: Hop[]): RouteLayout {
  const forkColumn = hops.findLastIndex(({ servers }) => servers.length > 1);
  const stepX =
    forkColumn < 0
      ? STEP.x
      : Math.max(STEP.x, Math.min(FORK_STEP.x, (ROUTE_WIDTH - FORK_STEP.room) / (hops.length - 1)));
  const available = ROUTE_WIDTH - 2 * (16 + TILE.halfWidth);
  const x = Math.min(stepX, available / (hops.length - 1));
  const step = { x, y: x / 2 };
  const left = (ROUTE_WIDTH - step.x * (hops.length - 1)) / 2;
  const shift = (forkColumn >= 0 || hops.length === 5) && hops.length % 2 ? 1 : 0;
  const level = (column: number) => ((column + shift) % 2 ? -1 : 0);
  const forkLevel = level(forkColumn + 1);

  const columns = hops.map((hop, column): PlacedHop[] => {
    const at = { x: left + column * step.x, column };
    if (column !== forkColumn) {
      return [{ ...hop, ...at, y: level(column) * step.y, raised: level(column) < 0 }];
    }
    const [first, ...rest] = hop.servers as [ServerFinding, ...ServerFinding[]];
    return [
      { ...hopOf(hop.kind, [first]), ...at, y: (forkLevel - 1) * step.y, raised: true, branch: 0 },
      { ...hopOf(hop.kind, rest), ...at, y: (forkLevel + 1) * step.y, raised: false, branch: 1 },
    ];
  });
  const nodes = columns.flat();

  const top = Math.max(
    ...nodes.map((node) => {
      const machineTop = node.y - TILE.halfHeight - machineHeight(node.kind);
      return node.raised
        ? (node.x < HEADING_REACH ? HEADING : PADDING.top) +
            labelHeight(node) +
            LABEL_GAP -
            machineTop
        : HEADING - machineTop;
    }),
  );
  for (const node of nodes) node.y += top;

  const height =
    Math.max(
      ...nodes.map(
        (node) => node.y + TILE.halfHeight + (node.raised ? 0 : LABEL_GAP + labelHeight(node)),
      ),
    ) + PADDING.bottom;

  const edges = columns
    .slice(1)
    .flatMap((column, index) =>
      (columns[index] as PlacedHop[]).flatMap((from) =>
        column.map((to): [PlacedHop, PlacedHop] => [from, to]),
      ),
    );
  const paths = columns.reduce<PlacedHop[][]>(
    (partial, column) => partial.flatMap((path) => column.map((node) => [...path, node])),
    [[]],
  );
  const [upper, lower] = columns[forkColumn] ?? [];
  const fork = upper &&
    lower && {
      kind: upper.kind,
      count: upper.servers.length + lower.servers.length,
      x: upper.x,
      y: (upper.y + TILE.halfHeight + lower.y - TILE.halfHeight - machineHeight(lower.kind)) / 2,
    };
  return { nodes, edges, paths, fork, height };
}

export interface GroundLabel {
  /** Center of the text */
  x: number;
  y: number;
  /** The cable climbs toward the browser, so the text runs up to the right */
  rising: boolean;
  /** The machine the cable comes from */
  from: PlacedHop;
}

/** Distance from the cable to the middle of the text, in ground units */
const CURB = 13;
/** Half the cap height of 9px text */
const TEXT_HALF_HEIGHT = 3.5;
/** How far each end of the text may slip under a machine, about half a character */
const TEXT_HIDDEN = 3;
const CURB_STEP = 0.5;

/**
 * Where text of the given length lies on the ground: halfway along the road between the machine
 * before the browser and the browser, beside the cable on the side facing the viewer. Ground units
 * run along the cable (u) and toward the viewer (v); each machine's footprint spans ±halfHeight on
 * both. The machine behind the cable (the one before the browser when the cable rises, the browser
 * when it falls) hides the ground behind its silhouette, less of it the farther from the cable, so
 * the text moves away from the cable only as far as it needs to stay mostly uncovered.
 */
export function protocolSpot({ edges }: RouteLayout, length: number): GroundLabel | undefined {
  const [from, to] = edges.findLast(([, end]) => end.kind === "browser") ?? [];
  if (!from || !to) return;
  const h = TILE.halfHeight;
  const rising = to.y < from.y;
  const span = to.x - from.x;
  const u = span / 2;
  const start = u - length / 2 + TEXT_HIDDEN;
  const end = u + length / 2 - TEXT_HIDDEN;
  const clear = h + TEXT_HALF_HEIGHT;
  const covered = (v: number) => {
    const near = v - TEXT_HALF_HEIGHT;
    const behind = (machine: PlacedHop) => Math.min(machineHeight(machine.kind), h - near);
    return rising
      ? start < h + behind(from) || end > span - h
      : start < h || end > span - h - behind(to);
  };
  let v = CURB;
  while (v < clear && covered(v)) v += CURB_STEP;
  return rising
    ? { x: from.x + u + v, y: from.y + (v - u) / 2, rising, from }
    : { x: from.x + u - v, y: from.y + (u + v) / 2, rising, from };
}

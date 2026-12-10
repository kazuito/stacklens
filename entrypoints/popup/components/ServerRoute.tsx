import { Popover } from "@base-ui/react/popover";
import { type CSSProperties, Fragment, type ReactNode } from "react";
import type { ServerFinding } from "@/lib/types";
import { currentBrowser } from "../lib/browser";
import { cn } from "../lib/cn";
import {
  type HopKind,
  layoutRoute,
  machineHeight,
  type PlacedHop,
  ROUTE_WIDTH,
  routeHops,
  SLAB,
  slabCount,
  TILE,
} from "../lib/route";
import { FindingLink } from "./FindingLink";
import { Logo } from "./Logo";
import { Version } from "./Version";

const ROLE: Record<HopKind, string> = {
  server: "Web server",
  platform: "Hosting",
  cdn: "CDN",
  unknown: "Origin",
  browser: "Browser",
};

const SECONDS_PER_HOP = 1.4;
/** Half a hop out of step, so one packet is on a cable while the other passes a machine */
const PACKET_OFFSETS = [0, 1.5];
/** Packets on a shorter route wait at the browser, which leaves a gap between pairs */
const MIN_CYCLE_HOPS = 2;

interface ServerRouteProps {
  servers: ServerFinding[];
  scanTime: ReactNode;
  className?: string;
}

export function ServerRoute({ servers, scanTime, className }: ServerRouteProps) {
  const { nodes, height } = layoutRoute(routeHops(servers));
  return (
    <section
      aria-labelledby="servers-title"
      style={{ "--route-height": `${height}px` } as CSSProperties}
      className={cn(
        "relative h-(--route-height) flex-none overflow-hidden border-t border-line bg-bg-subtle",
        className,
      )}
    >
      <div
        className="absolute inset-0 bg-[radial-gradient(var(--color-line-strong)_1px,transparent_1px),radial-gradient(var(--color-line-strong)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_50%_55%,black,transparent_70%)] bg-size-[28px_14px] bg-position-[0_0,14px_7px]"
        aria-hidden="true"
      />
      <h2
        id="servers-title"
        className="absolute top-3 left-4 text-label/4 font-medium text-fg-muted"
      >
        Served by
      </h2>
      <Cables nodes={nodes} height={height} />
      <ol>
        {nodes.map((node) => (
          <Node key={node.kind} node={node} />
        ))}
      </ol>
      <div className="absolute right-4 bottom-3 flex">{scanTime}</div>
    </section>
  );
}

function Cables({ nodes, height }: { nodes: PlacedHop[]; height: number }) {
  const path = `M${nodes.map(({ x, y }) => `${x} ${y}`).join("L")}`;
  const hops = nodes.length - 1;
  const cycleHops = Math.max(hops, MIN_CYCLE_HOPS);
  return (
    <svg
      viewBox={`0 0 ${ROUTE_WIDTH} ${height}`}
      width={ROUTE_WIDTH}
      height={height}
      className="absolute inset-0"
      aria-hidden="true"
    >
      {nodes.slice(1).map((to, index) => {
        const from = nodes[index] as PlacedHop;
        return (
          <path
            key={to.kind}
            d={`M${from.x} ${from.y}L${to.x} ${to.y}`}
            strokeWidth="1.5"
            strokeDasharray={from.likely || to.likely ? "3 4" : undefined}
            className="stroke-fg-faint"
          />
        );
      })}
      <g data-capture-exclude="" className="motion-reduce:hidden">
        {PACKET_OFFSETS.map((offset) => (
          <circle
            key={offset}
            r="2.5"
            style={
              {
                offsetPath: `path("${path}")`,
                animationDuration: `${cycleHops * SECONDS_PER_HOP}s`,
                animationDelay: `${-offset * SECONDS_PER_HOP}s`,
                "--packet-distance": `${(cycleHops / hops) * 100}%`,
              } as CSSProperties
            }
            className="animate-packet fill-info"
          />
        ))}
      </g>
    </svg>
  );
}

function Node({ node }: { node: PlacedHop }) {
  const { kind, servers, x, y, raised } = node;
  const [server, ...others] = servers;
  const edge = raised
    ? { bottom: `calc(100% - ${y + TILE.halfHeight}px)` }
    : { top: `${y - machineHeight(kind) - TILE.halfHeight}px` };
  const stack = cn(
    "pointer-events-none flex w-full items-center-safe gap-1.5 outline-none *:pointer-events-auto focus-visible:outline-none",
    raised ? "flex-col-reverse" : "flex-col",
  );
  return (
    <li
      style={{ left: `${x}px`, width: `${2 * Math.min(x - 16, 60)}px`, ...edge }}
      className="pointer-events-none absolute -translate-x-1/2"
    >
      {server && !others.length ? (
        <FindingLink finding={server} className={cn("group/node", stack)}>
          <Machine node={node} />
          <Label node={node}>
            <span className="flex items-center gap-1.5">
              <span className="text-label/4 font-medium decoration-fg-faint underline-offset-3 group-hover/node:underline">
                {server.name}
              </span>
              <Version value={server.version} className="leading-4" />
            </span>
          </Label>
        </FindingLink>
      ) : kind === "unknown" ? (
        <UnknownOrigin className={cn("group/node", stack)}>
          <Machine node={node} />
          <Label node={node}>
            <span className="text-label/4 text-fg-muted">Unknown</span>
          </Label>
        </UnknownOrigin>
      ) : (
        <div className={stack}>
          <Machine node={node} />
          <Label node={node}>
            {kind === "browser" ? (
              <span className="text-label/4 font-medium">{currentBrowser().name}</span>
            ) : (
              servers.map((item) => (
                <FindingLink
                  key={item.id}
                  finding={item}
                  className="flex items-center gap-1.5 rounded-sm text-label/4 font-medium"
                  linkClassName="decoration-fg-faint underline-offset-3 hover:underline"
                >
                  {item.name}
                  <Version value={item.version} className="leading-4" />
                </FindingLink>
              ))
            )}
          </Label>
        </div>
      )}
    </li>
  );
}

function Label({ node: { kind, likely }, children }: { node: PlacedHop; children: ReactNode }) {
  return (
    <span className="flex flex-col items-center whitespace-nowrap rounded-sm outline-offset-2 group-focus-visible/node:outline-2 group-focus-visible/node:outline-fg">
      {children}
      <span className="text-meta/3.5 text-fg-faint">
        {ROLE[kind]}
        {likely && kind !== "unknown" && ", likely"}
      </span>
    </span>
  );
}

function UnknownOrigin({ className, children }: { className: string; children: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger openOnHover delay={150} className={cn("cursor-pointer", className)}>
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="w-max max-w-56 origin-(--transform-origin) rounded-lg border border-line bg-bg px-3 py-2.5 shadow-lg shadow-black/8 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:shadow-black/50">
            <Popover.Description className="text-pretty text-meta text-fg-muted">
              The response headers name only the CDN, not what is behind it.
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Machine({ node }: { node: PlacedHop }) {
  const { kind, likely } = node;
  const { halfWidth: w, halfHeight: h } = TILE;
  const lift = machineHeight(kind);
  const height = lift + 2 * h;
  return (
    <span className="relative block transition-transform duration-150 group-hover/node:-translate-y-0.5 motion-reduce:transition-none">
      <svg
        viewBox={`0 0 ${2 * w} ${height}`}
        width={2 * w}
        height={height}
        className="block overflow-visible stroke-line-strong"
        strokeLinejoin="round"
        strokeDasharray={likely ? "3 3" : undefined}
        aria-hidden="true"
      >
        {Array.from({ length: slabCount(kind) }, (_, index) => {
          const top = lift + h - SLAB.height - index * SLAB.pitch;
          return (
            <Fragment key={top}>
              <path
                d={`M0 ${top}v${SLAB.height}l${w} ${h}v${-SLAB.height}Z`}
                className="fill-bg-muted"
              />
              <path
                d={`M${2 * w} ${top}v${SLAB.height}l${-w} ${h}v${-SLAB.height}Z`}
                className="fill-line"
              />
              <path
                d={`M0 ${top}L${w} ${top - h}L${2 * w} ${top}L${w} ${top + h}Z`}
                className="fill-bg"
              />
              {!likely && kind !== "browser" && (
                <circle cx={w + 7} cy={top + h + 1} r="1.25" className="fill-ok stroke-none" />
              )}
            </Fragment>
          );
        })}
      </svg>
      <span
        style={{ height: `${2 * h}px` }}
        className="absolute inset-x-0 top-0 flex items-center justify-center"
      >
        <TopFace node={node} />
      </span>
    </span>
  );
}

/** Lies on the top face along its edges, upright when seen from the lower right */
function TopFace({ node: { kind, servers } }: { node: PlacedHop }) {
  return (
    <span className="flex items-center gap-1 [transform:matrix(1,-0.5,1,0.5,0,0)]">
      {kind === "unknown" && <span className="text-title text-fg-faint">?</span>}
      {kind === "browser" && (
        <img src={currentBrowser().logo} alt="" className="size-6 object-contain" />
      )}
      {servers.slice(0, 2).map(({ id, name }) => (
        <Logo
          key={id}
          id={id}
          name={name}
          size="machine"
          className={cn(servers.length > 1 && "size-3.5 text-body")}
        />
      ))}
    </span>
  );
}

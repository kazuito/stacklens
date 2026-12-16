import { Popover } from "@base-ui/react/popover";
import { type CSSProperties, Fragment, type ReactNode, useState } from "react";
import type { HttpVersion, ServerFinding } from "@/lib/types";
import { type Browser, useBrowser } from "../lib/browser";
import { cn } from "../lib/cn";
import {
  type Fork,
  type HopKind,
  layoutRoute,
  machineHeight,
  type PlacedHop,
  protocolSpot,
  ROUTE_WIDTH,
  type RouteLayout,
  routeHops,
  SLAB,
  slabCount,
  TILE,
} from "../lib/route";
import { FindingLink } from "./FindingLink";
import { Logo } from "./Logo";
import { Version } from "./Version";

const ROLE: Record<HopKind, string> = {
  app: "Application",
  server: "Web server",
  platform: "Hosting",
  cdn: "CDN",
  proxy: "Proxy",
  unknown: "Origin",
  browser: "Browser",
};

const PLURAL: Record<HopKind, string> = {
  app: "application servers",
  server: "web servers",
  platform: "hosting platforms",
  cdn: "CDNs",
  proxy: "proxies",
  unknown: "origins",
  browser: "browsers",
};

const SECONDS_PER_HOP = 1.4;
/** Half a hop out of step, so one packet is on a cable while the other passes a machine */
const PACKET_OFFSETS = [0, 1.5];
/** Packets on a shorter route wait at the browser, which leaves a gap between pairs */
const MIN_CYCLE_HOPS = 2;

interface ServerRouteProps {
  servers: ServerFinding[];
  protocol?: HttpVersion;
  scanTime: ReactNode;
  className?: string;
}

const FORK = "fork";

const nodeKey = ({ kind, branch }: PlacedHop) => `${kind}${branch ?? ""}`;

export function ServerRoute({ servers, protocol, scanTime, className }: ServerRouteProps) {
  const layout = layoutRoute(routeHops(servers));
  const { nodes, fork, height } = layout;
  const [active, setActive] = useState<string | null>(null);
  const browser = useBrowser();
  const arms = nodes.filter((node) => node.branch !== undefined);
  const focused = active === FORK ? arms : arms.filter((node) => nodeKey(node) === active);
  const muted = new Set(
    focused.length === 1 ? arms.filter((node) => node !== focused[0]).map(nodeKey) : [],
  );
  const track = (key: string) => (on: boolean) =>
    setActive((current) => (on ? key : current === key ? null : current));
  return (
    <section
      aria-labelledby="servers-title"
      style={{ "--route-height": `${height}px` } as CSSProperties}
      className={cn(
        "relative h-(--route-height) flex-none overflow-hidden bg-bg-subtle",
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
      {protocol && <p className="sr-only">Loaded over {protocol} from the nearest server</p>}
      <Cables layout={layout} protocol={protocol} focused={focused} muted={muted} />
      {fork && <ForkNote fork={fork} onActive={track(FORK)} />}
      <ol>
        {nodes.map((node) => (
          <Node
            key={nodeKey(node)}
            node={node}
            browser={browser}
            muted={muted.has(nodeKey(node))}
            onActive={track(nodeKey(node))}
          />
        ))}
      </ol>
      <div className="absolute right-4 bottom-3 flex">{scanTime}</div>
    </section>
  );
}

interface CablesProps {
  layout: RouteLayout;
  protocol?: HttpVersion;
  focused: PlacedHop[];
  muted: Set<string>;
}

function Cables({ layout, protocol, focused, muted }: CablesProps) {
  const { edges, paths, height } = layout;
  const hops = (paths[0]?.length ?? 1) - 1;
  const cycleHops = Math.max(hops, MIN_CYCLE_HOPS);
  const packets =
    paths.length > 1
      ? paths.map((path, index) => ({ path, offset: PACKET_OFFSETS[index] ?? 0 }))
      : PACKET_OFFSETS.map((offset) => ({ path: paths[0] ?? [], offset }));
  const isMuted = (node: PlacedHop) => muted.has(nodeKey(node));
  return (
    <svg
      viewBox={`0 0 ${ROUTE_WIDTH} ${height}`}
      width={ROUTE_WIDTH}
      height={height}
      className="absolute inset-0"
      aria-hidden="true"
    >
      {edges.map(([from, to]) => (
        <path
          key={`${nodeKey(from)}-${nodeKey(to)}`}
          d={`M${from.x} ${from.y}L${to.x} ${to.y}`}
          strokeWidth="1.5"
          strokeDasharray={from.likely || to.likely ? "3 4" : undefined}
          className={cn(
            "stroke-fg-faint transition-[stroke,opacity] duration-200 motion-reduce:transition-none",
            (focused.includes(from) || focused.includes(to)) && "stroke-fg-muted",
            (isMuted(from) || isMuted(to)) && "opacity-30",
          )}
        />
      ))}
      {protocol && <ProtocolLabel layout={layout} protocol={protocol} isMuted={isMuted} />}
      <g data-capture-exclude="" className="motion-reduce:hidden">
        {packets.map(({ path, offset }) => (
          <circle
            key={offset}
            r="2.5"
            style={
              {
                offsetPath: `path("M${path.map(({ x, y }) => `${x} ${y}`).join("L")}")`,
                animationDuration: `${cycleHops * SECONDS_PER_HOP}s`,
                animationDelay: `${-offset * SECONDS_PER_HOP}s`,
                "--packet-distance": `${(cycleHops / hops) * 100}%`,
              } as CSSProperties
            }
            className={cn(
              "animate-packet fill-info transition-opacity duration-200",
              path.some(isMuted) && "opacity-25",
            )}
          />
        ))}
      </g>
    </svg>
  );
}

const GROUND = { rising: "1 -0.5 1 0.5", falling: "1 0.5 -1 0.5" };
/** Ground units per character of 9px text */
const CHARACTER = 5.5;

interface ProtocolLabelProps {
  layout: RouteLayout;
  protocol: HttpVersion;
  isMuted: (node: PlacedHop) => boolean;
}

function ProtocolLabel({ layout, protocol, isMuted }: ProtocolLabelProps) {
  const spot = protocolSpot(layout, protocol.length * CHARACTER);
  if (!spot) return null;
  const { x, y, rising, from } = spot;
  return (
    <text
      transform={`matrix(${rising ? GROUND.rising : GROUND.falling} ${x} ${y})`}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize="9"
      fontWeight="500"
      strokeWidth="3"
      strokeLinejoin="round"
      paintOrder="stroke"
      className={cn(
        "fill-fg-muted stroke-bg-subtle transition-opacity duration-200 motion-reduce:transition-none",
        isMuted(from) && "opacity-30",
      )}
    >
      {protocol}
    </text>
  );
}

/** Sits in the middle of the rhombus, between the two arms of the fork */
interface ForkNoteProps {
  fork: Fork;
  onActive: (active: boolean) => void;
}

function ForkNote({ fork: { kind, count, x, y }, onActive }: ForkNoteProps) {
  return (
    <Hint
      text={`${count === 2 ? "Both" : `All ${count}`} ${PLURAL[kind]} are in the response chain, in an order the headers don't show.`}
      label="Order unknown"
      onActive={onActive}
      style={{ left: `${x}px`, top: `${y}px` }}
      className="absolute grid size-4 -translate-1/2 place-items-center rounded-full border border-line bg-bg text-fg-faint shadow-xs shadow-black/5 transition-colors duration-150 hover:border-line-strong hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg data-popup-open:border-line-strong data-popup-open:text-fg-muted"
    >
      <svg
        viewBox="0 0 10 10"
        width="10"
        height="10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3.5 8V2M1.75 3.75 3.5 2l1.75 1.75M6.5 2v6M4.75 6.25 6.5 8l1.75-1.75" />
      </svg>
    </Hint>
  );
}

interface NodeProps {
  node: PlacedHop;
  browser: Browser;
  muted: boolean;
  onActive: (active: boolean) => void;
}

function Node({ node, browser, muted, onActive }: NodeProps) {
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
      className={cn(
        "pointer-events-none absolute -translate-x-1/2 transition-opacity duration-200 motion-reduce:transition-none",
        muted && "opacity-40",
      )}
      onPointerEnter={() => onActive(true)}
      onPointerLeave={() => onActive(false)}
      onFocus={() => onActive(true)}
      onBlur={() => onActive(false)}
    >
      {server && !others.length ? (
        <FindingLink finding={server} className={cn("group/node", stack)}>
          <Machine node={node} browser={browser} />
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
        <Hint
          text="The response headers don't identify the origin."
          className={cn("group/node cursor-pointer", stack)}
        >
          <Machine node={node} browser={browser} />
          <Label node={node}>
            <span className="text-label/4 text-fg-muted">Unknown</span>
          </Label>
        </Hint>
      ) : (
        <div className={stack}>
          <Machine node={node} browser={browser} />
          <Label node={node}>
            {kind === "browser" ? (
              <span className="text-label/4 font-medium">{browser.name}</span>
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

interface HintProps {
  text: string;
  label?: string;
  className: string;
  style?: CSSProperties;
  onActive?: (active: boolean) => void;
  children: ReactNode;
}

function Hint({ text, label, className, style, onActive, children }: HintProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={150}
        aria-label={label}
        style={style}
        onPointerEnter={() => onActive?.(true)}
        onPointerLeave={() => onActive?.(false)}
        onFocus={() => onActive?.(true)}
        onBlur={() => onActive?.(false)}
        className={className}
      >
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="w-max max-w-56 origin-(--transform-origin) rounded-lg border border-line bg-bg px-3 py-2.5 shadow-lg shadow-black/8 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:shadow-black/50">
            <Popover.Description className="text-pretty text-meta text-fg-muted">
              {text}
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Machine({ node, browser }: { node: PlacedHop; browser: Browser }) {
  const { kind, likely } = node;
  const { halfWidth: w, halfHeight: h } = TILE;
  const lift = machineHeight(kind);
  const height = lift + 2 * h;
  return (
    <span className="block">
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
          <TopFace node={node} browser={browser} />
        </span>
      </span>
    </span>
  );
}

/** Lies on the top face along its edges, upright when seen from the lower right */
function TopFace({ node: { kind, servers }, browser }: { node: PlacedHop; browser: Browser }) {
  return (
    <span className="flex items-center gap-1 transform-[matrix(1,-0.5,1,0.5,0,0)]">
      {kind === "unknown" && <span className="text-title text-fg-faint">?</span>}
      {kind === "browser" && <img src={browser.logo} alt="" className="size-6 object-contain" />}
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

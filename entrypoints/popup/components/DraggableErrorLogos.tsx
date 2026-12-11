import { type Draggable, DraggableRenderer, inOrder, param, translate } from "dragology";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "../lib/cn";
import { ERROR_LOGOS, errorTile } from "./InspectError";
import { Logo } from "./Logo";

const REVIEWS_URL =
  "https://chromewebstore.google.com/detail/stacklens/ccbmgafbnpliniikodhojfdkgpcbekhp/reviews";
const TILE_RADIUS = 30;
const EDGE = 36;
const SNAP_RADIUS = 36;
const HOME = { x: 0, y: 0 };

type Point = { x: number; y: number };
type Tile = (typeof ERROR_LOGOS)[number];
type Positions = Record<Tile["id"], Point>;
type Canvas = { main: HTMLElement; width: number; height: number; center: Point };

const INITIAL_POSITIONS: Positions = { vue: HOME, react: HOME, svelte: HOME, angular: HOME };

export default function DraggableErrorLogos({ row }: { row: HTMLDivElement }) {
  const [canvas, setCanvas] = useState<Canvas | null>(null);

  useLayoutEffect(() => {
    const main = row.closest("main");
    if (!main) return;

    const measure = () => {
      const frame = main.getBoundingClientRect();
      const slot = row.getBoundingClientRect();
      setCanvas({
        main,
        width: frame.width,
        height: frame.height,
        center: {
          x: slot.left - frame.left + slot.width / 2,
          y: slot.top - frame.top + TILE_RADIUS,
        },
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    return () => observer.disconnect();
  }, [row]);

  return canvas && createPortal(<LogoCanvas canvas={canvas} />, canvas.main);
}

function LogoCanvas({ canvas }: { canvas: Canvas }) {
  const [positions, setPositions] = useState(INITIAL_POSITIONS);
  const [reviewRevealed, setReviewRevealed] = useState(false);
  const [rendererKey, setRendererKey] = useState(0);
  const tracking = useRef(false);
  const draggable = useMemo(() => makeDraggable(canvas), [canvas]);

  useEffect(() => {
    const cancel = () => {
      if (!tracking.current) return;
      tracking.current = false;
      setReviewRevealed(isReviewRevealed(positions));
      setRendererKey((key) => key + 1);
    };
    window.addEventListener("blur", cancel);
    document.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      document.removeEventListener("pointercancel", cancel);
      document.body.style.removeProperty("cursor");
    };
  }, [positions]);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10"
      onPointerDownCapture={(event) => {
        if (!event.isPrimary || event.button !== 0) event.stopPropagation();
      }}
    >
      <div className="relative z-10">
        <DraggableRenderer
          key={rendererKey}
          draggable={draggable}
          width={canvas.width}
          height={canvas.height}
          state={positions}
          onDropState={(next) => {
            setPositions(next);
            setReviewRevealed(isReviewRevealed(next));
          }}
          onDragState={(preview) => setReviewRevealed(isReviewRevealed(preview))}
          onDragStatus={(status) => {
            tracking.current = status.type === "dragging" || Boolean(status.pendingDrag);
          }}
        />
      </div>
      <a
        href={REVIEWS_URL}
        target="_blank"
        rel="noopener noreferrer"
        title="Rate StackLens on the Chrome Web Store"
        inert={!reviewRevealed}
        style={{ left: canvas.center.x, top: canvas.center.y }}
        className={cn(
          "absolute -translate-1/2 rounded-xs py-1 text-label font-medium whitespace-nowrap text-link underline-offset-3 select-none hover:underline focus-visible:outline-2 focus-visible:outline-link",
          reviewRevealed && "pointer-events-auto",
        )}
      >
        Psst, rate me
      </a>
    </div>
  );
}

function isReviewRevealed({ react, svelte }: Positions) {
  return !isDocked(react) || !isDocked(svelte);
}

function isDocked({ x, y }: Point) {
  return x === 0 && y === 0;
}

/** Holds the tile back near home and meets the pointer at the radius, so crossing it never jumps */
function pullHome(distance: number) {
  return distance ** 3 / SNAP_RADIUS ** 2;
}

function makeDraggable({ width, height, center }: Canvas): Draggable<Positions> {
  return ({ state, d, draggedId, setState }) => (
    <g>
      {ERROR_LOGOS.map((tile) => {
        const homeX = center.x + tile.x;
        const homeY = center.y + tile.y;
        const { x, y } = state[tile.id];
        const docked = isDocked(state[tile.id]);
        const lifted = draggedId === tile.id;
        return (
          // biome-ignore lint/correctness/useJsxKeyInIterable: Dragology uses the SVG id as its key.
          <foreignObject
            id={tile.id}
            dragologyZIndex={lifted ? 5 : docked ? tile.layer : 4}
            x={-TILE_RADIUS}
            y={-TILE_RADIUS}
            width={2 * TILE_RADIUS}
            height={2 * TILE_RADIUS}
            transform={translate(homeX + x, homeY + y)}
            className="overflow-visible"
            dragologyOnDrag={() => {
              const free = d.vary(state, [param(tile.id, "x"), param(tile.id, "y")], {
                constraint: (next) => [
                  ...inOrder([EDGE, homeX + next[tile.id].x, width - EDGE]),
                  ...inOrder([EDGE, homeY + next[tile.id].y, height - EDGE]),
                ],
              });
              const home = { ...state, [tile.id]: HOME };
              const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              return d
                .fixed(home)
                .withFloating({ tether: pullHome })
                .whenFar(free, { gap: SNAP_RADIUS })
                .withBranchTransition(false)
                .withDropTransition(reducedMotion ? false : 180);
            }}
          >
            <LogoButton
              tile={tile}
              lifted={lifted}
              docked={docked}
              onMove={() =>
                setState(
                  {
                    ...state,
                    [tile.id]: docked ? { x: 0, y: height - EDGE - homeY } : HOME,
                  },
                  { transition: !window.matchMedia("(prefers-reduced-motion: reduce)").matches },
                )
              }
            />
          </foreignObject>
        );
      })}
    </g>
  );
}

function LogoButton({
  tile,
  lifted,
  docked,
  onMove,
}: {
  tile: Tile;
  lifted: boolean;
  docked: boolean;
  onMove: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={docked ? `Move ${tile.name} logo` : `Return ${tile.name} logo`}
      onClick={(event) => {
        if (event.detail === 0) onMove();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (!event.repeat) onMove();
      }}
      className={cn(
        errorTile,
        tile.rotation,
        "group pointer-events-auto touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-safe:transition-[scale,box-shadow] motion-safe:duration-150",
        lifted
          ? "scale-105 cursor-grabbing shadow-[0_9px_20px_-5px_rgb(0_0_0/0.28)]"
          : "cursor-grab active:cursor-grabbing",
      )}
    >
      <Logo
        id={tile.id}
        name={tile.name}
        size="stage"
        className={cn(
          "pointer-events-none motion-safe:transition-[opacity,filter] motion-safe:duration-150",
          docked &&
            !lifted &&
            "opacity-80 saturate-50 group-hover:opacity-100 group-hover:saturate-100",
        )}
      />
    </button>
  );
}

import { lazy, Suspense, useState } from "react";
import { cn } from "../lib/cn";
import { Logo } from "./Logo";

const DraggableErrorLogos = lazy(() => import("./DraggableErrorLogos"));

export const ERROR_LOGOS = [
  { id: "react", name: "React", x: -72, y: 6, layer: 1, rotation: "-rotate-12" },
  { id: "vue", name: "Vue", x: -24, y: 0, layer: 2, rotation: "-rotate-4" },
  { id: "svelte", name: "Svelte", x: 24, y: 0, layer: 2, rotation: "rotate-4" },
  { id: "angular", name: "Angular", x: 72, y: 6, layer: 1, rotation: "rotate-12" },
] as const;

export const errorTile =
  "grid size-15 place-items-center rounded-2xl border border-line bg-bg shadow-[0_2px_8px_-2px_rgb(0_0_0/0.12)]";

export function InspectError({ message, restricted }: { message: string; restricted?: true }) {
  const [row, setRow] = useState<HTMLDivElement | null>(null);
  const logos = <StaticErrorLogos />;
  return (
    <div className="flex flex-col items-center py-4 text-center">
      <div ref={setRow} className="flex h-15 w-full justify-center">
        {restricted && row ? (
          <Suspense fallback={logos}>
            <DraggableErrorLogos row={row} />
          </Suspense>
        ) : (
          logos
        )}
      </div>
      <p className="mt-5 max-w-72 text-balance text-label text-fg-muted" role="alert">
        {message}
      </p>
    </div>
  );
}

function StaticErrorLogos() {
  return (
    <div className="isolate flex" aria-hidden="true">
      {ERROR_LOGOS.map(({ id, name, layer, rotation }) => (
        <span
          key={id}
          className={cn(
            errorTile,
            "not-first:-ml-3",
            rotation,
            layer === 1 ? "z-10 translate-y-1.5" : "z-20",
          )}
        >
          <Logo id={id} name={name} size="stage" className="opacity-80 saturate-50" />
        </span>
      ))}
    </div>
  );
}

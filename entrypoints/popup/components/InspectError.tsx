import { cn } from "../cn";
import { Logo } from "./Logo";

const TILES = [
  { id: "react", name: "React", className: "z-10 -rotate-12 translate-y-1.5" },
  { id: "vue", name: "Vue", className: "z-20 -rotate-4 -ml-5" },
  { id: "svelte", name: "Svelte", className: "z-20 rotate-4 -ml-5" },
  { id: "angular", name: "Angular", className: "z-10 rotate-12 translate-y-1.5 -ml-5" },
] as const;

export function InspectError({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center py-4 text-center" role="alert">
      <div className="isolate flex" aria-hidden="true">
        {TILES.map(({ id, name, className }) => (
          <span
            key={id}
            className={cn(
              "grid size-15 place-items-center rounded-2xl border border-line bg-bg shadow-[0_2px_8px_-2px_rgb(0_0_0/0.1)]",
              className,
            )}
          >
            <span className="opacity-80 saturate-50">
              <Logo id={id} name={name} size="stage" />
            </span>
          </span>
        ))}
      </div>
      <p className="mt-5 max-w-72 text-balance text-label text-fg-muted">{message}</p>
    </div>
  );
}

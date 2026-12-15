import { cn } from "../lib/cn";
import { useIcon3d } from "../lib/icon-3d";

const block =
  "block animate-shimmer bg-linear-90/srgb from-bg-muted from-25% via-line via-50% to-bg-muted to-75% bg-size-[200%_100%] motion-reduce:animate-none";

export function StageSkeleton() {
  const icon3d = useIcon3d();

  return (
    <div className="flex flex-col items-center" role="status" aria-label="Inspecting page">
      <span className={cn(block, "size-15 rounded-2xl", icon3d && "my-4.5")} />
      <span className={cn(block, "h-5 w-28 rounded-sm", icon3d ? "mt-1.5" : "mt-3.5")} />
      <span className={cn(block, "mt-3 h-4.5 w-36 rounded-sm")} />
    </div>
  );
}

export function LibrariesSkeleton() {
  return (
    <div className="mt-4 px-4" aria-hidden="true">
      <span className={cn(block, "h-3 w-16 rounded-sm")} />
      <div className="mt-3 flex gap-1.5">
        {[64, 88, 52, 76].map((width) => (
          <span key={width} className={cn(block, "h-6.5 rounded-full")} style={{ width }} />
        ))}
      </div>
    </div>
  );
}

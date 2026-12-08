const block =
  "block animate-shimmer bg-linear-90/srgb from-bg-muted from-25% via-line via-50% to-bg-muted to-75% bg-size-[200%_100%] motion-reduce:animate-none";

export function StageSkeleton() {
  return (
    <div className="flex flex-col items-center" role="status" aria-label="Inspecting page">
      <span className={`${block} size-15 rounded-2xl`} />
      <span className={`${block} mt-3.5 h-5 w-28 rounded-sm`} />
      <span className={`${block} mt-3 h-4.5 w-36 rounded-sm`} />
    </div>
  );
}

export function LibrariesSkeleton() {
  return (
    <div className="mt-5 px-4" aria-hidden="true">
      <span className={`${block} h-3 w-16 rounded-sm`} />
      <div className="mt-3 flex gap-1.5">
        {[64, 88, 52, 76].map((width) => (
          <span key={width} className={`${block} h-6.5 rounded-full`} style={{ width }} />
        ))}
      </div>
    </div>
  );
}

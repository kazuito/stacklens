const block =
  "block animate-shimmer bg-linear-90/srgb from-bg-muted from-25% via-line via-50% to-bg-muted to-75% bg-size-[200%_100%] motion-reduce:animate-none";

export function Skeleton() {
  return (
    <div className="mt-4" role="status" aria-busy="true" aria-label="Inspecting page">
      <div className="rounded-lg border border-line">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="flex items-center gap-3 border-t border-line px-3 py-2.5 first:border-t-0"
          >
            <span className={`${block} size-8 rounded-md`} />
            <span className={`${block} h-3 rounded-sm ${row === 0 ? "w-[55%]" : "w-2/5"}`} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-1.5">
        {[64, 88, 52, 76].map((width) => (
          <span key={width} className={`${block} h-6.5 rounded-full`} style={{ width }} />
        ))}
      </div>
    </div>
  );
}

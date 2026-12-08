import type { LibraryFinding } from "@/lib/types";
import { cn } from "../cn";
import { Logo } from "./Logo";

export function LibraryChip({ finding }: { finding: LibraryFinding }) {
  const likely = finding.confidence === "likely";

  return (
    <li
      className={cn(
        "inline-flex h-6.5 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-bg px-2",
        likely && "border-dashed border-line-strong",
      )}
      title={likely ? `${finding.name} (likely)` : finding.name}
    >
      <Logo id={finding.id} name={finding.name} size="chip" />
      <span className={cn("text-label font-medium", likely && "text-fg-muted")}>
        {finding.name}
      </span>
      {finding.version && (
        <span className="font-mono text-meta text-fg-faint">{finding.version}</span>
      )}
      {finding.modes.length > 0 && (
        <span className="min-w-0 truncate text-meta text-fg-faint">{finding.modes.join(", ")}</span>
      )}
    </li>
  );
}

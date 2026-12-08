import type { LibraryFinding } from "@/lib/types";
import { cn } from "../cn";
import { Homepage } from "./Homepage";
import { Logo } from "./Logo";
import { Version } from "./Version";

export function LibraryChip({ finding }: { finding: LibraryFinding }) {
  const likely = finding.confidence === "likely";
  const title = [finding.name, finding.version, finding.modes.join(", "), likely && "(likely)"]
    .filter(Boolean)
    .join(" ");

  return (
    <li className="flex min-w-0 max-w-full" title={title}>
      <Homepage
        id={finding.id}
        className={cn(
          "inline-flex h-6.5 min-w-0 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-bg px-2",
          likely && "border-dashed border-line-strong",
        )}
        linkClassName="transition-colors hover:border-line-strong hover:bg-bg-muted"
      >
        <Logo id={finding.id} name={finding.name} size="chip" />
        <span className={cn("min-w-0 truncate text-label font-medium", likely && "text-fg-muted")}>
          {finding.name}
        </span>
        <Version value={finding.version} />
        {finding.modes.length > 0 && (
          <span className="min-w-0 shrink-[100] truncate text-meta text-fg-faint">
            {finding.modes.join(", ")}
          </span>
        )}
      </Homepage>
    </li>
  );
}

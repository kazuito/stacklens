import { type LibraryFinding, PRIMITIVES_MODE } from "@/lib/types";
import { cn } from "../lib/cn";
import { minorVersion } from "../lib/version";
import { FindingLink } from "./FindingLink";
import { Logo } from "./Logo";
import { Version } from "./Version";

export function LibraryChip({
  finding,
  className,
}: {
  finding: LibraryFinding;
  className?: string;
}) {
  const likely = finding.confidence === "likely";
  const modes = finding.modes.filter((mode) => mode !== PRIMITIVES_MODE);

  return (
    <li className={cn("flex min-w-0 max-w-full", className)}>
      <FindingLink
        finding={finding}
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
        <Version value={finding.version && minorVersion(finding.version)} title={finding.version} />
        {modes.length > 0 && (
          <span className="min-w-0 shrink-100 truncate text-meta text-fg-faint">
            {modes.join(", ")}
          </span>
        )}
      </FindingLink>
    </li>
  );
}

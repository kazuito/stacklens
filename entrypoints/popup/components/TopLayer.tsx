import type { FrameworkFinding } from "@/lib/types";
import { Badge, LikelyBadge } from "./Badge";
import { FindingLink } from "./FindingLink";
import { Logo } from "./Logo";

export function TopLayer({ finding }: { finding: FrameworkFinding }) {
  const hasBadges = finding.modes.length > 0 || finding.confidence === "likely";

  return (
    <div className="text-center">
      <span className="mx-auto grid size-15 place-items-center rounded-2xl border border-line bg-bg shadow-[0_2px_8px_-2px_rgb(0_0_0/0.1)]">
        <Logo id={finding.id} name={finding.name} size="stage" />
      </span>
      <h1 className="mt-3 text-balance break-words text-[22px]/[1.2] font-semibold tracking-[-0.04em]">
        <FindingLink
          finding={finding}
          className="rounded-md"
          linkClassName="decoration-fg-faint decoration-2 underline-offset-4 hover:underline"
        >
          {finding.name}
        </FindingLink>
      </h1>
      {finding.version && (
        <p
          className="mx-auto mt-0.5 w-fit max-w-full truncate font-mono text-label text-fg-faint"
          title={finding.version}
        >
          {/^\d/.test(finding.version) ? `v${finding.version}` : finding.version}
        </p>
      )}
      {hasBadges && (
        <div className="mt-2 flex flex-wrap justify-center gap-1">
          {finding.confidence === "likely" && <LikelyBadge />}
          {finding.modes.map((mode) => (
            <Badge key={mode}>{mode}</Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export function NoFramework() {
  return (
    <div className="py-4 text-center">
      <h1 className="font-medium">No framework found</h1>
      <p className="mt-1 text-label text-fg-muted">
        The page is static HTML or uses a stack that isn't supported yet.
      </p>
    </div>
  );
}

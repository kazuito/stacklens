import { type FrameworkFinding, WIDGET_MODE } from "@/lib/types";
import { cn } from "../lib/cn";
import { Badge, LikelyBadge } from "./Badge";
import { FindingLink } from "./FindingLink";
import { Logo } from "./Logo";
import { RoleDetails } from "./RoleDetails";
import { Version } from "./Version";

const INSET = ["mx-3.5", "mx-7", "mx-10.5"];

interface LayerPlateProps {
  finding: FrameworkFinding;
  depth: number;
}

export function LayerPlate({ finding, depth }: LayerPlateProps) {
  return (
    <li
      className={cn(
        "relative flex h-8 items-center rounded-b-xl gap-2 dark:not-last:shadow-lg not-last:shadow-xs border border-t-0 border-line dark:border-bg bg-bg-subtle px-3",
        INSET[Math.min(depth, INSET.length - 1)],
      )}
      style={{ zIndex: -depth }}
    >
      <Logo id={finding.id} name={finding.name} size="chip" />
      <FindingLink
        finding={finding}
        className="min-w-0 truncate rounded-sm text-label font-medium"
        linkClassName="decoration-fg-faint underline-offset-3 hover:underline"
      >
        {finding.name}
      </FindingLink>
      <Version value={finding.version} />
      {finding.modes.includes(WIDGET_MODE) && <Badge>{WIDGET_MODE}</Badge>}
      {finding.confidence === "likely" && <LikelyBadge />}
      <RoleDetails finding={finding} />
    </li>
  );
}

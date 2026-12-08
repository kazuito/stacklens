import type { FrameworkFinding } from "@/lib/types";
import { cn } from "../cn";
import { LikelyBadge } from "./Badge";
import { Logo } from "./Logo";
import { RoleDetails } from "./RoleDetails";
import { Version } from "./Version";

const INSET = ["mx-4", "mx-6", "mx-8"];

interface LayerPlateProps {
  finding: FrameworkFinding;
  depth: number;
}

export function LayerPlate({ finding, depth }: LayerPlateProps) {
  return (
    <li
      className={cn(
        "flex h-8 items-center gap-2 rounded-b-lg border border-t-0 border-line bg-bg-subtle px-3",
        INSET[Math.min(depth, INSET.length - 1)],
      )}
    >
      <Logo id={finding.id} name={finding.name} size="chip" />
      <span className="whitespace-nowrap text-label font-medium">{finding.name}</span>
      <Version value={finding.version} className="whitespace-nowrap" />
      {finding.confidence === "likely" && <LikelyBadge />}
      <RoleDetails finding={finding} />
    </li>
  );
}

import type { FrameworkFinding } from "@/lib/types";
import { Badge, LikelyBadge } from "./Badge";
import { Logo } from "./Logo";

const ROLE_LABEL = {
  meta: "Framework",
  router: "Router",
  runtime: "Runtime",
} as const;

const STYLE = {
  primary: {
    row: "py-3.5",
    tile: "size-10 rounded-lg",
    body: "pt-px",
    name: "text-title font-semibold tracking-[-0.03em]",
    version: "text-label",
    role: "pt-1",
  },
  secondary: {
    row: "py-2.5",
    tile: "size-8 rounded-md",
    body: "pt-1.25",
    name: "font-medium tracking-[-0.01em]",
    version: "text-meta",
    role: "pt-1.5",
  },
} as const;

interface StackLayerProps {
  finding: FrameworkFinding;
  primary: boolean;
}

export function StackLayer({ finding, primary }: StackLayerProps) {
  const style = STYLE[primary ? "primary" : "secondary"];

  return (
    <li
      className={`flex items-start gap-3 border-t border-line px-3 first:border-t-0 ${style.row}`}
    >
      <span
        className={`grid flex-none place-items-center border border-line bg-bg-subtle ${style.tile}`}
      >
        <Logo id={finding.id} name={finding.name} size={primary ? "primary" : "tile"} />
      </span>
      <div className={`min-w-0 flex-1 ${style.body}`}>
        <div className="flex flex-wrap items-baseline gap-1.5">
          <span className={style.name}>{finding.name}</span>
          {finding.version && (
            <span className={`font-mono text-fg-faint ${style.version}`}>{finding.version}</span>
          )}
          {finding.confidence === "likely" && <LikelyBadge />}
        </div>
        {finding.modes.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {finding.modes.map((mode) => (
              <Badge key={mode}>{mode}</Badge>
            ))}
          </div>
        )}
      </div>
      <span className={`whitespace-nowrap text-meta text-fg-faint ${style.role}`}>
        {ROLE_LABEL[finding.role]}
      </span>
    </li>
  );
}

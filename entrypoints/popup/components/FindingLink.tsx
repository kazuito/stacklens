import { PreviewCard } from "@base-ui/react/preview-card";
import { type ReactNode, useState } from "react";
import { homepageFor } from "@/lib/links";
import type { Finding } from "@/lib/types";
import { cn } from "../lib/cn";
import { type EvidencePart, evidenceParts, splitTail, visibleEvidence } from "../lib/evidence";
import { versionLabel } from "../lib/version";
import { LikelyBadge } from "./Badge";

const evidenceCard = PreviewCard.createHandle<Finding>();

interface FindingLinkProps {
  finding: Finding;
  className?: string;
  linkClassName?: string;
  children: ReactNode;
}

/** Links to the finding's homepage and shows what the detection was based on while hovered */
export function FindingLink({ finding, className, linkClassName, children }: FindingLinkProps) {
  const url = homepageFor(finding.id);
  const focusable =
    "outline-none focus-visible:outline-2 focus-visible:outline-fg focus-visible:outline-solid";

  if (!finding.evidence.length) {
    return url ? (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className={cn(focusable, className, linkClassName)}
      >
        {children}
      </a>
    ) : (
      <span className={className}>{children}</span>
    );
  }

  return (
    <PreviewCard.Trigger
      handle={evidenceCard}
      payload={finding}
      delay={600}
      closeDelay={150}
      render={url ? undefined : <span />}
      {...(url && { href: url, target: "_blank", rel: "noreferrer" })}
      className={cn(focusable, className, url && linkClassName)}
    >
      {children}
    </PreviewCard.Trigger>
  );
}

/** One card shared by every FindingLink, so moving to another link while it is open skips the delay */
export function EvidenceCard() {
  const [pinned, setPinned] = useState<{ id: string; side: Side }>();
  return (
    <PreviewCard.Root handle={evidenceCard} onOpenChange={(open) => !open && setPinned(undefined)}>
      {({ payload: finding }) => {
        const side = pinned && pinned.id === finding?.id ? pinned.side : undefined;
        return (
          <PreviewCard.Portal>
            <PreviewCard.Positioner
              side={side ?? (finding && "tier" in finding ? "top" : "bottom")}
              collisionAvoidance={side ? { side: "none" } : undefined}
              sideOffset={6}
              collisionPadding={8}
            >
              <PreviewCard.Popup className="max-h-(--available-height) w-max max-w-[min(--spacing(72),var(--available-width))] origin-(--transform-origin) overflow-y-auto rounded-lg border border-line bg-bg px-3 py-2.5 text-left shadow-lg shadow-black/8 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:shadow-black/50">
                {finding && (
                  <Evidence
                    key={finding.id}
                    finding={finding}
                    onExpand={(current) => setPinned({ id: finding.id, side: current })}
                  />
                )}
              </PreviewCard.Popup>
            </PreviewCard.Positioner>
          </PreviewCard.Portal>
        );
      }}
    </PreviewCard.Root>
  );
}

type Side = "top" | "bottom" | "left" | "right";

const isSide = (value: string | null | undefined): value is Side =>
  value === "top" || value === "bottom" || value === "left" || value === "right";

/** `onExpand` receives the side the card sits on, so growing taller never flips it away from the pointer */
function Evidence({ finding, onExpand }: { finding: Finding; onExpand: (side: Side) => void }) {
  const likely = finding.confidence === "likely";
  const [expanded, setExpanded] = useState(false);
  const { shown, hidden } = visibleEvidence(finding.evidence, expanded);
  const collapsible = expanded || hidden > 0;
  return (
    <>
      <p className="flex items-center gap-1.5 text-label font-medium">
        <span className="min-w-0 truncate">Why {finding.name}</span>
        {likely && <LikelyBadge />}
      </p>
      {(finding.version || finding.modes.length > 0) && (
        <p className="mt-0.5 text-meta wrap-break-word text-fg-faint">
          {finding.version && <span className="font-mono">{versionLabel(finding.version)}</span>}
          {finding.version && finding.modes.length > 0 && " · "}
          {finding.modes.join(", ")}
        </p>
      )}
      <ul className="mt-2 flex flex-col gap-1.5">
        {shown.map((evidence) => (
          <li key={JSON.stringify(evidence)} className="flex gap-2 text-meta text-fg-muted">
            <span
              className={cn(
                "mt-1.5 size-1 flex-none rounded-full bg-line-strong",
                evidence.likely && "border border-fg-faint bg-transparent",
              )}
            />
            <span className="min-w-0 text-pretty wrap-break-word">
              {evidenceParts(evidence).map((part, index) =>
                // biome-ignore lint/suspicious/noArrayIndexKey: parts are static per evidence
                part.code ? <Code key={index} part={part} /> : part.text,
              )}
              {evidence.version && (
                <span className="ml-1 whitespace-nowrap font-mono text-fg-faint">
                  → {versionLabel(evidence.version)}
                </span>
              )}
              {evidence.likely && <span className="ml-1 text-fg-faint">(heuristic)</span>}
            </span>
          </li>
        ))}
      </ul>
      {collapsible && (
        <button
          type="button"
          onClick={(event) => {
            const side = event.currentTarget.closest("[data-side]")?.getAttribute("data-side");
            if (!expanded && isSide(side)) onExpand(side);
            setExpanded(!expanded);
          }}
          aria-expanded={expanded}
          className="mt-1.5 ml-3 cursor-pointer rounded-sm text-meta text-fg-faint outline-none transition-colors hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-fg"
        >
          {expanded ? "Show less" : `Show ${hidden} more`}
        </button>
      )}
      {likely && (
        <p className="mt-2 border-t border-line pt-2 text-meta text-fg-faint">
          Best guess, from heuristics only.
        </p>
      )}
    </>
  );
}

function Code({ part: { text, middle } }: { part: EvidencePart }) {
  const className = "rounded-sm bg-bg-muted px-1 font-mono text-[0.95em] text-fg";
  const [head, tail] = middle ? splitTail(text) : ["", text];
  if (!head) return <code className={className}>{text}</code>;
  return (
    <code className={cn(className, "inline-flex max-w-full")} title={text}>
      <span className="truncate">{head}</span>
      <span className="shrink-0">{tail}</span>
    </code>
  );
}

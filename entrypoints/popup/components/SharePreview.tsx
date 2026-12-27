import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PageIcon, PagePreview, Report } from "@/lib/types";
import { copyText } from "../lib/capture";
import { cn } from "../lib/cn";
import { LYING, type Size, standingPose } from "../lib/share-pose";
import { useCopy } from "../lib/useCopy";
import { PillButton } from "./PillButton";
import { StackCard } from "./StackCard";

const FALLBACK_SIZE: Size = { width: 1200, height: 630 };

interface SharePreviewProps {
  preview: PagePreview;
  report: Report;
}

export function SharePreview({ preview, report }: SharePreviewProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [natural, setNatural] = useState<Size>();
  const [standing, setStanding] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [pose, setPose] = useState(LYING);
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const { state, run } = useCopy();
  const { title, description } = preview;
  const hasText = Boolean(title || description);

  useLayoutEffect(() => {
    const size = natural?.width && natural.height ? natural : FALLBACK_SIZE;
    setPose(standing ? standingPose(textRef.current?.offsetHeight ?? 0, size) : LYING);
  }, [standing, natural]);

  useEffect(() => {
    const section = sectionRef.current;
    if (standing && section) return followGrowth(section, pose.height);
  }, [standing, pose.height]);

  if (imageFailed) return null;

  const layBack = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !standing || event.defaultPrevented) return;
    event.preventDefault();
    setStanding(false);
  };
  const print = () => {
    setStanding(false);
    setPrinting(true);
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Share image"
      onKeyDown={layBack}
      style={{ height: pose.height }}
      className="relative isolate mt-auto flex-none overflow-hidden transition-[height] duration-700 ease-out-quint motion-reduce:transition-none"
    >
      <div className="absolute -bottom-15 left-27.5 h-[314px] w-150 perspective-[800px] perspective-origin-[20%_0%]">
        <button
          type="button"
          aria-label={standing ? "Lay the share image back down" : "Show the whole share image"}
          aria-expanded={standing}
          onClick={() => setStanding(!standing)}
          style={pose.image}
          className={cn(
            "absolute bottom-0 left-0 block w-full origin-bottom cursor-pointer overflow-hidden opacity-0 outline-none transition-[opacity,transform,height,border-radius,filter] duration-700 ease-out-quint focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-info motion-reduce:transition-none",
            natural && "opacity-100",
            !standing && "hover:brightness-110",
          )}
        >
          <img
            src={preview.image}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) =>
              setNatural({ width: naturalWidth, height: naturalHeight })
            }
            onError={() => setImageFailed(true)}
            className="block size-full object-cover"
          />
        </button>
      </div>
      {hasText && (
        <div
          className={cn(
            "pointer-events-none transition-opacity duration-300 motion-reduce:transition-none",
            standing && "opacity-0 delay-150",
          )}
        >
          <div className="absolute top-0 left-0 h-24 w-88 mask-[radial-gradient(ellipse_at_top_left,black_55%,transparent_80%)] backdrop-blur-[2px]" />
          <div className="absolute top-0 left-0 h-24 w-88 mask-[radial-gradient(ellipse_at_top_left,black_45%,transparent_70%)] backdrop-blur-sm" />
          <div className="absolute top-0 left-0 h-24 w-88 mask-[radial-gradient(ellipse_at_top_left,black_35%,transparent_60%)] backdrop-blur-md" />
          <div className="absolute top-0 left-0 h-24 w-88 bg-[radial-gradient(ellipse_at_top_left,var(--color-bg)_45%,transparent_72%)]" />
        </div>
      )}
      <div
        ref={textRef}
        className={cn(
          "absolute top-4 left-15 flex min-h-8 flex-col justify-center text-label/4",
          standing ? "right-4 wrap-anywhere *:select-text" : "pointer-events-none right-24",
        )}
      >
        {title && <p className={cn("font-medium text-fg", !standing && "truncate")}>{title}</p>}
        {description && (
          <p className={cn("text-fg-muted", !standing && "truncate")}>{description}</p>
        )}
      </div>
      <SiteIconButton preview={preview} report={report} onClick={print} />
      <div
        className={cn(
          "absolute inset-x-4 bottom-4 flex items-center justify-between transition-[opacity,visibility] duration-300 motion-reduce:transition-none",
          standing ? "delay-200" : "invisible opacity-0",
        )}
      >
        <span className="font-mono text-meta text-fg-faint">
          {natural && natural.width > 0 && `${natural.width} × ${natural.height}`}
        </span>
        <PillButton onClick={() => run(() => copyText(preview.image))}>
          <span aria-live="polite">
            {{ idle: "Copy image URL", copied: "Copied", failed: "Couldn't copy" }[state]}
          </span>
        </PillButton>
      </div>
      <StackCard
        open={printing}
        onOpenChange={setPrinting}
        preview={preview}
        report={report}
        bandRef={sectionRef}
      />
    </section>
  );
}

/** Keeps the section's bottom edge in view while it grows, closing any gap it started with */
function followGrowth(section: HTMLElement, target: number) {
  const scroller = document.documentElement;
  const start = section.offsetHeight;
  const distance = () => scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
  const gap = distance();
  const observer = new ResizeObserver(() => {
    const progress = target > start ? (section.offsetHeight - start) / (target - start) : 1;
    scroller.scrollTop += distance() - gap * (1 - progress);
    if (progress >= 1) observer.disconnect();
  });
  observer.observe(section);
  return () => observer.disconnect();
}

interface SiteIconButtonProps {
  preview: PagePreview;
  report: Report;
  onClick: () => void;
}

function SiteIconButton({ preview, report, onClick }: SiteIconButtonProps) {
  const light = preview.icons.filter((icon) => icon.scheme !== "dark");
  const dark = preview.icons.filter((icon) => icon.scheme !== "light");
  const sameIcons = light.length === dark.length && light.every((icon, i) => icon === dark[i]);
  const letter = new URL(report.url).hostname.replace(/^www\./, "").charAt(0);
  return (
    <button
      type="button"
      aria-label="Print a stack card"
      title="Print a stack card"
      onClick={onClick}
      className="absolute top-4 left-4 size-8 cursor-pointer rounded-[22%] outline-none transition-[filter] duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none"
    >
      {sameIcons ? (
        <SiteIcon icons={light} letter={letter} />
      ) : (
        <>
          <SiteIcon icons={light} letter={letter} className="dark:hidden" />
          <SiteIcon icons={dark} letter={letter} className="hidden dark:grid" />
        </>
      )}
    </button>
  );
}

/** Shows the first icon that loads, else the site's first letter */
function SiteIcon({
  icons,
  letter,
  className,
}: {
  icons: PageIcon[];
  letter: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const icon = icons[index];
  return (
    <span
      className={cn(
        "grid size-full place-items-center overflow-hidden rounded-[22%] bg-bg text-body font-semibold text-fg-muted uppercase shadow-sm ring-1 ring-line",
        className,
      )}
    >
      {icon ? (
        <img
          key={icon.url}
          src={icon.url}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setIndex((current) => current + 1)}
          className={cn(
            "size-full",
            icon.kind === "touch" ? "object-cover" : "object-contain p-1.5",
          )}
        />
      ) : (
        letter
      )}
    </span>
  );
}

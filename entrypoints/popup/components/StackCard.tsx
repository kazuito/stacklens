import { Dialog } from "@base-ui/react/dialog";
import { type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { PagePreview, Report } from "@/lib/types";
import { copyImage } from "../lib/capture";
import { cardStack } from "../lib/card-stack";
import { cn } from "../lib/cn";
import { BAND_HEIGHT } from "../lib/share-pose";
import { useCopy } from "../lib/useCopy";
import { Logo } from "./Logo";
import { PillButton } from "./PillButton";

/** Space the printed card needs above itself, with its lift off the slot */
const CLEARANCE = 44;
/** The card is only 288px wide, too small for a post at the screen's own density */
const CARD_PIXEL_RATIO = 3;

const MAX_TILT = 7;

/** Leans the card toward the pointer; read from the untilted wrapper so the edge doesn't flicker */
function tilt({ currentTarget: card, clientX, clientY }: PointerEvent<HTMLElement>) {
  const { left, top, width, height } = card.getBoundingClientRect();
  const x = (clientX - left) / width;
  const y = (clientY - top) / height;
  card.style.setProperty("--tilt-x", `${(0.5 - y) * 2 * MAX_TILT}deg`);
  card.style.setProperty("--tilt-y", `${(x - 0.5) * 2 * MAX_TILT}deg`);
  card.style.setProperty("--glare-x", `${x * 100}%`);
  card.style.setProperty("--glare-y", `${y * 100}%`);
}

function level({ currentTarget: card }: PointerEvent<HTMLElement>) {
  card.style.removeProperty("--tilt-x");
  card.style.removeProperty("--tilt-y");
}

interface StackCardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preview: PagePreview;
  report: Report;
  bandRef: RefObject<HTMLElement | null>;
}

/** Turns the band into a printer that feeds out a card with the share image and the stack */
export function StackCard({ open, onOpenChange, preview, report, bandRef }: StackCardProps) {
  const paperRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const { state, run } = useCopy();
  const readable = useReadable(preview.image, open);
  const [loaded, setLoaded] = useState(false);

  const makeRoom = useCallback(
    (feed: HTMLDivElement | null) => {
      const band = bandRef.current;
      const page = band?.closest("main");
      if (!feed || !band || !page) return;
      page.style.minHeight = `${feed.offsetHeight + BAND_HEIGHT + CLEARANCE}px`;
      band.scrollIntoView({ block: "end", behavior: "smooth" });
      return () => {
        page.style.minHeight = "";
      };
    },
    [bandRef],
  );
  const copy = () => {
    const paper = paperRef.current;
    if (!paper) return;
    const { backgroundColor } = getComputedStyle(paper);
    run(() => copyImage(paper, { backgroundColor, pixelRatio: CARD_PIXEL_RATIO }));
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(opened) => {
        if (!opened) setLoaded(false);
      }}
      modal="trap-focus"
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-bg/65 backdrop-blur-[2px] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          initialFocus={copyRef}
          className="group/print pointer-events-none fixed inset-0 outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-ending-style:delay-250 data-starting-style:opacity-0 motion-reduce:transition-none"
        >
          <Dialog.Title className="sr-only">Stack card</Dialog.Title>
          <div className="absolute inset-x-0 top-0 bottom-36 overflow-hidden">
            <div
              ref={makeRoom}
              onPointerMove={tilt}
              onPointerLeave={level}
              className={cn(
                "pointer-events-auto absolute bottom-0 left-9 w-72 cursor-default group/card perspective-[900px] transition-[translate] duration-350 ease-in group-data-ending-style/print:translate-y-[102%] group-data-ending-style/print:animate-none motion-reduce:animate-none motion-reduce:transition-none",
                loaded ? "-translate-y-6.5 animate-print" : "translate-y-[102%]",
              )}
            >
              <div className="relative rotate-x-(--tilt-x,0deg) rotate-y-(--tilt-y,0deg) shadow-[0_0_40px_rgb(0_0_0/0.3)] transition-[transform,scale] duration-300 ease-out-quint group-hover/card:scale-102 motion-reduce:transform-none motion-reduce:transition-none">
                <Paper
                  ref={paperRef}
                  preview={preview}
                  report={report}
                  imageReadable={readable}
                  onLoad={() => setLoaded(true)}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_var(--glare-x,50%)_var(--glare-y,0%),rgb(255_255_255/0.28),transparent_55%)] opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 motion-reduce:hidden"
                />
              </div>
            </div>
          </div>
          <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex h-36 flex-col items-center justify-center gap-2.5 bg-bg">
            <Seam image={preview.image} lit={loaded} />
            <div className="relative flex gap-1.5">
              <PillButton ref={copyRef} onClick={copy}>
                <span aria-live="polite">
                  {{ idle: "Copy card", copied: "Copied", failed: "Couldn't copy" }[state]}
                </span>
              </PillButton>
              <Dialog.Close render={<PillButton />}>Done</Dialog.Close>
            </div>
            {readable === false && (
              <p className="absolute inset-x-4 bottom-4 text-center text-meta text-fg-muted">
                This site blocks copying its image, so the copy leaves it out.
              </p>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const seamLight =
  "absolute overflow-hidden rounded-full bg-fg-faint saturate-250 transition-opacity duration-150 group-data-ending-style/print:animate-none group-data-ending-style/print:opacity-100 motion-reduce:animate-none motion-reduce:transition-none";

/** The line the card comes out of, lit by the share image squeezed into it; screened over gray so black images glow too */
function Seam({ image, lit }: { image: string; lit: boolean }) {
  const light = (
    <img
      src={image}
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      className="size-full object-fill mix-blend-screen saturate-200 dark:brightness-200"
    />
  );
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 border-t border-line"
    >
      <div
        className={cn(
          seamLight,
          "inset-x-9 -top-3.5 h-7 opacity-0 blur-[15px] dark:mix-blend-screen",
          lit && "animate-seam",
        )}
      >
        {light}
      </div>
      <div
        className={cn(seamLight, "inset-x-7.5 -top-0.5 h-0.75 opacity-60", lit && "animate-seam")}
      >
        {light}
      </div>
    </div>
  );
}

interface PaperProps {
  ref: RefObject<HTMLDivElement | null>;
  preview: PagePreview;
  report: Report;
  imageReadable?: boolean;
  onLoad: () => void;
}

/** Stays white in both themes, like the copy people paste elsewhere */
function Paper({ ref, preview, report, imageReadable, onLoad }: PaperProps) {
  const { items, more } = cardStack(report);
  return (
    <div ref={ref} className="bg-paper text-paper-fg">
      <img
        src={preview.image}
        alt=""
        referrerPolicy="no-referrer"
        draggable={false}
        onLoad={onLoad}
        onError={onLoad}
        data-capture-exclude={imageReadable === false ? "" : undefined}
        className="block aspect-[1.91] w-full object-cover"
      />
      <div className="px-4 pt-3.5 pb-3">
        <p className="line-clamp-2 text-[14px]/[1.35] font-semibold wrap-anywhere">
          {preview.title ?? report.title}
        </p>
        <p className="mt-0.5 truncate text-meta text-paper-muted">{new URL(report.url).host}</p>
        {items.length > 0 && (
          <ul className="mt-3 grid grid-cols-2 gap-x-2.5 gap-y-2 border-t border-dashed border-paper-line pt-3">
            {items.map(({ id, name, confidence }) => (
              <li key={id} className="flex min-w-0 items-center gap-1.5 text-label/4">
                <Logo id={id} name={name} size="chip" light />
                <span
                  className={cn(
                    "min-w-0 truncate font-medium",
                    confidence === "likely" && "text-paper-muted",
                  )}
                >
                  {name}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 flex justify-between text-meta text-paper-muted">
          <span>{more > 0 && `+${more} more`}</span>
          <span>StackLens</span>
        </p>
      </div>
    </div>
  );
}

/** Whether the popup may read the image's bytes; showing it needs no permission, copying does */
function useReadable(url: string, enabled: boolean) {
  const [readable, setReadable] = useState<boolean>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, referrerPolicy: "no-referrer" }).then(
      (response) => setReadable(response.ok),
      () => {
        if (!controller.signal.aborted) setReadable(false);
      },
    );
    return () => controller.abort();
  }, [url, enabled]);
  return readable;
}

import { useState } from "react";
import type { PageIcon, PagePreview } from "@/lib/types";
import { cn } from "../lib/cn";

interface SharePreviewProps {
  preview: PagePreview;
  className?: string;
}

export function SharePreview({ preview, className }: SharePreviewProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  if (imageFailed) return null;
  const light = preview.icons.filter((icon) => icon.scheme !== "dark");
  const dark = preview.icons.filter((icon) => icon.scheme !== "light");
  const sameIcons = light.length === dark.length && light.every((icon, i) => icon === dark[i]);

  return (
    <section
      aria-label="Share image"
      className={cn(
        "relative isolate mt-5 h-36 flex-none overflow-hidden border-t border-line [&+section]:mt-0 [&+section]:border-t",
        className,
      )}
    >
      <div className="absolute -bottom-15 left-27.5 w-150 perspective-[800px] perspective-origin-[20%_0%]">
        <img
          src={preview.image}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageFailed(true)}
          className={cn(
            "block aspect-[1.91] w-full origin-bottom rotate-x-55 -rotate-z-30 object-cover opacity-0 transition-opacity duration-500",
            imageLoaded && "opacity-100",
          )}
        />
      </div>
      {(preview.title || preview.description) && (
        <>
          <div className="absolute top-0 left-0 h-24 w-88 mask-[radial-gradient(ellipse_at_top_left,black_55%,transparent_80%)] backdrop-blur-[2px]" />
          <div className="absolute top-0 left-0 h-24 w-88 mask-[radial-gradient(ellipse_at_top_left,black_45%,transparent_70%)] backdrop-blur-sm" />
          <div className="absolute top-0 left-0 h-24 w-88 mask-[radial-gradient(ellipse_at_top_left,black_35%,transparent_60%)] backdrop-blur-md" />
          <div className="absolute top-0 left-0 h-24 w-88 bg-[radial-gradient(ellipse_at_top_left,var(--color-bg)_45%,transparent_72%)]" />
        </>
      )}
      {(preview.title || preview.description) && (
        <div className="absolute top-4 right-24 left-15 flex h-8 flex-col justify-center text-label/4">
          {preview.title && <p className="truncate font-medium text-fg">{preview.title}</p>}
          {preview.description && <p className="truncate text-fg-muted">{preview.description}</p>}
        </div>
      )}
      {sameIcons ? (
        <SiteIcon icons={light} />
      ) : (
        <>
          <SiteIcon icons={light} className="dark:hidden" />
          <SiteIcon icons={dark} className="hidden dark:block" />
        </>
      )}
    </section>
  );
}

/** Shows the first icon that loads */
function SiteIcon({ icons, className }: { icons: PageIcon[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const icon = icons[index];
  if (!icon) return null;
  return (
    <img
      key={icon.url}
      src={icon.url}
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setIndex((current) => current + 1)}
      className={cn(
        "absolute top-4 left-4 size-8 rounded-[22%] bg-bg shadow-sm ring-1 ring-line",
        icon.kind === "touch" ? "object-cover" : "object-contain p-1.5",
        className,
      )}
    />
  );
}

import { Menu } from "@base-ui/react/menu";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Report } from "@/lib/types";
import { copyImage, copyText } from "../capture";
import { feedbackUrl } from "../feedback";
import { reportToMarkdown } from "../markdown";
import { THEMES, type Theme, useTheme } from "../theme";
import { IconButton } from "./IconButton";

const THEME_LABEL: Record<Theme, string> = { auto: "Auto", light: "Light", dark: "Dark" };

const item =
  "flex h-7 cursor-default items-center gap-2 rounded-md px-2 outline-none select-none data-disabled:opacity-40 data-highlighted:bg-bg-muted";

type CopyState = "idle" | "copied" | "failed";

export function MoreMenu({ report }: { report?: Report }) {
  const { theme, setTheme } = useTheme();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  useEffect(() => {
    if (copyState === "idle") return;
    const timer = setTimeout(() => setCopyState("idle"), 1500);
    return () => clearTimeout(timer);
  }, [copyState]);

  const run = (copy: () => Promise<void>) => {
    copy().then(
      () => setCopyState("copied"),
      () => setCopyState("failed"),
    );
  };

  const copyMarkdown = () => report && run(() => copyText(reportToMarkdown(report)));
  const copyAsImage = () => {
    const page = triggerRef.current?.closest("main");
    if (page) run(() => copyImage(page));
  };
  const openFeedback = () => browser.tabs.create({ url: feedbackUrl(report) });

  const label = { idle: "More", copied: "Copied", failed: "Couldn't copy" }[copyState];

  return (
    <Menu.Root>
      <Menu.Trigger
        ref={triggerRef}
        render={<IconButton label={label} />}
        className="data-popup-open:bg-bg-muted data-popup-open:text-fg"
      >
        {copyState === "copied" ? <CheckIcon /> : <MoreIcon />}
      </Menu.Trigger>
      <span className="sr-only" aria-live="polite">
        {copyState === "idle" ? "" : label}
      </span>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} collisionPadding={8}>
          <Menu.Popup className="min-w-44 origin-(--transform-origin) rounded-lg border border-line bg-bg p-1 text-label shadow-lg shadow-black/8 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:shadow-black/50">
            <Menu.Item className={item} disabled={!report} onClick={copyMarkdown}>
              <MenuIcon>
                <path d="M5.5 5.5V3.25c0-.41.34-.75.75-.75h6.5c.41 0 .75.34.75.75v6.5c0 .41-.34.75-.75.75H10.5M3.25 5.5h6.5c.41 0 .75.34.75.75v6.5c0 .41-.34.75-.75.75h-6.5a.75.75 0 0 1-.75-.75v-6.5c0-.41.34-.75.75-.75Z" />
              </MenuIcon>
              Copy as Markdown
            </Menu.Item>
            <Menu.Item className={item} disabled={!report} onClick={copyAsImage}>
              <MenuIcon>
                <path d="M2.5 11 5.75 7.75 8.5 10.5M7.5 9.5l2-2 4 4M3.25 2.5h9.5c.41 0 .75.34.75.75v9.5c0 .41-.34.75-.75.75h-9.5a.75.75 0 0 1-.75-.75v-9.5c0-.41.34-.75.75-.75Z" />
                <circle cx="10.5" cy="5.5" r="1" />
              </MenuIcon>
              Copy as image
            </Menu.Item>

            <Menu.Separator className="mx-2 my-1 h-px bg-line" />

            <Menu.RadioGroup value={theme} onValueChange={(value: Theme) => setTheme(value)}>
              <Menu.GroupLabel className="px-2 pt-1 pb-0.5 text-meta text-fg-faint">
                Theme
              </Menu.GroupLabel>
              {THEMES.map((value) => (
                <Menu.RadioItem key={value} value={value} className={item}>
                  <span className="grid size-3.5 place-items-center">
                    <Menu.RadioItemIndicator>
                      <CheckIcon />
                    </Menu.RadioItemIndicator>
                  </span>
                  {THEME_LABEL[value]}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>

            <Menu.Separator className="mx-2 my-1 h-px bg-line" />

            <Menu.Item className={item} onClick={openFeedback}>
              <MenuIcon>
                <path d="M2.5 3.25c0-.41.34-.75.75-.75h9.5c.41 0 .75.34.75.75v6.5c0 .41-.34.75-.75.75H7l-3 2.5v-2.5h-.75a.75.75 0 0 1-.75-.75v-6.5Z" />
              </MenuIcon>
              Feedback
              <span className="ml-auto text-fg-faint" aria-hidden="true">
                ↗
              </span>
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function MenuIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      className="flex-none text-fg-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
      <circle cx="3.5" cy="8" r="1.25" />
      <circle cx="8" cy="8" r="1.25" />
      <circle cx="12.5" cy="8" r="1.25" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3 8.5 3.25 3.25L13 5" />
    </svg>
  );
}

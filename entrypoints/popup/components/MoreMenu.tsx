import { Menu } from "@base-ui/react/menu";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Report } from "@/lib/types";
import { copyImage, copyText } from "../lib/capture";
import { cn } from "../lib/cn";
import { setLogo3d, useLogo3d } from "../lib/logo-3d";
import { reportToMarkdown } from "../lib/markdown";
import { THEMES, type Theme, useTheme } from "../lib/theme";
import { IconButton } from "./IconButton";

const REPO_URL = "https://github.com/kazuito/stacklens";

const THEME_LABEL: Record<Theme, string> = { auto: "Auto", light: "Light", dark: "Dark" };

const item =
  "flex h-7 cursor-default items-center gap-2 rounded-md px-2 outline-none select-none data-disabled:opacity-40 data-highlighted:bg-bg-muted";

const popup =
  "origin-(--transform-origin) rounded-lg border border-line bg-bg p-1 text-label shadow-lg shadow-black/8 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:shadow-black/50";

type CopyState = "idle" | "copied" | "failed";

export function MoreMenu({ report }: { report?: Report }) {
  const { theme, setTheme } = useTheme();
  const logo3d = useLogo3d();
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
  const openRepo = () => browser.tabs.create({ url: REPO_URL });

  const label = { idle: "More", copied: "Copied", failed: "Couldn't copy" }[copyState];

  return (
    <Menu.Root modal={false}>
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
          <Menu.Popup className={cn(popup, "min-w-44")}>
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

            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger className={cn(item, "data-popup-open:bg-bg-muted")}>
                <MenuIcon>
                  <circle cx="8" cy="8" r="5.5" />
                  <path d="M8 2.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" />
                </MenuIcon>
                Theme
                <span className="ml-auto flex items-center gap-1 text-fg-faint">
                  {THEME_LABEL[theme]}
                  <ChevronIcon />
                </span>
              </Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner sideOffset={4} alignOffset={-5} collisionPadding={8}>
                  <Menu.Popup className={cn(popup, "min-w-28")}>
                    <Menu.RadioGroup
                      value={theme}
                      onValueChange={(value: Theme) => setTheme(value)}
                    >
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
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>

            <Menu.CheckboxItem
              checked={logo3d}
              onCheckedChange={(checked) => setLogo3d(checked)}
              className={item}
            >
              <span className="grid size-3.5 place-items-center">
                <Menu.CheckboxItemIndicator>
                  <CheckIcon />
                </Menu.CheckboxItemIndicator>
              </span>
              3D logo
            </Menu.CheckboxItem>

            <Menu.Separator className="mx-2 my-1 h-px bg-line" />

            <Menu.Item className={item} onClick={openRepo}>
              <GitHubIcon />
              GitHub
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

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      className="flex-none text-fg-muted"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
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

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </svg>
  );
}

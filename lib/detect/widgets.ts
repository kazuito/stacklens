import { readProp, win } from "./page";

export function isWidgetRoot(root: Node): boolean {
  if (!(root instanceof Element)) return false;
  return (
    !!root.closest("vf-widget, #rebuy-cart") ||
    (!!root.closest("#ccc") && typeof readProp(win, "CookieControl.load") === "function") ||
    (!!root.closest(".lfr-tooltip-scope") && !!readProp(win, "Liferay.ThemeDisplay"))
  );
}

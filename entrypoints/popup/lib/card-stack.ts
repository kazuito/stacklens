import {
  type FrameworkFinding,
  type LibraryFinding,
  type Report,
  type ServerFinding,
  WIDGET_MODE,
} from "@/lib/types";
import { sortFrameworks, sortLibraries } from "./sort";

const CARD_ITEMS = 6;

export interface CardStack {
  items: (FrameworkFinding | LibraryFinding | ServerFinding)[];
  /** How many findings the card leaves out */
  more: number;
}

/** The page's own stack without analytics, always with a place for what serves it */
export function cardStack({ frameworks, libraries, servers }: Report): CardStack {
  const own = [
    ...sortFrameworks(frameworks).filter(({ modes }) => !modes.includes(WIDGET_MODE)),
    ...sortLibraries(libraries).filter(
      ({ category, modes }) => category !== "analytics" && !modes.includes(WIDGET_MODE),
    ),
  ];
  const server = servers.find(({ confidence }) => confidence === "certain") ?? servers[0];
  const items = server ? [...own.slice(0, CARD_ITEMS - 1), server] : own.slice(0, CARD_ITEMS);
  return { items, more: own.length + servers.length - items.length };
}

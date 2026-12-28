import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { stubFetch } from "@/test/fetch";
import { report } from "@/test/report";
import { StackCard } from "./StackCard";

const IMAGE = "https://example.com/og.png";

it("waits for the share image every time the card is opened", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  stubFetch({});
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  const show = (open: boolean) =>
    act(async () => {
      root.render(
        createElement(StackCard, {
          open,
          onOpenChange: () => {},
          preview: { image: IMAGE, icons: [] },
          report: report(),
          bandRef: { current: null },
        }),
      );
    });
  const printing = () => document.querySelector(".animate-print") !== null;
  const loadImage = () =>
    act(async () => {
      document.querySelector(".bg-paper img")?.dispatchEvent(new Event("load"));
    });

  await show(true);
  expect(printing()).toBe(false);
  await loadImage();
  expect(printing()).toBe(true);

  await show(false);
  await vi.waitFor(() => expect(document.querySelector(".bg-paper")).toBeNull());
  await show(true);
  expect(printing()).toBe(false);
  await loadImage();
  expect(printing()).toBe(true);

  await act(async () => root.unmount());
});

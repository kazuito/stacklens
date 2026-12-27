import { describe, expect, it } from "vitest";
import { WIDGET_MODE } from "@/lib/types";
import { framework, library, report, server } from "@/test/report";
import { cardStack } from "./card-stack";

const ids = (stack: ReturnType<typeof cardStack>) => stack.items.map(({ id }) => id);

describe("cardStack", () => {
  it("lists layers, then libraries, and keeps the last place for a server", () => {
    const stack = cardStack(
      report({
        frameworks: [framework({ id: "react" }), framework({ id: "next", role: "meta" })],
        libraries: ["a", "b", "c", "d", "e"].map((id) => library({ id })),
        servers: [server({ id: "vercel" })],
      }),
    );

    expect(ids(stack)).toEqual(["next", "react", "a", "b", "c", "vercel"]);
    expect(stack.more).toBe(2);
  });

  it("leaves out analytics and third-party widgets", () => {
    const stack = cardStack(
      report({
        frameworks: [framework({ id: "preact", modes: [WIDGET_MODE] })],
        libraries: [
          library({ id: "ga", category: "analytics" }),
          library({ id: "webpack", category: "build", modes: [WIDGET_MODE] }),
          library({ id: "gsap" }),
        ],
      }),
    );

    expect(ids(stack)).toEqual(["gsap"]);
    expect(stack.more).toBe(0);
  });

  it("prefers a certain server over a likely one", () => {
    const servers = [server({ id: "cloudflare", confidence: "likely" }), server({ id: "vercel" })];

    expect(cardStack(report({ servers }))).toEqual({ items: [servers[1]], more: 1 });
  });
});

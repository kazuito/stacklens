import { afterEach, describe, expect, it, vi } from "vitest";
import { htmlResponse, neverResolves, stubFetch } from "@/test/fetch";
import { fetchInitialDocument } from "./rendering";

const text = (length: number) => "x".repeat(length);

function serve(body: string | (() => Response | Promise<Response>), headers = {}) {
  return stubFetch({
    [location.href]: typeof body === "string" ? () => htmlResponse(body, headers) : body,
  });
}

describe("fetchInitialDocument", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("re-fetches the page with credentials from the cache", async () => {
    const fetchMock = serve("<html></html>");

    await fetchInitialDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      location.href,
      expect.objectContaining({ credentials: "include", cache: "force-cache" }),
    );
  });

  it("judges a page with enough initial text as server-rendered", async () => {
    serve(`<body><div id="__next"><h1>${text(250)}</h1></div></body>`);

    await expect(fetchInitialDocument()).resolves.toMatchObject({
      rendering: { verdict: "server", initialTextLength: 250 },
    });
  });

  it("judges an empty app shell as client-rendered", async () => {
    serve('<body><div id="root"></div><script>window.boot()</script></body>');

    await expect(fetchInitialDocument()).resolves.toMatchObject({
      rendering: { verdict: "client", initialTextLength: 0 },
    });
  });

  it("ignores whitespace and script, style, noscript, template and svg text", async () => {
    serve(
      `<body><main>
        Hello   world
        <script>${text(300)}</script><style>${text(300)}</style>
        <noscript>${text(300)}</noscript><template>${text(300)}</template>
        <svg><text>${text(300)}</text></svg>
      </main></body>`,
    );

    const { rendering } = await fetchInitialDocument();

    expect(rendering.initialTextLength).toBe("Helloworld".length);
  });

  it("passes the response headers along", async () => {
    serve("<body></body>", { "x-powered-by": "Next.js" });

    const { headers } = await fetchInitialDocument();

    expect(headers?.get("x-powered-by")).toBe("Next.js");
  });

  it("is unknown for a non-HTML response but keeps its headers", async () => {
    serve(
      () =>
        new Response("{}", {
          headers: { "content-type": "application/json", server: "cloudflare" },
        }),
    );

    const result = await fetchInitialDocument();

    expect(result.rendering).toEqual({ verdict: "unknown", initialTextLength: null });
    expect(result.headers?.get("server")).toBe("cloudflare");
  });

  it("is unknown for an error response", async () => {
    serve(
      () =>
        new Response(`<main>${text(500)}</main>`, {
          status: 503,
          headers: { "content-type": "text/html" },
        }),
    );

    await expect(fetchInitialDocument()).resolves.toMatchObject({
      rendering: { verdict: "unknown", initialTextLength: null },
    });
  });

  it("is unknown without headers when the request fails", async () => {
    serve(() => Promise.reject(new TypeError("Failed to fetch")));

    await expect(fetchInitialDocument()).resolves.toEqual({
      headers: null,
      rendering: { verdict: "unknown", initialTextLength: null },
    });
  });

  it("gives up after 2.5 seconds", async () => {
    vi.useFakeTimers();
    serve(neverResolves);

    const result = fetchInitialDocument();
    await vi.advanceTimersByTimeAsync(2500);

    await expect(result).resolves.toEqual({
      headers: null,
      rendering: { verdict: "unknown", initialTextLength: null },
    });
  });
});
